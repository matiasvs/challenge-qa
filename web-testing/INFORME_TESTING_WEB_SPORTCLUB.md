# Challenge QA — SportClub Tecnología (2. Testing Web)

**Sitio evaluado:** Landing pública productiva de SportClub (`https://sportclub.com.ar` -> `https://www.sportclub.com.ar/`)  
**Stack observado desde el cliente (Caja Negra / DevTools):** Single Page Application (React + Vite) distribuida sobre AWS CloudFront + S3 (`*.sportclub.com.ar`, TLS 1.3), integrada con microservicios en `*.prod.sportclub.com.ar` y AWS Lambda Function URLs (`*.lambda-url.sa-east-1.on.aws`).  
**Restricciones operativas aplicadas:** Navegación estrictamente pública de solo lectura, cero envíos de formularios productivos, cero contrataciones/pagos y concurrencia `workers = 1` sin generar estrés ni carga sobre el sitio.

---

## Estructura de Entregables en `web-testing/`

| Ruta | Propósito |
| :--- | :--- |
| `web-testing/INFORME_TESTING_WEB_SPORTCLUB.md` | Informe técnico integral de las secciones **2.1**, **2.2**, **2.3** y **2.4**. |
| `web-testing/casos_exploratorios_web.csv` | Matriz exportable CSV con los escenarios exploratorios, severidad y defectos (**Punto 2.1**). |
| `web-testing/evidencias/` | 12 capturas reales obtenidas en Desktop (`1920×1080`, `1440×900`) y Mobile (`375×812`). |
| `web-testing/src/planes-web-domain/` | Representación simplificada en TypeScript estricto de `"ELEGÍ TU PLAN"` (`#asociate`) (**Puntos 2.2 y 2.3**). |
| `web-testing/tests/unit/planes-web.unit.test.ts` | Suite de **18 ejecuciones unitarias** con **Vitest** y `vi.fn()` (**Punto 2.2**). |
| `web-testing/tests/integration/planes-web.integration.test.ts` | Suite de **3 pruebas de integración** con **Vitest** y dependencia HTTP representada (**Punto 2.3**). |
| `web-testing/features/` | Suite E2E Web en **Playwright + TypeScript + Cucumber BDD (5 archivos `.feature` agrupados por funcionalidad, 8 escenarios / 38 pasos)** + `BasePage` HUD `12vh` + videos `.webm` Full HD (`1920×1080`) (**Punto 2.4**). |
| `web-testing/allure-report/index.html` | Reporte empresarial **Allure (`--single-file`)** 100% autocontenido offline con pasos Gherkin, adjuntos JSON HTTP y videos `.webm`. |
| `web-testing/reports/cucumber-report.html` | Reporte HTML nativo de Cucumber BDD. |

---

## 2.1 Testing Exploratorio (Landing Pública `sportclub.com.ar`)

### Criterio de Priorización y Selección Basada en Riesgos

1. **Riesgo Crítico de Adquisición Orgánica (SEO), Ruteo y Observabilidad:** En una SPA alojada en CDN (CloudFront/S3), una mala configuración de códigos HTTP en rutas internas o errores no capturados de telemetría afectan directamente el posicionamiento orgánico y dejan a Ingeniería a ciegas ante incidentes en producción.
2. **Riesgo Alto de Conversión Comercial (`#asociate` y `/sedes/`):** La tabla comparativa de planes (`Plus`, `Flex`, `Total`) y el buscador de sedes concentran la decisión de compra. Quiebres visuales en resoluciones estándar de notebooks (`1440×900`) o estados vacíos confusos impactan de lleno en la tasa de conversión.
3. **Riesgo Medio-Alto de Seguridad en Cliente, Formularios B2B y Responsive Mobile:** Cabeceras HTTP ausentes, credenciales/placeholders expuestos en requests cliente, formularios inaccesibles (`/comercios/`) y solapamientos en pantallas móviles (`375×812`).

---

### Escenarios Exploratorios Documentados

#### `EXP-WEB-01` — Navegación, Redirecciones, Códigos HTTP de Rutas SPA y Consola DevTools
* **Flujo o funcionalidad evaluada:** Redirección desde dominio raíz (`https://sportclub.com.ar`), carga directa de rutas públicas (`/`, `/sedes/`, `/sedes/hipico-aleman/`, `/comercios/`) y análisis de tráfico en DevTools (*Network* + *Console*).
* **Escenario de prueba:** Ingresar por el dominio sin `www`, navegar por las secciones principales y recargar directamente cada URL profunda inspeccionando códigos de estado HTTP, cabeceras y consola JavaScript.
* **Prioridad / criticidad:** **Crítica** (Indexación SEO, monitoreo de disponibilidad y observabilidad).
* **Resultado esperado:** Redirección `301 Moved Permanently` hacia `www`, estado `200 OK` en todas las rutas públicas válidas y ausencia de errores `Uncaught` o recursos `404` en consola.
* **Resultado obtenido:** La SPA renderiza visualmente en el navegador, pero las rutas internas devuelven código de error `404` a nivel protocolo HTTP y estallan errores en consola en el 100 % de las páginas.
* **Hallazgos / defectos detectados:**
  1. **🐞 BUG-WEB-01 (Crítico — Infraestructura CloudFront / SEO): Todas las rutas internas devuelven `HTTP 404 Not Found`.** Peticiones `GET https://www.sportclub.com.ar/sedes/`, `/sedes/hipico-aleman/` y `/comercios/` retornan status **`404`** desde CloudFront (sirviendo `/index.html` como *Custom Error Page* sin reescribir el código de respuesta a `200 OK`). Esto provoca que motores de búsqueda (Googlebot) desindexen el directorio de sedes y fichas individuales.
  2. **🐞 BUG-WEB-02 (Medio-Alto — Observabilidad Rota): Excepción no controlada en todas las vistas.** En cada carga se dispara `Uncaught (in promise) Error: Configuration error: VITE_OTEL_URL is missing` en `telemetry-c6ee1c7d.js:6:26144`, dejando inoperante la telemetría OpenTelemetry frontend.
  3. **Recurso faltante e higiene HTML:** `GET /assets/FONDO-planes-2.jpg` devuelve `404` (convive con `FONDO-planes-2-f7f263ca.jpg` hasheado por Vite); la hoja de Google Fonts incluye una comilla simple residual (`...&display=swap%27`); el `<noscript>` de Google Tag Manager (`GTM-MPX7KC2P`) está inyectado por duplicado; y `https://sportclub.com.ar` usa `302` temporal en lugar de `301` permanente.
* **Evidencia:** `evidencias/01_home_hero_desktop_1920.png`.

---

#### `EXP-WEB-02` — Comparador Comercial `"ELEGÍ TU PLAN"` (`#asociate`) y Quiebre Responsive en Notebooks (`1440×900`)
* **Flujo o funcionalidad evaluada:** Sección `#asociate` — Alternancia `Mensual` / `Anual`, actualización dinámica de precios, enlaces de checkout y grilla responsive (`1920×1080` vs `1440×900`).
* **Escenario de prueba:** Navegar a `"Asociate"`, verificar valores mensuales (`\$ 90.000`, `\$ 57.000`, `\$ 105.000`), alternar a `"Anual"` (`\$ 1.080.000`, `\$ 684.000`, `\$ 1.260.000`) y comparar el layout entre monitores Full HD y notebooks estándar (`1440×900`).
* **Prioridad / criticidad:** **Alta** (Embudo directo de venta ecommerce).
* **Resultado esperado:** Las 3 tarjetas (`PLAN PLUS`, `PLAN FLEX`, `PLAN TOTAL`) permanecen visibles en una fila comparativa de 3 columnas en escritorio/notebook, con estados accesibles y enlaces específicos por plan.
* **Resultado obtenido:** La lógica de cambio de precios y aparición del link `"¿Querés pagar tu plan en 6 cuotas fijas? Ingresá acá"` (en Plus y Total anuales hacia `pagar.sportclub.com.ar`) funciona, pero el layout colapsa prematuramente en `1440px`.
* **Hallazgos / defectos detectados:**
  1. **🐞 BUG-WEB-03 (Alto — UI Responsive / Conversión): En `1440×900` (pantalla completa de notebook) o ventanas `< ~1500px`, `PLAN TOTAL` cae desplazado a una segunda fila.** En monitores Full HD `1920×1080` las 3 tarjetas caben en una sola fila de 3 columnas, pero en notebooks `1440×900` maximizados (sin reducir manualmente la ventana) `PLAN PLUS` y `PLAN FLEX` quedan arriba en 2 columnas y `PLAN TOTAL` (el plan de mayor valor comercial) cae abajo fuera del primer viewport comparativo.
     * **Resumen por resolución de los bugs Web:**
       * *Solo `1440×900` (notebook pantalla completa) o ventana reducida (`< ~1500px`):* `BUG-WEB-03`.
       * *Solo Mobile Web (`375×812`):* `BUG-WEB-07` (botón `CONOCÉ MÁS` tapa el slogan, overflow `+13px`, falta `Tienda SportClub`).
       * *También en Desktop Full HD `1920×1080`:* `BUG-WEB-01` (CloudFront 404), `BUG-WEB-02` (`VITE_OTEL_URL`), `BUG-WEB-04` (`api-key: SECRET_KEY` + CORS/headers), `BUG-WEB-05` (skeleton infinito en `/sedes/`), `BUG-WEB-06` (navbar sticky tapa el 1er input en `/comercios/#form` + falta `<label>`) y `OBS-WEB-08` (404 a `/undefined`).
  2. **Enlaces `"Ver Sedes"` indiferenciados:** El botón `"Ver Sedes"` dentro de `PLAN PLUS`, `PLAN FLEX` y `PLAN TOTAL` apunta exactamente al mismo mapa estático externo de Google My Maps (`mid=1AwE2r7agdp06ZsZDgii7ydtRu0ZUdsU`), sin filtrar las sedes correspondientes al plan consultado ni usar el propio buscador `/sedes/` del sitio.
  3. **Semántica HTML inválida y ancla desplazada:** `id="asociate"` está colocado en un `<img alt="fondo transicion">` previo en lugar del contenedor de la sección; los botones `"Mensual"` / `"Anual"` no exponen `aria-pressed`; y en toda la página se anidan etiquetas `<button>` dentro de `<a>` (`<a><button>ASOCIATE</button></a>`), inválido según especificación HTML5 (genera doble foco de teclado `Tab`).
* **Evidencia:** `evidencias/02_home_planes_plus_y_flex_dos_columnas.png`, `evidencias/03_home_bug_responsive_1440px_plan_total_desplazado.png`.

---

#### `EXP-WEB-03` — Directorio de Sedes (`/sedes/`): Filtros, Estado Vacío, Paginación y Seguridad de Requests
* **Flujo o funcionalidad evaluada:** Buscador público `/sedes/` (`Buscar por zona o sede...`, `Provincia`, modal `Categoría`, modal `Actividades`), paginación y análisis de requests hacia el backend de sedes.
* **Escenario de prueba:** Filtrar por Categoría `Total` + texto `"Palermo"`, analizar el request/response JSON, y luego ingresar un término inexistente (`"zzzz_inexistente_999"`).
* **Prioridad / criticidad:** **Alta** (Funcionalidad principal de consulta pública y postura de seguridad de APIs).
* **Resultado esperado:** El listado muestra las sedes filtradas ocultando `"Ver más sedes"` si ya se listaron todas; ante `0` resultados informa claramente que no hubo coincidencias; y las APIs utilizan dominios y cabeceras seguras.
* **Resultado obtenido:** Con `"Palermo"` + `Total` retorna 4 sedes (`paging: { total: 4, limit: 25, offset: 0 }`), pero exhibe defectos de estado vacío, paginación y exposición de infraestructura.
* **Hallazgos / defectos detectados:**
  1. **🐞 BUG-WEB-04 (Medio-Alto — Seguridad de API y Cabeceras HTTP):**
     * El frontend consume directamente una URL cruda de AWS Lambda (`https://vhzfd7sis7qzlcy63dcjgc2cqa0lovrs.lambda-url.sa-east-1.on.aws/v1/sedes`) enviando en texto plano el header placeholder **`api-key: SECRET_KEY`**.
     * El servicio responde con una combinación CORS inválida según estándar Fetch: `Access-Control-Allow-Origin: *` junto con `Access-Control-Allow-Credentials: true`.
     * La landing principal (`www.sportclub.com.ar`) carece de las 4 cabeceras defensivas estándar: `Strict-Transport-Security` (`HSTS`), `Content-Security-Policy` (`CSP`), `X-Frame-Options` y `X-Content-Type-Options`.
  2. **🐞 BUG-WEB-05 (Medio — UX Estado Alternativo / Paginación):**
     * **Sin estado vacío en búsquedas sin resultados:** Al buscar `"zzzz_inexistente_999"` (`total: 0`), **no se muestra ningún texto informativo** (*"No encontramos sedes con esos filtros"*) y queda renderizada de forma permanente una tarjeta *skeleton* gris animada encima del botón `"Limpiar filtros"`, simulando una carga infinita.
     * **Botón `"Ver más sedes"` visible innecesariamente:** Con `total: 4` y `limit: 25` (todas las sedes ya cargadas en pantalla), el botón `"Ver más sedes"` continúa renderizándose.
  3. **Accesibilidad en controles de filtro:** Los botones leen `"Categoría star"` y `"Actividades star"` por tener íconos con `alt="star"` sin `aria-hidden="true"`; el orden del modal (`Flex`, `Plus`, `Elite`, `Total`) invierte la jerarquía comercial (`Elite` antes de `Total`); el cierre `"×"` del modal no es un `<button>` focuseable; y una vez elegida una categoría, el botón exterior sigue diciendo solo `"Categoría"` sin indicar que hay un filtro aplicado.
* **Evidencia:** `evidencias/04_sedes_directorio_inicial.png`, `evidencias/05_sedes_modal_categorias.png`, `evidencias/06_sedes_busqueda_palermo.png`, `evidencias/07_sedes_bug_busqueda_vacia_skeleton_infinito.png`.

---

#### `EXP-WEB-04` — Ficha Individual de Sede (`/sedes/hipico-aleman/`)
* **Flujo o funcionalidad evaluada:** Vista detallada de sede accedida desde `"Ver Sede"`.
* **Escenario de prueba:** Ingresar a `/sedes/hipico-aleman/`, verificar datos de horarios, categoría, servicios, actividades, mapa embebido y sub-navegación interna (`#espacios`, `#servicios`, `#actividades`, `#informacion`).
* **Prioridad / criticidad:** **Media**.
* **Resultado esperado:** Renderizado completo de la sede sin peticiones malformadas ni controles sin etiqueta.
* **Resultado obtenido:** La ficha presenta correctamente categoría `Total`, dirección, horarios, servicios (`Estacionamiento Libre`, `Duchas`), actividades (`Funcional`, `Yoga / Stretching`, `Fitness`, `Musculación`) y el `<iframe>` de Google Maps.
* **Hallazgos / posibles defectos:**
  1. **Request espuria a `/undefined`:** Antes de resolverse `GET .../v1/sedes/hipico-aleman`, el componente renderiza una ruta relativa nula provocando `GET https://www.sportclub.com.ar/sedes/hipico-aleman/undefined` (`301` -> `404`).
  2. **Control sin nombre accesible:** Entre `"Previous Slide"` y `"Next Slide"` del carrusel fotográfico se renderiza un `<button>` vacío sin `aria-label`.
* **Evidencia:** `evidencias/08_sede_detalle_hipico_aleman.png`.

---

#### `EXP-WEB-05` — Formulario Público B2B (`/comercios/`): Validaciones, Tipos de Campo y Superposición con Header
* **Flujo o funcionalidad evaluada:** Página `"Sumá tu comercio"` (`/comercios/`) y formulario de contacto comercial (`#form`), evaluado **sin enviar datos reales**.
* **Escenario de prueba:** Accionar `"QUIERO SER PARTE"` (`#form`) e inspeccionar posicionamiento visual, atributos HTML (`type`, `name`, `required`, `min`) y asociación de etiquetas `<label>`.
* **Prioridad / criticidad:** **Media-Alta** (Captación de comercios adheridos y cumplimiento WCAG).
* **Resultado esperado:** El formulario queda completamente visible debajo del header fijo, con etiquetas asociadas a cada `<input>` y validaciones de tipo apropiadas.
* **Resultado obtenido:** El navegador aplica validación nativa `required` solo en Nombre, prefijo oculto e Email, presentando fallas de layout y accesibilidad.
* **Hallazgos / defectos detectados:**
  1. **🐞 BUG-WEB-06 (Medio — UI / Accesibilidad en Formularios):**
     * **Solapamiento con barra fija:** Al desplazarse a `#form`, el header fijo superior (`position: fixed`) oculta el primer campo (`"Nombre y Apellido"`) y recorta el encabezado `"Completá tu información para que nos pongamos en contacto"` por falta de `scroll-margin-top`.
     * **Cero etiquetas asociadas (`6 issues` en DevTools):** Ninguno de los 6 campos visibles posee `<label for="...">` ni atributo `name=""` (solo IDs efímeros de React `:r0:`..`:r6:`).
     * **Debilidad de validación de tipos:** `"Cantidad de empleados"` está definido como `type="text"` (admite letras o valores negativos en vez de `type="number" min="1"`) y el número de `"Teléfono de contacto"` tiene `required=false` mientras el combo vacío de código de país tiene `required=true`.
* **Evidencia:** `evidencias/09_comercios_hero.png`, `evidencias/10_comercios_bug_formulario_solapado_sin_labels.png`.

---

#### `EXP-WEB-06` — Responsive Mobile (`375×812`), Consistencia de Enlaces y Estado de Error `/404`
* **Flujo o funcionalidad evaluada:** Adaptación a pantallas móviles (`375×812`), paridad del menú de navegación, links de secciones en Home y ruteo ante URLs inexistentes (`/pagina-inexistente-qa-404`).
* **Escenario de prueba:** Emular un dispositivo móvil (`375×812`, touch) en la Home y probar además el ingreso a una URL inexistente.
* **Prioridad / criticidad:** **Media-Alta** (La mayoría del tráfico de campañas en redes sociales proviene de mobile web).
* **Resultado esperado:** Sin superposición de textos con botones, menú equivalente a desktop y pantalla 404 funcional con retorno a Home.
* **Resultado obtenido:** La ruta inexistente redirige limpiamente a `/404` (`"Tu página no fue encontrada"` + botón `"Volver a SportClub"`), pero la vista mobile de la Home presenta defectos visuales y de navegación.
* **Hallazgos / defectos detectados:**
  1. **🐞 BUG-WEB-07 (Medio-Alto — Responsive Mobile y Paridad de Navegación):**
     * En `375×812`, el botón amarillo **`"CONOCÉ MÁS"` se superpone directamente encima del texto `"MÁS SEDES. MÁS CERCA TUYO."`** en el banner principal.
     * El documento presenta un ancho efectivo de `388px` sobre un viewport de `375px` (`+13px` de desborde horizontal).
     * **Omisión en menú mobile:** El enlace **`"Tienda SportClub"`** (`https://tiendasportclub.com.ar/`) disponible en el header Desktop desaparece por completo en la navegación Mobile; además, el botón hamburguesa carece de `aria-label` y los links del menú permanecen expuestos en el árbol de foco aún estando cerrado.
  2. **Enlaces muertos en Home y texto desactualizado:** En `"TODAS LAS ACTIVIDADES QUE BUSCÁS"`, 6 de las 7 tarjetas poseen enlaces `<a>` vacíos que apuntan de vuelta a `https://www.sportclub.com.ar/` (recargando el tope de página); existen 8 encabezados `<h1>` simultáneos en la Home; y el pie de página muestra `"Copyright (c) 2022 SPORTCLUB"` desactualizado.
* **Evidencia:** `evidencias/11_home_mobile_375px_boton_solapado.png`, `evidencias/12_pagina_404_sin_navegacion.png`.

---

### Nota sobre Compatibilidad entre Navegadores (Cross-Browser Analysis)

A partir de los recursos inspeccionados en el cliente (`Vite ES Modules`, formatos `.webp` + `.png`/`.jpg`, fuentes `woff2` y video `H.264 .mp4`), la aplicación es compatible con motores modernos (**Chromium / Chrome / Edge**, **Firefox** y **WebKit / Safari iOS 15+**). Los principales riesgos multi-navegador detectados son:
1. **Safari iOS (`100vh` y barras dinámicas):** El solapamiento ya observado en `375×812` entre `"CONOCÉ MÁS"` y el texto del hero se agrava en Safari Mobile cuando la barra de direcciones está expandida si no se emplea `100svh`/`dvh`.
2. **Bloqueadores estrictos de privacidad (Firefox Enhanced Tracking Protection / Brave):** La carga duplicada de `googletagmanager` / `doubleclick` es bloqueada por defecto; el sitio tolera dicho bloqueo sin romper el renderizado principal, aunque sumado al fallo de `VITE_OTEL_URL` deja cero telemetría del lado cliente.

---

## 2.2 Automatización — Unit Testing

### Documentación de Diseño Unitario

* **Sección seleccionada:** Comparador comercial de membresías **`"ELEGÍ TU PLAN"` (`#asociate`)** en `sportclub.com.ar` (modalidades `Mensual` / `Anual`, cálculo de tope mensual del `Plan Flex` y ruteo de contratación).
* **Comportamiento que se decidió representar:**
  1. Formateo monetario en pesos argentinos con separador de miles con punto (`90000` -> `"90.000"`, `1080000` -> `"1.080.000"`) y rechazo de montos nulos o negativos.
  2. Regla de construcción de URLs de checkout: el CTA primario apunta a `https://checkout.sportclub.com.ar/paso2/<slug>`, mientras que el link secundario de **6 cuotas fijas** (`https://pagar.sportclub.com.ar/paso2/<slug>`) se habilita **únicamente** en ciclo `ANUAL` para `PLAN PLUS` y `PLAN TOTAL` (nunca en planes mensuales ni en `PLAN FLEX` anual).
  3. **Regla de Tope Mensual del `PLAN FLEX` (*Cap Rule* observable en la tarjeta comercial):** acceso libre a sedes `Flex`, cargo adicional por visita a sedes `Plus` (`\$6.000`) y `Total` (`\$8.000`), garantizando que **`tarifa base + usos adicionales <= valor vigente del Plan Total mensual (\$105.000)`** y bonificando automáticamente el excedente.
  4. Ordenamiento comercial de grilla (`Plus -> Flex -> Total`) en `PlanCatalogService` aislando el cliente HTTP con `vi.fn()` de Vitest.
* **Supuestos realizados:**
  * Los montos en ARS operan como enteros sin centavos, tal como los exhibe la landing productiva.
  * El tope mensual del `Plan Flex` toma como techo dinámico la tarifa mensual vigente del `Plan Total`.
  * Una cotización sin `slug` válido no puede renderizarse hacia el checkout.
* **Herramienta / framework utilizado:** **TypeScript + Vitest (`vitest`)** + `vi.fn()`.
* **Casos unitarios implementados (`web-testing/tests/unit/planes-web.unit.test.ts` — 18 ejecuciones):**
  1. `formats positive ARS amount ... with dot thousands` *(5 casos parametrizados con `it.each`)*.
  2. `rejects zero or negative price` *(3 casos parametrizados: `0`, `-1`, `-90000`)*.
  3. `monthly plan never exposes six installments URL`.
  4. `annual Total plan exposes both single payment and six installments domains`.
  5. `annual Flex plan does not expose six installments URL`.
  6. `empty slug throws a validation error`.
  7. `zero extra visits charges only the Flex base fee`.
  8. `moderate extra visits below cap are billed linearly`.
  9. `exact cap boundary does not bonify extra amount` *(valor límite exacto `\$105.000`)*.
  10. `exceeding Plan Total price caps charge and bonifies excess` *(aplicación de tope y cálculo de monto bonificado)*.
  11. `rejects negative visits or inverted cap`.
  12. `orders cards strictly as PLUS -> FLEX -> TOTAL using a mocked backend port` *(con `vi.fn()` del puerto HTTP)*.

---

## 2.3 Automatización — Integration Testing

### Componentes Participantes y Dependencias Simuladas

Sobre la misma sección `"ELEGÍ TU PLAN"`, las pruebas de integración validan la colaboración real sin mocks internos entre:
1. **`PlanShowcasePresenter`** (transformación a `PlanCardViewModel`, etiquetas de ciclo `mes`/`año`, formato monetario y visibilidad de badges/CTAs).
2. **`PlanCatalogService`** (orquestación de planes y cruce de tarifas entre `Plan Flex` y `Plan Total`).
3. **`src/planes-web-domain/rules.ts`** (reglas de negocio puras de ruteo multi-dominio y tope de facturación).

* **Dependencia externa simulada / representada (`StubCheckoutBackendClient`):** Representa en memoria las respuestas JSON del microservicio productivo `https://buenclub-checkout-backend.prod.sportclub.com.ar/plan/<slug>` observadas en DevTools (incluyendo simulación controlada de caídas `HTTP 503`), evitando realizar llamadas repetitivas contra servidores productivos.

### Casos de Integración Implementados (`web-testing/tests/integration/planes-web.integration.test.ts`)

1. **`switching billing cycle from MENSUAL to ANUAL updates prices, periods, and installment links`:** Valida que al cambiar de `MENSUAL` a `ANUAL` el presentador, el servicio y las reglas actualicen los 3 precios (`\$ 90.000` -> `\$ 1.080.000`, `\$ 57.000` -> `\$ 684.000`, `\$ 105.000` -> `\$ 1.260.000`), la unidad temporal (`mes` -> `año`) y habiliten el link secundario a `pagar.sportclub.com.ar` solo en `Plus` y `Total`.
2. **`Flex simulation integrates catalog tariffs with the monthly cap rule`:** Valida que `simulateFlexMonth(5, 4)` consulte ambas cotizaciones vigentes en el catálogo (`Flex = \$57.000` y `Total = \$105.000`) y bonifique exactamente `\$14.000` sobre un consumo bruto de `\$119.000`.
3. **`backend failure on ANUAL cycle propagates cleanly without corrupting MENSUAL flow`:** Simula un fallo `503` en los endpoints anuales verificando que el flujo mensual continúe operativo y la excepción `CheckoutBackendError` se propague de forma controlada.

### Ejecución Verificada (21/21 Tests en Verde con Vitest)

Desde la raíz del repositorio (tras un único `npm install`):

```bash
npm run typecheck
npm run test:web:unit
# Resultado: Test Files 2 passed (2) | Tests 21 passed (21) (18 ejecuciones unitarias + 3 pruebas de integración)
```

---

## 2.4 Automatización — E2E Web (Playwright + TypeScript + Cucumber BDD `.feature` + Allure `--single-file`)

### Flujos Seleccionados, Justificación, Agrupación por Funcionalidad y Herramientas

* **Herramienta utilizada:** **Playwright + TypeScript + Cucumber BDD (`@cucumber/cucumber`)** con arquitectura Page Object Model heredando de `BasePage` (HUD Dual en vivo a `12vh`, videos `.webm` Full HD `1920×1080` por escenario, reporte HTML nativo `reports/cucumber-report.html` y reporte **Allure `--single-file`** en `allure-report/index.html`), sin mocks de backend, sin `waitForTimeout(ms)` ni `networkidle`.
* **Por qué se seleccionaron estos flujos:** Cubren el recorrido completo de mayor valor comercial y riesgo para un futuro socio en la landing pública —evaluación de membresías (`Mensual`/`Anual` y enlaces hacia checkout), descubrimiento de sedes con filtro por categoría y zona contra la API real `/v1/sedes`, consulta de ficha individual por `slug`, auditoría en solo lectura del formulario B2B `/comercios/` y recuperación ante rutas `/404`— atravesando **5 rutas reales distintas** sin ejecutar contrataciones, pagos, envíos de formularios ni carga sobre producción (`parallel: 1`).
* **Archivos `.feature` agrupados por funcionalidad (5 features · 8 escenarios · 38 pasos — 100 % en verde):**
  1. **`features/planes/comparador-planes.feature`** *(2 escenarios)*: Comparador comercial `#asociate` en modalidad `Mensual` (`PLAN PLUS`, `PLAN FLEX`, `PLAN TOTAL`, link de checkout mensual) y cambio a `Anual` (precio `$ 1.080.000`, link 1 cuota en `checkout.sportclub.com.ar`, link de 6 cuotas fijas en `pagar.sportclub.com.ar` solo en Plus/Total y ausencia de 6 cuotas en Flex).
  2. **`features/sedes/directorio-sedes.feature`** *(2 escenarios)*: Navegación desde Home a `/sedes/`, filtro combinado por Categoría `Total` + zona `Palermo` capturando la respuesta HTTP real de `/v1/sedes` (`HTTP 200`, `response.paging.total >= 1`, proyectado en HUD cURL y adjuntado en Allure) y validación del estado alternativo sin coincidencias (`zzzz_inexistente_999`, `response.paging.total === 0` + botón `Limpiar filtros`).
  3. **`features/sedes/detalle-sede.feature`** *(1 escenario)*: Acceso desde el buscador a `/sedes/hipico-aleman/` y validación de `H1` (`SPORTCLUB HÍPICO ALEMÁN`), categoría `Total`, dirección (`Av Cnel Manuel Dorrego 4045`), secciones `Servicios`, `Actividades`, `Información del Club` e `iframe[title="map sede"]`.
  4. **`features/comercios/adhesion-comercios.feature`** *(1 escenario)*: Inspección en modo estrictamente solo lectura de `/comercios/` y el formulario `#form` (presencia de campos editables, campo de email, campos `required` y botón de acción sin disparar envío).
  5. **`features/navegacion/ruteo-y-error-404.feature`** *(2 escenarios)*: Verificación de carga HTTP `200` y enlaces activos de la barra principal en `https://www.sportclub.com.ar/`, y manejo de ruta inexistente (`/pagina-inexistente-qa-404`) con pantalla `Tu página no fue encontrada` y retorno funcional con `Volver a SportClub`.
* **Rutas públicas reales involucradas:**
  1. `https://www.sportclub.com.ar/` *(Home + sección `#asociate`)*
  2. `https://www.sportclub.com.ar/sedes/` *(Directorio y buscador interactivo de sedes + API pública `/v1/sedes`)*
  3. `https://www.sportclub.com.ar/sedes/hipico-aleman/` *(Ficha pública individual de sede por slug)*
  4. `https://www.sportclub.com.ar/comercios/` *(Landing y formulario B2B en modo solo lectura)*
  5. `https://www.sportclub.com.ar/pagina-inexistente-qa-404` *(Manejo de error `/404` y recuperación a Home)*
* **Estrategia de selectores mantenibles aplicada:**
  1. **Roles y nombres accesibles W3C ARIA (`getByRole`):** `getByRole('heading', { name: /ELEGÍ TU PLAN/i })`, `getByRole('button', { name: 'Anual', exact: true })`, `getByRole('link', { name: 'SportClub Hípico Alemán' })` — inmunes a cambios de clases CSS hasheadas por Vite.
  2. **Placeholders y contratos de URL (`getByPlaceholder` + `a[href*=...]`):** `getByPlaceholder('Buscar por zona o sede...')` y selectores por destino funcional (`a[href*="promocion-plan-total-anual-ecommerce-1-cuota"]`) para verificar los destinos de compra sin ejecutar transacciones.
  3. **Cero selectores frágiles y sincronización reactiva pura:** Se descartaron XPaths absolutos, índices DOM, clases autogeneradas, `waitForTimeout(ms)` y `networkidle`; todas las sincronizaciones utilizan `locator.waitFor({ state: 'visible' | 'hidden' | 'attached' })`, `page.waitForURL(...)` y `page.waitForResponse(...)`.

* **Resumen de validaciones realizadas en la suite E2E:**
  1. **HTTP y navegación:** carga `HTTP 200` de `https://www.sportclub.com.ar/`, visibilidad de la barra principal (`Conocé las sedes`), transición a `/sedes/`, `/sedes/hipico-aleman/`, `/comercios/` y retorno funcional a Home desde `/404`.
  2. **Comparador comercial (`#asociate`):** visibilidad de `PLAN PLUS`, `PLAN FLEX` y `PLAN TOTAL`, verificación de `href` mensual en `checkout.sportclub.com.ar`, alternancia a `Anual` con monto `1.080.000`, `href` anual 1 cuota, habilitación de 6 cuotas fijas (`pagar.sportclub.com.ar`) en `Total` y ausencia de enlace de 6 cuotas en `PLAN FLEX`.
  3. **Directorio y API real (`/sedes/`):** selección de `Categoría -> Total`, filtrado por `"Palermo"`, captura real de `GET .../v1/sedes` (`HTTP 200`, `response.paging.total >= 1` con proyección cURL en HUD), verificación de `"SportClub Hípico Alemán"` (`/sedes/hipico-aleman`) y caso negativo `"zzzz_inexistente_999"` (`total === 0` + botón `"Limpiar filtros"`).
  4. **Ficha de sede y `/comercios/` solo lectura:** `H1` `SPORTCLUB HÍPICO ALEMÁN`, categoría `Total`, dirección `Av Cnel Manuel Dorrego 4045`, secciones `Servicios`, `Actividades`, `Información del Club`, `iframe[title="map sede"]`, e inspección del formulario `#form` en `/comercios/` sin disparar `submit`.

### Ejecución Verificada y Artefactos Generados (8/8 Escenarios · 38/38 Pasos en Verde)

Desde la raíz del repositorio (tras un único `npm install && npx playwright install chromium`):

```bash
npm run test:web          # Regresión completa (5 .feature / 8 escenarios / 38 pasos)
npm run test:web:smoke    # Solo escenarios @smoke
npm run allure:web        # Compila web-testing/allure-report/index.html (--single-file)
```

* **Reporte Allure (`--single-file`, 100 % offline por `file://`):** `web-testing/allure-report/index.html` *(8/8 passed, con adjuntos JSON HTTP y los 8 videos `.webm` embebidos)*.
* **Reporte HTML nativo Cucumber:** `web-testing/reports/cucumber-report.html`.
* **Videos `.webm` Full HD (`1920×1080`) con HUD Dual `12vh`:** guardados en `features/<modulo>/videos/<feature>-<escenario>.webm` (8 archivos individuales).
