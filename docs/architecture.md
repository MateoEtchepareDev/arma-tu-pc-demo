# Arquitectura

### Descripción breve

- Configurador "Armá tu PC" para tiendas de hardware de Argentina: el cliente elige componente por componente (procesador, motherboard, RAM, placa de video, almacenamiento, refrigeración, fuente y gabinete) y el sistema muestra solo lo que es compatible con lo que ya eligió y está en stock.

- Vista previa del equipo armado: un dibujo lateral del gabinete a través del vidrio templado, donde cada pieza aparece a medida que se elige, con sus medidas reales (largo de la placa de video, formato de la motherboard, altura del cooler, radiador, cantidad de módulos de RAM y de discos). Alternativa: vista esquema de la motherboard.

- Asesor experto en hardware integrado (chatbot) que conoce el stock y el build actual del cliente, recomienda productos concretos y carga configuraciones completas con un clic.

- Es una demo funcional para presentar la propuesta a tiendas: el stock es un archivo JSON. No incluye checkout: el cierre es por WhatsApp, link o cotización en PDF, y cada tienda lo conecta a su propio circuito de venta.

### Problema que resuelve

- Armar una PC exige conocimiento técnico (sockets, DDR4 vs DDR5, formatos, largos, potencia). Los clientes compran piezas incompatibles, consultan por WhatsApp antes de comprar o abandonan la compra.

- Los configuradores existentes en tiendas argentinas filtran por compatibilidad básica pero no explican **por qué** algo no entra, no muestran cómo queda el equipo y no ofrecen asesoramiento.

- Para la tienda, cada consulta pre-venta consume tiempo de un vendedor. El asesor con IA resuelve las consultas frecuentes ("¿me alcanza la fuente?", "armame algo para 1440p con $X") usando el stock real, y deja al vendedor las ventas complejas.

### Requisitos

#### Funcionales

1. Selección guiada por categoría en orden de armado: procesador → motherboard → RAM → placa de video → almacenamiento → refrigeración → fuente → gabinete. Al elegir una pieza, el sistema avanza a la siguiente categoría vacía.

2. Una sola pieza por categoría, salvo **RAM** y **almacenamiento**, que admiten varias unidades (varios kits o discos, incluso repetidos).

3. Verificación de compatibilidad entre piezas:
   - Socket del procesador = socket de la motherboard.
   - Tipo de memoria (DDR4/DDR5) compatible con motherboard y procesador.
   - Formato de motherboard (ATX/mATX/ITX) admitido por el gabinete.
   - Largo de la placa de video ≤ máximo del gabinete.
   - Altura del cooler de aire o tamaño del radiador ≤ máximo del gabinete.
   - Socket soportado por el cooler.
   - Formato de fuente (ATX/SFX) admitido por el gabinete.
   - Potencia de la fuente ≥ consumo estimado (error) y ≥ potencia recomendada (advertencia).

4. Verificación de capacidad para piezas múltiples:
   - Suma de módulos de RAM ≤ slots de la motherboard.
   - No combinar DDR4 con DDR5; advertencia al combinar kits distintos.
   - Discos NVMe ≤ ranuras M.2 de la motherboard.
   - Discos SATA ≤ bahías del gabinete.

5. Los límites se **bloquean al agregar**, no se informan después: no existe un build que supere la capacidad o combine piezas incompatibles. Las opciones que no entran se ocultan por defecto; al mostrarlas, cada una explica el motivo. Esto vale para la lista, las tarjetas del chat, las configuraciones sugeridas y los builds guardados.

6. Requisitos condicionales: la placa de video es obligatoria si el procesador no tiene video integrado; el cooler es obligatorio si el procesador no incluye cooler de caja.

7. Stock: un producto sin stock no se puede agregar; no se pueden agregar más unidades de las disponibles; stock bajo (≤ 3) se marca como "Últimas N".

8. Estimación de consumo (`75 W + pico del CPU + TDP de la GPU + 5 W por kit o disco extra`) y fuente recomendada (`consumo × 1,4`, redondeado a 50 W, mínimo 450 W).

9. Vista previa del equipo que refleja cada pieza elegida, su estado (correcto / advertencia / incompatible) y permite elegir una categoría tocando la pieza.

10. Resumen del build con foto, nombre, cantidad y precio de cada pieza, lista de problemas, piezas faltantes y total.

11. Compartir el build sin base de datos:
    - **Consultar por WhatsApp**: abre WhatsApp con el detalle, el total y el link (al número de la tienda si está configurado en `NEXT_PUBLIC_STORE_WHATSAPP`).
    - **Copiar link**: `/?b=id1,id2,…` reconstruye el mismo build (saneado contra el stock actual) en cualquier dispositivo.
    - **Cotización PDF**: hoja de impresión con tienda, fecha, piezas, cantidades, precios, total y link; se guarda con "Guardar como PDF" del navegador.

12. Asesor experto (chat):
    - Conversación de ejemplo precargada, siempre visible.
    - Modo en vivo opcional con un modelo gratuito de OpenRouter.
    - El asesor recibe en cada mensaje el stock completo y el build actual auditado.
    - Las respuestas mencionan productos como tarjetas con foto, precio y botón "Agregar".
    - Las propuestas completas se pueden cargar con un clic ("Cargar esta configuración").

13. Persistencia del build en el navegador (`localStorage`) entre visitas.

14. Tema claro y oscuro: por defecto según el sistema operativo, con selector manual que se recuerda.

15. Nombre de la tienda configurable por variable de entorno (marca blanca).

16. Foto de producto: usa la imagen provista por la tienda (`image`) o, si no hay, un render ilustrado generado a partir de las especificaciones.

17. Panel **Armado rápido**, abierto desde el encabezado (a la izquierda del experto): desplegable en tablet y escritorio, hoja bajo el encabezado en el celular. Contiene los puntos 17 a 19.

    Presupuesto: campo opcional (se recuerda) con barra de uso, monto restante o excedido, precio de cada base marcado si lo supera, y aviso en cada producto que lo haría superar.

18. Bases para empezar (`lib/presets.ts`): Oficina, Gamer 1080p, Gamer 1440p, Edición y streaming, Tope de gama. Se cargan saneadas contra el stock.

19. **Completá mi build** (`lib/autocomplete.ts`, sin IA): completa las categorías faltantes con piezas compatibles y en stock. Reparte el presupuesto restante entre procesador, placa de video, RAM y almacenamiento; para motherboard, cooler, fuente y gabinete elige la opción más barata sin advertencias. Agrega placa de video si el presupuesto lo permite (≥ $900.000); si no, prefiere un procesador con video integrado.

20. Balance procesador / placa de video: cada uno tiene una gama 1–5 en el stock; una diferencia de 2 o más genera una advertencia (no bloquea).

21. Comparar configuraciones: **maqueta de interfaz** en `/mockup/comparar` con las dos propuestas del asesor lado a lado (piezas que cambian, total, consumo, estado y botón para elegir una). Todavía no está conectada al flujo.

22. Filtro por marca en cada categoría (selección múltiple; sin selección se ven todas). Las placas de video se filtran por fabricante del chip (NVIDIA, AMD, Intel). Cada marca muestra cuántas opciones compatibles tiene; las que no tienen ninguna quedan deshabilitadas. Lo ya elegido se ve siempre.

#### No funcionales

1. **Mobile-first**: diseñado primero para teléfonos (columna única, pestañas deslizables, barra inferior fija con total y acceso al experto, chat a pantalla completa); escala a tablet (chat como panel lateral) y escritorio (tres columnas con chat fijo).
2. **Despliegue simple**: un solo proyecto en Vercel, sin base de datos ni servicios externos obligatorios.
3. **Seguridad**: la API key de OpenRouter vive solo en el servidor; el cliente nunca la recibe.
4. **Accesibilidad**: navegación por teclado (incluidas las piezas del dibujo), foco visible, textos alternativos, respeto de `prefers-reduced-motion`, objetivos táctiles ≥ 36–44 px.
5. **Costo cero** en modo demo; costo cero con modelos `:free` de OpenRouter en modo en vivo.
6. **Calidad verificable**: la lógica de dominio (`lib/`) tiene tests automáticos; cada push corre chequeo de tipos, tests y build en GitHub Actions.

### Stack tecnológico

## Frontend

- **Next.js 16 (App Router):** estructura de la aplicación, renderizado de la página y rutas de API en el mismo proyecto.
- **React 19:** interfaz y estado del configurador (componentes cliente).
- **TypeScript:** tipado del modelo de productos, del build y de las reglas.
- **CSS plano con tokens de diseño:** sin framework de UI. Variables CSS semánticas para tema claro/oscuro, media queries `min-width` y container queries para el diseño mobile-first.
- **SVG:** vista previa del gabinete, esquema de motherboard y renders de producto, generados en código a partir de los datos.
- **next/font:** tipografías Archivo (variable con eje de ancho) e IBM Plex Mono, servidas desde el mismo dominio.

## Backend

- **Route Handler de Next.js (`/api/chat`):** proxy hacia OpenRouter que arma el prompt del sistema, sanea la entrada y convierte el stream SSE del modelo en un stream de texto plano.
- **Runtime Node.js** en funciones serverless de Vercel.

## Base de datos

- **Sin base de datos.** El stock es un archivo JSON (`data/stock.json`) incluido en el bundle.
- El build del cliente se guarda en `localStorage` del navegador.
- Ver [Modelo de datos](#modelo-de-datos) para el esquema actual y el esquema propuesto para producción.

## Inteligencia artificial

- **OpenRouter:** API compatible con OpenAI que da acceso a modelos gratuitos. Por defecto `openrouter/free` (elige un modelo gratuito disponible); configurable con `OPENROUTER_MODEL`.

## Despliegue

- **Vercel:** importación directa del repositorio, sin configuración adicional.
- **Variables de entorno:** `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `NEXT_PUBLIC_STORE_NAME`, `NEXT_PUBLIC_STORE_WHATSAPP`, `SITE_URL` (todas opcionales).

## Calidad

- **Vitest:** tests de la lógica de `lib/` (`tests/`): reglas, capacidad, consumo, saneamiento, bases, autocompletado, conversación de ejemplo y links.
- **GitHub Actions** (`.github/workflows/ci.yml`): `typecheck`, `test` y `build` en cada push y pull request.

### Arquitectura del proyecto

# Capas

- **Datos (`data/`)**: el stock. Única fuente de productos.
- **Dominio (`lib/`)**: lógica pura, sin React. Tipos, catálogo, motor de compatibilidad, prompt del asesor, derivaciones visuales. Se usa tanto en el cliente como en el servidor.
- **Componentes (`components/`)**: UI en React. Leen el dominio, no contienen reglas de negocio.
- **App (`app/`)**: punto de entrada de Next.js: layout, página y ruta de API.

```text
app/
  layout.tsx              fuentes, metadatos, script de tema previo al pintado
  page.tsx                componente servidor: carga el stock y detecta si la IA está activa
  mockup/comparar/        maqueta: comparar dos configuraciones
  globals.css             tokens de diseño (claro/oscuro) y estilos mobile-first
  api/chat/route.ts       proxy a OpenRouter → stream de texto
components/
  Configurator.tsx        estado del build, operaciones (agregar/quitar/cargar), layout
  PcView.tsx              vista lateral del gabinete (firma visual)
  Board.tsx               vista esquema de la motherboard
  ProductList.tsx         lista filtrada/ordenada, motivos de incompatibilidad, cantidades
  ProductArt.tsx          foto del producto o render ilustrado
  ChatPanel.tsx           chat + renderizador de **negritas**, listas, [[id]] y [[build:…]]
  ThemeToggle.tsx         selector de tema
  Planner.tsx             presupuesto, bases y "Completá mi build"
  QuotePrint.tsx          hoja de cotización (solo al imprimir)
  CompareView.tsx         tabla de comparación (maqueta)
lib/
  types.ts                modelo de datos
  catalog.ts              categorías, formato de precios, chips de especificaciones
  compat.ts               reglas de compatibilidad y capacidad, consumo, auditoría
  prompt.ts               prompt del sistema del asesor
  demo-chat.ts            conversación de ejemplo
  visual.ts               colores por marca/fabricante, textos de los renders
  config.ts               configuración de marca blanca
  presets.ts              bases para empezar
  autocomplete.ts         "Completá mi build"
  share.ts                link, texto y URL de WhatsApp
data/
  stock.json              inventario
tests/                    tests de lib/ (Vitest)
```

# Motor de compatibilidad (`lib/compat.ts`)

- `auditBuild(selected)` devuelve **todos** los problemas del build. Cada problema (`Issue`) indica su nivel, el texto, las categorías y los **ids de producto** involucrados.
- `checkCandidate(producto, selected)` responde "¿qué problemas introduce agregar este producto?": audita el build hipotético con el producto agregado (o reemplazado) y se queda con los problemas que lo mencionan. Una sola fuente de verdad para la lista de productos, la vista previa y el resumen.
- Las reglas de pares (`PAIR_RULES`) se declaran una vez: `{ a: "gpu", b: "case", level: "error", test }`. Se evalúan para cada combinación de piezas, así que funcionan igual con piezas múltiples.
- Las reglas de capacidad (RAM, M.2, SATA) y de potencia se evalúan sobre el build completo.
- `addBlockReason(producto, selected)` es la **única puerta** para agregar: stock disponible + `checkCandidate`. La usan la lista, las tarjetas del chat y `addProduct`; si devuelve un motivo, la acción se rechaza y se muestra el motivo.
- `sanitizeBuild(build)` reconstruye un build agregando pieza por pieza a través de esa puerta y descarta lo que no entra. Se aplica al leer `localStorage` y al cargar una configuración sugerida.

### Modelo de datos

El stock es un único archivo `data/stock.json` con esta forma:

```json
{
  "updatedAt": "2026-12-06T10:00:00-03:00",
  "currency": "ARS",
  "products": [ { "...": "Product" } ]
}
```

## Product (común a todas las categorías)

Representa un producto a la venta.

Campos principales:

- id (único y estable; el asesor y el build lo referencian)
- category (`cpu` | `motherboard` | `ram` | `gpu` | `storage` | `cooler` | `psu` | `case`)
- brand
- name
- price (ARS, entero)
- stock (unidades disponibles; 0 = sin stock)
- image (opcional: URL absoluta o ruta en `/public`; si falta se dibuja un render)
- specs (según la categoría, ver abajo)

---

## specs de Procesador (`cpu`)

- socket (AM4, AM5, LGA1700, LGA1851)
- cores, threads
- boostGHz
- tdp (W, nominal)
- powerW (W, pico realista; se usa para dimensionar la fuente)
- igpu (tiene video integrado)
- includesCooler (trae cooler de caja)
- memory (tipos soportados: `["DDR5"]`, `["DDR4","DDR5"]`)

---

## specs de Motherboard (`motherboard`)

- socket
- chipset
- formFactor (`ATX` | `mATX` | `ITX`)
- memoryType (`DDR4` | `DDR5`)
- memorySlots (cantidad de slots de RAM)
- m2Slots (ranuras M.2)
- wifi

---

## specs de Memoria RAM (`ram`)

- type (`DDR4` | `DDR5`)
- capacityGB (total del kit)
- modules (formato `"2×16"`: cantidad × GB por módulo)
- speed (MT/s)
- cl (latencia)

---

## specs de Placa de video (`gpu`)

- chip (ej. `RTX 5070`, `RX 9070 XT`, `Arc B580`; define el fabricante y sus colores)
- vramGB
- lengthMm
- tdp (W)

---

## specs de Almacenamiento (`storage`)

- kind (`NVMe` | `SATA SSD` | `HDD`; NVMe ocupa una ranura M.2, el resto una bahía SATA)
- capacityGB
- readMBs
- iface

---

## specs de Refrigeración (`cooler`)

- kind (`Aire` | `AIO`)
- sockets (sockets soportados)
- tdpRating (W que puede disipar)
- heightMm (solo aire)
- radiatorMm (solo AIO: 240, 360)

---

## specs de Fuente (`psu`)

- watts
- rating (`80+ Bronze` | `80+ Gold` | `80+ Platinum`)
- modular
- formFactor (`ATX` | `SFX`)

---

## specs de Gabinete (`case`)

- boards (formatos de motherboard admitidos)
- maxGpuMm
- maxCoolerMm
- maxRadiatorMm
- psu (formatos de fuente admitidos)
- fans (ventiladores incluidos)
- sataBays (bahías para discos SATA)

---

## Build (estado del cliente)

Representa la PC que está armando el cliente. Se guarda en `localStorage` (clave `arma-tu-pc:build:v2`) y se envía al servidor en cada consulta al asesor.

```ts
type Build = Partial<Record<Category, string[]>>;
// { cpu: ["cpu-r5-7600"], ram: ["ram-ddr5-32-6000", "ram-ddr5-32-6000"], ... }
```

- Cada categoría es una lista de ids. Las categorías simples tienen como máximo un id; RAM y almacenamiento admiten varios (ids repetidos = varias unidades del mismo producto).
- Solo se guardan ids: precios y especificaciones siempre salen del stock vigente.

---

## Issue (resultado de la auditoría)

- level (`error` | `warn`)
- text (mensaje para el cliente)
- cats (categorías afectadas; colorean pestañas, piezas del dibujo y filas del resumen)
- ids (productos involucrados; definen qué candidatos quedan bloqueados)
- requirement (opcional: falta una pieza obligatoria; nunca bloquea candidatos)

---

## ChatMessage

- role (`user` | `assistant`)
- content (texto; el asesor usa los tokens `[[id]]` y `[[build:…]]`, ver `api-contract.md`)
- demo (opcional: pertenece a la conversación de ejemplo y nunca se envía al modelo)

---

## Modelo propuesto para producción (PostgreSQL)

Cuando la tienda conecte su sistema real, el JSON se reemplaza por tablas. `lib/catalog.ts` es el único lector del stock, así que el cambio queda acotado.

```text
Product          id (PK), category, brand, name, price, stock, image_url, specs (JSONB), active, updated_at
SavedBuild       id (PK), share_code (único), items (JSONB = Build), total, created_at
ChatSession      id (PK), saved_build_id (FK nullable), created_at, ip_hash
ChatMessageLog   id (PK), session_id (FK), role, content, model, tokens, created_at
```

- `specs` como JSONB mantiene un esquema por categoría sin una tabla por tipo.
- `SavedBuild` permite compartir un build por link y retomarlo en otro dispositivo.
- `ChatSession` / `ChatMessageLog` permiten medir consultas, conversión y costo del asesor.

### Ciclo de vida de una request

## 1. Carga de la página

1. El navegador pide `/`. `app/page.tsx` (componente servidor, dinámico) lee `data/stock.json` y verifica si existe `OPENROUTER_API_KEY` **sin exponer su valor**: solo pasa `aiEnabled: true/false`.
2. `app/layout.tsx` inyecta un script mínimo en `<head>` que fija `data-theme` (preferencia guardada o la del sistema) antes del primer pintado, evitando el parpadeo de tema.
3. El HTML llega con el configurador vacío. Al hidratar, `Configurator` toma el build del link (`?b=…`) si existe, si no el de `localStorage`, y lo sanea con `sanitizeBuild`. Luego quita `?b` de la URL y, en pantallas ≥ 1280 px, abre el chat.

## 2. Elegir un componente

1. El cliente abre una categoría (pestaña, fila del resumen o pieza del dibujo).
2. `ProductList` evalúa `checkCandidate` para cada producto de la categoría contra el build actual → oculta los incompatibles o muestra el motivo.
3. "Agregar" actualiza el `Build` (reemplaza en categorías simples, suma en RAM/almacenamiento).
4. `selectedFrom` resuelve los ids a productos → `auditBuild` recalcula los problemas → se actualizan estados de pestañas, piezas del dibujo, resumen, consumo y total.
5. Si la categoría es simple, el foco pasa a la siguiente categoría vacía.
6. El build se guarda en `localStorage`.

Todo ocurre en el navegador: no hay requests al servidor al armar la PC.

## 3. Consulta al asesor (modo en vivo)

```text
Cliente (ChatPanel)                 Servidor (/api/chat)                   OpenRouter
───────────────────                 ────────────────────                   ──────────
POST { messages, build }  ───────►  1. sin API key → 503
                                    2. valida JSON; filtra roles,
                                       últimos 12 mensajes, 2000 chars c/u
                                    3. reconstruye el build desde ids
                                       (el cliente no puede inyectar datos)
                                    4. arma prompt del sistema:
                                       persona + reglas + build auditado
                                       + stock completo
                                    5. POST /chat/completions stream ───►
                                                                    ◄───  SSE: data: {delta}
                                    6. SSE → texto plano
           ◄─── stream de texto ─── (ignora keep-alives, reenvía errores)
7. agrega el texto al último mensaje
   a medida que llega
8. renderiza [[id]] como tarjeta
   y [[build:…]] como build cargable
```

En modo demo (sin API key) el cliente no llama al servidor: responde con un mensaje fijo que explica que es una demo.

## 4. Cargar una configuración sugerida

1. La tarjeta audita la propuesta por sí sola: si tiene incompatibilidades, las lista y el botón queda deshabilitado ("No se puede cargar").
2. El cliente toca "Cargar esta configuración".
3. `buildFromIds` agrupa los ids por categoría y `sanitizeBuild` descarta lo que no entre (sin stock, sobre capacidad); si se descartó algo, se avisa.
4. Se repite el paso 2.4 del ciclo anterior: auditoría, dibujo, resumen.

### Casos de uso

## Cliente

### CU1 - Armar una PC desde cero

El cliente elige un procesador; el sistema pasa a motherboard y muestra solo las del mismo socket. Continúa pieza por pieza viendo cómo se arma el equipo en la vista del gabinete, hasta que el resumen indica "Todo compatible" y consulta por WhatsApp.

### CU2 - Entender por qué una pieza no entra

El cliente eligió un gabinete compacto y quiere una placa de video grande que no aparece. Activa "Mostrar incompatibles" y ve: "La placa mide 348 mm; el gabinete admite hasta 330 mm". Cambia el gabinete o elige otra placa.

### CU3 - Sumar memoria y almacenamiento

El cliente agrega un segundo kit de RAM con el botón "+" y un disco HDD para archivos. El resumen muestra "2× Flare X5 32 GB" y los slots ocupados ("4 de 4 slots"). Al llegar al límite de slots, ranuras M.2 o bahías, el "+" se deshabilita ("No hay más lugar para RAM: … tiene 4 slots") y las tarjetas del chat muestran "No entra": nunca se llega a un build excedido.

### CU4 - Pedir una recomendación al experto

El cliente escribe "Quiero jugar en 1440p y editar video, tengo $2.500.000". El asesor propone una configuración con productos en stock, explica cada elección y la cierra con una tarjeta "Cargar esta configuración". El cliente la carga y la ajusta.

### CU5 - Consultar sobre su build actual

Con un build a medio armar, el cliente pregunta "¿Me alcanza la fuente?". El asesor recibe el build auditado (consumo, fuente recomendada, problemas) y responde con una alternativa concreta y su botón "Agregar".

### CU6 - Producto sin stock

El asesor menciona un producto sin stock: la tarjeta lo muestra tachado con "Sin stock" y el asesor ofrece la alternativa disponible más cercana. En la lista, el producto aparece al final y no se puede agregar.

### CU7 - Retomar el armado

El cliente cierra la pestaña y vuelve más tarde desde el mismo dispositivo: el build sigue cargado.

### CU8 - Comprar desde el teléfono

En el celular el cliente ve primero la vista del equipo, desliza las pestañas de categorías, agrega piezas desde tarjetas compactas y siempre tiene el total y el acceso al experto en la barra inferior. El chat se abre a pantalla completa.

### CU12 - Armar con presupuesto

El cliente escribe $1.500.000 en Presupuesto y toca **Completá mi build**: el sistema agrega procesador, motherboard, RAM, placa de video, disco, fuente y gabinete compatibles, y muestra cuánto queda. Cambia la placa de video por una más cara y el resumen le avisa cuánto se pasa.

### CU13 - Empezar desde una base

El cliente toca **Gamer 1080p**: se carga una PC completa y compatible que luego ajusta pieza por pieza.

### CU14 - Consultar por WhatsApp

Con el build listo, el cliente toca **Consultar por WhatsApp**: se abre un mensaje para la tienda con cada pieza, el total y el link. El vendedor abre el link y ve exactamente la misma configuración.

### CU15 - Pedir una cotización

El cliente toca **Cotización PDF** y guarda una hoja con la fecha, las piezas, los precios y el total para comparar con otras tiendas.

### CU17 - Filtrar por marca

El cliente prefiere Intel: en Procesador toca **Intel** y ve solo esos modelos. En Placa de video toca **NVIDIA** y ve todas las GeForce, sin importar el fabricante de la placa.

### CU16 - Recibir un aviso de desbalance

El cliente combina un Ryzen 5 5600 con una RTX 5070 Ti: el resumen advierte que el procesador puede limitar a la placa de video en juegos, pero le permite seguir.

## Tienda

### CU9 - Actualizar precios y stock

La tienda edita `data/stock.json` (o, en producción, su sistema conectado). El configurador y el asesor usan los nuevos valores en el siguiente despliegue; el build de los clientes se mantiene porque solo guarda ids.

### CU10 - Personalizar la marca

La tienda define `NEXT_PUBLIC_STORE_NAME` en Vercel: el nombre aparece en el encabezado, en la persona del asesor y en la cotización. Con `NEXT_PUBLIC_STORE_WHATSAPP` (por ejemplo `5491112345678`), las consultas por WhatsApp llegan directo a su número.

### CU11 - Activar el asesor con IA

La tienda crea una API key gratuita en OpenRouter y la carga como `OPENROUTER_API_KEY`. Sin redeploy, la página pasa de la conversación de ejemplo al asesor en vivo.

### Decisiones técnicas

| Decisión | Motivo | Costo aceptado |
| --- | --- | --- |
| Next.js en lugar de un SPA de React | La API key del asesor debe quedar en el servidor; Next.js da la ruta de servidor en el mismo proyecto y despliegue sin configuración en Vercel. | Algo más de peso que un SPA estático. |
| Stock en JSON | Demo sin infraestructura; fácil de editar y de reemplazar (un único lector). | Cambiar el stock requiere redeploy. |
| Todo el stock en el prompt | Con ~50–300 productos entra cómodo en el contexto y evita implementar tool calling. | No escala a miles de productos: pasar a tool calling / búsqueda. |
| Productos referenciados por id (`[[id]]`) | Precios siempre exactos (salen del stock, no del modelo), respuestas cortas y acciones de un clic. | Depende de que el modelo respete el formato; ids desconocidos se muestran como texto. |
| Reglas como datos (`PAIR_RULES`) + auditoría única | Agregar una regla es agregar una entrada; lista, dibujo y resumen siempre coinciden. | `checkCandidate` re-audita el build por cada producto (barato a esta escala). |
| Build como listas de ids | Unifica piezas simples y múltiples; persistencia mínima y resistente a cambios de precio. | Hay que validar el formato al leer de `localStorage`. |
| Renders SVG en lugar de fotos | Sin problemas de derechos de imagen en un repositorio público; coherentes con la estética. | No reemplazan una foto real: el campo `image` permite usar las de la tienda. |
| CSS plano mobile-first con container queries | Control total del diseño, sin dependencias; los componentes se adaptan a su contenedor (columna con o sin chat). | Más CSS escrito a mano. |
| Escenario siempre oscuro en ambos temas | El gabinete con iluminación se lee mejor sobre fondo oscuro, como una vitrina. | El tema claro mantiene un bloque oscuro. |
| Sin checkout; cierre por WhatsApp / link / PDF | Cada tienda tiene su propio circuito de venta y medios de pago; WhatsApp es el canal habitual de las tiendas locales. | La venta se completa fuera del configurador. |
| Build compartido en la URL (`?b=`) | Sin base de datos; el link siempre usa precios y stock actuales. | Links largos; no hay historial de builds compartidos. |
| Cotización con la hoja de impresión del navegador | Sin librerías de PDF ni servidor; el texto queda seleccionable. | El cliente elige "Guardar como PDF" en el diálogo. |
| Autocompletado por reglas, sin IA | Instantáneo, gratuito, determinístico y testeable; funciona en modo demo. | Menos matizado que el asesor. |
| `openrouter/free` por defecto | Siempre apunta a un modelo gratuito disponible aunque cambie el catálogo. | Calidad y latencia variables; fijar un modelo para demos importantes. |
