# Challenge QA — SportClub Tecnología (1. Testing Mobile)

**Aplicación evaluada:** SportClub Argentina (`Android: com.muvinai.carnet2` | `iOS: com.muvinai.carnet`, App Store `id1583613615`) — **Versión 2.5.2** (`versionCode 338`, `targetSdk 36`, `iOS >= 15.1`, React Native + Hermes)  
**Alcance:** Flujo público de usuarios visitantes / no socios (*"Ingresar sin registro"* — en producción rotulado `"Ingreso sin registro"`).  
**Enfoque:** Caja negra sobre binario oficial firmado por Google Play App Signing V2/V3 (Split APKs colocados localmente en `apps/android/` — excluidos de Git por derechos de autor), auditado previamente en RAM y contenedor aislado.  
**Dispositivo de prueba:** Android Emulator `Pixel_4_API_30` (1080×2280 px, Android 11 / API 30) + Maestro CLI `v2.11.0`.

---

## Estructura de Entregables en el Workspace

| Ruta | Propósito |
| :--- | :--- |
| `apps/android/` y `apps/ios/` | Carpetas locales (ignoradas en `.gitignore`) donde pegar el APK universal / Split APKs de Android (`com.muvinai.carnet2`) o el build `.app` de Xcode Simulator / `.ipa` de iOS (`com.muvinai.carnet`). |
| `scripts/install-app.mjs` | Instalador automático multiplataforma (`npm run mobile:install:android` y `npm run mobile:install:ios`, soportando APK único o Split APKs). |
| `config.yaml` | Configuración raíz de Maestro en el repositorio con tags multiplataforma (`--include-tags android` / `--include-tags ios`). |
| `maestro/e2e_no_socios_sedes_qr.yaml` | Script E2E automatizado en Maestro para **Android** (`com.muvinai.carnet2`, flujo No Socios — **Punto 1.4**). |
| `maestro/e2e_no_socios_sedes_qr_ios.yaml` | Script E2E automatizado en Maestro para **iOS** (`com.muvinai.carnet`, App Store `id1583613615` — **Punto 1.4 multiplataforma**). |
| `mobile-testing/src/sedes-domain/` | Representación simplificada en TypeScript estricto de dominio, reglas de negocio, puertos y adaptadores (**Puntos 1.2 y 1.3**). |
| `mobile-testing/tests/unit/sedes-rules.unit.test.ts` | Suite de **17 tests unitarios** aislados con **Vitest** y `vi.fn()` (**Punto 1.2**). |
| `mobile-testing/tests/integration/sedes-flow.integration.test.ts` | Suite de **4 tests de integración** multi-componente con **Vitest** (**Punto 1.3**). |
| `mobile-testing/casos_exploratorios_mobile.csv` | Matriz exportable en CSV con los escenarios exploratorios, criticidad y hallazgos (**Punto 1.1**). |
| `mobile-testing/evidencias/` | 13 capturas reales obtenidas durante la exploración en vivo sobre el emulador Android. |

---

## 1.1 Testing Exploratorio (Usuarios No Socios)

### Criterio de Selección de Escenarios y Análisis de Riesgos

Dado que el flujo *"Ingreso sin registro"* constituye el **embudo principal de adquisición y conversión de futuros socios**, además de ser una frontera de autorización frente a funcionalidades exclusivas de socios activos, se priorizaron los escenarios bajo tres ejes de riesgo:

1. **Riesgo de Adquisición Comercial (Crítico/Alto):** Un prospecto que descarga la app busca responder dos preguntas antes de asociarse: *¿Qué sedes me quedan cerca y qué actividades/horarios tienen?* (`Sedes` + `Filtros` + `Detalle`) y *¿Qué beneficios incluye cada plan?* (`Home` + `Beneficios`). Si el buscador falla o crashea al denegar el GPS, se pierde la conversión.
2. **Riesgo de Control de Acceso / Autorización (Alto):** El visitante comparte la misma barra de navegación inferior (`Inicio`, `Sedes`, `QR`, `Beneficios`, `Más`) que un socio autenticado. Debe validarse que las funciones transaccionales (`QR`, canje de `Beneficios`) bloqueen el acceso sin exponer datos ni generar cierres inesperados.
3. **Riesgo de Compatibilidad UI, Accesibilidad y Testabilidad (Medio):** Con `targetSdk 36` (Android Edge-to-Edge), las vistas modales e inferiores presentan alto riesgo de solaparse con las barras del sistema operativo, degradando la lectura de información clave.

---

### Escenarios Exploratorios Ejecutados

#### `EXP-MOB-01` — Onboarding y Acceso al Flujo Visitante ("Ingreso sin registro")
* **Flujo / funcionalidad evaluada:** Carrusel de bienvenida (`ONBOARDING`) y pantalla de acceso inicial (`ACCESO_INICIAL`).
* **Escenario de prueba:** Iniciar la aplicación en frío (estado limpio), omitir el carrusel inicial y acceder mediante la opción destinada a usuarios no socios.
* **Prioridad / criticidad:** **Alta** (Puerta de entrada obligatoria de todo el alcance).
* **Resultado esperado:** El usuario puede omitir el onboarding, visualizar la opción *"Ingresar sin registro"* y acceder al Home público sin ingresar DNI ni contraseña.
* **Resultado obtenido:** El botón `Omitir` (`resource-id: button-omitir`) navega correctamente a la pantalla inicial (`Versión 2.5.2`) y permite ingresar al Home de visitantes, pero la etiqueta real en producción difiere del texto nominal.
* **Hallazgos / posibles defectos:**
  1. **Discrepancia documental vs. producción:** El botón se denomina **`"Ingreso sin registro"`** (sustantivo) en lugar de `"Ingresar sin registro"`.
  2. **Defecto ortográfico en accesibilidad (TalkBack):** En la pantalla 1 del carrusel, el `content-desc` expone `"INICIO: Accedé a todo lo que necestás desde la app."` (typo **`necestás`** en lugar de *necesitás*).
  3. **Asimetría de selectores:** `button-omitir` y `tab-socios` cuentan con `resource-id`, mientras que `"Siguiente"`, `"Quiero asociarme"` e `"Ingreso sin registro"` carecen de `testID`.
* **Evidencia:** `evidencias/01_onboarding_carrusel.png`, `evidencias/02_acceso_inicial_no_socios.png`.

---

#### `EXP-MOB-02` — Sedes: Degradación Elegante ante Denegación de Permiso GPS y Chip "Plan"
* **Flujo / funcionalidad evaluada:** Pestaña `Sedes` — Solicitud de permiso `ACCESS_FINE_LOCATION` y carga inicial del mapa/listado.
* **Escenario de prueba:** Ingresar por primera vez a `Sedes` como no socio, seleccionar **`Deny`** en el diálogo nativo de ubicación de Android e interactuar con el indicador superior de plan.
* **Prioridad / criticidad:** **Alta** (Un porcentaje elevado de usuarios visitantes rechaza permisos de GPS antes de conocer el servicio).
* **Resultado esperado:** La app no se cierra ni bloquea; carga el mapa general de sedes con un listado por defecto y omite o adapta los indicadores propios de un socio con plan activo.
* **Resultado obtenido:** La degradación del mapa y listado es **estable** (renderiza Google Maps con clusters de `+1.100` sedes y lista *SportClub Tucumán*, *SportClub Pehuenes Bariloche*, *SportClub Hípico Alemán*). Sin embargo, presenta un defecto funcional y visual en el chip de plan.
* **Hallazgos / defectos detectados:**
  1. **🐞 BUG-MOB-01 (Medio — Funcional / UI): Chip `"ⓘ Plan "` vacío y sin acción en modo No Socio.** En la esquina superior izquierda del mapa (`[44,281][275,380]`) se renderiza un botón clickeable con el texto **`"Plan "`** (con espacio final por concatenación de `plan = undefined/""`). Al presionarlo no abre ningún modal informativo de planes ni ejecuta acción alguna (*dead tap*).
  2. **Solapamiento parcial de UI:** El botón circular flotante amarillo `QR` (`[432,2014][648,2148]`) invade el margen inferior del `ScrollView` de sedes, tapando parcialmente la dirección de la tercera tarjeta visible.
* **Evidencia:** `evidencias/04_sedes_permiso_ubicacion.png`, `evidencias/05_sedes_sin_ubicacion_chip_plan.png`.

---

#### `EXP-MOB-03` — Sedes: Búsqueda Combinada por Categoría de Plan y Texto Libre
* **Flujo / funcionalidad evaluada:** Modal `Filtros` dentro de `Sedes` (chips `Flex`, `Plus`, `Total`, `Elite`, campo `Buscador` y selectores `Provincia`, `Actividades`, `Servicios`).
* **Escenario de prueba:** Abrir `Filtros`, seleccionar el chip de plan **`Total`**, escribir **`Palermo`** en `Buscador` y presionar **`Aplicar`**.
* **Prioridad / criticidad:** **Alta** (Flujo central de decisión comercial para un no socio).
* **Resultado esperado:** El mapa y el listado se actualizan mostrando únicamente sedes alcanzadas por el plan `Total` que coincidan con `"Palermo"`, reflejando visual y semánticamente los filtros activos.
* **Resultado obtenido:** Filtra correctamente devolviendo **`Familia SportClub Urban Six Palermo`** (`resource-id: ver-mas-168`) tanto en el marcador del mapa como en la tarjeta del listado, cambiando el ícono de filtros a color amarillo.
* **Hallazgos / posibles defectos:**
  1. **Defecto de calidad de datos en producción:** La dirección de la sede 168 figura escrita como **`"Humbodlt 1981"`** en lugar de *"Humboldt 1981"* (puede afectar búsquedas exactas por calle `"Humboldt"`).
  2. **Defecto visual en dropdowns del formulario:** En `Provincia`, `Actividades` y `Servicios`, la etiqueta flotante superior y el texto interno se muestran duplicados al mismo tiempo cuando están vacíos (`Provincia` arriba + `Provincia` adentro).
  3. **Defecto técnico en IDs e indicadores de estado:** El label del buscador expone `resource-id: "-label-inactive"` / `"-label-active"` (prefijo vacío por `testID` no definido), y los chips seleccionados (`Total`) cambian de color a amarillo pero **no exponen `state: SELECTED`** en el árbol de accesibilidad.
* **Evidencia:** `evidencias/06_sedes_modal_filtros.png`, `evidencias/07_sedes_resultado_filtrado_palermo.png`.

---

#### `EXP-MOB-04` — Sedes: Inspección de Ficha de Detalle (`Ver más`) y Safe Area Android
* **Flujo / funcionalidad evaluada:** Ficha detallada de sede (`DETALLE_SEDE` — bottom-sheet modal).
* **Escenario de prueba:** Presionar `Ver más` (`ver-mas-168`) sobre *Familia SportClub Urban Six Palermo* y desplazar verticalmente el detalle para consultar dirección, horarios y actividades.
* **Prioridad / criticidad:** **Media-Alta** (Experiencia de usuario e integridad visual en dispositivos con barra de 3 botones o gestos).
* **Resultado esperado:** El usuario visualiza fotos, descripción, dirección completa, grilla de horarios y actividades respetando los márgenes seguros (*Safe Area / WindowInsets*) del sistema operativo.
* **Resultado obtenido:** Se cargan los datos de la sede, pero el contenedor inferior invade la barra de navegación del sistema Android.
* **Hallazgos / defectos detectados:**
  1. **🐞 BUG-MOB-02 (Medio-Alto — UI / Compatibilidad `targetSdk 36`): Desborde debajo de la Navigation Bar de Android.** El `ScrollView` del detalle (`bounds: [44,1208][1036,2280]`) llega hasta el píxel `2280` ignorando la barra del sistema (`[0,2148][1080,2280]`). Como resultado, la dirección (`Humbodlt 1981, PALERMO...`) y el título `Servicios` quedan renderizados con tipografía blanca sobre el fondo gris claro de la barra de Android, volviéndose casi ilegibles.
  2. **Recorte horizontal sin indicador:** En la tabla de `Horarios`, la columna `Viernes` (`7 a 22hs`) queda recortada en el margen derecho (`x=1036`) sin pistas visuales (*fade* o barra de scroll) que indiquen que existen `Sábado` / `Domingo` desplazando horizontalmente.
* **Evidencia:** `evidencias/08_sede_detalle_solapamiento_safe_area.png`, `evidencias/09_sede_detalle_horarios_recortados.png`.

---

#### `EXP-MOB-05` — Control de Acceso: Botón Central `QR` en Modo No Socio
* **Flujo / funcionalidad evaluada:** Acceso al lector/credencial `QR` desde usuario visitante.
* **Escenario de prueba:** Presionar el botón central `QR` navegando bajo *"Ingreso sin registro"*.
* **Prioridad / criticidad:** **Alta** (Seguridad funcional y prevención de acceso no autorizado / crash de cámara sin sesión).
* **Resultado esperado:** El sistema bloquea el acceso al lector QR, informa que es exclusivo para socios y brinda un acceso claro para iniciar sesión.
* **Resultado obtenido:** Se bloquea correctamente mediante el modal **`"Atención — Para escanear el QR debes ser socio"`**, con el texto `"Si ya sos socio, iniciá sesión"` y el botón **`"Aceptar"`**.
* **Hallazgos / posibles defectos:**
  1. **Problema de Accesibilidad y Testabilidad en CTA secundario:** El enlace subrayado `"iniciá sesión"` está implementado como un `<Text onPress>` anidado dentro del `<Text>` padre `"Si ya sos socio, iniciá sesión"`. En Android queda aplanado en un único `TextView` (`[110,1098][970,1179]`) **sin propiedad `CLICKABLE` ni nodo propio**, impidiendo que lectores de pantalla o herramientas de automatización accedan limpiamente al link.
  2. **Inconsistencia de registro lingüístico (tuteo vs. voseo):** Mezcla *"debes ser socio"* (tuteo) en la primera línea con *"Si ya sos socio, iniciá sesión"* (voseo rioplatense) en la línea inmediata siguiente.
* **Evidencia:** `evidencias/10_modal_restriccion_qr_no_socio.png`.

---

#### `EXP-MOB-06` — Beneficios Exclusivos: Interacción con Descuentos Bloqueados
* **Flujo / funcionalidad evaluada:** Pestaña `Beneficios` (`Beneficios exclusivos`).
* **Escenario de prueba:** Explorar el catálogo de descuentos (`SUSHICLUB 50% OFF`, `MC DONALD'S 20% OFF`) como usuario no socio y presionar una tarjeta bloqueada.
* **Prioridad / criticidad:** **Media** (Consistencia de UX y conversión comercial).
* **Resultado esperado:** Al igual que en el botón `QR`, presionar un beneficio con ícono de candado debería informar al visitante que requiere membresía e invitarlo a asociarse o iniciar sesión.
* **Resultado obtenido:** Las tarjetas se muestran visualmente atenuadas con un ícono de candado amarillo y figuran como `CLICKABLE` en la vista nativa, pero **al tocarlas no ocurre absolutamente nada**.
* **Hallazgos / defectos detectados:**
  1. **🐞 BUG-MOB-03 (Medio — UX / Negocio): Interacción muda (*silent dead tap*) en Beneficios bloqueados.** Genera confusión en el usuario visitante (parece que la app se congeló) y desaprovecha un punto directo de conversión hacia `"Quiero asociarme"` o `"Iniciar sesión"`.
  2. **Brecha de accesibilidad:** El `content-desc` anuncia `"SUSHICLUB, 50% OFF, Gastronomía."` omitiendo por completo que el ítem está bloqueado para no socios.
* **Evidencia:** `evidencias/11_beneficios_bloqueados_no_socio.png`.

---

#### `EXP-MOB-07` — Home y Más Opciones: Notificaciones, Banners e Higiene de Navegación
* **Flujo / funcionalidad evaluada:** Campana de notificaciones en `Inicio` y menú `Más opciones` (`Bienvenido a SportClub`, `Soporte`, `Acerca de SportClub`, `Salir`).
* **Escenario de prueba:** Abrir el panel de notificaciones desde `Inicio` y recorrer las opciones disponibles en `Más` como visitante.
* **Prioridad / criticidad:** **Baja-Media** (Consistencia transversal y mantenibilidad).
* **Resultado esperado:** Controles etiquetados semánticamente, estados de navegación coherentes y retorno limpio a la pantalla de acceso al presionar `Salir`.
* **Resultado obtenido:** El panel de notificaciones muestra `"No tienes notificaciones"` (nuevamente en tuteo) y `Más opciones` carga las secciones públicas.
* **Hallazgos / posibles defectos:**
  1. **Banner comercial mudo para accesibilidad:** El banner principal `"SUMATE A NUESTRA COMUNIDAD >"` en `Más` (`[44,570][1036,1128]`) es una imagen clickeable sin texto ni `content-desc`.
  2. **Defecto técnico en íconos de navegación (`undefined` + estado pegado):** Todos los íconos Phosphor SVG de la barra inferior renderizan `resource-id` interpolados con `undefined` (`phosphor-react-native-house-undefined`, `phosphor-react-native-map-pin-undefined`, `phosphor-react-native-gift-undefined`, `phosphor-react-native-list-undefined`), duplican dos nodos `SvgView` superpuestos y mantienen `state: SELECTED` en los íconos hijos de pestañas previamente visitadas aunque el usuario ya haya cambiado de pestaña.
* **Evidencia:** `evidencias/03_home_no_socios.png`, `evidencias/12_mas_opciones_banner_sin_label.png`, `evidencias/13_notificaciones_vacio.png`.

---

## 1.2 Automatización — Unit Testing

### Documentación de Diseño Unitario

* **Sección seleccionada:** Buscador, filtrado jerárquico por plan, geolocalización y control de acceso del módulo **`Sedes` (Modo No Socio)**.
* **Comportamiento que se decidió representar:**
  1. Normalización de texto de búsqueda insensible a mayúsculas, tildes/diacríticos y espacios múltiples (`"tucuman"` coincide con `"SportClub Tucumán"`).
  2. Elegibilidad jerárquica de planes comerciales observados en el drawer `Filtros` (`Flex < Plus < Total < Elite`).
  3. Evaluación combinada de criterios (`plan`, `query`, `province`, `activity`, `service`) excluyendo siempre sedes inactivas (`active=False`).
  4. Validación de rangos geográficos (`[-90, 90]`, `[-180, 180]`) y cálculo matemático de distancia ortodrómica (*Haversine*).
  5. Formateo defensivo del chip informativo de plan en el mapa para evitar el defecto real observado en v2.5.2 (`"Plan "` con espacio final en visitantes -> `"Sin plan activo"`).
  6. Regla de control de acceso según tipo de sesión (`UserSession.guest()` habilitado para consultar `Sedes`, bloqueado en `SCAN_QR` con mensaje `"Para escanear el QR debes ser socio"`).
  7. Manejo de sede inexistente (`BranchNotFoundError`) en `BranchDiscoveryService` aislando sus puertos externos mediante `vi.fn()` de Vitest.
* **Supuestos realizados:**
  * La jerarquía de planes de SportClub es inclusiva hacia niveles inferiores (`Total` incluye sedes `Flex`, `Plus` y `Total`, pero excluye `Elite`).
  * Una sede dada de baja o en remodelación (`active = false`) nunca debe listarse ni abrirse por ID directo.
  * Cuando el usuario no es socio (`isMember = false`), `activePlan` es `null`.
* **Herramienta / framework utilizado:** **TypeScript + Vitest (`vitest`)** + `vi.fn()` (mismo stack unificado que Web, API y Performance; rápido, tipado estricto y parametrizable con `it.each`).
* **Casos unitarios implementados (`mobile-testing/tests/unit/sedes-rules.unit.test.ts` — 17 ejecuciones):**
  1. `removes accents, lowercases, and collapses extra spaces`: remoción de tildes y espacios redundantes.
  2. `returns empty string for empty or whitespace-only input`: entradas vacías o solo espacios.
  3. `evaluates branchMinTier against selectedTier` *(7 casos parametrizados con `it.each`)*: frontera completa `Flex` vs `Plus` vs `Total` vs `Elite`.
  4. `matches accent-insensitive query combined with a compatible plan`: coincidencia combinada texto sin tilde + plan superior.
  5. `rejects inactive branch even when filters are empty`: exclusión estricta de sedes inactivas.
  6. `rejects branch when requested activity is not offered`: rechazo cuando la actividad filtrada no pertenece a la sede.
  7. `rejects out-of-bounds latitude and longitude coordinates`: validación de invariantes de latitud/longitud inválidas.
  8. `computes 0.0 km Haversine distance for identical coordinates`: identidad matemática `0.0 km` en Haversine.
  9. `guest plan badge avoids the trailing-space defect ("Plan ")`: regresión específica contra el bug `"Plan "` detectado en exploración.
  10. `guest is allowed to browse Sedes but blocked from QR with login prompt`: matriz de autorización visitante (`BROWSE_SEDES` vs `SCAN_QR`).
  11. `throws BranchNotFoundError when mocked repository returns null`: prueba unitaria de `BranchDiscoveryService` con `vi.fn()` verificando interacción con el puerto `BranchRepositoryPort`.

---

## 1.3 Automatización — Integration Testing

### Diferenciación Arquitectónica (Unit vs. Integration)

Mientras que en **1.2** se probaron funciones puras en aislamiento y se reemplazaron los colaboradores del servicio por mocks (`vi.fn()`), en **1.3** se conectan e integran las implementaciones concretas reales dentro del mismo flujo funcional de `Sedes`:

```
[BranchDiscoveryService]
   ├──> [InMemoryBranchRepository]  (catálogo precargado con sedes reales id=1, 2, 3, 168, 210, 305, 999)
   ├──> [DeviceLocationProvider]    (simulación de estado Android: GRANTED con coordenadas vs DENIED)
   └──> [src/sedes-domain/rules.ts] (normalización Unicode + jerarquía de planes + Haversine + AccessGate)
```

### Pruebas de Integración Implementadas (`mobile-testing/tests/integration/sedes-flow.integration.test.ts`)

1. **`filters by TOTAL plan and "Palermo" query, then opens branch detail (ver-mas-168)`**
   * **Componentes integrados:** `BranchDiscoveryService` + `InMemoryBranchRepository` + `DeviceLocationProvider(DENIED)` + `matchesFilterCriteria` + `evaluateFeatureAccess`.
   * **Comportamiento validado:** Reproduce de punta a punta el flujo de negocio donde un visitante filtra por `Plan = Total` y `query = "Palermo"`, obtiene la proyección `BranchSummaryItem` con `detailSelectorId === "ver-mas-168"`, y consulta con ese ID `getBranchDetail(168, guest)` recuperando horarios y actividades completas.
2. **`location permission DENIED vs GRANTED changes ordering and computes Haversine distances`**
   * **Componentes integrados:** `BranchDiscoveryService` + `InMemoryBranchRepository` + `DeviceLocationProvider(DENIED vs GRANTED)` + `haversineDistanceKm`.
   * **Comportamiento validado:** Verifica que al denegar el permiso GPS la integración no falla, retorna `distanceKm = null`, excluye la sede inactiva `id = 999` y ordena por ID de catálogo (`[1, 2, 3]`); mientras que al conceder GPS en Palermo (`-34.582, -58.436`) recalcula distancias reales y posiciona primero a *Urban Six Palermo* (`id = 168`, `< 0.5 km`) y última a *Bariloche* (`id = 2`, `> 1.300 km`).
3. **`plan tier filtering (Flex vs Elite) and empty criteria reset across catalog`**
   * **Componentes integrados:** `BranchDiscoveryService` + `InMemoryBranchRepository` + `BranchFilterCriteria.empty()`.
   * **Comportamiento validado:** Contrasta el filtrado restrictivo `Flex` (1 sola sede elegible) frente a `Elite` (6 sedes activas) y verifica que la acción equivalente a `"Limpiar filtros"` restablece el catálogo activo completo.
4. **`guest journey allows Sedes badge/detail, rejects inactive branch, and gates QR`**
   * **Componentes integrados:** `UserSession.guest()` + `BranchDiscoveryService` + `InMemoryBranchRepository` + reglas de badge y control de acceso.
   * **Comportamiento validado:** Valida la consistencia de estado de sesión no socio al consultar el badge del mapa, rechazar acceso a una sede inactiva (`id = 999`) e interceptar el intento de escaneo `QR`.

### Ejecución Verificada (21/21 Tests en Verde con Vitest)

Desde la raíz del repositorio (tras un único `npm install`):

```bash
npm run typecheck
npm run test:mobile:unit
# Resultado: Test Files 2 passed (2) | Tests 21 passed (21) (17 ejecuciones unitarias + 4 pruebas de integración)
```

---

## 1.4 Automatización — E2E (`Maestro`)

### Herramienta Utilizada y Justificación del Flujo Seleccionado

* **Herramienta:** **Maestro (`v2.11.0`)**, configurada en la raíz del proyecto (`config.yaml` y `maestro/e2e_no_socios_sedes_qr.yaml`). Se eligió Maestro por su soporte nativo para aplicaciones **React Native** en caja negra, manejo declarativo de sincronización asíncrona (`extendedWaitUntil`), reseteo determinístico de estado (`clearState: true` + control explícito de permisos Android) y selectores relativos resilientes ante componentes sin `testID`.
* **Por qué se seleccionó este flujo E2E:** Recorre de principio a fin el **camino crítico de mayor valor de negocio y seguridad para un usuario no socio**:
  1. Valida el ingreso real desde instalación limpia (`Omitir` onboarding -> `"Ingreso sin registro"`).
  2. Verifica la disponibilidad del Home público y la resiliencia de `Sedes` con permiso de ubicación denegado.
  3. Ejecuta una búsqueda real combinada (`Plan Total` + `"Palermo"`) y abre la ficha `Ver más` validando datos profundos (`Horarios`, `Actividades`).
  4. Cierra el flujo comprobando el **control de acceso negativo obligatorio** sobre el botón `QR` (`"Para escanear el QR debes ser socio"`), garantizando tanto el valor comercial de descubrimiento como la restricción de seguridad para no socios en una única regresión E2E.

---

### Nomenclatura Funcional Descriptiva del Flujo Automatizado

```text
ONBOARDING_CARRUSEL
  └──> BOTON_OMITIR
         └──> ACCESO_INICIAL
                └──> BOTON_INGRESO_SIN_REGISTRO
                       └──> HOME_NO_SOCIOS
                              └──> TAB_SEDES
                                     ├──> MODAL_PERMISO_UBICACION_DENEGAR (opcional según SO)
                                     └──> SEDES_MAPA_Y_LISTADO
                                            └──> BOTON_ABRIR_FILTROS
                                                   └──> MODAL_FILTROS_SEDES
                                                          ├──> CHIP_PLAN_TOTAL
                                                          ├──> INPUT_BUSCADOR_SEDE ("Palermo")
                                                          └──> BOTON_APLICAR_FILTROS
                                                                 └──> LISTADO_SEDES_FILTRADO
                                                                        └──> BOTON_VER_MAS_SEDE
                                                                               └──> DETALLE_SEDE (Horarios / Actividades)
                                                                                      └──> BOTON_QR
                                                                                             └──> MODAL_RESTRICCION_SOCIOS ("Aceptar")
```

---

### Matriz de Testabilidad: Limitaciones de Selectores y Cambios Solicitados a Desarrollo

Durante la inspección del árbol de vistas nativo (`UIAutomator` / `android layout`) se relevaron todos los componentes sin identificadores estables y se documentó la estrategia adoptada en `maestro/e2e_no_socios_sedes_qr.yaml` junto con el cambio concreto solicitado al equipo de desarrollo (React Native):

| Componente Funcional | Estado Actual en APK v2.5.2 | Cómo se decidió identificarlo en Maestro | Limitación encontrada | Cambio solicitado al equipo de Desarrollo |
| :--- | :--- | :--- | :--- | :--- |
| `BOTON_OMITIR` y `TAB_SOCIOS` | Poseen `resource-id`: `"button-omitir"` y `"tab-socios"`. | Selector directo por ID (`id: "button-omitir"`, `id: "tab-socios"`). | Ninguna; sirven como referencia positiva del estándar que falta en el resto de la app. | Mantener esta convención kebab-case y extenderla a todos los botones interactivos. |
| `BOTON_INGRESO_SIN_REGISTRO` | Sin `resource-id`. Solo texto `"Ingreso sin registro"`. | Selector por texto visible (`tapOn: "Ingreso sin registro"`). | Acoplado al idioma/copy comercial (de hecho ya difiere del texto `"Ingresar sin registro"` de la consigna). Si Marketing cambia el copy, el test se rompe. | Agregar `testID="button-ingreso-sin-registro"` en el componente `Pressable`/`TouchableOpacity`. |
| `BOTON_ABRIR_FILTROS` *(ícono sliders en Sedes)* | Sin `resource-id` y con `content-desc` genérico `"Button"` (igual que la campana en Home y botones en Beneficios). | Selector relacional anclado a etiqueta vecina: `tapOn: { text: "Button", rightOf: "Filtros" }`. | Si se agrega otro ícono sin etiquetar a la derecha de `"Filtros"`, o cambia el layout, puede volverse ambiguo; además rompe lectores de pantalla. | Agregar `testID="button-open-filters"`, `accessibilityLabel="Abrir filtros de sedes"` y `accessibilityState={{ expanded / selected }}` cuando existan filtros activos. |
| `CHIP_PLAN_TOTAL` (`Flex`, `Plus`, `Total`, `Elite`) | Sin `resource-id` y **sin `state: SELECTED`** al activarse (solo cambia color de fondo a amarillo). | Selector por texto (`tapOn: "Total"`). | No es posible realizar una aserción semántica `assertSelected` sobre qué plan quedó marcado sin recurrir a comparación visual de píxeles. | Agregar `testID="filter-plan-total"` y `accessibilityState={{ selected: isSelected }}` en el componente de chip reutilizable. |
| `INPUT_BUSCADOR_SEDE` | El `EditText` no tiene `resource-id`; su label flotante expone ID roto `"-label-inactive"` / `"-label-active"`. | Tap sobre la etiqueta `"Buscador"` (`tapOn: "Buscador"`) seguido de `inputText` + `hideKeyboard`. | El componente `TextInput` reutilizable concatena `${testID}-label-inactive` recibiendo `testID=""` vacío, generando colisiones de IDs en distintas pantallas (`Sedes` y `Beneficios`). | Pasar prop obligatoria `testID="input-sedes-search"` al componente de input reutilizable (lo que corregirá automáticamente `input-sedes-search-label-active`). |
| `BOTON_VER_MAS_SEDE` | Posee `resource-id: "ver-mas-168"` (acoplado al ID numérico de base de datos de la sede). | Selector por ID (`id: "ver-mas-168"`) previa búsqueda determinística `"Palermo"`. | Depende de que el ID primario `168` de esa sede no cambie entre entornos (`dev`, `stg`, `prod`). | Mantener `testID="ver-mas-${sede.id}"` o `testID="branch-card-detail-${sede.slug}"` garantizando slugs/semillas determinísticas en `stg`. |
| `DETALLE_SEDE` *(cierre del bottom-sheet)* | Carece de botón explícito `"Cerrar"` (`X`) y el backdrop (`[0,83][1080,2280]`) no posee `testID`. | Interacción sobre el backdrop superior del mapa (`point: "50%,18%"`) tras desplazamiento controlado `swipe` dentro del `ScrollView`. | Un gesto `scroll` genérico desde el centro (`50%,50%`) toca el cabezal del sheet en lugar del `ScrollView` interno; y la falta de botón `X` dificulta el cierre accesible. | Incorporar un botón visible `testID="button-close-branch-detail"` (`accessibilityLabel="Cerrar detalle de sede"`) y `testID="branch-detail-scrollview"`, además de aplicar `useSafeAreaInsets().bottom` al contenedor. |
| `TAB_SEDES` / `BOTON_QR` *(barra inferior)* | Contenedores con `content-desc` (`"Sedes"`, `"QR"`), pero íconos hijos duplicados con `resource-id: "phosphor-react-native-map-pin-undefined"`. | Selector por etiqueta accesible del tab (`tapOn: "Sedes"`, `tapOn: "QR"`). | Interpolación de `undefined` en `testID` de librería de íconos y retención errónea de `state: SELECTED` en íconos de tabs inactivos. | Asignar `tabBarButtonTestID="tab-sedes"`, `"tab-qr"`, etc. en React Navigation y corregir la prop faltante que genera `-undefined` en el wrapper de `phosphor-react-native`. |
| `MODAL_RESTRICCION_SOCIOS` *(enlace `"iniciá sesión"`)* | Anidado dentro de `<Text>Si ya sos socio, <Text>iniciá sesión</Text></Text>`, sin nodo propio ni `CLICKABLE` en accesibilidad; el botón principal `"Aceptar"` solo tiene texto. | Validación de textos visibles y cierre mediante `tapOn: "Aceptar"`. | Un test E2E no puede hacer tap semántico sobre `"iniciá sesión"` sin calcular coordenadas relativas sobre el párrafo. | Separar `"Iniciar sesión"` como un botón/link independiente con `testID="modal-qr-login-link"` y agregar `testID="modal-qr-accept-button"` a `"Aceptar"`. |

---

### Paridad Multiplataforma iOS (`maestro/e2e_no_socios_sedes_qr_ios.yaml`)

A partir de los metadatos oficiales de Apple App Store (`https://apps.apple.com/ar/app/sportclub/id1583613615`, consultados vía Apple iTunes Lookup API dentro de `challengeGuard`), se diseñó la variante iOS en Maestro preservando la paridad exacta del flujo funcional No Socios y resolviendo las diferencias nativas respecto de Android:

| Aspecto | Android (`e2e_no_socios_sedes_qr.yaml`) | iOS (`e2e_no_socios_sedes_qr_ios.yaml`) |
| :--- | :--- | :--- |
| **Identificador (`appId`)** | `com.muvinai.carnet2` (APK v2.5.2) | **`com.muvinai.carnet`** (App Store `id1583613615`, v2.5.2, `iOS >= 15.1`) |
| **Limpieza de sesión** | `clearState: true` | `clearState: true` + **`clearKeychain: true`** (evita persistencia de tokens en Keychain iOS) |
| **Permisos de ubicación / sistema** | `permissions: { location: deny }` + `com.android.permissioncontroller:id/permission_deny_button` | `permissions: { location: deny, notifications: deny }` + manejo defensivo de `UIAlertController` (`No permitir\|Don't Allow\|Ask App Not to Track`) |
| **Selectores React Native** | `testID` → `resource-id` (`button-omitir`, `tab-socios`, `ver-mas-168`) | `testID` → `accessibilityIdentifier` (`id:`) + fallback condicional (`runFlow` `when: notVisible`) en botón de filtros sin `accessibilityLabel` |
| **Teclado virtual sobre BottomSheet** | `hideKeyboard` (emula Back de Android) | Cierre seguro vía tecla de retorno (`Listo\|Done\|Buscar\|Return`) o tap en título estático `"Filtros"`, evitando que `hideKeyboard` en iOS arrastre y cierre el BottomSheet |
| **Safe Area / Gestos** | `swipe` `50%,82%` → `50%,55%` | `swipe` `50%,78%` → `50%,52%` (evita invadir el Home Indicator de iOS) y cierre de backdrop en `50%,18%` (debajo de Dynamic Island / Status Bar) |

> **Limitación de entorno documentada (Linux host):** La ejecución en vivo del emulador se realizó sobre **Android (`Pixel_4_API_30`, 1/1 PASS)**. La ejecución en vivo de **iOS** requiere un host **macOS con Xcode / CoreSimulator** (o Maestro Cloud / runner macOS en CI), ya que Apple no provee simulador iOS ni descarga de `.ipa` sin cifrado FairPlay en Linux. El flujo iOS quedó estructurado, validado sintácticamente (YAML) y listo para ejecutarse en macOS.

---

### Cómo Ejecutar las Pruebas E2E con Maestro

Los binarios propietarios (`.apk`, `.ipa`, `.app`) **no se suben al repositorio Git** por buenas prácticas y copyright; se colocan localmente en `apps/android/` o `apps/ios/` (o se instala SportClub desde Google Play / App Store).

Desde la raíz del repositorio (tras un único `npm install`):

```bash
# Android — pegar 1 APK universal o los Split APKs en apps/android/ (com.muvinai.carnet2)
npm run mobile:install:android   # Detecta automáticamente adb install o adb install-multiple
npm run test:mobile:android      # Ejecuta maestro/e2e_no_socios_sedes_qr.yaml

# iOS (en macOS con Xcode Simulator — pegar build .app en apps/ios/ para com.muvinai.carnet)
npm run mobile:install:ios       # Instala el .app en el iOS Simulator activo vía xcrun simctl
npm run test:mobile:ios          # Ejecuta maestro/e2e_no_socios_sedes_qr_ios.yaml
```
