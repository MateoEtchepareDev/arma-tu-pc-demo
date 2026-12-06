# Contrato de API — Armá tu PC

## 1. Cliente → Servidor (asesor experto)

### POST /api/chat

Envía la conversación y el build actual; responde con la respuesta del asesor como **stream de texto plano** (UTF-8), que el cliente va mostrando a medida que llega.

Request:

```json
{
  "messages": [
    { "role": "user", "content": "¿Me alcanza la fuente que elegí?" }
  ],
  "build": {
    "cpu": ["cpu-r5-7600"],
    "motherboard": ["mb-b650m-ds3h"],
    "ram": ["ram-ddr5-32-6000"],
    "gpu": ["gpu-rx9070xt"],
    "storage": ["ssd-wd-sn7100-1tb", "hdd-barracuda-2tb"],
    "psu": ["psu-550-bronze"]
  }
}
```

- `messages`: historial de la conversación **sin** los mensajes de ejemplo. Se usan como máximo los últimos 12, cada uno recortado a 2000 caracteres. Solo se aceptan roles `user` y `assistant`. El último debe ser `user`.
- `build`: ids por categoría (ver `Build` en `architecture.md`). El servidor resuelve los ids contra el stock y descarta los desconocidos, así que el cliente no puede inyectar datos de productos en el prompt.

Respuesta exitosa:

```text
HTTP 200
Content-Type: text/plain; charset=utf-8
Cache-Control: no-store

Con ~467 W de consumo, la [[psu-550-bronze]] queda corta…
```

Si el modelo informa un error en mitad del stream, se agrega al texto como `_(Error del modelo: …)_`.

Errores:

| Código | Cuerpo | Cuándo |
| --- | --- | --- |
| 400 | `{ "error": "Invalid JSON" }` | El cuerpo no es JSON válido. |
| 400 | `{ "error": "Last message must be from the user" }` | No hay mensajes válidos o el último no es del usuario. |
| 502 | `{ "error": "Upstream <status>" }` | OpenRouter respondió con error (key inválida, modelo no disponible, límite de uso). El detalle se registra en el log del servidor. |
| 503 | `{ "error": "AI disabled" }` | No hay `OPENROUTER_API_KEY`. El cliente no llama en este caso: muestra la respuesta de demo. |

## 2. Servidor → OpenRouter

### POST https://openrouter.ai/api/v1/chat/completions

Uso interno de `app/api/chat/route.ts`, no expuesto.

```json
{
  "model": "openrouter/free",
  "stream": true,
  "temperature": 0.4,
  "max_tokens": 1200,
  "messages": [
    { "role": "system", "content": "<persona + reglas + build auditado + stock>" },
    { "role": "user", "content": "…" }
  ]
}
```

Headers: `Authorization: Bearer $OPENROUTER_API_KEY`, `X-Title: Arma tu PC demo` y, si está definido, `HTTP-Referer: $SITE_URL`.

La respuesta es SSE (`data: {json}` por línea, `: OPENROUTER PROCESSING` como keep-alive, `data: [DONE]` al final). El servidor extrae `choices[0].delta.content` y lo reenvía como texto plano.

## 3. Protocolo de respuestas del asesor

El prompt del sistema obliga al modelo a referenciar productos **solo por id**. El cliente (`ChatPanel.tsx`) interpreta:

| Sintaxis | Se muestra como |
| --- | --- |
| `[[cpu-r5-7600]]` | Tarjeta de producto en línea: foto, nombre, precio y "Agregar" / "En tu build" / "Sin stock" / "No entra" (con el motivo al pasar el mouse, si no es compatible con el build o no hay más lugar). Un id desconocido se muestra como código. |
| `[[build:id1,id2,…]]` (en una línea sola) | Tarjeta de configuración: piezas con foto, total y botón "Cargar esta configuración". Los ids repetidos de RAM/almacenamiento cuentan como varias unidades. Si la propuesta tiene incompatibilidades, se listan y el botón queda deshabilitado; al cargar, lo que no entre (sin stock, sobre capacidad) se descarta y se avisa. |
| `**texto**` | Negrita. |
| Líneas que empiezan con `- `, `* ` o `• ` | Lista. |

La conversación de ejemplo (`lib/demo-chat.ts`) usa los mismos tokens, así que el modo demo y el modo en vivo se ven igual.

## 4. Link de un build

`GET /?b=id1,id2,…` abre el configurador con ese build. Ids repetidos = varias unidades. Se aceptan hasta 40 ids con formato `[a-z0-9-]`; el resto se ignora. El build pasa por `sanitizeBuild` (lo que no esté en stock o no entre se descarta) y reemplaza al guardado. Luego `?b` se quita de la barra de direcciones.

## 5. Contrato del stock (`data/stock.json`)

El esquema completo está en `architecture.md` → Modelo de datos, y los tipos en `lib/types.ts`. Reglas para quien edite el archivo:

- `id` único y estable: cambiarlo invalida builds guardados y menciones del asesor.
- `category` debe coincidir con la forma de `specs` de esa categoría.
- `price` en ARS, entero, sin separadores.
- `stock` entero ≥ 0.
- `specs.tier` (solo procesador y placa de video): gama de rendimiento en juegos, entero 1–5. Se usa para la advertencia de desbalance y lo ve el asesor.
- `image` opcional: URL absoluta o ruta servida desde `public/` (por ejemplo `/products/cpu-r5-7600.webp`).
