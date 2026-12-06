# Armá tu PC: configurator + AI hardware advisor

A demo of a PC builder for Argentine hardware retailers. Shoppers pick parts one slot at a time, every option is checked for compatibility against what they already chose, and a built-in **hardware expert chatbot** recommends parts from the store's real stock and loads full builds with one click.

It's a functional mockup meant to pitch the feature to stores: no database and no checkout. The stock is a single JSON file.

![Configurator with a full build loaded and the expert chat open](docs/screenshots/build-loaded.png)

## Highlights

- **Live board schematic.** The build is drawn as a motherboard. CPU socket, DIMMs, PCIe, M.2, ATX power, the cooler ring and the chassis fill with copper as you choose parts. Status LEDs turn amber or red when something doesn't fit, and the board resizes to ATX, mATX or ITX.
- **Compatibility engine.** Checks CPU↔motherboard socket, DDR4/DDR5, motherboard form factor vs. case, GPU length, cooler height and radiator size, PSU form factor, and wattage (estimated draw and recommended PSU size). Incompatible options are hidden by default; when shown, they explain *why* they don't fit.
- **Stock-aware.** Out-of-stock items can't be added, and low stock is flagged ("Últimas 3"). The AI advisor only recommends products that are in stock.
- **AI hardware expert** (optional, free). Streams answers from [OpenRouter](https://openrouter.ai) free models. Replies reference products as interactive chips with price and an *Agregar* button, and a full proposal renders as a card that loads the whole build. Without an API key, it shows a scripted example conversation that uses the same rendering.
- **White-label.** Set the store name with an env var. Swap `data/stock.json` for a vendor's catalogue.
- Responsive (the chat becomes a drawer on small screens), keyboard accessible, respects `prefers-reduced-motion`, and saves the build to `localStorage`.

| Compatibility conflicts | Mobile |
| --- | --- |
| ![Board showing red conflicts](docs/screenshots/conflicts.png) | ![Mobile layout](docs/screenshots/mobile.png) |

## Stack

- **Next.js 16** (App Router) + **React 19** + TypeScript
- Plain CSS with design tokens (no UI framework); fonts via `next/font` (Archivo, IBM Plex Mono)
- One serverless route (`/api/chat`) that proxies OpenRouter and streams the answer
- No database: `data/stock.json`

### Why Next.js and not a plain React SPA?

The chatbot needs a secret API key. A client-only SPA would either ship that key to the browser or need a separate backend. Next.js keeps the key in a server route in the same project and deploys to Vercel with zero config. Everything else is client-side React.

## Run locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

That's enough for the demo: the chat shows the example conversation.

### Turn on the AI advisor (free)

1. Create a key at <https://openrouter.ai/keys> (free tier, no card needed for `:free` models).
2. Copy `.env.example` to `.env.local` and set:

```bash
OPENROUTER_API_KEY=sk-or-...
# optional: pin a model instead of the "openrouter/free" auto-router
OPENROUTER_MODEL=google/gemma-4-31b-it:free
```

3. Restart `npm run dev`. The input now sends real questions. The model sees the full stock list and the shopper's current build on every message.

Free models change often. Browse the current ones at <https://openrouter.ai/models?q=free>. `openrouter/free` picks one automatically, which is the most robust choice for a demo. Pin a specific model if you want more consistent answers.

## Deploy to Vercel

1. Push this repo to GitHub.
2. On [vercel.com/new](https://vercel.com/new), import the repo. The defaults work as-is.
3. (Optional) Under **Settings → Environment Variables**, add `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `NEXT_PUBLIC_STORE_NAME` and `SITE_URL`.

The home page reads `OPENROUTER_API_KEY` at request time. Adding or removing the key switches between live and example mode on the next request, without a rebuild. `NEXT_PUBLIC_STORE_NAME` is inlined at build time, so redeploy after changing it.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | no | Turns on the live AI advisor. Without it, the chat runs in example mode. |
| `OPENROUTER_MODEL` | no | OpenRouter model id. Default: `openrouter/free`. |
| `NEXT_PUBLIC_STORE_NAME` | no | Store name shown in the header and used in the advisor's persona. Default: `Tu Tienda`. |
| `SITE_URL` | no | Sent to OpenRouter as `HTTP-Referer` for app attribution. |

## Project structure

```
app/
  layout.tsx            fonts, metadata
  page.tsx              server component: loads stock, detects whether AI is on
  globals.css           design tokens + all styles
  api/chat/route.ts     OpenRouter proxy → plain-text stream
components/
  Configurator.tsx      state: build, active slot, chat toggle, localStorage
  Board.tsx             SVG motherboard schematic (the visual signature)
  ProductList.tsx       filtered/sorted parts with compatibility reasons
  ChatPanel.tsx         chat UI + tiny renderer for **bold**, lists, [[id]] chips, [[build:…]] cards
lib/
  types.ts              product schema per category
  catalog.ts            categories, price formatting, spec chips
  compat.ts             compatibility rules, power estimate, build audit
  prompt.ts             system prompt (persona, rules, current build, stock)
  demo-chat.ts          scripted example conversation
  config.ts             white-label settings
data/
  stock.json            the "inventory"
```

More detail on data flow, the rule engine and the chat protocol: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Editing the stock

Each product in `data/stock.json` has `id`, `category`, `brand`, `name`, `price` (ARS), `stock` (units, `0` = out of stock) and category-specific `specs`. The full schema is in `lib/types.ts`. Add, remove or reprice items and both the configurator and the advisor pick up the changes. Ids must be unique and stable, because the chat refers to products by id.

Prices in the sample file are illustrative.

## From demo to production

What a real store integration would replace:

- **Stock**: replace `data/stock.json` with the store's catalogue API or a periodic sync. `lib/catalog.ts` is the only reader.
- **Cart**: "Agregar build al carrito" currently shows a notice. Wire it to the store's cart endpoint with the selected product ids.
- **Chat hardening**: add per-IP rate limiting (e.g. Upstash or Vercel KV) and logging. Consider a paid model for consistent latency, and possibly tool calling instead of putting the full stock in the prompt once catalogues grow past a few hundred items.
- **Compatibility data**: extend the rules (motherboard M.2 count vs. drives, BIOS support for newer CPUs, RAM clearance under air coolers).

## Credits

Product names and brands belong to their respective owners and are used only as sample catalogue data.
