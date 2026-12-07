# Armá tu PC: configurator + AI hardware advisor

PC builder demo for Argentine hardware retailers. Shoppers pick parts slot by slot, see the computer assemble inside a case drawn to real dimensions, get every incompatibility explained, and ask a built-in hardware expert that knows the store's stock.

**Live demo:** <https://arma-tu-pc-demo.vercel.app> (comparison mockup: [/mockup/comparar](https://arma-tu-pc-demo.vercel.app/mockup/comparar))

![Desktop, light theme: build preview, parts and expert chat](docs/screenshots/desktop-light.png)

| Mobile | Dark theme | Warnings and incompatible options |
| --- | --- | --- |
| ![Mobile](docs/screenshots/mobile-light.png) | ![Mobile dark](docs/screenshots/mobile-dark.png) | ![A PSU under the recommended wattage, with incompatible options listed](docs/screenshots/conflicts.png) |

**Highlights**: case side-view preview with parts to scale · compatibility and capacity engine (socket, DDR4/DDR5, form factor, GPU length, cooler/radiator, PSU, RAM slots, M.2 slots, SATA bays) · multiple RAM kits and drives · stock-aware · budget with rule-based "complete my build" and starter presets · CPU/GPU balance check · share by WhatsApp, link or printable quote · build comparison mockup (`/mockup/comparar`) · AI advisor via OpenRouter free models, with clickable product cards and one-click builds · mobile-first · light and dark themes · white-label.

**Stack**: Next.js 16 (App Router) · React 19 · TypeScript · plain CSS with design tokens · SVG · OpenRouter · Vercel. No database: the stock is `data/stock.json`.

## Documentation (Spanish)

| Document | Contents |
| --- | --- |
| [`docs/architecture.md`](docs/architecture.md) | Description, problem, **requirements**, **tech stack**, project architecture, **data model** (stock JSON + proposed PostgreSQL schema), **request lifecycle**, **use cases**, technical decisions |
| [`docs/api-contract.md`](docs/api-contract.md) | `POST /api/chat`, OpenRouter call, advisor response protocol (`[[id]]`, `[[build:…]]`), stock file contract |
| [`docs/manual-usuario.md`](docs/manual-usuario.md) | End-user manual |
| [`docs/state.md`](docs/state.md) | What's implemented and verified, known limitations, roadmap |

## Development

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # Vitest: compatibility engine, presets, auto-complete, share links
npm run typecheck
```

CI (GitHub Actions) runs typecheck, tests and build on every push.

Without configuration, the chat shows a scripted example conversation. To turn on the live advisor, copy `.env.example` to `.env.local` and set `OPENROUTER_API_KEY` (free at <https://openrouter.ai/keys>).

| Variable | Description |
| --- | --- |
| `OPENROUTER_API_KEY` | Turns on the live advisor (optional). |
| `OPENROUTER_MODEL` | Model id. Default `openrouter/free`. |
| `NEXT_PUBLIC_STORE_NAME` | Store name in the header and in the advisor persona. Default `Tu Tienda`. |
| `NEXT_PUBLIC_STORE_WHATSAPP` | Store WhatsApp number (e.g. `5491112345678`) for "Consultar por WhatsApp". Without it, WhatsApp asks which chat to send to. |
| `SITE_URL` | Sent to OpenRouter as `HTTP-Referer`. |

## Production

Import the repo on [vercel.com/new](https://vercel.com/new) with the default settings, and optionally add the variables above. Adding or removing the API key switches the chat mode on the next request, without a rebuild. `NEXT_PUBLIC_STORE_NAME` and `NEXT_PUBLIC_STORE_WHATSAPP` need a redeploy.

---

Product names and brands belong to their owners and are used as sample catalogue data. Product images are illustrated renders generated from specs; a store can supply real photos through the `image` field.
