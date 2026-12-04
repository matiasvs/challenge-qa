import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import * as allure from 'allure-js-commons';
import { DummyJsonApiClient } from '../../src/api-client';
import { API_SLA_TIMEOUT_MS } from '../../src/config';
import {
  ApiResponseEnvelope,
  DummyCreatedProductResponse,
  DummyDeletedProductResponse,
  DummyErrorResponse,
  DummyProduct,
  DummyProductsListResponse,
} from '../../src/types';

const feature = await loadFeature(
  path.resolve(process.cwd(), 'features/products/products.feature'),
);

describeFeature(feature, ({ Scenario, BeforeEachScenario, AfterEachScenario }) => {
  let apiClient: DummyJsonApiClient;
  let listRes: ApiResponseEnvelope<DummyProductsListResponse> | undefined;
  let productRes: ApiResponseEnvelope<DummyProduct> | undefined;
  let createdRes: ApiResponseEnvelope<DummyCreatedProductResponse> | undefined;
  let deletedRes: ApiResponseEnvelope<DummyDeletedProductResponse> | undefined;
  let errorRes: ApiResponseEnvelope<DummyErrorResponse> | undefined;
  let createdTitle = '';
  let updatedTitle = '';

  BeforeEachScenario(async () => {
    apiClient = await DummyJsonApiClient.create();
    listRes = undefined;
    productRes = undefined;
    createdRes = undefined;
    deletedRes = undefined;
    errorRes = undefined;
    createdTitle = '';
    updatedTitle = '';
    await allure.epic('Challenge QA SportClub — Punto 3 API REST DummyJSON');
    await allure.feature('Bloque B — Products (@products)');
    await allure.tag('products');
  });

  AfterEachScenario(async () => {
    await apiClient.dispose();
  });

  Scenario(
    'Consultar el catálogo general de productos y el detalle individual por ID',
    ({ Given, When, Then }) => {
      Given(
        'que dispongo de un cliente HTTP para la API de DummyJSON',
        () => {
          expect(apiClient).toBeDefined();
        },
      );

      When(
        'consulto el listado general de productos en GET "/products"',
        async () => {
          listRes = await apiClient.send<DummyProductsListResponse>(
            'GET',
            '/products',
            {
              attachTitle: 'GET /products (Catálogo general)',
            },
          );
        },
      );

      Then(
        'la respuesta HTTP debe ser 200 en formato JSON dentro del SLA con estructura paginada y campos obligatorios',
        () => {
          expect(listRes).toBeDefined();
          expect(listRes!.status).toBe(200);
          expect(listRes!.contentType).toContain('application/json');
          expect(listRes!.elapsedMs).toBeLessThan(API_SLA_TIMEOUT_MS);
          expect(Array.isArray(listRes!.body.products)).toBe(true);
          expect(listRes!.body.total).toBeGreaterThan(0);
          expect(listRes!.body.limit).toBeGreaterThan(0);
          expect(listRes!.body.skip).toBe(0);

          const first = listRes!.body.products[0];
          expect(first.id).toEqual(expect.any(Number));
          expect(first.title.length).toBeGreaterThan(0);
          expect(first.price).toBeGreaterThan(0);
          expect(first.category.length).toBeGreaterThan(0);
          expect(first.stock).toEqual(expect.any(Number));
          expect(first.rating).toEqual(expect.any(Number));
        },
      );

      When(
        'consulto el detalle individual del primer producto en GET "/products/{id}"',
        async () => {
          const targetId = listRes!.body.products[0].id;
          productRes = await apiClient.send<DummyProduct>(
            'GET',
            `/products/${targetId}`,
            {
              attachTitle: `GET /products/${targetId} (Detalle individual)`,
            },
          );
        },
      );

      Then(
        'el detalle retornado debe responder HTTP 200 coincidiendo en id, título, precio y categoría',
        () => {
          const expected = listRes!.body.products[0];
          expect(productRes).toBeDefined();
          expect(productRes!.status).toBe(200);
          expect(productRes!.body.id).toBe(expected.id);
          expect(productRes!.body.title).toBe(expected.title);
          expect(productRes!.body.price).toBe(expected.price);
          expect(productRes!.body.category).toBe(expected.category);
        },
      );
    },
  );

  Scenario(
    'Buscar productos por texto y filtrar por categoría específica',
    ({ Given, When, Then }) => {
      Given(
        'que dispongo de un cliente HTTP para la API de DummyJSON',
        () => {
          expect(apiClient).toBeDefined();
        },
      );

      When(
        'busco productos con el término "phone" en GET "/products/search"',
        async () => {
          listRes = await apiClient.send<DummyProductsListResponse>(
            'GET',
            '/products/search',
            {
              params: { q: 'phone' },
              attachTitle: 'GET /products/search?q=phone',
            },
          );
        },
      );

      Then(
        'el buscador debe responder HTTP 200 retornando al menos 1 producto coincidente',
        () => {
          expect(listRes).toBeDefined();
          expect(listRes!.status).toBe(200);
          expect(listRes!.body.total).toBeGreaterThan(0);
          expect(listRes!.body.products.length).toBeGreaterThan(0);
          const hasMatch = listRes!.body.products.some(
            (item) =>
              /phone/i.test(item.title) ||
              /phone/i.test(item.description ?? '') ||
              /phone/i.test(item.category),
          );
          expect(hasMatch).toBe(true);
        },
      );

      When(
        'filtro productos por la categoría "smartphones" en GET "/products/category/smartphones"',
        async () => {
          listRes = await apiClient.send<DummyProductsListResponse>(
            'GET',
            '/products/category/smartphones',
            {
              attachTitle: 'GET /products/category/smartphones',
            },
          );
        },
      );

      Then(
        'el filtro debe responder HTTP 200 y todos los productos retornados deben pertenecer a la categoría "smartphones"',
        () => {
          expect(listRes).toBeDefined();
          expect(listRes!.status).toBe(200);
          expect(listRes!.body.total).toBeGreaterThan(0);
          expect(
            listRes!.body.products.every(
              (item) => item.category === 'smartphones',
            ),
          ).toBe(true);
        },
      );
    },
  );

  Scenario(
    'Paginar y ordenar productos por precio en orden ascendente',
    ({ Given, When, Then, And }) => {
      Given(
        'que dispongo de un cliente HTTP para la API de DummyJSON',
        () => {
          expect(apiClient).toBeDefined();
        },
      );

      When(
        'consulto GET "/products" con limit 10, skip 5, sortBy "price" y order "asc"',
        async () => {
          listRes = await apiClient.send<DummyProductsListResponse>(
            'GET',
            '/products',
            {
              params: { limit: 10, skip: 5, sortBy: 'price', order: 'asc' },
              attachTitle: 'GET /products?limit=10&skip=5&sortBy=price&order=asc',
            },
          );
        },
      );

      Then(
        'la respuesta debe devolver HTTP 200 respetando limit 10, skip 5 y exactamente 10 productos',
        () => {
          expect(listRes).toBeDefined();
          expect(listRes!.status).toBe(200);
          expect(listRes!.body.limit).toBe(10);
          expect(listRes!.body.skip).toBe(5);
          expect(listRes!.body.products).toHaveLength(10);
        },
      );

      And(
        'los precios de los productos retornados deben estar ordenados de forma ascendente',
        () => {
          const prices = listRes!.body.products.map((item) => item.price);
          for (let idx = 1; idx < prices.length; idx += 1) {
            expect(prices[idx]).toBeGreaterThanOrEqual(prices[idx - 1]);
          }
        },
      );
    },
  );

  Scenario(
    'Dar de alta un producto y comprobar el comportamiento simulado sin persistencia',
    ({ Given, When, Then, And }) => {
      Given(
        'que dispongo de un cliente HTTP para la API de DummyJSON',
        () => {
          expect(apiClient).toBeDefined();
        },
      );

      When(
        'creo un nuevo producto único mediante POST "/products/add"',
        async () => {
          createdTitle = `SportClub Smart Bottle QA ${Date.now()}`;
          createdRes = await apiClient.send<DummyCreatedProductResponse>(
            'POST',
            '/products/add',
            {
              data: {
                title: createdTitle,
                price: 29.99,
                category: 'sports-accessories',
                brand: 'SportClub',
              },
              attachTitle: 'POST /products/add (Alta de producto)',
            },
          );
        },
      );

      Then(
        'la respuesta HTTP debe ser 201 asignando un nuevo ID y reflejando título, precio, categoría y marca',
        () => {
          expect(createdRes).toBeDefined();
          expect(createdRes!.status).toBe(201);
          expect(createdRes!.body.id).toBeGreaterThan(0);
          expect(createdRes!.body.title).toBe(createdTitle);
          expect(createdRes!.body.price).toBe(29.99);
          expect(createdRes!.body.category).toBe('sports-accessories');
          expect(createdRes!.body.brand).toBe('SportClub');
        },
      );

      And(
        'al consultar inmediatamente ese nuevo ID en GET "/products/{id}" el servicio devuelve 404 confirmando alta simulada no persistente',
        async () => {
          const createdId = createdRes!.body.id;
          const followUp = await apiClient.send<DummyErrorResponse>(
            'GET',
            `/products/${createdId}`,
            {
              attachTitle: `GET /products/${createdId} (Verificación no-persistencia DummyJSON)`,
            },
          );
          expect(followUp.status).toBe(404);
          expect(followUp.body.message).toContain(`'${createdId}'`);
        },
      );
    },
  );

  Scenario(
    'Modificar un producto existente mediante PUT conservando su estructura',
    ({ Given, When, Then }) => {
      Given(
        'que dispongo de un cliente HTTP para la API de DummyJSON',
        () => {
          expect(apiClient).toBeDefined();
        },
      );

      When(
        'actualizo el título del producto con ID 1 mediante PUT "/products/1"',
        async () => {
          updatedTitle = `Producto Actualizado QA ${Date.now()}`;
          productRes = await apiClient.send<DummyProduct>(
            'PUT',
            '/products/1',
            {
              data: { title: updatedTitle },
              attachTitle: 'PUT /products/1 (Modificación parcial de título)',
            },
          );
        },
      );

      Then(
        'la respuesta HTTP debe ser 200 conservando el ID 1, reflejando el nuevo título y manteniendo precio y categoría',
        () => {
          expect(productRes).toBeDefined();
          expect(productRes!.status).toBe(200);
          expect(productRes!.body.id).toBe(1);
          expect(productRes!.body.title).toBe(updatedTitle);
          expect(productRes!.body.price).toBeGreaterThan(0);
          expect(productRes!.body.category.length).toBeGreaterThan(0);
        },
      );
    },
  );

  Scenario(
    'Eliminar un producto existente mediante DELETE y validar metadatos de borrado lógico',
    ({ Given, When, Then }) => {
      Given(
        'que dispongo de un cliente HTTP para la API de DummyJSON',
        () => {
          expect(apiClient).toBeDefined();
        },
      );

      When('elimino el producto con ID 1 mediante DELETE "/products/1"', async () => {
        deletedRes = await apiClient.send<DummyDeletedProductResponse>(
          'DELETE',
          '/products/1',
          {
            attachTitle: 'DELETE /products/1 (Eliminación lógica simulada)',
          },
        );
      });

      Then(
        'la respuesta HTTP debe ser 200 con isDeleted en true y fecha deletedOn en formato ISO-8601',
        () => {
          expect(deletedRes).toBeDefined();
          expect(deletedRes!.status).toBe(200);
          expect(deletedRes!.body.id).toBe(1);
          expect(deletedRes!.body.isDeleted).toBe(true);
          expect(deletedRes!.body.deletedOn).toMatch(
            /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
          );
        },
      );
    },
  );

  Scenario(
    'Validar manejo de producto inexistente y búsqueda sin coincidencias',
    ({ Given, When, Then }) => {
      Given(
        'que dispongo de un cliente HTTP para la API de DummyJSON',
        () => {
          expect(apiClient).toBeDefined();
        },
      );

      When(
        'consulto el producto inexistente con ID 999999 en GET "/products/999999"',
        async () => {
          errorRes = await apiClient.send<DummyErrorResponse>(
            'GET',
            '/products/999999',
            {
              attachTitle: 'GET /products/999999 (Negativo 404 Not Found)',
            },
          );
        },
      );

      Then(
        'el servicio debe responder HTTP 404 con el mensaje "Product with id \'999999\' not found"',
        () => {
          expect(errorRes).toBeDefined();
          expect(errorRes!.status).toBe(404);
          expect(errorRes!.body.message).toBe("Product with id '999999' not found");
        },
      );

      When(
        'busco productos con el término inexistente "zzz_producto_inexistente_999" en GET "/products/search"',
        async () => {
          listRes = await apiClient.send<DummyProductsListResponse>(
            'GET',
            '/products/search',
            {
              params: { q: 'zzz_producto_inexistente_999' },
              attachTitle: 'GET /products/search?q=zzz_producto_inexistente_999 (Estado vacío)',
            },
          );
        },
      );

      Then(
        'la respuesta debe ser HTTP 200 con lista de productos vacía y total igual a 0',
        () => {
          expect(listRes).toBeDefined();
          expect(listRes!.status).toBe(200);
          expect(listRes!.body.products).toEqual([]);
          expect(listRes!.body.total).toBe(0);
        },
      );
    },
  );
});

