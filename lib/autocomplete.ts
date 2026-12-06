import { addBlockReason, buildTotal, CATEGORY_ORDER, checkCandidate, missingRequired, MULTI, selectedFrom } from "./compat";
import type { Build, Category, Product } from "./types";

/**
 * "Completá mi build": fills every required empty slot with a compatible,
 * in-stock product. No AI involved.
 *
 * - Performance parts (CPU, GPU, RAM, storage) get a share of what's left of
 *   the budget (weights below) and the best option within that share.
 * - Supporting parts (motherboard, cooler, PSU, case) take the cheapest option
 *   without warnings, so the money goes where it shows.
 * - A graphics card is added when the budget allows one (or there's no budget);
 *   below that, a CPU with integrated graphics is preferred.
 * - Without a budget, performance parts are mid-range (median price).
 * - Options with warnings (tight PSU, imbalance, weak cooler) are avoided
 *   when a clean option exists.
 */

const WEIGHTS: Record<Category, number> = {
  cpu: 0.2,
  motherboard: 0.13,
  ram: 0.08,
  gpu: 0.33,
  storage: 0.07,
  cooler: 0.04,
  psu: 0.07,
  case: 0.08,
};

/** Below this budget a dedicated graphics card is not worth it. */
export const GPU_MIN_BUDGET = 900_000;

const PERFORMANCE = new Set<Category>(["cpu", "gpu", "ram", "storage"]);

export interface AutoCompleteResult {
  build: Build;
  added: Product[];
  /** Required categories nothing could be found for */
  failed: Category[];
}

export function autoComplete(
  start: Build,
  products: Product[],
  byId: Map<string, Product>,
  budget?: number,
): AutoCompleteResult {
  const build: Build = Object.fromEntries(Object.entries(start).map(([k, v]) => [k, [...(v ?? [])]]));
  const added: Product[] = [];
  const failed: Category[] = [];

  const wantGpu = !budget || budget >= GPU_MIN_BUDGET;
  const toFill = (s: ReturnType<typeof selectedFrom>) => {
    const m = missingRequired(s);
    if (wantGpu && !s.gpu.length && !m.includes("gpu")) m.push("gpu");
    return m;
  };

  for (const cat of CATEGORY_ORDER) {
    const s = selectedFrom(build, byId);
    const stillMissing = toFill(s);
    if (s[cat].length || !stillMissing.includes(cat)) continue;

    let options = products.filter((p) => p.category === cat && !addBlockReason(p, s));
    if (cat === "cpu" && !wantGpu && options.some((p) => p.category === "cpu" && p.specs.igpu))
      options = options.filter((p) => p.category === "cpu" && p.specs.igpu);
    if (!options.length) {
      failed.push(cat);
      continue;
    }
    const clean = options.filter((p) => checkCandidate(p, s).warnings.length === 0);
    const pool = (clean.length ? clean : options).sort((x, y) => x.price - y.price);

    let pick: Product;
    if (!PERFORMANCE.has(cat)) {
      pick = pool[0];
    } else if (budget && budget > 0) {
      const share = stillMissing.reduce((n, c) => n + WEIGHTS[c], 0);
      const target = ((budget - buildTotal(s)) * WEIGHTS[cat]) / share;
      const affordable = pool.filter((p) => p.price <= target);
      pick = affordable.length ? affordable[affordable.length - 1] : pool[0];
    } else {
      pick = pool[Math.floor((pool.length - 1) / 2)];
    }

    build[cat] = MULTI.has(cat) ? [...(build[cat] ?? []), pick.id] : [pick.id];
    added.push(pick);
  }
  return { build, added, failed };
}
