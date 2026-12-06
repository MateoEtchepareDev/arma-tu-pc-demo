import { indexProducts, stock } from "@/lib/catalog";
import { selectedFrom } from "@/lib/compat";
import type { Build } from "@/lib/types";

export const products = stock.products;
export const byId = indexProducts(products);
export const sel = (build: Build) => selectedFrom(build, byId);
export const get = (id: string) => {
  const p = byId.get(id);
  if (!p) throw new Error(`Unknown product ${id}`);
  return p;
};
