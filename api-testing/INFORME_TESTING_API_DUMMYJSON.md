# Challenge QA — SportClub Tecnología (3. Testing Funcional de APIs — DummyJSON)

**Target evaluado:** API REST pública [DummyJSON](https://dummyjson.com) (`https://dummyjson.com/docs`, `/docs/auth`, `/docs/products`)  
**Herramienta y arquitectura seleccionada:** **Vitest (`vitest`) + `@amiceli/vitest-cucumber` (archivos `.feature` en Gherkin agrupados por tag funcional) + Playwright `APIRequestContext` + Reporte Allure (`--single-file`)** ejecutados en entorno aislado (`challengeGuard`).

---

## 1. Justificación de la Herramienta y Agrupación por Tags

* **Por qué Vitest + Gherkin (`.feature`) + Playwright `APIRequestContext`:**
  1. Unifica el stack del repositorio en **TypeScript estricto** (cero `any`), permitiendo mantener pruebas unitarias, de integración y de API bajo el mismo runner de alta velocidad (**Vitest**, ejecución completa en ~`6-8 s`).
  2. Los archivos `.feature` en español expresan las reglas de negocio y el encadenamiento de requests (`login -> /auth/me -> /auth/refresh -> /auth/me` y `POST /products/add -> GET /products/{id}`) de manera legible para QA, Dev y Negocio.
  3. **Agrupación limpia en los 2 tags solicitados por el Challenge:**
     * **`@auth-users`** → `api-testing/features/auth/auth-users.feature` (*Bloque A — Auth / Users*, 5 escenarios).
     * **`@products`** → `api-testing/features/products/products.feature` (*Bloque B — Products*, 7 escenarios).
  4. **Playwright `APIRequestContext`** ejecuta llamadas HTTP reales sin mocks, permite aislar contextos sin cookies residuales (fundamental para probar `GET /auth/me` no autenticado tras un login que devuelve `Set-Cookie`), mide tiempos de respuesta contra SLA (`< 5000 ms`) y adjunta automáticamente cada comando `cURL` (con credenciales enmascaradas) y JSON real en **Allure (`--single-file`)**.

### Estructura de Entregables en `api-testing/`

| Ruta | Propósito |
| :--- | :--- |
| `api-testing/features/auth/auth-users.feature` | Escenarios Gherkin del **Bloque A — Auth / Users** etiquetados con **`@auth-users`**. |
| `api-testing/features/products/products.feature` | Escenarios Gherkin del **Bloque B — Products** etiquetados con **`@products`**. |
| `api-testing/tests/auth/auth-users.feature.test.ts` | Implementación Vitest + `@amiceli/vitest-cucumber` para `@auth-users`. |
| `api-testing/tests/products/products.feature.test.ts` | Implementación Vitest + `@amiceli/vitest-cucumber` para `@products`. |
| `api-testing/tests/setup/vitest-cucumber.setup.ts` | Configuración de idioma `es` y filtrado dinámico por tags (`VITEST_INCLUDE_TAGS`). |
| `api-testing/src/api-client.ts` | Cliente HTTP tipado sobre Playwright `APIRequestContext` con medición SLA, cURL y adjuntos Allure. |
| `api-testing/allure-report/index.html` | Reporte **Allure (`--single-file`)** 100 % offline con todos los requests/responses JSON adjuntos. |
| `api-testing/reports/vitest-report.json` | Reporte estructurado JSON generado por Vitest. |
| `api-testing/bruno-collection/` | Colección **Bruno** lista para abrir/ejecutar (19 archivos `.bru` en `01-Auth-Users/` y `02-Products/`, entorno `DummyJSON.bru`, encadenamiento de tokens/IDs y `tests`). |

---

## 2. Bloque A — Auth / Users (`@auth-users`)

| # | Escenario | Método y Endpoint | Headers / Parámetros / Body | Resultado Esperado | Resultado Obtenido | Validaciones Realizadas |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| A1 | Login con credenciales válidas | `GET /users?limit=1` → `POST /auth/login` | `Content-Type: application/json`, body `{"username":"emilys","password":"********","expiresInMins":30}` | `HTTP 200 OK` con `accessToken`, `refreshToken`, datos de identidad y sin campo `password` | `HTTP 200 OK` (`application/json`, `< 5000 ms`), tokens JWT emitidos, sin `password` en el cuerpo | Status `200`, `Content-Type`, SLA `< 5000 ms`, coincidencia `id`/`username`/`email`/`firstName`/`lastName`, longitud de tokens y ausencia de `password` |
| A2 | Consulta de usuario autenticado con Bearer token | `POST /auth/login` → `GET /auth/me` *(contexto limpio sin cookies)* | Header `Authorization: Bearer <accessToken>` | `HTTP 200 OK` retornando el perfil del usuario autenticado correspondiente al token | `HTTP 200 OK`, coincidencia exacta de `id: 1`, `username: "emilys"`, `email`, `firstName` y `lastName` | Status `200`, `Content-Type`, SLA `< 5000 ms`, cruce de identidad entre response de `/auth/login` y `/auth/me` |
| A3 | Renovación de sesión (`refreshToken`) y reutilización del nuevo token | `POST /auth/login` → `POST /auth/refresh` → `GET /auth/me` | Body `{"refreshToken":"<token>","expiresInMins":30}` → Header `Authorization: Bearer <nuevoAccessToken>` | `POST /auth/refresh` retorna `200 OK` con nuevos `accessToken` y `refreshToken`; `GET /auth/me` con el nuevo token retorna `200 OK` | `HTTP 200 OK` en refresh con nuevos JWT válidos; `GET /auth/me` con el nuevo token responde `200 OK` conservando `id: 1` y `username: "emilys"` | Status `200` en ambos endpoints, formato JSON, SLA, emisión de ambos tokens renovados y validez funcional del nuevo token en `/auth/me` |
| A4 | Negativo: login con credenciales inválidas | `POST /auth/login` | Body `{"username":"emilys","password":"********"}` *(clave incorrecta)* | Rechazo del login con mensaje de error y sin emisión de tokens | `HTTP 400 Bad Request` con `{"message":"Invalid credentials"}` | Status `400`, mensaje exacto `"Invalid credentials"`, ausencia de `accessToken` y `refreshToken` |
| A5 | Negativo: `/auth/me` sin token y `/auth/refresh` con token inválido | `GET /auth/me` *(sin header ni cookies)* y `POST /auth/refresh` | Sin `Authorization` en `/auth/me`; body `{"refreshToken":"invalid.refresh.token.qa"}` en `/auth/refresh` | `401 Unauthorized` en `/auth/me` y rechazo de refresh inválido (`403`) | `HTTP 401` (`{"message":"Access Token is required"}`) y `HTTP 403` (`{"message":"Invalid refresh token"}`) | Status `401` y `403`, mensajes semánticos exactos, aislamiento de cookies mediante contexto limpio |

### Análisis Técnico y Hallazgos Observados en Bloque A
1. **Cookies de sesión automáticas en `POST /auth/login`:** DummyJSON no solo devuelve `accessToken` y `refreshToken` en el JSON, sino que además envía cabeceras `Set-Cookie`. Si un cliente HTTP reutiliza el mismo *cookie jar* para probar un caso negativo sin `Authorization`, DummyJSON acepta la cookie y responde `200 OK`. Por ello la suite instancia un `APIRequestContext` limpio para probar `GET /auth/me` (tanto con Bearer explícito como sin autenticación).
2. **Exposición de datos sensibles en `GET /auth/me` (Observación de Seguridad):** Mientras `POST /auth/login` omite correctamente `password`, el endpoint `GET /auth/me` retorna el objeto completo del usuario incluyendo `password` en texto plano, `ssn`, `bank.cardNumber` y `crypto.wallet`. En una API productiva real esto representaría un hallazgo crítico de exposición de PII/credenciales (OWASP API3:2023).
3. **Inconsistencia de códigos HTTP en token malformado (Observación de API):** Durante la exploración previa se observó que enviar un JWT malformado (`Authorization: Bearer invalid.jwt.token`) a `GET /auth/me` devuelve **`HTTP 500 Internal Server Error`** (`{"message":"invalid token"}`) en lugar de `401 Unauthorized`, evidenciando una excepción no mapeada en el middleware JWT del servidor. Asimismo, credenciales inválidas en `/auth/login` devuelven `400` en lugar de `401`.

---

## 3. Bloque B — Products (`@products`)

| # | Escenario | Método y Endpoint | Headers / Parámetros / Body | Resultado Esperado | Resultado Obtenido | Validaciones Realizadas |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| B1 | Consulta de catálogo general y detalle individual por ID | `GET /products` → `GET /products/{id}` | `Accept: application/json` | `HTTP 200 OK` con listado paginado y campos obligatorios; detalle individual coherente con el primer ítem | `HTTP 200 OK` (`total > 0`, `skip: 0`, `limit > 0`) y `GET /products/1` consistente en `id`, `title`, `price` y `category` | Status `200`, `Content-Type`, SLA `< 5000 ms`, estructura raíz (`products[]`, `total`, `skip`, `limit`), campos requeridos (`id`, `title`, `price`, `category`, `stock`, `rating`) y cruce de datos entre listado y detalle |
| B2 | Búsqueda por texto y filtro por categoría | `GET /products/search?q=phone` y `GET /products/category/smartphones` | Query `q=phone`; path `smartphones` | `HTTP 200 OK` con coincidencias relevantes y 100 % de productos pertenecientes a `smartphones` | `HTTP 200 OK` (`total: 23` para `phone`; `total: 16` para `smartphones`, todos con `category === "smartphones"`) | Status `200`, `total > 0`, relevancia textual en búsqueda e invariante de categoría en cada elemento retornado |
| B3 | Paginación y ordenamiento ascendente por precio | `GET /products?limit=10&skip=5&sortBy=price&order=asc` | `limit=10`, `skip=5`, `sortBy=price`, `order=asc` | `HTTP 200 OK`, exactamente 10 productos, `skip: 5`, precios en orden no decreciente | `HTTP 200 OK`, `products.length === 10`, `skip: 5`, `limit: 10`, precios ordenados (`1.99 <= ... <= 3.99`) | Status `200`, exactitud de metadatos de paginación y verificación matemática `prices[i] >= prices[i - 1]` |
| B4 | Alta de producto y análisis de no-persistencia | `POST /products/add` → `GET /products/{nuevoId}` | `Content-Type: application/json`, body dinámico con `title`, `price: 29.99`, `category: "sports-accessories"`, `brand: "SportClub"` | `HTTP 201 Created` con nuevo `id` y eco de campos; consulta posterior evidencia comportamiento simulado | `POST` responde `HTTP 201` (`id: 195`) reflejando todos los campos; `GET /products/195` responde `HTTP 404` | Status `201`, asignación de `id > 0`, integridad del payload devuelto y verificación empírica (`404`) de que DummyJSON no persiste mutaciones |
| B5 | Modificación parcial de producto (`PUT`) | `PUT /products/1` | Body dinámico `{"title":"Producto Actualizado QA <ts>"}` | `HTTP 200 OK` actualizando el título y preservando el resto de la entidad | `HTTP 200 OK`, `id: 1`, `title` actualizado, `price > 0` y `category` preservados | Status `200`, inmutabilidad de `id`, actualización del campo modificado y conservación de campos no enviados |
| B6 | Eliminación de producto (`DELETE`) | `DELETE /products/1` | `Accept: application/json` | `HTTP 200 OK` con indicadores de borrado lógico (`isDeleted: true`, `deletedOn` ISO-8601) | `HTTP 200 OK`, `id: 1`, `isDeleted: true`, `deletedOn` con timestamp ISO UTC válido | Status `200`, `id === 1`, bandera `isDeleted === true` y validación regex ISO-8601 sobre `deletedOn` |
| B7 | Negativos: producto inexistente (`404`) y búsqueda sin resultados | `GET /products/999999` y `GET /products/search?q=zzz_producto_inexistente_999` | Path `999999`; query `q=zzz_producto_inexistente_999` | `HTTP 404` con mensaje descriptivo; `HTTP 200` con array vacío y `total: 0` | `HTTP 404` (`"Product with id '999999' not found"`) y `HTTP 200` (`products: []`, `total: 0`) | Status `404` y `200`, mensaje de error semántico exacto y estructura vacía consistente |

### Análisis Técnico Observado en Bloque B
1. **Mutaciones simuladas sin persistencia (`POST`, `PUT`, `DELETE`):** DummyJSON responde con contratos realistas (`201 Created` con `id: 195`, `200 OK` en `PUT` y `isDeleted: true` + `deletedOn` en `DELETE`), pero al encadenar `GET /products/195` inmediatamente después del `POST /products/add`, devuelve `404 Not Found`. Validar explícitamente este comportamiento demuestra comprensión del entorno de prueba y evita falsos positivos o pruebas frágiles que asuman persistencia real.
2. **Ordenamiento combinado con paginación:** `sortBy=price&order=asc` se aplica correctamente en servidor antes de recortar la ventana `skip=5&limit=10`, garantizando coherencia entre el offset y el ordenamiento ascendente.

---

## 4. Ejecución por Tags y Evidencias Generadas

Comandos soportados (ejecutados de forma aislada dentro de `challengeGuard`):

```bash
# 1. Ejecutar solo Bloque A (@auth-users)
challengeGuard run-cmd api-testing --policy OBSERVE --allow-net-observe \
  --cmd "ESBUILD_BINARY_PATH=/cache/esbuild VITEST_INCLUDE_TAGS='@auth-users' node ./node_modules/vitest/vitest.mjs run"

# 2. Ejecutar solo Bloque B (@products)
challengeGuard run-cmd api-testing --policy OBSERVE --allow-net-observe \
  --cmd "ESBUILD_BINARY_PATH=/cache/esbuild VITEST_INCLUDE_TAGS='@products' node ./node_modules/vitest/vitest.mjs run"

# 3. Ejecutar suite completa (@auth-users + @products) + generar Allure (--single-file)
challengeGuard run-cmd api-testing --policy OBSERVE --allow-net-observe \
  --cmd "ESBUILD_BINARY_PATH=/cache/esbuild node ./node_modules/vitest/vitest.mjs run && bash ./node_modules/allure-commandline/dist/bin/allure generate allure-results --clean --single-file -o allure-report"
```

* **Resultado verificado:** `Test Files 2 passed (2)` · `12 escenarios` · **`51/51 pasos Gherkin en verde`** (`0` fallos).
* **Reporte Allure (`--single-file`, offline por `file://`):** `api-testing/allure-report/index.html` *(51/51 passed, incluye cURL y JSON de cada request/response)*.
* **Reporte JSON Vitest:** `api-testing/reports/vitest-report.json`.

