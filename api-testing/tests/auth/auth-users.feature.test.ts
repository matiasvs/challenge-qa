import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import * as allure from 'allure-js-commons';
import { DummyJsonApiClient } from '../../src/api-client';
import { API_SLA_TIMEOUT_MS } from '../../src/config';
import {
  ApiResponseEnvelope,
  DummyAuthMeResponse,
  DummyErrorResponse,
  DummyLoginResponse,
  DummyRefreshResponse,
  DummyUserSeed,
  DummyUsersListResponse,
} from '../../src/types';

const feature = await loadFeature(
  path.resolve(process.cwd(), 'features/auth/auth-users.feature'),
);

async function fetchValidSeedUser(
  client: DummyJsonApiClient,
): Promise<DummyUserSeed> {
  const usersRes = await client.send<DummyUsersListResponse>('GET', '/users', {
    params: { limit: 1 },
    attachTitle: 'GET /users?limit=1 (Seed usuario válido)',
  });
  expect(usersRes.status).toBe(200);
  expect(usersRes.body.users.length).toBeGreaterThan(0);
  return usersRes.body.users[0];
}

describeFeature(feature, ({ Scenario, BeforeEachScenario, AfterEachScenario }) => {
  let apiClient: DummyJsonApiClient;
  let cleanApiClient: DummyJsonApiClient | undefined;
  let seedUser: DummyUserSeed | undefined;
  let loginRes: ApiResponseEnvelope<DummyLoginResponse> | undefined;
  let meRes: ApiResponseEnvelope<DummyAuthMeResponse> | undefined;
  let refreshRes: ApiResponseEnvelope<DummyRefreshResponse> | undefined;
  let errorRes: ApiResponseEnvelope<DummyErrorResponse> | undefined;

  BeforeEachScenario(async () => {
    apiClient = await DummyJsonApiClient.create();
    cleanApiClient = undefined;
    seedUser = undefined;
    loginRes = undefined;
    meRes = undefined;
    refreshRes = undefined;
    errorRes = undefined;
    await allure.epic('Challenge QA SportClub — Punto 3 API REST DummyJSON');
    await allure.feature('Bloque A — Auth / Users (@auth-users)');
    await allure.tag('auth-users');
  });

  AfterEachScenario(async () => {
    await cleanApiClient?.dispose();
    await apiClient.dispose();
  });

  Scenario(
    'Autenticar un usuario válido y obtener tokens JWT sin exponer la contraseña',
    ({ Given, When, Then, And }) => {
      Given(
        'que obtengo un usuario de prueba válido desde el catálogo público de DummyJSON',
        async () => {
          seedUser = await fetchValidSeedUser(apiClient);
        },
      );

      When(
        'ejecuto el inicio de sesión en POST "/auth/login" con sus credenciales válidas',
        async () => {
          expect(seedUser).toBeDefined();
          loginRes = await apiClient.send<DummyLoginResponse>(
            'POST',
            '/auth/login',
            {
              data: {
                username: seedUser!.username,
                password: seedUser!.password,
                expiresInMins: 30,
              },
              attachTitle: 'POST /auth/login (Credenciales válidas)',
            },
          );
        },
      );

      Then(
        'la respuesta HTTP debe ser 200 en formato JSON dentro del SLA',
        () => {
          expect(loginRes).toBeDefined();
          expect(loginRes!.status).toBe(200);
          expect(loginRes!.contentType).toContain('application/json');
          expect(loginRes!.elapsedMs).toBeLessThan(API_SLA_TIMEOUT_MS);
        },
      );

      And(
        'el cuerpo debe contener accessToken, refreshToken y los datos del usuario sin exponer el campo password',
        () => {
          const body = loginRes!.body;
          expect(body.id).toBe(seedUser!.id);
          expect(body.username).toBe(seedUser!.username);
          expect(body.email).toBe(seedUser!.email);
          expect(body.firstName).toBe(seedUser!.firstName);
          expect(body.lastName).toBe(seedUser!.lastName);
          expect(body.accessToken).toEqual(expect.any(String));
          expect(body.accessToken.length).toBeGreaterThan(20);
          expect(body.refreshToken).toEqual(expect.any(String));
          expect(body.refreshToken.length).toBeGreaterThan(20);
          expect('password' in body).toBe(false);
        },
      );
    },
  );

  Scenario(
    'Consultar el perfil del usuario autenticado usando el Bearer token obtenido en el login',
    ({ Given, And, When, Then }) => {
      Given(
        'que obtengo un usuario de prueba válido desde el catálogo público de DummyJSON',
        async () => {
          seedUser = await fetchValidSeedUser(apiClient);
        },
      );

      And('realizo login válido obteniendo un accessToken activo', async () => {
        loginRes = await apiClient.send<DummyLoginResponse>(
          'POST',
          '/auth/login',
          {
            data: {
              username: seedUser!.username,
              password: seedUser!.password,
              expiresInMins: 30,
            },
            attachTitle: 'POST /auth/login (Obtención de Bearer Token)',
          },
        );
        expect(loginRes.status).toBe(200);
        expect(loginRes.body.accessToken.length).toBeGreaterThan(20);
      });

      When(
        'consulto GET "/auth/me" en un contexto limpio enviando el header Authorization Bearer',
        async () => {
          cleanApiClient = await DummyJsonApiClient.create();
          meRes = await cleanApiClient.send<DummyAuthMeResponse>(
            'GET',
            '/auth/me',
            {
              headers: {
                Authorization: `Bearer ${loginRes!.body.accessToken}`,
              },
              attachTitle: 'GET /auth/me (Authorization Bearer)',
            },
          );
        },
      );

      Then(
        'la respuesta HTTP debe ser 200 en formato JSON dentro del SLA',
        () => {
          expect(meRes).toBeDefined();
          expect(meRes!.status).toBe(200);
          expect(meRes!.contentType).toContain('application/json');
          expect(meRes!.elapsedMs).toBeLessThan(API_SLA_TIMEOUT_MS);
        },
      );

      And(
        'los datos del usuario autenticado deben coincidir exactamente con el usuario del login',
        () => {
          expect(meRes!.body.id).toBe(loginRes!.body.id);
          expect(meRes!.body.username).toBe(loginRes!.body.username);
          expect(meRes!.body.email).toBe(loginRes!.body.email);
          expect(meRes!.body.firstName).toBe(loginRes!.body.firstName);
          expect(meRes!.body.lastName).toBe(loginRes!.body.lastName);
        },
      );
    },
  );

  Scenario(
    'Renovar la sesión con refreshToken y reutilizar el nuevo accessToken en /auth/me',
    ({ Given, And, When, Then }) => {
      Given(
        'que obtengo un usuario de prueba válido desde el catálogo público de DummyJSON',
        async () => {
          seedUser = await fetchValidSeedUser(apiClient);
        },
      );

      And(
        'realizo login válido obteniendo un accessToken y refreshToken activos',
        async () => {
          loginRes = await apiClient.send<DummyLoginResponse>(
            'POST',
            '/auth/login',
            {
              data: {
                username: seedUser!.username,
                password: seedUser!.password,
                expiresInMins: 30,
              },
              attachTitle: 'POST /auth/login (Sesión inicial para refresh)',
            },
          );
          expect(loginRes.status).toBe(200);
          expect(loginRes.body.refreshToken.length).toBeGreaterThan(20);
        },
      );

      When(
        'renuevo la sesión mediante POST "/auth/refresh" con el refreshToken obtenido',
        async () => {
          cleanApiClient = await DummyJsonApiClient.create();
          refreshRes = await cleanApiClient.send<DummyRefreshResponse>(
            'POST',
            '/auth/refresh',
            {
              data: {
                refreshToken: loginRes!.body.refreshToken,
                expiresInMins: 30,
              },
              attachTitle: 'POST /auth/refresh (Renovación de sesión)',
            },
          );
        },
      );

      Then(
        'la respuesta HTTP de refresh debe ser 200 devolviendo nuevos accessToken y refreshToken válidos',
        () => {
          expect(refreshRes).toBeDefined();
          expect(refreshRes!.status).toBe(200);
          expect(refreshRes!.contentType).toContain('application/json');
          expect(refreshRes!.elapsedMs).toBeLessThan(API_SLA_TIMEOUT_MS);
          expect(refreshRes!.body.accessToken).toEqual(expect.any(String));
          expect(refreshRes!.body.accessToken.length).toBeGreaterThan(20);
          expect(refreshRes!.body.refreshToken).toEqual(expect.any(String));
          expect(refreshRes!.body.refreshToken.length).toBeGreaterThan(20);
        },
      );

      And(
        'al consultar GET "/auth/me" con el accessToken renovado el servicio responde 200 manteniendo la identidad del usuario',
        async () => {
          const freshContext = await DummyJsonApiClient.create();
          try {
            const refreshedMe = await freshContext.send<DummyAuthMeResponse>(
              'GET',
              '/auth/me',
              {
                headers: {
                  Authorization: `Bearer ${refreshRes!.body.accessToken}`,
                },
                attachTitle: 'GET /auth/me (Validación con accessToken renovado)',
              },
            );
            expect(refreshedMe.status).toBe(200);
            expect(refreshedMe.body.id).toBe(loginRes!.body.id);
            expect(refreshedMe.body.username).toBe(loginRes!.body.username);
          } finally {
            await freshContext.dispose();
          }
        },
      );
    },
  );

  Scenario(
    'Rechazar el inicio de sesión con credenciales inválidas',
    ({ Given, When, Then }) => {
      Given(
        'que obtengo un usuario de prueba válido desde el catálogo público de DummyJSON',
        async () => {
          seedUser = await fetchValidSeedUser(apiClient);
        },
      );

      When(
        'intento iniciar sesión en POST "/auth/login" con una contraseña incorrecta',
        async () => {
          errorRes = await apiClient.send<DummyErrorResponse>(
            'POST',
            '/auth/login',
            {
              data: {
                username: seedUser!.username,
                password: 'password_invalida_qa_challenge',
              },
              attachTitle: 'POST /auth/login (Negativo credenciales inválidas)',
            },
          );
        },
      );

      Then(
        'el servicio debe rechazar el login con estado HTTP 400 y mensaje "Invalid credentials" sin emitir tokens',
        () => {
          expect(errorRes).toBeDefined();
          expect(errorRes!.status).toBe(400);
          expect(errorRes!.body.message).toBe('Invalid credentials');
          expect('accessToken' in errorRes!.body).toBe(false);
          expect('refreshToken' in errorRes!.body).toBe(false);
        },
      );
    },
  );

  Scenario(
    'Rechazar acceso sin token a /auth/me y refresh con token inválido',
    ({ Given, When, Then }) => {
      Given(
        'que dispongo de un cliente HTTP limpio sin sesión ni cookies',
        async () => {
          cleanApiClient = await DummyJsonApiClient.create();
        },
      );

      When('consulto GET "/auth/me" sin header de autorización', async () => {
        errorRes = await cleanApiClient!.send<DummyErrorResponse>(
          'GET',
          '/auth/me',
          {
            attachTitle: 'GET /auth/me (Negativo sin token)',
          },
        );
      });

      Then(
        'el servicio debe responder con estado HTTP 401 y mensaje "Access Token is required"',
        () => {
          expect(errorRes).toBeDefined();
          expect(errorRes!.status).toBe(401);
          expect(errorRes!.body.message).toBe('Access Token is required');
        },
      );

      When(
        'intento renovar la sesión en POST "/auth/refresh" con un refreshToken inválido',
        async () => {
          errorRes = await cleanApiClient!.send<DummyErrorResponse>(
            'POST',
            '/auth/refresh',
            {
              data: { refreshToken: 'invalid.refresh.token.qa' },
              attachTitle: 'POST /auth/refresh (Negativo refreshToken inválido)',
            },
          );
        },
      );

      Then(
        'el servicio debe responder con estado HTTP 403 y mensaje "Invalid refresh token"',
        () => {
          expect(errorRes).toBeDefined();
          expect(errorRes!.status).toBe(403);
          expect(errorRes!.body.message).toBe('Invalid refresh token');
        },
      );
    },
  );
});

