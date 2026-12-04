# challenge-qa

Repositorio unificado de automatización QA para el **Challenge QA Semi Senior — SportClub Tecnología**.

Incluye un **único `package.json` y un único `node_modules/` en la raíz** para ejecutar todas las suites (**Mobile**, **Web**, **API REST** y **Performance**) con un solo `npm install` y sin cambiar de carpeta.

---

## Inicio Rápido

### Requisitos previos
* **Node.js** `>= 22.0.0` y **npm**
* **Playwright Chromium** (solo para E2E Web)
* **Maestro CLI** (solo para E2E Mobile Android o iOS en macOS + Xcode)
* **Grafana k6** (solo para Performance QuickPizza)
* **Bruno Desktop / CLI** *(opcional, para abrir `api-testing/bruno-collection/`)*

### Instalación única (raíz del repositorio)

```bash
npm install
npx playwright install chromium
```

### Comandos principales (desde la raíz, sin `cd`)

```bash
npm run typecheck             # Verifica TypeScript estricto en las 4 suites
npm run test:unit             # Unit + Integration (Mobile 21 + Web 21 = 42 tests Vitest)
npm run test:web              # E2E Web Playwright + Cucumber (8 escenarios / 38 pasos)
npm run test:api              # API REST DummyJSON BDD (12 escenarios / 51 pasos)
npm run test:perf             # Performance QuickPizza k6 (@smoke + @load + Dashboard)
npm run test:mobile:android   # E2E Mobile Android (Maestro — com.muvinai.carnet2)
npm run test:mobile:ios       # E2E Mobile iOS (Maestro — com.muvinai.carnet, requiere macOS + Xcode)
npm run test:ci               # Pipeline rápido CI: typecheck + test:unit + test:api
```

---

## Estructura del Repositorio

```text
challenge-qa/
├── package.json             # Dependencias y scripts unificados (único node_modules/)
├── package-lock.json        # Lockfile único reproducible
├── scripts/run.mjs          # Runner multiplataforma (Linux / macOS / Windows)
├── config.yaml              # Configuración de tags Maestro (android / ios)
├── maestro/                 # 1.4 E2E Mobile Android (com.muvinai.carnet2) + iOS (com.muvinai.carnet)
├── mobile-testing/          # 1.2 Unit (17) + 1.3 Integration (4) en TypeScript + Vitest
├── web-testing/             # 2.2 Unit (18) + 2.3 Integration (3) + 2.4 E2E Playwright/Cucumber (5 .feature)
├── api-testing/             # 3. API REST DummyJSON BDD (2 .feature) + Colección Bruno (19 .bru)
└── performance-testing/     # 4. Performance QuickPizza k6 (.feature) + Dashboard Grafana HTML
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

## Comandos Opcionales (Filtros y Reportes Allure)

| Comando | Qué ejecuta |
| :--- | :--- |
| `npm run test:mobile:unit` / `npm run test:web:unit` | Ejecuta solo Unit + Integration de Mobile o de Web |
| `npm run test:web:smoke` | Solo escenarios `@smoke` de la landing pública de SportClub |
| `npm run test:web:planes` / `:sedes` / `:comercios` / `:navegacion` | Ejecuta por módulo funcional `.feature` individual |
| `npm run test:api:auth` / `npm run test:api:products` | Ejecuta solo `@auth-users` (Bloque A) o `@products` (Bloque B) |
| `npm run test:perf:smoke` / `npm run test:perf:load` | Ejecuta solo el perfil k6 `@smoke` o `@load` |
| `npm run perf:dashboard` | Regenera el Dashboard HTML estilo Grafana desde los summaries JSON |
| `npm run allure:web` / `allure:api` / `allure:perf` | Compila los reportes **Allure (`--single-file`)** de cada suite |

* **Colección Bruno:** abrir `api-testing/bruno-collection/` en Bruno Desktop y seleccionar el entorno `DummyJSON`.

---

## Informes Técnicos Incluidos

* [Informe Mobile (`mobile-testing/INFORME_TESTING_MOBILE_SPORTCLUB.md`)](./mobile-testing/INFORME_TESTING_MOBILE_SPORTCLUB.md)
* [Informe Web (`web-testing/INFORME_TESTING_WEB_SPORTCLUB.md`)](./web-testing/INFORME_TESTING_WEB_SPORTCLUB.md)
* [Informe API REST (`api-testing/INFORME_TESTING_API_DUMMYJSON.md`)](./api-testing/INFORME_TESTING_API_DUMMYJSON.md)
* [Informe Performance (`performance-testing/INFORME_TESTING_PERFORMANCE_QUICKPIZZA.md`)](./performance-testing/INFORME_TESTING_PERFORMANCE_QUICKPIZZA.md)
