# Architecture

## Data flow

```
data/stock.json ──► lib/catalog.ts ──► app/page.tsx (server) ──► <Configurator> (client)
                                   │                                 │
                                   │                                 ├─ build state (category → product id), saved to localStorage
                                   │                                 ├─ lib/compat.ts → slot states, issues, power, total
                                   │                                 ├─ <Board> / <ProductList> / manifest
                                   │                                 └─ <ChatPanel> ── POST /api/chat {messages, build}
                                   │                                                        │
                                   └────────────► app/api/chat/route.ts ◄───────────────────┘
                                                   lib/prompt.ts builds the system prompt:
                                                   persona + rules + audited current build + full stock
                                                   → OpenRouter (stream) → plain-text stream back
```

The stock is bundled at build time. Everything except the chat runs in the browser, and the server route exists only to keep the API key secret.

## Build state

A build is `Partial<Record<Category, productId>>`, one product per category. `selectedFrom()` turns it into typed product objects. The ids are all that gets persisted or sent to the server.

Category order (CPU → motherboard → RAM → GPU → storage → cooler → PSU → case) follows how a real build gets constrained: the CPU fixes the socket, the socket fixes the motherboard, the motherboard fixes the RAM type, and so on. After a part is picked, the UI moves to the next empty slot.

## Compatibility engine (`lib/compat.ts`)

Rules are declared once as pairs:

```ts
{ a: "gpu", b: "case", level: "error", test: (gpu, chassis) => message | null }
```

The same table drives two things:

- `checkCandidate(product, selected)` runs every rule that involves the product's category against what is already chosen. It powers the product list: hiding options, showing reasons and disabling buttons.
- `auditBuild(selected)` runs every rule where both sides are chosen. It powers the board LEDs, the checklist and the "add to cart" gate.

Power is estimated as `75 W + CPU peak + GPU TDP`, and the recommended PSU is `draw × 1.4`, rounded up to 50 W (minimum 450 W). A PSU below the draw counts as an error; one below the recommendation is a warning.

`missingRequired()` knows that a GPU is optional when the CPU has integrated graphics, and that a cooler is optional when the CPU ships with one.

## Chat protocol

The model is told to refer to products only by id:

- `[[cpu-r5-7600]]` renders as an inline product chip: name, price, stock status, and an *Agregar* button.
- `[[build:id1,id2,…]]` on its own line renders as a build card with the total and a *Cargar esta configuración* button.

This keeps answers short, keeps prices accurate (they come from the stock, not from the model), and turns advice into one-click actions. The scripted example conversation (`lib/demo-chat.ts`) uses the same tokens, so example mode and live mode look identical.

The route:

- Rejects requests with 503 when `OPENROUTER_API_KEY` is missing (the client never calls it in that case).
- Sanitises input: only `user`/`assistant` roles, the last 12 messages, 2000 characters each. Example messages are never sent.
- Rebuilds the build from ids on the server, so the client can't inject product data into the prompt.
- Converts OpenRouter's SSE stream into a plain UTF-8 text stream that the client appends as it arrives.

## Design notes

- **Concept**: a brushed-aluminium workbench (the page) holding a graphite instrument panel (the build), with a PCB-green board, copper-filled slots and status LEDs.
- **Type**: Archivo Expanded for display, Archivo for body text, IBM Plex Mono for silkscreen labels, codes and every number (prices, watts), so figures line up.
- **Color**: aluminium `#E9ECEF`, ink `#121417`, graphite `#16191D`, PCB `#0F3D2E`, copper `#C47A35`, plus LED green, amber and red, used only for status.
- Slot codes (`CPU1`, `DIMM`, `PCIEX16`, `ATX_PWR`, `CHASSIS`) are the real silkscreen names on a motherboard. They appear on the board, the tabs and the manifest so the three views read as one system.
