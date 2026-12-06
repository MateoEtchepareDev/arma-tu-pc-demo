import { categoryLabel, formatPrice } from "./catalog";
import { buildTotal, CATEGORY_ORDER, grouped } from "./compat";
import type { Build, Product, Selected } from "./types";

/**
 * Share a build without a database: the link carries the product ids
 * (`?b=id1,id2,...`, repeated ids = several units). Prices and specs are
 * always read from the current stock when the link is opened.
 */

export const BUILD_PARAM = "b";

export function buildToParam(build: Build): string {
  return CATEGORY_ORDER.flatMap((c) => build[c] ?? []).join(",");
}

export function paramToIds(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^[a-z0-9-]{1,64}$/.test(s))
    .slice(0, 40);
}

export function shareUrl(origin: string, build: Build): string {
  const param = buildToParam(build);
  return param ? `${origin}/?${BUILD_PARAM}=${param}` : `${origin}/`;
}

/** Plain-text summary used for WhatsApp. */
export function buildSummaryText(s: Selected, link: string): string {
  const lines = CATEGORY_ORDER.flatMap((c) =>
    grouped(s[c] as Product[]).map(
      ({ p, qty }) => `• ${categoryLabel(c)}: ${qty > 1 ? `${qty}× ` : ""}${p.brand} ${p.name} — ${formatPrice(p.price * qty)}`,
    ),
  );
  return [
    "¡Hola! Quiero consultar por esta PC:",
    "",
    ...lines,
    "",
    `Total: ${formatPrice(buildTotal(s))}`,
    "",
    `Ver la configuración: ${link}`,
  ].join("\n");
}

/** wa.me link: to the store's number when configured, otherwise WhatsApp lets the user pick a chat. */
export function whatsappUrl(text: string, phone?: string): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
