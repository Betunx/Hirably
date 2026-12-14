# AGENTS.md — Hirably


## 1. Qué es este proyecto

Landing page de **Hirably** (nearshore staffing / EOR en México).
Sitio estático de marketing con formularios de captación de leads.

- **Framework:** Angular 17 (módulos + componentes standalone mezclados).
- **Estilos:** TailwindCSS 3 (utilidades en el HTML) + tokens de color/tipografía
  en [tailwind.config.js](tailwind.config.js).
- **Hosting:** Vercel (SPA, ver [vercel.json](vercel.json)).
- **Leads:** los formularios se envían a **Formspree**; el agendado de llamadas
  usa el **embed de Cal.com**.
- **Idioma del producto:** todo el texto visible está en **inglés** (la audiencia
  es EE. UU.). Esta guía está en español para el equipo.

---

## 2. Arranque rápido

El gestor de paquetes es **pnpm** (más rápido y estricto que npm). No uses `npm`.

```bash
pnpm install
pnpm start          # ng serve en http://localhost:4200
pnpm run build      # build de producción (lo que se despliega)
pnpm run lint       # ESLint
```

Requisitos: Node 20+ y `pnpm` (`npm i -g pnpm`). No hay tests automatizados (ver §8).

> Nota pnpm: los build scripts nativos (`esbuild`, `sharp`) están aprobados en
> [pnpm-workspace.yaml](pnpm-workspace.yaml) (`allowBuilds`). Si tras un `pnpm install`
> el build falla por esbuild/sharp, corre `pnpm rebuild esbuild sharp`.

---

## 3. Mapa del código (dónde tocar qué)

> **Home nueva (rebrand, 2026-11):** la página `/` ya **no** es Angular. Vive en
> [src/site/](src/site/) y se copia tal cual a la raíz del build (`angular.json` → `assets`).
> - `src/site/index.html`: cabecera (title, meta, GTM), fuentes y un cargador que elige
>   `homepage/desktop.js` (pantallas de 1000px o más) o `homepage/phone.js` (menos de 1000px).
> - `src/site/homepage/*.js` y `img/`: **archivos generados** desde el diseño aprobado (canvas de diseño
>   de Chrystian). No se editan a mano: un cambio de texto o diseño se hace en el diseño y se regenera.
> - El shell de Angular ahora sale como `app.html` (`angular.json` → `index.output`); `vercel.json` reescribe
>   todo lo demás a `/app.html`. La ruta `''` de Angular solo redirige (carga real) a `/`.
> - Los componentes de la home vieja (`pages/home`, `components/*`) siguen en el código pero ya no se muestran.
> - **Rediseño "Quieter" (2026-12):** las páginas estáticas tienen URL propia. `src/site/about/`, `hirably-hub/` y
>   `mexico-calculator/` (un `index.html` cada una) cargan los mismos scripts de la home y abren esa vista;
>   `src/site/founders/`, `leaders/` y `hr-teams/` cargan `src/site/pages/*.js`. Vercel sirve el `index.html` de la
>   carpeta antes de la reescritura a `/app.html`. También generados desde los diseños de Chrystian (no se editan a mano).
> - Por eso `scripts/og-pages.mjs` ya no escribe `/mexico-calculator` (pisaría la página nueva) y la página Angular
>   de la calculadora queda en el código sin mostrarse.

```
src/
├─ app/
│  ├─ pages/
│  │  ├─ home/              ← arma la landing (orden de secciones)
│  │  ├─ department/        ← páginas por departamento (/roles/:departmentId)
│  │  ├─ contact-form/      ← formularios + embed de Cal.com (/contact/:type)
│  │  └─ not-found/
│  ├─ components/           ← secciones de la landing (hero, pricing, roles, etc.)
│  │  └─ rate-calculator/   ← calculadora de tarifas del hero (reemplazó al form)
│  ├─ data/
│  │  └─ role-rates.ts      ← ★ roles, bandas Hirably y salarios US (BLS) de la calculadora
│  ├─ core/                 ← navbar y footer
│  ├─ services/
│  │  └─ data.service.ts    ← ★ TODO el contenido de las secciones y departamentos
│  ├─ models/index.ts       ← interfaces TypeScript del contenido
│  └─ app-routing.module.ts ← rutas
├─ environments/            ← endpoint de Formspree
└─ assets/img/              ← imágenes
```

### Dónde vive el texto que normalmente querrás editar
- **Secciones de la home, pricing, roles, pasos:** [src/app/services/data.service.ts](src/app/services/data.service.ts)
- **Páginas de departamento (Technology, Finance, Sales, Marketing, Operations):**
  el objeto `departmentsData` en el mismo [data.service.ts](src/app/services/data.service.ts)
- **Formularios (títulos, bullets, campos, opciones de selects):**
  [src/app/pages/contact-form/contact-form.config.ts](src/app/pages/contact-form/contact-form.config.ts)
- **Navbar / Footer:** [src/app/core/navbar/navbar.component.html](src/app/core/navbar/navbar.component.html) y [src/app/core/footer/footer.component.html](src/app/core/footer/footer.component.html)
- **Calculadora del hero:** tarifas y salarios en [src/app/data/role-rates.ts](src/app/data/role-rates.ts)
  (refrescar los salarios US una vez al año cuando BLS publica OEWS, cada primavera, y
  actualizar `RATE_DATA_VINTAGE`); textos en
  [rate-calculator.component.html](src/app/components/rate-calculator/rate-calculator.component.html).
  Regla del dueño: **sin em dashes** en el texto visible de la calculadora.

> Regla general: **el contenido vive en archivos `.ts` de datos/config, no en el HTML.**
> El HTML solo dibuja; los textos casi siempre salen de `data.service.ts` o
> `contact-form.config.ts`.

---

## 4. Reglas para editar sin romper nada

Estas son las que más importan para un Jr o un agente que solo cambia textos.

1. **Solo cambia lo que está entre comillas.**
   En `data.service.ts` / `contact-form.config.ts`, edita el texto dentro de
   `'...'` o `"..."`. **No** toques los nombres de campo a la izquierda
   (`title:`, `description:`, `icon:`, `value:`, etc.).

2. **No borres comas, llaves `{}` ni corchetes `[]`.**
   Si quitas una coma o desbalanceas una llave, la app deja de compilar.
   Cada objeto va separado por coma; cada lista va entre `[ ]`.

3. **Comillas dentro del texto:** si el texto lleva un apóstrofo (`it's`), el
   string usa comillas dobles `"It's..."` o se escapa `'It\'s...'`.
   Respeta el estilo que ya tenga la línea; no mezcles.

4. **Saltos de línea:** un `\n` dentro de un string es un salto de línea
   intencional (p. ej. en `heroSubtitle`). No lo borres salvo que quieras unir
   las líneas.

5. **No inventes `value:` en los selects.** En
   [contact-form.config.ts](src/app/pages/contact-form/contact-form.config.ts)
   cada opción tiene `value` (lo que se envía) y `label` (lo que se ve). Cambia
   el `label` libremente; cambia el `value` solo si sabes lo que haces.

6. **Imágenes:** usa rutas existentes en `assets/img/...`. Si referencias una
   imagen que no existe, saldrá rota. Sube primero el archivo a `src/assets/img/`.

7. **Colores y clases:** usa los tokens ya definidos en
   [tailwind.config.js](tailwind.config.js) (p. ej. `text-navy-dark`,
   `bg-bright-amber`). No metas hex sueltos salvo siguiendo el patrón existente.

8. **Antes de terminar:** corre `pnpm run build`. Si compila, no rompiste la
   estructura. `pnpm run lint` para el estilo.

### Lo que NO debe tocar quien solo edita contenido
- Lógica del formulario y del embed de Cal: [contact-form.component.ts](src/app/pages/contact-form/contact-form.component.ts)
- Rutas: [app-routing.module.ts](src/app/app-routing.module.ts)
- Cabeceras de seguridad / CSP: [vercel.json](vercel.json) (ver §6)
- Interfaces de [models/index.ts](src/app/models/index.ts)

---

## 5. Cómo funcionan los formularios (contexto)

Ruta: `/contact/:type` con `type` ∈
`book-a-call | start-hiring | eor-services | get-a-quote`.

- La apariencia y los campos de cada formulario salen de `FORM_CONFIGS` en
  [contact-form.config.ts](src/app/pages/contact-form/contact-form.config.ts).
- El usuario llena el formulario y **agenda en el widget embebido de Cal.com**
  (`calLink: 'hirably/30min'`).
- Al confirmar la reserva (`bookingSuccessful`), el componente envía los datos
  del formulario **+** los de la reserva a **Formspree**
  (`environment.formspreeEndpoint`).
- Al enviarse a Formspree con éxito se disparan los eventos de analítica
  `form_submit` y `generate_lead` (ver §6.1).

Si cambias el `calLink` o el endpoint de Formspree, actualiza también §6 (CSP).

---

## 6. Integraciones externas (cuidado al cambiarlas)

| Servicio   | Dónde se configura                                   | Nota |
|------------|------------------------------------------------------|------|
| Formspree  | `formspreeEndpoint` en `src/environments/*.ts`       | Recibe los leads |
| Cal.com    | `calLink` en `contact-form.component.ts` + script en `index.html` | Agendado |
| GTM / GA4  | `index.html` (`GTM-57R63H9H`) + `analytics.service.ts`           | Tracking (ver §6.1) |
| CSP        | `Content-Security-Policy` en [vercel.json](vercel.json) | Lista blanca de dominios |

⚠️ **CSP:** si agregas un script, iframe o llamada a un dominio nuevo
(analytics, chat, otro proveedor), **debes** añadir ese dominio a la
`Content-Security-Policy` en [vercel.json](vercel.json) o el navegador lo
bloqueará en producción (en local puede que no se note).

### 6.1 Analítica / Data Layer (Google Tag Manager)

GTM ya está instalado en [src/index.html](src/index.html) (contenedor `GTM-57R63H9H`).
Todo el tracking del sitio pasa por **un solo servicio**:

- [src/app/services/analytics.service.ts](src/app/services/analytics.service.ts) —
  wrapper de `window.dataLayer`. **Nunca llames a `window.dataLayer.push` directo;**
  usa un método del servicio (`ctaClick`, `formSubmit`, `generateLead`, etc.).
- [src/app/services/engagement-tracker.service.ts](src/app/services/engagement-tracker.service.ts) —
  scroll depth, time on page y `section_view` (IntersectionObserver). Se reinicia
  en cada navegación desde [app.component.ts](src/app/app.component.ts).

Eventos que emite el data layer: `page_data`, `cta_click`, `contact_click`,
`outbound_click`, `form_start`, `generate_lead`, `scroll_depth`,
`time_on_page`, `section_view`, `page_not_found`, `rate_calculation`.

> Modelo de conversión: en este sitio el formulario solo se envía **al completar una
> reserva en Cal.com**, así que "form enviado = llamada agendada = lead" son la misma
> acción. Por eso **`generate_lead` es la única conversión de lead**; se eliminaron
> `form_submit` (duplicaba a `generate_lead`) y `button_click` (no se emitía). Desde
> 2026-09 `generate_lead` tiene **dos fuentes**: `lead.source = 'cal_booking'` (reserva) y
> `'rate_calculator'` (pedido de "sample profiles" en la calculadora del hero). La guía de
> configuración del panel está en [docs/GTM-SETUP.md](docs/GTM-SETUP.md) (reemplaza los
> Pasos 3–7 del Data Layer.docx).

Notas para no romper el tracking:
- Las secciones de la home llevan `data-section="..."` en su `<section>` raíz —
  **no lo borres** o se pierde `section_view`.
- Los CTAs (navbar, hero, pricing) llaman al servicio dentro de sus handlers.
- La **config del panel de GTM** (variables, triggers, tags, conversiones GA4) la
  hace el dueño del proyecto en la web de GTM/GA4, no en el código (ver `docs/Data Layer.docx`).
- La CSP de `vercel.json` ya permite `googletagmanager.com` y `google-analytics.com`.

---

## 7. Estado del proyecto — Pendientes

> Última actualización: **2026-09-28**. Mantén esta sección al día al cerrar tareas.

**Hecho recientemente**
- **Calculadora de tarifas en el hero** (reemplaza al form "Let's Talk"): 48 roles, salarios US
  BLS OEWS May 2025 verificados, lead "sample profiles" a Formspree + `generate_lead`, evento
  `rate_calculation`. Ver Bitácora §10.
- **Páginas legales:** `/privacy-policy` y `/terms-of-service` (standalone lazy), enlazadas
  desde el footer, en sitemap; texto boilerplate marcado para revisión legal. Ver Bitácora §10.
- **Data Layer — modelo de conversión única:** se eliminaron `form_submit` (duplicaba a
  `generate_lead`) y `button_click` (no se emitía); se generó [docs/GTM-SETUP.md](docs/GTM-SETUP.md).
  Ver Bitácora §10.
- **Roles (department) — fondo beige:** las 3 bandas `bg-white` pasaron a `bg-floral-white`
  para quitar las "barreras" blancas. Ver Bitácora §10.
- Migración del selector de horario propio al **embed de Cal.com** en todos los
  formularios (commit `a9d9928`).
- Migración de gestor de paquetes **npm → pnpm**.
- **FASE A — Data Layer / GTM completa** (todos los eventos en código). Ver Bitácora §10.
- **FASE B — Cambios Página: contenido completo** (pricing, hero headline, pillars,
  copy fixes ya en código). Falta solo lo de la Trust bar (logos). Ver Bitácora §10.
- **Limpieza de ESLint a 0 errores** + reorden cerrado (`all-included-platform`
  pausado). Ver Bitácora §10.

**Pendiente / por trabajar**

_Data Layer / GTM_ ⏭️ **PRÓXIMA SESIÓN**
- [ ] **Configurar el panel de GTM/GA4** siguiendo [docs/GTM-SETUP.md](docs/GTM-SETUP.md)
      (variables, triggers, tags, conversiones) y **validar en GTM Preview / GA4 DebugView**.
      Lado no-código, lo hace el dueño. El lado código ya quedó (modelo de conversión única).
- [ ] **Google Ads (conversiones + remarketing) vía GTM** — cuenta `AW-18242436369`.
      **Lado código: HECHO** (2026-07-08) — dominios de Ads añadidos a la CSP de
      [vercel.json](vercel.json). **Falta solo panel (dueño):** crear la acción de conversión
      en Ads + los tags *Conversion Linker* / *Google Ads Conversion* (trigger `generate_lead`)
      en GTM, y **desplegar antes** de publicar los tags. Paso a paso en
      [docs/GTM-SETUP.md § Paso 6](docs/GTM-SETUP.md).

_Contenido / contacto_ (los hace el dueño)
- [ ] **Teléfono real:** reemplazar el placeholder `+1 (623) 123-4569`
      (`tel:+16231234569`) en [footer.component.html](src/app/core/footer/footer.component.html).
- [x] **Correo real:** `info@hirablystaffing.com` (footer x2 + páginas legales). Las
      aplicaciones de candidatos siguen llegando a `talent@hirablystaffing.com` vía Formspree.

_UI / UX_
- [x] **Navbar — distribución equitativa:** resuelto con grid `[1fr_auto_1fr]`
      (zonas izq./der. iguales → links al centro real). Ver Bitácora §10.
- [x] **Trust bar — carrusel:** los logos giran en marquee como el hero
      ([trust-bar.component.ts](src/app/components/trust-bar/trust-bar.component.ts)).
      Falta solo **cambiar los placeholders por logos reales** cuando el dueño los entregue
      (subir a `assets/logos/clients/` y mapear en `placeholderLogos[]`).

_Calculadora del hero_
- [ ] **/mexico-calculator tras el deploy:** confirmar con `curl -s https://hirablystaffing.com/mexico-calculator | grep og:`
      que llegan los tags propios y pasar la URL por el LinkedIn Post Inspector (refresca su caché).
- [ ] **Prueba real de "See sample profiles"** tras el deploy: enviar con un email de trabajo y
      confirmar que llega a Formspree `xzdjkqnd` (asunto "Sample profiles request"). En local
      solo se probó interceptando la petición.
- [ ] **Panel GTM/GA4:** crear variables/trigger/tag de `rate_calculation` y decidir si
      `generate_lead` con `lead_source = rate_calculator` se valora distinto en Ads
      ([docs/GTM-SETUP.md](docs/GTM-SETUP.md)).
- [ ] **Refresco anual de salarios** (cada primavera, al publicar OEWS): actualizar `usHourly`
      y `RATE_DATA_VINTAGE` en [role-rates.ts](src/app/data/role-rates.ts); revisar también
      el ECEC (cargas 9.1% / 21.4%).

_Otros_
- [ ] **Sección Roles ("World-Class Talent") oculta** desde 2026-09-28 (comentada en
      [home.component.html](src/app/pages/home/home.component.html)); los 5 departamentos se
      enlazan desde la columna "Roles" del footer. Reactivar descomentando si se decide.
- [ ] **Reactivar `all-included-platform`** si se decide volver a mostrarlo:
      descomentar su uso en [home.component.html](src/app/pages/home/home.component.html).
- [ ] Revisar el flujo de los 4 formularios en móvil tras el cambio a Cal.com.
- [ ] No hay tests automatizados — la verificación es manual (ver §8).

**Conocido / deuda técnica**
- El contenido está hardcodeado en TS (no hay CMS). Cualquier cambio de texto
  pasa por código + redeploy.
- `home.component.html` define el orden de las secciones; cambiar orden = mover bloques.

---

## 8. Checklist antes de commit / desplegar

1. `pnpm run build` compila sin errores.
2. `pnpm run lint` sin errores nuevos.
3. Revisión visual en `pnpm start` (desktop **y** móvil).
4. Si tocaste formularios: probar el agendado y que llegue el lead a Formspree.
5. Si tocaste analítica: verificar eventos en GTM Preview / consola (`window.dataLayer`).
6. Si agregaste un dominio externo: actualizar la CSP en `vercel.json`.
7. Deploy: lo hace el dueño del proyecto cuando está listo (`vercel --prod`).

---

## 9. Para agentes de IA — convenciones

- **Localiza antes de editar.** Casi todo el texto está en `data.service.ts` o
  `contact-form.config.ts`. Busca ahí primero en vez de adivinar en el HTML.
- **No cambies la forma de los datos.** Respeta las interfaces de
  [models/index.ts](src/app/models/index.ts) y los tipos de
  [contact-form.config.ts](src/app/pages/contact-form/contact-form.config.ts).
  Añadir/quitar campos requiere actualizar la interfaz **y** la plantilla.
- **Cambios mínimos y enfocados.** No reformatees archivos enteros ni reordenes
  imports/datos si solo te pidieron un texto.
- **Verifica con build, no por inspección.** Tras editar, corre `pnpm run build`.
- **Idioma del sitio = inglés.** El texto visible para el usuario va en inglés,
  aunque la conversación sea en español.
- **Actualiza la §7 y la Bitácora §10** cuando completes o agregues trabajo.

---

## 10. Bitácora de implementación

Registro cronológico para validar que lo planeado se implementó y dónde quedó.
Una entrada por bloque de trabajo. Más reciente arriba.

### 2026-12-13: Arreglos de la auditoría del sitio (rama `Chrystian/site-fixes`) 🔄

- **Careers oculto:** se quitó el enlace del footer (Company) en home, About y Hub, escritorio y teléfono, y `/careers` salió
  del [sitemap](src/sitemap.xml). La página sigue existiendo con el diseño viejo; se vuelve a enlazar cuando Omar la tenga
  lista (o se rediseña).
- **Google y vistas previas leen cada página:** cada `index.html` de [src/site/](src/site/) trae dentro de `#hs` un resumen
  en texto de su página (`<div class="pre">`: H1, H2, textos, preguntas del FAQ y un menú de enlaces). Va oculto a la vista
  (`clip-path`) y el script de la página lo reemplaza al cargar, así que nadie lo ve dos veces. Sin JavaScript se muestra
  como texto simple (estilo en el `<noscript>`). Se sacó de la página ya dibujada (con Playwright, fuera del repo); si
  cambian los textos de una página, hay que actualizar su resumen a mano.
- **Un solo H1 por página:** en la home el H1 es "Hire in Mexico. We do the rest."; el título de la calculadora solo existe
  en `/mexico-calculator` (`sc-if calcOn` en [desktop.js](src/site/homepage/desktop.js)). Con About o Hub abiertos, la home
  de abajo queda `visibility:hidden` (regla `.hcc:has(>.abhost>.abovl)>.flow`, con 0.3 s de retraso para el fundido).
- **Títulos viejos:** el shell de Angular ([src/index.html](src/index.html), sale como `app.html`) ya dice
  "Hirably | Hire in Mexico." con la descripción nueva. [scripts/og-pages.mjs](scripts/og-pages.mjs) escribe
  `/contact/book-a-call/index.html` con "Book a call | Hirably" y sus tags (campo `checks`: solo el título se compara con
  el componente).
- **Hero:** la foto que sale se desvanece por completo antes de que entre la siguiente (escritorio 0.7 s + 0.7 s, teléfono
  0.6 s + 0.6 s).
- **Logos de clientes:** degradado más largo en los bordes de la tira (escritorio y teléfono), sin logos cortados a la vista.
- **Vista previa al compartir:** banners de 1200x630 en [src/site/og/](src/site/og/) (titular, logo y una imagen de la
  página), uno por página; Book a call usa el de la home. Como las imágenes llevan caché de un año, un banner nuevo va con
  otro nombre de archivo.
- **Imágenes:** todo [homepage/img](src/site/homepage/img/) pasó a WebP y al tamaño que se usa (2x del tamaño más grande en
  pantalla): retratos 782x1012, equipo 460x460, logos de 40 a 75 px de alto. De 3.8 MB a 1.8 MB. Se borraron los JPG/PNG.
- **Bug arreglado:** la foto de Book a call apuntaba a `verify-interview.jpg`, borrada en el rediseño; ahora usa
  `photos-video-interview.webp` (la misma foto).
- **Cierre de la home:** la línea "Starting at $11/hr. Month to month. Zero recruitment fees." bajo el último Book a call,
  escritorio y teléfono.
- Versiones `?v=` actualizadas. Probado en local a 2560, 1440, 1280 y 390 px: un H1 visible por página, sin enlaces a Careers,
  sin scroll horizontal, sin imágenes rotas ni errores de consola; build de producción y lint en verde.

### 2026-12-10: Escritorio sin agrandar en pantallas grandes (rama `Chrystian/desktop-scale-cap`) 🔄

- Pedido de Chrystian: en su monitor de 27" (2560 px) el sitio se veía demasiado grande; eligió la opción "25% más chico".
- [src/site/homepage/desktop.js](src/site/homepage/desktop.js): la escala del diseño de 1600 px ya no pasa de 1.15
  (`Math.min(w / 1600, 1.15)`); en pantallas grandes la página queda centrada con más aire a los lados. En pantallas de
  hasta ~1840 px no cambia nada. `nw` usa `Math.floor` para no dejar 1 px de scroll horizontal.
- [src/site/pages/](src/site/pages/) (founders, leaders, hr-teams): el mismo tope de 1.15, la página centrada y la barra de
  menú de borde a borde (variable `--gx`), así el logo y Book a call quedan en el mismo lugar que en la home.
- Panel de preguntas (FAQ) de la home: ahora queda por encima de la barra de menú fija (antes le tapaba la fila de arriba).
- Versiones `?v=` de los scripts actualizadas en todos los `index.html`.
- Probado en local a 2560, 1920, 1600, 1440, 1366, 1280, 1024 y 390 px: sin scroll horizontal ni errores de consola;
  menú, FAQ, Start Hiring y Contact revisados a 2560.

### 2026-12-08: Rediseño "Quieter", páginas con URL propia y páginas por audiencia (rama `Chrystian/quiet-redesign`) 🔄

- Fuente: los diseños nuevos de Chrystian (handoff "Quieter": `home-desktop`, `home-phone`, `for-founders`,
  `for-leaders`, `for-hr`). Se siguió el mismo método de siempre: el diseño aprobado se genera a `src/site/`, sin rehacer
  el sitio en otro framework.
- [src/site/homepage/](src/site/homepage/): escritorio y teléfono nuevos (`desktop.js`, `phone.js`, `img/` con nombres
  nuevos, así el caché viejo no interfiere).
- URLs propias: `/about`, `/hirably-hub` y `/mexico-calculator` abren esa vista de la home; al navegar dentro de la home la
  barra de direcciones cambia y el botón atrás funciona. `/#about` y `/#hub` (los usa Book a call) redirigen a las URLs
  nuevas; `/#how`, `/#cost`, `/#why` y `/#faq` bajan a esa parte.
- Páginas nuevas: `/founders`, `/leaders`, `/hr-teams` (escritorio escalado desde 1600px; por debajo de 1000px, un
  diseño de teléfono propio porque el handoff no trae uno).
- Teléfono: Start Hiring a pantalla completa y Contact como hoja inferior, con los textos del escritorio.
- Formularios: Start Hiring sigue mandando a Formspree (`_form_type: start-hiring`) + `generate_lead`; correos personales
  rechazados ("Please use your work email."). Book a call sigue en `/contact/book-a-call`.
- [scripts/og-pages.mjs](scripts/og-pages.mjs): sin páginas (ver sección 3). [src/sitemap.xml](src/sitemap.xml): las 5 URLs nuevas.
- Probado en local (Playwright, servidor que imita Vercel): 1600, 1440, 1280, 1024, 768, 390 y 360px sin scroll
  horizontal ni errores de consola; rutas, atrás, anclas y formularios.
- Página HR, FAQ: "Every required benefit" cubierto por Hirably e incluido en la tarifa, 12 días pagados el primer año, 7 feriados de EE. UU. y 30 días de aviso (mes a mes), según Chrystian.
  Cambiado a mano en `pages/hr-teams.js`: hay que pasarlo también al diseño para que no se pierda al regenerar.
- Pendiente de Chrystian: ciudad por defecto (Monterrey, del diseño), fotos con licencia (oficina y Chichén Itzá son
  de prueba), destino de Careers, diseño de teléfono de
  las páginas de audiencia.

### 2026-12-02: Escritorio, títulos y bloques más compactos (rama `Chrystian/desktop-scale`) ✅

- Solo [desktop.js](src/site/homepage/desktop.js); el teléfono no cambia. El hero y "Let's find your people." quedan igual.
- Títulos de sección a un solo tamaño, 72px: How Hirably works (84), How much does it cost? (88), Why Mexico? (88),
  Every hire is verified. (92), Ask away. (92). Meet the cities. 60 → 50. Título de la página Calculator 64 → 54.
- Calculadora: controles 64 → 56px de alto, tarjetas de precio 362 → 272px, número grande 200 → 132px (mes y año
  110 → 80), barra de ahorro 76 → 64px, márgenes entre bloques más cortos. Botón Start Hiring igual.
- Every hire is verified: puntos 24 → 22px, foto 404 → 364px, las cuatro revisiones 437 → 396px (iconos 82 → 70,
  nombres 32 → 28). Probado abriendo cada revisión: los tres puntos caben sin cortarse.
- Alto de las secciones ajustado a lo que se quitó, así el espacio entre secciones no cambia: `nxH` −11,
  `n3H` 1190/1140 → 1010/960, `n4H` 1880 → 1855, `n5H` 1782 → 1647.
- Resultado en una pantalla de 1280×647 (ventana de Chrome en laptop): título, controles, tarjetas y barra de ahorro
  de la calculadora caben juntos; en Verified, título, puntos, foto y las cuatro revisiones caben juntos.
- Versión del script de escritorio en [src/site/index.html](src/site/index.html): `?v=b668b5cac4`.

### 2026-11-12: Why Mexico, el segundo reloj según la zona del visitante (rama `Chrystian/new-site`) ✅

- Base: `d3ecab3` (relojes de 24 horas) fusionado en la rama.
- [desktop.js](src/site/homepage/desktop.js) y [phone.js](src/site/homepage/phone.js), mismo cambio en los dos:
  `mxZone()` lee `Intl.DateTimeFormat().resolvedOptions().timeZone` una vez y elige la ciudad del reloj `mx` en `ZONES`
  (que usan `clockVals()` y `targets()`): Pacífico → Tijuana (`America/Tijuana`), Arizona y Montaña → Hermosillo
  (`America/Hermosillo`), Centro → Guadalajara (`America/Mexico_City`), el resto → Mexico City. Listas `MX_PACIFIC`,
  `MX_MOUNTAIN`, `MX_CENTRAL`. Chip, "Where your hire works", flaps y formato de 24 h sin cambios.
- Versión de los scripts en [src/site/index.html](src/site/index.html): `?v=1c3f72102b` (ya con el arreglo de los flaps).
- Probado con Los Angeles, Phoenix, Denver, Chicago y New York (escritorio y teléfono): Tijuana, Hermosillo, Hermosillo,
  Guadalajara, Mexico City, con hora y chip correctos.
- **Flaps congelados: arreglado** con `bfc1816` (fusionado en la rama): un segundo helper `bump` (el de los signos +) tapaba al de
  los relojes, así que los flaps nunca redibujaban. Ahora se llama `nudge`, y los flaps redibujan solo los dos bloques de relojes.

### 2026-11-12: Book a call, el lead sale solo al reservar (rama `Chrystian/booking-lead`) ✅

- **Bug (PR #20):** el lead de Book a call se mandaba a Formspree al pulsar "Choose a time", sin reserva y sin hora.
- **Ahora:** "Choose a time" no envía nada; el payload del form se guarda en `BookingStateService` (`lead`) y
  [booking-page.component.ts](src/app/pages/contact-form/booking-page.component.ts) lo manda cuando Cal.com confirma
  (`bookingSuccessfulV2`, el evento documentado en cal.com/help/embedding/embed-events; `bookingSuccessful` está
  deprecado). Datos planos en `e.detail.data`: `uid`, `startTime`, `endTime`, `status`, `videoCallUrl`.
- Campos nuevos en el email: `meeting_time_visitor`, `meeting_time_hermosillo`, `visitor_time_zone`, `meeting_link`,
  `cal_booking_id`, `cal_booking_status`. Asunto: "Hirably: New call booked, <nombre>, <fecha y hora Hermosillo>".
  POST con `fetch` + `keepalive` (sobrevive si el visitante sale de la página al instante).
- `generate_lead` solo en la reserva (`cal_booking`); ya no hay `contact_form` en Book a call. Los otros 3 formularios
  siguen igual (mandan al pulsar Continue).
- **Probado de punta a punta** (localhost, build de producción): reserva real → Formspree 200 → email con hora y link de
  Meet → reserva cancelada en Cal.com. Nombre y email llegan prellenados a Cal.com.

### 2026-11-12: Book a call con el diseño del rebrand (rama `Chrystian/book-a-call`) ✅

- `/contact/book-a-call` y su paso `/agendar` usan el diseño aprobado (bookcall-design-reference): barra superior como
  la home (sin Sign in), "Let's talk." + pills + foto a la izquierda, tarjeta naranja con pasos 1 Your details / 2 Pick a
  time. En teléfono (menos de 1000px) no hay foto y el formulario naranja llena la pantalla.
- Layout compartido en [book-call-layout.component](src/app/pages/contact-form/book-call-layout.component.ts) (estilos
  globales bajo `.bc`, fuentes Bricolage / Newsreader / Figtree cargadas solo en esta página). Los otros 3 formularios no
  cambian. Navbar y footer viejos se ocultan solo en `/contact/book-a-call*` ([app.component.ts](src/app/app.component.ts)).
- Lógica igual: mismos campos, mismo POST a Formspree (sale al pulsar "Choose a time", no tras reservar), `form_start`,
  `generate_lead` (`contact_form` y `cal_booking`). Cal.com real (`hirably/30min`) en `month_view` con color `#1C1C1C`.
  "Back" vuelve al paso 1 con los datos llenos; tras reservar: "You're booked." con fecha y email.
- [src/site/index.html](src/site/index.html): `/#how`, `/#cost`, `/#hub`, `/#about` abren esa sección de la home.

### 2026-11-12: Home nueva del rebrand (rama `Chrystian/new-site`) 🔄

- `/` sirve [src/site/index.html](src/site/index.html): la home aprobada (escritorio + teléfono), con About, Hirably Hub,
  Contact y la vista de calculadora como capas dentro de la misma página.
- **Book a call** → `/contact/book-a-call` (form actual con Cal.com + Formspree) hasta rediseñar los formularios.
- **Start Hiring** (calculadora) → mismo Formspree (`_form_type: start-hiring`) + `generate_lead` (`source: rate_calculator`,
  `service_type: start_hiring`). También `page_data`, `cta_click` y `contact_click` (tel/mailto). Falta `scroll_depth`,
  `time_on_page` y `section_view` en la home nueva.
- Careers → `/careers`. **Sign in, Privacy y Terms se quitaron** de la home (menú y footer) hasta que tengan destino real
  (Sign in: portal; Privacy/Terms: aprobación legal).
- Pendiente: destino de "Sign in", formularios con el diseño nuevo, URLs propias para About / Hub / calculadora,
  vista de tablet (hoy usa la versión de teléfono, centrada, por debajo de 1000px).

### 2026-10-12 — Página standalone /mexico-calculator ✅

- **Ruta nueva** `mexico-calculator` (lazy) en [app-routing.module.ts](src/app/app-routing.module.ts); el resto de rutas igual.
- **[mexico-calculator-page.component.ts](src/app/pages/mexico-calculator/mexico-calculator-page.component.ts):** navbar y
  footer del sitio; en medio el titular "What will a hire in Mexico actually cost?" (crema #FFFCF5, `.section-title`,
  misma sombra navy del hero) y `app-rate-calculator` (mismo componente, sin cambios) sobre el degradado azul del hero.
  `data-section="mexico_calculator"`.
  - El título de la tarjeta ("What will your hire cost?") se oculta **solo en esta página** con CSS del componente de
    página (`::ng-deep`); al elegir rol también se quita el hueco de la pista para alinear los inputs arriba.
  - La pista "Pick a role to see your rate next to a US hire." va en negrita y en una línea: tamaño según el ancho de
    la tarjeta (`clamp(12px, 4.5cqi, 15px)`); solo bajo ~360px pasa a dos líneas parejas. La home no cambia.
- **Head:** title, description, og:*, twitter:* y canonical propios; se restauran al salir de la página.
  Imagen: [og-mexico-calculator.png](src/assets/img/og-mexico-calculator.png) (1200×627: titular + calculadora con
  Full Stack Developer, Mid).
- **Enlace directo:** el rewrite de [vercel.json](vercel.json) `/((?!api/).*)` → `/index.html` ya lo cubría.
- **Preview de LinkedIn (no ejecuta JS):** [scripts/og-pages.mjs](scripts/og-pages.mjs) corre después de `ng build` y escribe
  `dist/hirably/browser/mexico-calculator/index.html`: el mismo index.html con title, description, canonical, og:* y
  twitter:* de la página. Vercel sirve ese archivo antes del rewrite; la app carga igual.
  - Conectado en `build` de package.json y en `buildCommand` de vercel.json (headers y CSP sin cambios).
  - El build falla si falta un tag en index.html o si los textos difieren de la constante del componente.
  - Para otra página con preview propio: agregarla a `PAGES` en el script.
- **Sitemap:** añadida `/mexico-calculator`.
- **Bug móvil (lista de roles bajo el footer):** el `img { translate3d(0,0,0) }` global de [styles.scss](src/styles.scss)
  pone cada imagen en su propia capa, así que el logo del footer (posterior en el DOM) se pintaba sobre la lista abierta, que
  además invadía el footer hasta 172px. Arreglo solo en esta página: `z-10` en la sección (navbar z-1000 sigue arriba) y
  `max-lg:min-h-[560px]` en el contenedor de la calculadora; la lista abierta termina 81-129px antes del footer de 320 a
  1023px. El footer y la regla global no se tocaron (la home usa `z-[5]` en el hero y no tenía el problema).
- **Verificación:** build (también con el `buildCommand` exacto de Vercel) y lint en verde. Sin JS, `/mexico-calculator`
  devuelve 200 con los tags propios; `/` sigue con los de la home. Titular centrado y sin scroll horizontal de 320 a 2560px.

### 2026-10-09 — Calculadora: biblioteca de roles de 48 a 100 ✅

- **[role-rates.ts](src/app/data/role-rates.ts):** 52 roles nuevos, 10 por categoría. Los 48 existentes, la lógica y el
  layout no cambian.
  - Categorías renombradas: "Admin" → "Admin & Operations" y "Engineering (Design)" → "Engineering & Architecture" (solo
    se usaban en este archivo).
  - Los roles nuevos van al final de su categoría.
- **US:** BLS OEWS May 2025 nacional, mismo método (Entry = p25, Mid = mediana, Senior = p75).
  - "BDC Representative (Automotive)" usa la banda conservadora `usBand: 'lower'` como SDR/BDR (p10 / p25 / mediana).
  - Verificado con dos fuentes oficiales: api.bls.gov (series OEUN…, 38 SOC × 4 percentiles = 152 valores) y la tabla
    nacional de data.bls.gov/oes (2025). Coincidencia exacta en los 152.
  - Los 32 roles existentes que comparten SOC siguen coincidiendo al centavo.
- **Bandas Hirably:** tal cual las dio el dueño, salvo Enterprise Account Executive Senior: $32-38 (era $30-36, empezaba
  por debajo del tope de Mid). Cost Estimator tiene un salto Entry $18 → Mid $19 (se dejó así).
- **Ahorro:** los 52 roles × nivel × Specialized (284 combinaciones) muestran ahorro. El más bajo: BDC Representative,
  Entry, 41 % (32 % con Specialized). Nada bajo $11 y ningún tope de rango llega al costo US.
- **Picker:** 10 categorías × 10 roles, colapsadas con su conteo; la búsqueda encuentra los 100. Build y lint en verde.

**Ajuste (mismo día) — bandas de Engineering & Architecture** (solo `hirably`, nada más):
- Civil / Structural Designer, BIM / Revit Specialist, MEP / HVAC Designer y Mechanical Engineer: $20-24 / $24-29 /
  $29-35.
- Electrical Engineer: $21-25 / $25-30 / $30-35.
- CAD Drafter: $16-20 / $20-26 / $26-32.
- Cost Estimator: $16-19 / $19-24 / $24-30 (se cerró el salto Entry → Mid).
- Los 21 niveles muestran la línea de ahorro con Specialized apagado y encendido. El más bajo: Civil / BIM Mid con
  Specialized, 32 %.

### 2026-10-09 — Titular del hero en crema + sombra navy suave ✅

- **Cambio:** el titular rotativo ("Need a/an", rol, "try hirably") pasa a crema #FFFCF5 y el punto final a navy
  #102076. Se quitó el subrayado del rol (se eliminó la clase `.hero-role` de
  [hero-section.component.ts](src/app/components/hero-section/hero-section.component.ts)).
  Fondo, stats y calculadora sin cambios.
- **Contraste:** crema sobre el azul del hero da solo 2.2:1 a 3.0:1 (medido con los píxeles reales, 360 a 2560px), por
  debajo del 3:1 de AA para texto grande.
  - El dueño eligió una sombra navy suave en vez de tocar el fondo:
    `text-shadow: 0 0 0.05em rgba(16,32,118,.6), 0 0.02em 0.2em rgba(16,32,118,.35)` en `.hero-rotator`. Va en em,
    así escala con la letra.
  - El punto lleva `[text-shadow:none]` (navy sobre navy).
  - Medido en un anillo de 2px alrededor de las letras: mediana 3.5:1 a 4.8:1 (antes 2.4 a 3.0). Al menos el 90 % de los
    píxeles del borde está en ≥3:1 en todos los anchos. En teléfonos queda más justo (la sombra escala con la letra
    más chica).
  - Es una mejora, no un aprobado garantizado como lo sería oscurecer la parte alta del degradado.

### 2026-10-08 — Calculadora: panel de resultados rediseñado ✅

Feedback de un prospecto: no vio los números de Hirably (azul sobre azul) y, como los dos lados se armaban distinto,
su vista se fue al total de EE. UU. Cambios en
[rate-calculator.component.html](src/app/components/rate-calculator/rate-calculator.component.html):
- **Misma estructura en las dos tarjetas:** etiqueta, número grande, leyenda y luego detalles.
  - Las tarjetas son *subgrids* (`[grid-template-rows:subgrid]`), así que las 4 filas se alinean entre ambas aunque
    una etiqueta se parta en dos líneas.
  - Lado a lado ≥1024px; apiladas debajo (Hirably primero).
  - Números grandes en Momo 400: 32px, o `clamp(28px, 2.6vw, 32px)` entre 1024 y ~1230px para que quepan los anuales
    senior.
- **Hirably:** fondo blanco, borde 2px #2291EA, texto navy #102076.
  - Logo + "Your hire with Hirably"; "Up to $X" (tope del rango); leyenda "per hour/month/year, all-inclusive";
    lista "All included".
- **EE. UU.:** fondo #F5F5F5 con borde transparente de 2px (mantiene los números en la misma línea), texto #1C1C1C.
  - "Same hire in the US", el total como número grande, leyenda "total cost per hour worked / per month / per year".
  - Debajo: salario base, payroll taxes, beneficios y la nota de días pagados. La fila de total del final se quitó.
- **"See breakdown" en móvil:** pasa de acento a #1C1C1C subrayado (el acento sobre gris no llegaba a AA).
- **Ahorro:** misma lógica (tope del rango de Hirably, tope 70 %); ahora dice "Save at least $X per year" /
  "at least Z%".
- **En el .ts** solo cambiaron los textos de `totalLabel`. Cálculos, toggle, selector, botones, forms, payload de
  Formspree (`hirably_estimate` sigue enviando el rango) y tracking sin cambios.
- **Verificación:** build y lint en verde.
  - 828 combinaciones × 9 anchos (320 a 2560): sin desbordes, números en la misma línea y tarjetas de igual altura
    cuando van lado a lado.
  - Contraste del panel: mínimo 4.57:1 y nada de texto azul sobre fondo azul.

**Ajuste (mismo día) — totales abajo + precio desde el mínimo:**
- **Orden en cada tarjeta, como un recibo:** etiqueta, detalles, divisor, total grande y leyenda.
  - Las tarjetas comparten 5 filas de subgrid, así que el divisor y los dos totales quedan en la misma línea abajo.
  - En EE. UU. la fila del divisor va sin texto (`aria-hidden`).
- **Hirably:** muestra el **mínimo** del rango con "Starting at" pequeño encima (p. ej. "Starting at $13", "per hour,
  all-inclusive").
- **Ahorro:** vuelve a calcularse desde el mínimo de Hirably (`band().min` en `savings`, tope 70 %) y dice
  "Save up to $X per year" / "up to Z%".
- **Verificación:** build, lint y el mismo barrido (828 × 9 anchos, ahora también la alineación del divisor) en verde;
  contraste igual (mín. 4.57:1).

**Ajuste (2026-10-09) — orden de las tarjetas:**
- "Same hire in the US" a la izquierda y "Your hire with Hirably" a la derecha.
- En móvil se apilan US primero y Hirably después, así el total de Hirably queda justo encima de la barra de ahorro.
- Se cambió el orden en el HTML (no con CSS), así que lectores de pantalla y teclado siguen el mismo orden.
- Barrido 828 × 9 anchos y contraste sin cambios.

**Ajuste (2026-10-09) — fee de reclutamiento + etiqueta de Hirably:**
- **Tarjeta US, última línea del desglose** (antes del divisor): "Recruiting fee" / "Not included", con la nota
  "Agencies charge about 20% of first-year salary, one time."
  - Mismo estilo que las demás líneas. No suma al total.
  - En móvil se ve siempre (no queda detrás de "See breakdown").
- **Etiqueta de Hirably:** "Same hire with Hirably", como espejo de "Same hire in the US".
  - Primero se probó el wordmark *hirably.* en línea. Después el dueño pidió quitar el logo: queda texto, con solo la
    palabra "Hirably" en Momo Trust Display 400 (`font-display`).
  - "Same hire with" sigue en DM Sans 600; todo navy a 14px.
  - Se borró el asset recortado `hirably-wordmark.svg`, que quedó sin uso.
- **Verificación:** barrido 828 × 9 anchos sin problemas; la etiqueta cabe en una línea en todos los anchos.

**Ajuste (2026-10-09) — insignia "VS" entre las tarjetas:**
- **Forma:** círculo de 40px, fondo blanco, borde 1px #E8E8E8, "VS" en Momo Trust Display 400, 14px, navy.
  `aria-hidden`.
- **Posición:** va dentro de la tarjeta de Hirably (`relative`), centrada en el hueco de 12px entre tarjetas:
  `-28px` = mitad del hueco + borde de 2px + mitad del círculo.
  - Lado a lado (≥1024px): a la izquierda de Hirably, centrada en la altura de la tarjeta.
  - Apiladas: encima de Hirably, centrada en el ancho.
  - Entra 14px en cada tarjeta, siempre dentro de su padding.
- **Medido** (todos los roles × Hourly/Yearly × desglose abierto/cerrado, 9 anchos de 320 a 2560): centrada al 0.0px,
  no toca ningún texto ni número y no hay scroll horizontal.

### 2026-10-07 — Confirmación de "sample profiles" + H que sigue el scroll ✅

- **Calculadora:** el mensaje tras enviar "See sample profiles" ahora dice "Thanks! A Hirably representative will
  reach out with candidate confirmation" (solo texto en
  [rate-calculator.component.html](src/app/components/rate-calculator/rate-calculator.component.html)). Form,
  payload de Formspree y `generate_lead('rate_calculator', 'sample_profiles')` sin cambios (probado interceptando
  la petición: mismo payload y mismo evento).
- **The Hirably Way, H saltando:** ya no se reproduce una sola vez; sigue el scroll en ambos sentidos
  ([how-it-works-steps.component.ts](src/app/components/how-it-works-steps/how-it-works-steps.component.ts)).
  - Cada card "cuenta" cuando el 40 % de ella pasa la línea al 85 % de la altura de la pantalla, y nunca antes de
    120px de scroll tras la anterior (en la escalera de desktop la 01 es la más baja, así que los saltos se reparten
    en 240px de scroll).
  - Bajando: cae en la 01 y salta a 02 y 03. Subiendo: vuelve a 02, a 01 y, por encima de la 01, salta hacia arriba y
    se desvanece (al volver a bajar cae otra vez).
  - Salta de una card a la vez con la misma animación y tiempos (0.6 s + 0.15 s de pausa), aunque el scroll sea
    brusco o cambie de sentido a mitad de un salto. El glow sigue al H: se iluminan las cards hasta la que ocupa.
  - Scroll pasivo + `requestAnimationFrame`, fuera de la zona de Angular.
  - `prefers-reduced-motion`: igual que antes (H fijo en la 03, las 3 cards iluminadas, sin animación).

### 2026-10-06 — Espaciado de la home: una sola regla ✅

- **Entre secciones:** variables y clases compartidas al final de [styles.scss](src/styles.scss).
  - `--section-pad: clamp(56px, 32px + 5vw, 120px)`: cada sección lleva ese padding arriba y abajo (`.section-y`,
    `.section-top`, `.section-bottom`). Dos secciones vecinas quedan a 2× = 112px en móvil, ~174px a 1100,
    208px a 1440 y 240px desde ~1760. Antes iban de 64 a 128px en móvil (promedio 101) y de 110 a 240px en
    desktop (promedio 190).
  - Aplica a: hero (solo abajo; el padding de arriba sigue despegando del navbar), trust bar, The Hirably Way,
    Done for you, Why you'll love, franja de stats, Why Nearshore y Pricing.
  - Pricing usa `.section-bottom-before-footer`, que resta el padding superior propio del footer (24/40px).
    El footer no se tocó porque es compartido.
- **Dentro de cada sección:** gaps fijos y siempre menores que los de entre secciones.
  - eyebrow → título: `.section-eyebrow`, 12/16px.
  - título → subtítulo: `.section-title-gap`, 16/20px.
  - encabezado → contenido: `.section-head`, de 32 a 56px.
  - El gap interno más grande (56px) nunca llega a la mitad del gap mínimo entre secciones (112px).
- **Hero:** el wrapper de la calculadora perdió su padding inferior (`pb-0 lg:pb-0`). Era espacio azul vacío, ya
  que el fondo blanco vive dentro del componente.
- **Verificación:**
  - build y lint en verde; sin scroll horizontal (390/1100/1440/2560).
  - Gaps medidos en el navegador.
  - Animaciones: el H de The Hirably Way, el corazón y las cards siguen disparando con sus umbrales (35 % / 25 %
    del bloque visible) y con el título ya en pantalla, en desktop y móvil.

### 2026-10-05 — Hero rotativo + sección Done for you + correcciones de texto ✅

- **Hero:** el titular ahora es rotativo: "Need a [rol]?" / "Try Hirably." (roles en `getHeroRoles()` de
  [data.service.ts](src/app/services/data.service.ts); "a/an" automático). Momo Trust Display 400. El tamaño se
  ajusta al ancho de la columna (container query) para que el rol más largo quepa en UNA línea; se reserva
  exactamente esa altura (sin hueco ni layout shift). En teléfonos (<640px) "Need a" va en su propia línea.
  Cambio de rol: solo opacidad (sale una línea, entra la otra). `prefers-reduced-motion`: primer rol, estático.
  Lectores de pantalla: una sola frase (sr-only). El rol va en navy con subrayado acento (el acento sobre el azul
  del hero da ~1.1:1). "Hire Top 1% Talent in Mexico" pasa a subtítulo.
  [hero-section.component.ts](src/app/components/hero-section/hero-section.component.ts).
- **Done for you (nuevo, tras The Hirably Way):** 6 líneas + tabla comparativa (tabla ≥768px, bloques por fila en
  móvil; Sí/No como check/guion con texto para lectores). `data-section="done_for_you"`. Copy en
  `getDoneForYou()` / `getComparison()`. [done-for-you](src/app/components/done-for-you/done-for-you.component.ts).
- **Textos:** "Why you'll love Hirably", tarjetas Lifetime / Zero Recruitment Fees / First Shortlist in 5-7 Days,
  paso 3 "We Onboard in Days", stats (5-7 days, Zero recruitment fees), Why Nearshore (horarios, "Mexican",
  "Up to 70%"), tarjeta Recruitment ("Sourcing & Screening"), "30 days' notice", dirección del footer,
  bullets de Get a Quote (solo config) y meta/og/twitter description (sin "$0 upfront" ni em dash).
- **Ajuste hero:** "Hire Top 1% Talent in Mexico. Zero Recruitment Fees. Ever." en una sola línea (30px desktop;
  en móvil corta solo tras "Mexico."), 16px arriba y abajo: el hero baja de 1337 a 1257px (desktop).
  Calculadora: en el estado inicial la tarjeta blanca termina justo tras el switch "Specialized" (panel
  `lg:self-start`); el espacio total sigue reservado, así que al elegir rol se expande sin mover la página.
- **Hero v3:** titular en tres líneas "Need a" / [rol]? / "try hirably." (9 roles; se quitó Guidewire Developer),
  tamaño máximo con el rol más largo ("Customer Support Rep?") en UNA línea: ~104px a 1440, 28px a 390.
  "Need a"/"Need an" apilados: solo se desvanecen cuando cambia el artículo. "try hirably." en minúsculas,
  navy con el punto acento. La línea "Hire Top 1% Talent in Mexico. Zero Recruitment Fees. Ever." pasó del hero
  a la parte superior del trust bar, como entrada a los logos
  ([trust-bar.component.ts](src/app/components/trust-bar/trust-bar.component.ts)).
- **Done for you restyle:** mismo lenguaje que The Hirably Way (borde 2px acento, radio 12px, sombra
  `2px 2px 8px rgba(0,0,0,.25)`, números pastel grandes 01-06 detrás del borde superior, círculos de ícono
  teñidos abajo a la derecha; íconos reutilizados de The Hirably Way / Why you'll love, más laptop y personas).
  Entrada: el slide-in de Why you'll love (el componente extiende `WhyHirablyComponent`; `#heart` es un gancho
  invisible). Tabla con el mismo marco; encabezado de Hirably = logo; en móvil un bloque enmarcado por fila.
- **Done for you (2026-10-06):** se quitaron las 6 tarjetas numeradas (y sus datos en data.service.ts); la
  sección queda en eyebrow + titular + tabla, con el mismo espacio titular→contenido que el resto (64px).
  Contraste AA: valores de Hirably en navy (10.9:1), encabezados a 24px (acento 3.3:1, texto grande),
  guiones #8A8A8A (3.45:1 sobre blanco). Ya no extiende `WhyHirablyComponent`.
- **Roles del hero (2026-10-06):** nueva lista de 10 roles en `getHeroRoles()` (AI Research Engineer … Executive
  Assistant; "an" automático en AI Research Engineer, Accountant, Electrical Engineer, Executive Assistant). El más
  largo sigue siendo "Customer Support Rep?" (11.94em), así que el tamaño no cambia (`--hero-fit: 12.3`).
- **Entrada a los logos (2026-10-06):** "Want the top 1% of talent in Mexico? Zero recruitment fees. Ever." (Ever. en
  acento). Una línea en desktop (30px); en móvil corta tras "Mexico?", con tamaño fluido (máx. 20px) para que la
  primera frase quepa en una línea hasta 320px.
- **The Hirably Way, textos (2026-10-06):** subtítulo "You bring the role. We bring the person." (sin negrita);
  pasos "We Go Hunting" / "You Pick Your Favorite" / "We Take It From Here" con textos nuevos en
  `howItWorksStepsData`. Plazo de shortlist unificado a **3-7 días**: paso 02, tarjeta "First Shortlist in 3-7 Days",
  stats ("3-7 days to first shortlist") y bullet de Get a Quote ("First shortlist in 3-7 business days").
- **Tipografía grande que escala (2026-10-06, ajustada):** titular del hero dimensionado por el viewport
  (`min(7.35vw, 84px + 1.458vw, 112px)`, caja de 100vw): "Customer Support Rep?" ocupa ~88% del ancho en teléfonos y
  laptops, ~70% a 1920px, y deja de crecer en 1920px (112px). Títulos de sección con una regla compartida
  `.section-title` en [styles.scss](src/styles.scss): `clamp(32px, min(20px + 3.4vw, 36px + 1.9vw), 72.5px)`
  (~33px móvil, ~55px a 1024, ~63px a 1440, 72.5px desde 1920), caja de 92vw centrada (The Hirably Way, Done for you,
  Why you'll love, Pricing). Done for you mantiene su corte tras "Agencies find." desde 1024px. El título de Why
  nearshore conserva su tamaño y lugar originales (26/30/34px).

### 2026-09-28 — Why teams love Hirably: animación de entrada ✅

Una sola vez al entrar en pantalla (IntersectionObserver, 25 %): un corazón azul (#2291EA,
SVG inline absoluto junto a "love") hace pop 0 → 1 con rebote (0.5 s); las 6 cards entran con
fade + 40 px (columna izquierda desde la izquierda, derecha desde la derecha; en 3 columnas la
del medio sube desde abajo), 0.4 s cada una, escalonadas 0.08 s. El estado oculto inicial lo
pone el script, así que con `prefers-reduced-motion` (o sin JS) todo se ve en su sitio. Sin
layout shift ni scroll horizontal. Código en
[why-hirably.component.ts](src/app/components/why-hirably/why-hirably.component.ts).

### 2026-09-28 — The Hirably Way: animación del H saltando ✅

Al entrar la sección en pantalla (IntersectionObserver, una sola vez) el logomark H (SVG
inline copiado de `assets/logos/logo 2.svg`, ~51×48 px) cae sobre el card 01 y salta al 02 y
03 (0.6 s por salto, pausa 0.15 s, squash-and-stretch, el punto azul rebota al aterrizar). Cada
card recibe un glow azul que se queda. Aterrizajes medidos ≈ 0.52 s / 1.29 s / 2.05 s. Solo
transform/opacity y box-shadow, H en posición absoluta → sin layout shift. Posiciones medidas en
vivo (escalera en desktop, pila en móvil: salta hacia abajo). `prefers-reduced-motion`: H ya
sentado en el 03 y los 3 cards resaltados, sin animación. Código en
[how-it-works-steps.component.ts](src/app/components/how-it-works-steps/how-it-works-steps.component.ts).

### 2026-09-28 — Calculadora de tarifas en el hero ✅

**Qué se hizo:** el form "Let's Talk About Your Hiring Needs" del hero se reemplazó (mismo
lugar y tamaño de tarjeta) por `app-rate-calculator`
([rate-calculator.component.ts](src/app/components/rate-calculator/rate-calculator.component.ts)).
- **Datos:** [role-rates.ts](src/app/data/role-rates.ts) con 48 roles (bandas Hirably por
  nivel; niveles no ofrecidos se omiten), SOC y salario US por hora. US: BLS OEWS May 2025
  nacional; Entry = p25, Mid = mediana, Senior = p75. SDR y BDR usan banda conservadora
  (p10 / p25 / mediana). Las 30 SOC se verificaron contra api.bls.gov **y** la tabla nacional
  oficial (coincidencia exacta). Entry $11-13 para Data Entry, Administrative Assistant,
  Customer Support Rep y Community / Chat Moderator; "Data Engineer (Elasticsearch/K8s)" →
  "Data Engineer".
- **Cálculo:** Specialized +15 % en ambos extremos (redondeo a dólar); piso $11/h. Costo US =
  salario × 1.305 (payroll 9.1 % + beneficios 21.4 %, cargas ECEC junio 2026 Tabla 5
  reescaladas a salario con PTO). Vista por hora = total anual / 1,859 h trabajadas.
  Ahorro = 1 − (tope Hirably anual / costo US anual), tope 70 %; se oculta si ≤ 0.
- **Leads:** "See sample profiles" → email de trabajo (mismo validador del hero) + notas →
  POST a `environment.formspreeEndpoint` con rol, nivel, Specialized y especialidad +
  honeypot `_gotcha`; en éxito dispara `generate_lead('rate_calculator', 'sample_profiles')`.
  "Book a call" → `/contact/book-a-call` (no se tocaron contact-form ni booking).
- **Tracking:** `AnalyticsService.rateCalculation()` → evento `rate_calculation`
  (rol, nivel, specialized) tras ~0.8 s sin cambios; nada de lo que escribe el visitante.

**Verificación:** build + lint OK. 828 combinaciones (rol × nivel × specialized × vista) en
375/640/768/1178/1342 px: sin desbordes, piso y tope respetados, líneas US suman el total,
sin em dashes. Lead probado interceptando la petición (éxito, error, email personal).
**Pendiente:** prueba real contra Formspree tras el deploy y config de GTM (ver §7).

**Ajuste (mismo día) — layout desktop + selector de roles:** en ≥1024px el hero va apilado y
centrado (titular, subtítulo, stats) y la calculadora debajo (~1100px) en dos paneles:
izquierda = título, Role, Level, Specialized; derecha = vista, comparación, ahorro, letra chica
y botones (lado a lado). El panel izquierdo reparte su espacio (`justify-between`) para igualar
alturas. Móvil/tablet sin cambios. El selector abre mostrando solo categorías con su número de
roles (una abierta a la vez, arranca abierta la del rol elegido); al escribir busca en todas.
El `overflow-hidden` del hero pasó del `<section>` a la capa de formas decorativas para que el
desplegable no se corte en el borde inferior del hero.

**Ajuste — estado inicial + revelado:** la calculadora arranca sin rol ("Choose a role", Mid,
Specialized off, línea "Pick a role to see your rate next to a US hire."). En desktop se reserva
el tamaño completo desde el inicio: el panel de resultados existe pero es invisible e `inert`
(con datos sintéticos `LAYOUT_ROLE`, no un rol real), el panel izquierdo se ve como tarjeta
centrada (`translate`), y al elegir rol se desliza a la izquierda mientras resultados, fondo de
tarjeta y divisor aparecen (350 ms ease-out, solo transform/opacity; `motion-reduce` lo omite).
El fondo blanco de la tarjeta vive ahora dentro del componente (no en el wrapper del hero).
Altura del hero idéntica antes/después (1287.125 px a 1280/1440). Móvil/tablet: resultados
ocultos hasta elegir rol, luego fade 250 ms y scroll suave a las columnas. `rate_calculation`
se dispara por primera vez al elegir rol. `DEFAULT_RATE_SELECTION` ya no tiene rol.

**Ajuste — contexto de la calculadora en el lead de Book a Call:** "Book a call" en la
calculadora guarda en memoria (no en la URL) rol, nivel, specialized, specialty y estimado en
[calculator-context.service.ts](src/app/services/calculator-context.service.ts). El form de
`/contact/book-a-call` lo lee una sola vez y lo añade como campos invisibles `calculator_*` al
payload de Formspree (3 líneas añadidas en
[contact-form.component.ts](src/app/pages/contact-form/contact-form.component.ts); sin cambios
en campos visibles, validación, Cal.com ni endpoint). Si se llega a Book a Call sin la
calculadora, el payload es idéntico al de antes. Probado interceptando la petición.

### 2026-07-08 — Google Ads (conversiones) vía GTM: solo CSP (no-code) ✅

**Contexto:** Google Ads pedía pegar su etiqueta `gtag.js` (`AW-18242436369`) en el `<head>`.
**No se hizo así:** ya hay una etiqueta de Google (GTM `GTM-57R63H9H`) y Google pide "una sola
por página". La de Ads entra **por GTM** reutilizando el evento `generate_lead` que el sitio ya
emite → **sin instrumentación nueva en el código**.

**Qué se hizo (único cambio de código):** en [vercel.json](vercel.json) se añadieron a la CSP
los dominios de Ads — `script-src`: `www.googleadservices.com`, `googleads.g.doubleclick.net`;
`connect-src`: `googleads.g.doubleclick.net`, `www.google.com`, `www.googleadservices.com`;
`frame-src`: `td.doubleclick.net`. Sin esto la conversión se dispara en local pero el navegador
la **bloquea en producción**. `pnpm run lint`/`build` en verde.

**Docs:** [docs/GTM-SETUP.md § Paso 6](docs/GTM-SETUP.md) adelgazado a solo lo de código; issue
en `docs/TODO-DEV.md`.

**Auditoría de seguridad de esta sesión:**
- **Anti-bot:** careers ya tenía honeypot (`_gotcha`=`company`), rate-limit por IP y validación
  de CV. Se **añadió honeypot `_honeypot`→`_gotcha` a los forms de `/contact/:type`**
  ([contact-form.component.ts](src/app/pages/contact-form/contact-form.component.ts) + `.html`).
- **Bug fix — leads de contacto no llegaban a Formspree:** el POST en `onContinue` estaba
  atado a `takeUntil(destroy$)`; al navegar al calendario el componente se destruía y
  **abortaba la petición** antes de que Formspree la recibiera (Cal sí funcionaba porque manda
  su propio email). Se sacó el POST del ciclo de vida → los 4 forms de contacto ahora registran
  el lead. **Validar:** enviar un form de contacto y ver el submission en Formspree `xzdjkqnd`.
- **Bug fix (sistémico) — timeout sin rastrear en `EngagementTrackerService`:** el
  `setTimeout(startSections, 300)` de `startPage()` (corre en **cada** navegación) no se
  guardaba en `timers`, así que `reset()` no lo cancelaba → en navegación rápida dejaba un
  `IntersectionObserver` huérfano, y además corría dentro de la zona (CD extra). Se rastrea en
  `timers` y se movió a `runOutsideAngular`. Auditoría confirmó que el patrón HTTP-then-navigate
  no se repite en ningún otro flujo.
- **XSS/inyección:** limpio. Angular auto-escapa interpolación; sin `bypassSecurityTrust`,
  `[innerHTML]` con datos de usuario, ni `eval` (el único `innerHTML=''` limpia el embed de
  Cal). Validador de work-email por `Set` (sin ReDoS). Sin secretos en el bundle/logs.
- **Hardening pendiente (no explotable hoy):** HSTS ausente, `ADMIN_TOKEN` compare no
  constant-time, CSP con `unsafe-inline/eval`, `/api/cv` sin auth. Todo en TODO-DEV §P1.5.

**Pendiente (panel, dueño):** acción de conversión en Ads + tags en GTM. **Deploy antes de
publicar los tags.**
**Cómo validar:** deploy → GTM Preview → una reserva de prueba dispara la conversión; consola
sin errores de CSP hacia `googleadservices.com`/`doubleclick`.

### 2026-07-04 — Careers: CV en Blob privado + URLs prefirmadas ✅

**Contexto / diagnóstico (subida de CV rota en producción):** en
`hirablystaffing.com` la subida fallaba con CORS + `400 "Cannot get store id
from token or header"`. Se descartó CSP (el `PUT` sí llegaba al gateway
`https://vercel.com/api/blob`, host normal del SDK `@vercel/blob` v2). Raíz en
dos capas: **(1)** `BLOB_READ_WRITE_TOKEN` estaba **vacío/incorrecto en
Production** → se corrigió en Vercel (env var + redeploy); **(2)** el **store se
había cambiado a acceso privado**, pero el cliente subía con `access: 'public'`
→ `"Cannot use public access on a private store"`. Se verificó el backend
llamando al endpoint real: genera client tokens válidos con el store id correcto
(`dk19jM6RLlIDZDWz`). Decisión: **mantener el store privado** (PII) y adaptar el
código — cierra el §5 del TODO-DEV.

**Qué se hizo:**
- **Subida privada.** [careers.service.ts](src/app/services/careers.service.ts):
  `upload(..., { access: 'private' })`. Como un blob privado no abre por su URL,
  `uploadCv` ahora devuelve un enlace estable `…/api/cv?p=<pathname>` (usando
  `DOCUMENT.defaultView.location.origin`), que es el que viaja en el email de
  Formspree.
- **Ruta nueva [api/cv.ts](api/cv.ts).** En cada apertura emite una **URL
  prefirmada de 5 min** (`issueSignedToken` + `presignUrl` con el RW token
  server-side) y redirige (302). Rate-limit 60/h por IP reusando
  [_rate-limit.ts](api/_rate-limit.ts). El `pathname` (con sufijo aleatorio) actúa
  como capability URL; el blob nunca es público y queda margen para gating
  admin/logging/revocación.
- **CSP.** Se añadió `https://*.blob.vercel-storage.com` (host de stores privados)
  a `connect-src` en [vercel.json](vercel.json).

**Verificación:** `npx tsc -p api/tsconfig.json --noEmit` limpio; `issueSignedToken`
/`presignUrl`/`res.redirect(302,url)` confirmados en runtime/tipos.
**Cómo validar:** deploy → subir un CV en `/careers` → el email trae
`…/api/cv?p=…`; al abrirlo redirige al PDF (URL prefirmada 5 min) y el store
permanece privado.

### 2026-07-04 — UI responsive: breakpoints por-componente (hero + how-it-works) ✅

**Qué se hizo:**
- **Hero — corte a 1178px:** el layout de 2 columnas (headline + form) dejó de activarse
  en `md`/`lg` y ahora lo hace en **1178px** vía variante arbitraria `min-[1178px]:` (sin
  tocar `tailwind.config.js`, para no alterar otros componentes). Debajo de 1178 se usa el
  diseño "chico" (una columna, centrado): el **formulario recupera su ancho cómodo**
  (`max-w-[460px]`, `p-6`) en vez de la vista media flaca/alargada, y el **social proof** se
  fuerza a un solo renglón en la vista grande (`min-[1178px]:flex-nowrap`) con gap reducido
  en la chica. Además se subió el **top-padding** del contenedor
  (`pt-[140px] md:pt-[164px] lg:pt-[178px]`) para despegar el form card del navbar.
  [hero-section.component.html](src/app/components/hero-section/hero-section.component.html).
- **How It Works — corte a 1300px:** la escalera horizontal se apretaba entre 1024–1300. El
  interruptor stack↔escalera pasó de `lg` (1024) a **1300px** (`min-[1300px]:`) en el HTML y
  en los `stepOffsets` del
  [how-it-works-steps.component.ts](src/app/components/how-it-works-steps/how-it-works-steps.component.ts).
  Debajo de 1300 se mantiene la pila vertical legible; la escalera diagonal solo aparece
  cuando cabe. Header/tipografía sin cambios (fuera del alcance).

**Cómo validar:** `pnpm start` → redimensionar alrededor de 1178px (hero pasa a 1 columna,
social proof en un renglón, form ancho) y 1300px (how-it-works pasa de pila vertical a
escalera). Ningún otro componente cambia (variantes arbitrarias, config global intacta).

### 2026-06-19 — UI: navbar equitativo + carrusel del trust bar ✅

**Qué se hizo:**
- **Navbar — centrado real:** el contenedor pasó de `flex justify-between` (con links en
  `flex-1 justify-center`) a **grid `grid-cols-[1fr_auto_1fr]`**. Como las zonas izquierda
  (logo, `justify-self-start`) y derecha (CTA+hamburguesa, `justify-self-end`) son ambas
  `1fr`, la zona central (links, `auto`) queda en el **centro real** de la página, no entre
  dos anchos distintos. Adiós al descentrado aparente. [navbar.component.html](src/app/core/navbar/navbar.component.html).
- **Trust bar — carrusel marquee:** se reemplazó el `flex-wrap` estático por el **mismo
  patrón del hero** (wrapper `overflow-hidden` + máscara de gradiente + `flex animate-marquee`
  con `width: max-content`). Los placeholders se duplican (`marqueeLogos` = set ×2) para que
  el `translateX(-50%)` del keyframe `marquee` haga loop sin costura.
  [trust-bar.component.ts](src/app/components/trust-bar/trust-bar.component.ts). Pendiente solo
  cambiar placeholders por logos reales (dueño).

**Cómo validar:** `pnpm start` → navbar con links centrados respecto a la página en desktop;
trust bar con los placeholders desplazándose en loop continuo.

### 2026-06-19 — Páginas legales + Data Layer (conversión única) + roles beige ✅

**Qué se hizo:**
- **Privacy Policy + Terms of Service:** dos componentes standalone lazy en
  `src/app/pages/legal/`, con su propio Title/Meta y scroll-to-top, banner visible de
  "template — review with legal counsel". Rutas `/privacy-policy` y `/terms-of-service`
  en [app-routing.module.ts](src/app/app-routing.module.ts); los 4 enlaces del footer
  (2 móvil + 2 desktop) pasaron de `href="#"` a `routerLink`. Añadidas al
  [sitemap.xml](src/sitemap.xml) y tipo de página `'legal'` en analytics/app.component.
- **Data Layer — análisis + modelo de conversión única:** se detectó que el form solo se
  envía al reservar en Cal.com, por lo que `form_submit` y `generate_lead` eran la misma
  acción (doble conteo) y `button_click` no se emitía. Se **eliminaron `form_submit` y
  `button_click`**; `generate_lead` (`source = 'cal_booking'`) queda como única conversión.
  Se generó [docs/GTM-SETUP.md](docs/GTM-SETUP.md) reconciliado con el código (reemplaza
  Pasos 3–7 del Data Layer.docx).
- **Roles (department) — fondo beige:** secciones "Roles we fill", "Salary comparison" y
  "FAQ" de [department-page.component.html](src/app/pages/department/department-page.component.html)
  cambiaron `bg-white` → `bg-floral-white`; las tarjetas blancas quedan como cards sobre beige.

**Cómo validar:** `pnpm start` → footer enlaza a las dos páginas legales; `/roles/technology`
sin bandas blancas; en consola `window.dataLayer` ya no muestra `form_submit`/`button_click`
y sí `generate_lead` al completar una reserva.

### 2026-06-18 — Cierre de reorder (Fase B) + limpieza de ESLint a 0 ✅

**Qué se hizo:**
- **Reorder cerrado:** se dejó de renderizar `<app-all-included-platform>` en
  [home.component.html](src/app/pages/home/home.component.html) (componente **no** borrado,
  solo comentado; se reactiva descomentando). Services se mantiene en su posición. Orden
  final: Hero → Trust bar → Services → Why Nearshore → How It Works → Why Hirably →
  Roles → Pricing. Solo falta la Trust bar (logos del dueño).
- **Verificación Fase B:** se confirmó que el contenido de Fase B ya estaba en código
  (pricing $799 EOR + bullets, "Starting at $3,999", hero headline, Pay→Payroll,
  "Zero Noise", "4% acceptance rate", copy fixes). No requería cambios.
- **ESLint: de 100 errores a 0.** En pasos:
  - **Control flow** (`*ngIf/*ngFor/ngSwitch` → `@if/@for/@switch`) vía schematic
    `ng generate @angular/core:control-flow`. Se corrigieron a mano los `track` (el
    schematic generaba `track trackByX($index, item)`, se cambió a la expresión directa,
    p. ej. `track link.label`) y se eliminaron los `trackBy*` ya sin uso.
  - **`inject()`** en vez de inyección por constructor en 15 archivos (el schematic
    `@angular/core:inject` no existe en Angular 17.3 → conversión manual).
  - **Accesibilidad:** elementos `(click)` no enfocables → `<button type="button">`
    (navbar logo/links/CTAs, back-to-home del form) o `role`+`tabindex`+`keydown` en
    los spans de roles-section.
  - **Tipos:** `{ [key: string]: T }` → `Record<string, T>` en
    [data.service.ts](src/app/services/data.service.ts).

**Build de desarrollo: OK. `pnpm run lint`: 0 errores.**
**Cómo validar:** `pnpm start` → el home ya no muestra la sección All-included; el resto
se ve igual; navbar (logo + links + CTA) es navegable con teclado (Tab + Enter/Espacio).

### 2026-06-16 — FASE A: Data Layer / GTM (todos los eventos en código) ✅

**Qué se hizo:** se instrumentó el sitio para Google Tag Manager poblando
`window.dataLayer`, de forma idiomática para SPA Angular (servicio + router events +
IntersectionObserver), en vez del `hirably-datalayer.js` global que sugería el doc.
**Build de producción: OK.** Pendiente: validación en GTM Preview/GA4 y config del panel (dueño).

| Evento | Disparador | Dónde quedó |
|--------|-----------|-------------|
| `page_data` | cada `NavigationEnd` (incl. carga inicial) | [app.component.ts](src/app/app.component.ts) → `AnalyticsService.pageData` |
| `cta_click` | handlers de CTAs | [navbar](src/app/core/navbar/navbar.component.ts), [hero](src/app/components/hero-section/hero-section.component.ts), [pricing](src/app/components/pricing-section/pricing-section.component.ts) |
| `contact_click` | clic en `tel:` / `mailto:` | [footer.component.html](src/app/core/footer/footer.component.html) + [contact-form](src/app/pages/contact-form/contact-form.component.ts) |
| `outbound_click` | clic en LinkedIn (externo) | [footer.component.html](src/app/core/footer/footer.component.html) |
| `form_start` | primer `focusin` del formulario | [contact-form.component.ts](src/app/pages/contact-form/contact-form.component.ts) (`onFormStart`) |
| `form_submit` | éxito de envío a Formspree | [contact-form.component.ts](src/app/pages/contact-form/contact-form.component.ts) |
| `generate_lead` | éxito de envío (conversión) | [contact-form.component.ts](src/app/pages/contact-form/contact-form.component.ts) |
| `scroll_depth` | 25/50/75/90/100 % | [engagement-tracker.service.ts](src/app/services/engagement-tracker.service.ts) |
| `time_on_page` | 30/60/120/180 s | [engagement-tracker.service.ts](src/app/services/engagement-tracker.service.ts) |
| `section_view` | sección ≥30 % visible | observer sobre `[data-section]` (raíces de secciones) |
| `page_not_found` | `ngOnInit` de la 404 | [not-found.component.ts](src/app/pages/not-found/not-found.component.ts) |

**Archivos nuevos:** `analytics.service.ts`, `engagement-tracker.service.ts`.
**Refactor:** se eliminó el `pushGtmEvent` y el `declare dataLayer` duplicado del
contact-form; ahora todo pasa por `AnalyticsService`.
**Cómo validar:** `pnpm start` → consola → `window.dataLayer` debe ir recibiendo los
eventos al navegar, hacer clic en CTAs, enfocar el formulario, hacer scroll y completar
una reserva. Luego confirmar en GTM Preview / GA4 DebugView.

### 2026-06-16 — Migración npm → pnpm ✅
Se cambió el gestor de paquetes a pnpm. Se aprobaron los build scripts nativos
(`esbuild`, `sharp`) en [pnpm-workspace.yaml](pnpm-workspace.yaml). `package-lock.json`
eliminado; lockfile ahora es `pnpm-lock.yaml`.
