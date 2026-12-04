# Challenge QA — SportClub Tecnología (4. Pruebas de Performance — QuickPizza)

**Target evaluado:** Entorno público de práctica [QuickPizza](https://quickpizza.grafana.com) (`https://quickpizza.grafana.com`, v0.15.25)  
**Herramienta seleccionada:** **Grafana k6 (`v2.4.0`)** orquestado desde escenarios BDD Gherkin (`.feature`) con **Vitest + `@amiceli/vitest-cucumber` + Allure (`--single-file`)** y **Dashboard HTML interactivo estilo Grafana**.  
**Por qué se eligió Grafana k6:** Permite definir carga como código versionable en Git (JavaScript), consume muy pocos recursos (binario Go sin JVM), soporta *thresholds* nativos que devuelven exit code determinístico para Quality Gates en Jenkins CI/CD, desglosa métricas `Trend`/`Rate` por grupo de endpoints y genera reportes HTML nativos (`K6_WEB_DASHBOARD_EXPORT`) además de integrarse con QuickPizza (creado por la propia Grafana).  
**Política de respeto al entorno compartido:** Carga estrictamente **moderada y de corta duración** (máximo 5 VUs, 35 segundos y `sleep(1)` de *think-time* entre iteraciones), sin estrés destructivo ni pruebas sobre ningún servicio productivo de SportClub.

---

## 1. Diseño, Escenarios y Justificación (Consignas del Challenge)

### 1.1. Escenarios y Endpoints Seleccionados
Cada iteración de Usuario Virtual recorre el flujo completo de un usuario real en QuickPizza, organizado en 3 grupos instrumentados con métricas `Trend` independientes (`k6/quickpizza-flow.k6.js`):

| Grupo k6 | Método y Endpoint | Rol en el Flujo de Usuario | Validación Funcional (`check`) |
| :--- | :--- | :--- | :--- |
| `01_Landing_And_Config` | `GET /` y `GET /api/config` | Carga inicial de la app web y lectura de configuración de observabilidad | `HTTP 200`, `Content-Type: text/html` y presencia de `faro_app_name` en JSON |
| `02_Quotes_Catalog` | `GET /api/quotes` | Lectura de catálogo estático/cacheable de frases | `HTTP 200` y arreglo `quotes[]` no vacío |
| `03_Pizza_Recommendation` | `POST /api/pizza` *(Header `Authorization: Token abcdef0123456789`)* | Operación core transaccional/de cómputo con rotación de 3 perfiles de restricciones (calorías, vegetariano, ingredientes excluidos) | `HTTP 200`, receta `pizza.name` válida y cantidad de ingredientes `>= minNumberOfToppings` |

* **Por qué se seleccionaron estos endpoints:** Combinan tráfico de lectura liviano (`GET /`, `/api/config`, `/api/quotes`) con el endpoint dinámico con lógica de negocio (`POST /api/pizza`), permitiendo aislar el RTT base de red respecto del tiempo real de procesamiento bajo concurrencia.

### 1.2. Tipos de Prueba, Modelo de Carga, VUs y Duración

Se definieron **2 perfiles controlados** ejecutables individualmente por tag desde [quickpizza-performance.feature](./features/performance/quickpizza-performance.feature):

| Perfil / Tag `.feature` | Tipo de Prueba | Modelo de Carga (`executor`) | VUs / Concurrencia | Duración | Think-Time | Propósito |
| :--- | :--- | :--- | :--- | :---: | :---: | :--- |
| **`@smoke`** | **Smoke / Baseline** | `constant-vus` | `1 VU` constante | **10 s** | `1 s` | Validar conectividad, contratos de los 4 endpoints y establecer latencia base sin contención |
| **`@load`** | **Carga Moderada** | `ramping-vus` (`0→3` en 10s, `5` en 20s, `5→0` en 5s) | Pico máximo **`5 VUs`** | **35 s** | `1 s` | Observar estabilidad de percentiles (`p50/p90/p95/p99`), throughput y errores bajo concurrencia controlada |

### 1.3. Métricas Relevantes y Criterios de Aceptación (SLOs / Thresholds)

| Métrica k6 | Por qué es relevante | SLO `@smoke` | SLO `@load` |
| :--- | :--- | :---: | :---: |
| `http_req_failed` | Mide confiabilidad HTTP (`4xx`/`5xx`/timeouts) | `< 1%` (`rate < 0.01`) | `< 1%` (`rate < 0.01`) |
| `checks` | Valida integridad funcional del JSON bajo carga (no solo `HTTP 200`) | `100%` (`rate == 1.0`) | `>= 99%` (`rate >= 0.99`) |
| `http_req_duration` (`p50`, `p90`, `p95`, `p99`) | Evita promedios engañosos midiendo la cola real de experiencia de usuario | `p95 < 2000 ms`, `p99 < 3500 ms` | `p95 < 2500 ms`, `p99 < 4000 ms` |
| `qp_landing_config_ms` / `qp_quotes_ms` | Aísla endpoints de lectura frente a la operación de negocio | `p95 < 2000 ms` | `p95 < 2000 ms` |
| `qp_pizza_recommend_ms` | Mide el rendimiento específico del motor `POST /api/pizza` | `p95 < 2000 ms` | `p95 < 2500 ms` |
| `qp_e2e_flow_success_rate` | Certifica el éxito integral de la iteración punta a punta | `100%` (`rate == 1.0`) | `>= 99%` (`rate >= 0.99`) |
| `http_reqs` (`count` / `rate`) | Cuantifica volumen procesado y throughput sostenido (`req/s`) | Informativo (baseline) | Escalado proporcional sin degradación |

---

## 2. Resultados Obtenidos (Ejecución Real con Grafana k6 v2.4.0)

### 2.1. Resumen Comparativo Global

| Métrica | `@smoke` (1 VU · 10 s) | `@load` (0→3→5→0 VUs · 35 s) | Variación / Lectura | Estado SLO |
| :--- | :---: | :---: | :--- | :---: |
| **Requests Totales (`http_reqs`)** | `24` | `224` | `9.3×` volumen total | OK |
| **Throughput (`req/s`)** | `2.26 req/s` | `6.24 req/s` | `2.76×` tasa de procesamiento | OK |
| **Iteraciones / Pizzas Generadas** | `6` / `6` | `56` / `56` | `100%` de flujos completos | OK |
| **Checks Aprobados (`checks`)** | `48 / 48 (100%)` | `448 / 448 (100%)` | `0` fallos funcionales | **PASS** |
| **Tasa de Error HTTP (`http_req_failed`)** | `0.00%` | `0.00%` | `0` errores HTTP/red | **PASS** |
| **Latencia Promedio (`avg`)** | `178.7 ms` | `188.0 ms` | `+9.3 ms (+5.2%)` | **PASS** |
| **Latencia Mediana (`p50`)** | `164.0 ms` | `164.1 ms` | `+0.1 ms` (estable) | **PASS** |
| **Latencia `p90`** | `220.6 ms` | `245.3 ms` | `+24.7 ms` | **PASS** |
| **Latencia `p95`** | **`225.4 ms`** | **`269.1 ms`** | `+43.7 ms` (muy debajo del SLO `2500 ms`) | **PASS** |
| **Latencia `p99`** | **`280.7 ms`** | **`396.0 ms`** | `+115.3 ms` (muy debajo del SLO `4000 ms`) | **PASS** |
| **Latencia Máxima (`max`)** | `297.1 ms` | `883.2 ms` | Pico aislado `< 1 s` | OK |

### 2.2. Desglose de Latencia por Grupo / Endpoint

| Grupo / Endpoint | `@smoke` Avg / p95 | `@load` Avg / p95 | Comportamiento Observado |
| :--- | :---: | :---: | :--- |
| `01_Landing_And_Config` (`GET /` + `/api/config`) | `164.0 ms` / `164.7 ms` | `164.2 ms` / `166.0 ms` | Prácticamente invariante bajo carga (`+1.3 ms` en `p95`); latencia dominada por el RTT de red. |
| `02_Quotes_Catalog` (`GET /api/quotes`) | `164.3 ms` / `165.9 ms` | `164.3 ms` / `166.1 ms` | Estabilidad total (`+0.2 ms` en `p95`), respuesta liviana y altamente cacheable. |
| `03_Pizza_Recommendation` (`POST /api/pizza`) | `222.7 ms` / `279.3 ms` *(p99: `293.5 ms`)* | `259.3 ms` / `387.2 ms` *(p99: `759.9 ms`)* | Único endpoint con crecimiento de cola bajo concurrencia (`+107.9 ms` en `p95`), reflejando trabajo de servidor/generación dinámica de receta. |

---

## 3. Análisis de Métricas y Conclusiones

1. **Estabilidad integral bajo carga moderada (Veredicto: ACEPTABLE / PASS):** Al escalar de `1 VU` (`2.26 req/s`) a una rampa controlada con pico de `5 VUs` (`6.24 req/s`), QuickPizza procesó **224 requests** y **56 recomendaciones de pizza** con **`0.00%` de errores** y **`100%` de checks funcionales (`448/448`)**, superando todos los thresholds definidos con amplio margen (`p95 = 269.1 ms` vs SLO `2500 ms`; `p99 = 396.0 ms` vs SLO `4000 ms`).
2. **Separación entre latencia de red y costo de cómputo:** Los endpoints de lectura (`GET /`, `/api/config`, `/api/quotes`) mantuvieron una mediana y `p95` plana de ~`164–166 ms` tanto en Smoke como en Load, lo que confirma que ese piso corresponde al tiempo de ida y vuelta geográfico (RTT). En contraste, `POST /api/pizza` muestra un delta adicional de `~60–95 ms` en promedio y una cola `p99` de `759.9 ms` en carga moderada, señalándolo como el **principal candidato a monitorear** si se proyectara mayor concurrencia en un entorno dedicado (staging/pre-producción).
3. **Orquestación desde `.feature` + Trazabilidad Automática:** Ejecutar Grafana k6 desde [quickpizza-performance.feature](./features/performance/quickpizza-performance.feature) permite filtrar escenarios por tag (`@smoke` o `@load`), automatizar la validación de SLOs en CI/CD y conservar trazabilidad completa en reportes offline.

---

## 4. Artefactos y Evidencias Entregadas

| Artefacto | Ruta | Descripción |
| :--- | :--- | :--- |
| Script Grafana k6 | `performance-testing/k6/quickpizza-flow.k6.js` | Script multipropósito (`smoke` / `load`) con 3 grupos, métricas `Trend`/`Rate`/`Counter` y thresholds |
| Feature BDD por tags | `performance-testing/features/performance/quickpizza-performance.feature` | Escenarios declarativos `@smoke` y `@load` ejecutados desde Vitest |
| Dashboard HTML estilo Grafana | `performance-testing/dashboard/grafana-k6-dashboard.html` | Dashboard comparativo interactivo Dark Mode 100 % autocontenido offline (`file://`) |
| Reportes Nativos Grafana k6 | `performance-testing/dashboard/k6-native-smoke.html` y `k6-native-load.html` | Reportes HTML oficiales generados por `K6_WEB_DASHBOARD_EXPORT` |
| Modelo JSON para Grafana | `performance-testing/grafana/k6-grafana-dashboard.json` | Definición estructurada de paneles y métricas |
| Summaries JSON de k6 | `performance-testing/results/summary-smoke.json` y `summary-load.json` | Salida cruda oficial de `--summary-export` |
| Reporte Allure (`--single-file`) | `performance-testing/allure-report/index.html` | Reporte offline (`11/11 passed`) con adjuntos JSON y salida de consola de k6 |

### Comandos de Re-Ejecución (Aislados en `challengeGuard`)

```bash
# Ejecutar solo Smoke (@smoke)
challengeGuard run-cmd performance-testing --policy OBSERVE --allow-net-observe \
  --cmd "ESBUILD_BINARY_PATH=/cache/esbuild K6_BIN=/cache/k6/k6 VITEST_INCLUDE_TAGS='@smoke' node ./node_modules/vitest/vitest.mjs run"

# Ejecutar solo Carga Moderada (@load)
challengeGuard run-cmd performance-testing --policy OBSERVE --allow-net-observe \
  --cmd "ESBUILD_BINARY_PATH=/cache/esbuild K6_BIN=/cache/k6/k6 VITEST_INCLUDE_TAGS='@load' node ./node_modules/vitest/vitest.mjs run"

# Ejecutar ambos escenarios + compilar Allure (--single-file)
challengeGuard run-cmd performance-testing --policy OBSERVE --allow-net-observe \
  --cmd "ESBUILD_BINARY_PATH=/cache/esbuild K6_BIN=/cache/k6/k6 node ./node_modules/vitest/vitest.mjs run && bash ./node_modules/allure-commandline/dist/bin/allure generate allure-results --clean --single-file -o allure-report"
```

