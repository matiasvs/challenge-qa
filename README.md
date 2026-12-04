# challenge-qa

Repositorio de automatización QA para el **Challenge QA Semi Senior — SportClub Tecnología**.

Integra pruebas **Unit**, **Integration**, **E2E Mobile**, **E2E Web BDD**, **API REST Funcional** (Vitest BDD + colección Bruno) y **Performance** (Grafana k6), con tipado estricto en **TypeScript**, reportes **Allure (`--single-file`)** y **Dashboard HTML estilo Grafana**.

---

## Estructura del Repositorio

```text
challenge-qa/
├── mobile-testing/        # 1.2 Unit (17) + 1.3 Integration (4) en TypeScript + Vitest
├── maestro/               # 1.4 E2E Mobile Android (com.muvinai.carnet2) + iOS (com.muvinai.carnet) en Maestro
├── config.yaml            # Configuración de orden de ejecución de flujos Maestro
├── web-testing/           # 2.2 Unit (18) + 2.3 Integration (3) + 2.4 E2E Playwright/Cucumber (8 escenarios)
├── api-testing/           # 3. API REST DummyJSON (12 escenarios / 51 pasos BDD) + Colección Bruno (19 .bru)
└── performance-testing/   # 4. Performance QuickPizza con Grafana k6 (@smoke + @load) + Dashboard Grafana
```

---

## Resumen de Cobertura Automatizada

| Módulo | Nivel | Stack | Resultado |
| :--- | :--- | :--- | :--- |
| **1. Mobile SportClub** | Unit (17) + Integration (4) + E2E Android (1) + E2E iOS (1) | TypeScript + Vitest + Maestro `v2.11.0` | **21/21 Vitest PASS · 1/1 Android PASS · iOS Ready (macOS/Xcode)** |
| **2. Web SportClub** | Unit (18) + Integration (3) + E2E BDD (8 escenarios / 38 pasos) | TypeScript + Vitest + Playwright + Cucumber `.feature` | **21/21 Vitest PASS · 8/8 E2E PASS** |
| **3. API REST DummyJSON** | Funcional BDD (`@auth-users`, `@products`) + Colección interactiva | TypeScript + Vitest (`@amiceli/vitest-cucumber`) + `APIRequestContext` + Bruno (`19 .bru`) | **12/12 Escenarios · 51/51 Pasos PASS** |
| **4. Performance QuickPizza** | Smoke (`1 VU · 10 s`) + Load (`0→3→5→0 VUs · 35 s`) | Grafana k6 `v2.4.0` + Vitest BDD + Dashboard HTML | **0,00 % errores · p95 269,1 ms (`@load`)** |

---

## Requisitos Previos

* **Node.js** `>= 22.0.0` y **npm**
* **Playwright Chromium** (para E2E Web: `npx playwright install chromium`)
* **Maestro CLI** (para E2E Mobile Android en emulador/dispositivo y E2E iOS en **macOS + Xcode iOS Simulator / dispositivo iOS**)
* **Grafana k6** (para ejecutar los perfiles `@smoke` y `@load` de Performance)
* **Bruno Desktop / Bruno CLI** (opcional, para abrir `api-testing/bruno-collection/`)

---

## Cómo Ejecutar Cada Suite

### 1. Mobile (`mobile-testing/` + `maestro/`)

```bash
# 1.2 Unit (17) + 1.3 Integration (4)
cd mobile-testing
npm install
npm run typecheck
npm run test:vitest
```

```bash
# 1.4 E2E Mobile — Android (com.muvinai.carnet2, emulador/dispositivo Android activo)
maestro test --include-tags android .
# o directo al flujo:
maestro test maestro/e2e_no_socios_sedes_qr.yaml

# 1.4 E2E Mobile — iOS (com.muvinai.carnet, App Store id1583613615 — requiere macOS + Xcode Simulator o dispositivo iOS)
maestro test --include-tags ios .
# o directo al flujo:
maestro test maestro/e2e_no_socios_sedes_qr_ios.yaml
```

### 2. Web (`web-testing/`)

```bash
cd web-testing
npm install
npm run typecheck

# 2.2 Unit (18) + 2.3 Integration (3)
npm run test:vitest

# 2.4 E2E Web en Playwright + Cucumber BDD (solo navegación pública, sin contrataciones ni pagos)
npx playwright install chromium
npm run test:e2e
npm run allure:generate
```

Comandos focalizados por funcionalidad:
* `npm run test:e2e:planes`
* `npm run test:e2e:sedes`
* `npm run test:e2e:comercios`
* `npm run test:e2e:navegacion`

### 3. API REST Funcional — DummyJSON (`api-testing/`)

```bash
cd api-testing
npm install
npm run typecheck

npm run test:api:auth       # Solo @auth-users (Bloque A)
npm run test:api:products   # Solo @products (Bloque B)
npm run test:api            # Suite completa (12 escenarios / 51 pasos)
npm run allure:generate
```

* **Colección Bruno:** abrir `api-testing/bruno-collection/` en Bruno Desktop y seleccionar el entorno `DummyJSON`.

### 4. Performance — QuickPizza (`performance-testing/`)

```bash
cd performance-testing
npm install
npm run typecheck

npm run test:perf:smoke     # Perfil @smoke (1 VU · 10 s)
npm run test:perf:load      # Perfil @load (rampa 0→3→5→0 VUs · 35 s)
npm run test:perf           # Suite completa + validación de umbrales (SLA)
npm run perf:dashboard      # Regenera dashboard HTML estilo Grafana
npm run allure:generate
```

---

## Informes Técnicos Incluidos

* [Informe Mobile (`mobile-testing/INFORME_TESTING_MOBILE_SPORTCLUB.md`)](./mobile-testing/INFORME_TESTING_MOBILE_SPORTCLUB.md)
* [Informe Web (`web-testing/INFORME_TESTING_WEB_SPORTCLUB.md`)](./web-testing/INFORME_TESTING_WEB_SPORTCLUB.md)
* [Informe API REST (`api-testing/INFORME_TESTING_API_DUMMYJSON.md`)](./api-testing/INFORME_TESTING_API_DUMMYJSON.md)
* [Informe Performance (`performance-testing/INFORME_TESTING_PERFORMANCE_QUICKPIZZA.md`)](./performance-testing/INFORME_TESTING_PERFORMANCE_QUICKPIZZA.md)

