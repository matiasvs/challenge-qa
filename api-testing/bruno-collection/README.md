# Colección Bruno — DummyJSON API (Challenge QA SportClub)

Colección oficial lista para abrir en **Bruno Desktop** (*Open Collection* → seleccionar esta carpeta `api-testing/bruno-collection`) o ejecutar por CLI con `@usebruno/cli`.

## Entorno
Seleccionar el entorno **`DummyJSON`** (`environments/DummyJSON.bru`), preconfigurado contra `https://dummyjson.com`.

## Estructura (19 requests con encadenamiento de variables y `tests`)
* **`01-Auth-Users/` (8 requests — Bloque A):**
  1. `01-get-seed-user.bru` → extrae `username`, `password`, `seedUserId`, `seedEmail`.
  2. `02-post-auth-login.bru` → guarda `accessToken` y `refreshToken` y verifica ausencia de `password`.
  3. `03-get-auth-me.bru` → valida perfil con `Bearer {{accessToken}}`.
  4. `04-post-auth-refresh.bru` → renueva sesión y guarda `refreshedAccessToken`.
  5. `05-get-auth-me-refreshed.bru` → valida acceso con el token renovado.
  6. `06-post-auth-login-invalid-negative.bru` → negativo `HTTP 400`.
  7. `07-get-auth-me-no-token-negative.bru` → negativo `HTTP 401` (limpiando headers de sesión).
  8. `08-post-auth-refresh-invalid-negative.bru` → negativo `HTTP 403`.
* **`02-Products/` (11 requests — Bloque B):**
  1. `01-get-products-list.bru` → guarda `firstProductId` y `firstProductTitle`.
  2. `02-get-product-by-id.bru` → valida consistencia del detalle.
  3. `03-get-products-search.bru` → búsqueda `q=phone`.
  4. `04-get-products-by-category.bru` → filtro categoría `smartphones`.
  5. `05-get-products-paginated-sorted.bru` → `limit=10`, `skip=5`, `sortBy=price`, `order=asc`.
  6. `06-post-products-add.bru` → alta `HTTP 201` y guarda `createdProductId`.
  7. `07-get-created-product-non-persistence.bru` → valida `HTTP 404` (comportamiento simulado sin persistencia).
  8. `08-put-product-update.bru` → modificación `PUT /products/1`.
  9. `09-delete-product.bru` → borrado lógico `DELETE /products/1`.
  10. `10-get-product-not-found-negative.bru` → negativo `HTTP 404` (`999999`).
  11. `11-get-products-search-empty-negative.bru` → negativo `total: 0`.

> **Nota sobre cookies en Bruno Desktop:** Al ejecutar `02-post-auth-login.bru`, DummyJSON envía cookies `Set-Cookie`. Si corrés toda la colección seguida en Bruno Desktop y tenés el *Cookie Jar* global activo, desactivá el envío automático de cookies en *Settings → Cookies* (o borrá la cookie de `dummyjson.com`) antes de `07-get-auth-me-no-token-negative.bru` para garantizar el escenario 100 % no autenticado (`401`).

