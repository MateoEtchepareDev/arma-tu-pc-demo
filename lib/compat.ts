import type { Build, ByCategory, Category, Product, Selected } from "./types";

/**
 * Compatibility engine.
 *
 * `auditBuild(selected)` lists every problem in a build. Each issue records
 * the product ids involved, so "would adding X cause a problem?" is simply:
 * audit the hypothetical build with X added, keep the issues that mention X.
 * One source of truth for the product list, the preview and the checklist.
 */

export const CATEGORY_ORDER: Category[] = [
  "cpu",
  "motherboard",
  "ram",
  "gpu",
  "storage",
  "cooler",
  "psu",
  "case",
];

/** Categories that accept more than one item. */
export const MULTI = new Set<Category>(["ram", "storage"]);

export const emptySelected = (): Selected => ({
  cpu: [],
  motherboard: [],
  ram: [],
  gpu: [],
  storage: [],
  cooler: [],
  psu: [],
  case: [],
});

export function selectedFrom(build: Build, byId: Map<string, Product>): Selected {
  const s = emptySelected();
  for (const cat of CATEGORY_ORDER) {
    const list = s[cat] as Product[];
    for (const id of build[cat] ?? []) {
      const p = byId.get(id);
      if (!p || p.category !== cat) continue;
      if (MULTI.has(cat)) list.push(p);
      else list.splice(0, list.length, p);
    }
  }
  return s;
}

export const one = <K extends Category>(s: Selected, k: K): ByCategory[K] | undefined =>
  s[k][0] as ByCategory[K] | undefined;

/** Hypothetical selection with `p` added (multi) or swapped in (single). */
export function withProduct(s: Selected, p: Product): Selected {
  const next = { ...s } as Record<Category, Product[]>;
  next[p.category] = MULTI.has(p.category) ? [...s[p.category], p] : [p];
  return next as Selected;
}

export const moduleCount = (ram: Selected["ram"]) =>
  ram.reduce((n, r) => n + (parseInt(r.specs.modules, 10) || 1), 0);

const BASE_DRAW_W = 75; // motherboard, one RAM kit, one drive, fans
const EXTRA_ITEM_W = 5; // each extra RAM kit or drive

export function estimatePower(s: Selected) {
  const cpu = one(s, "cpu");
  const gpu = one(s, "gpu");
  if (!cpu && !gpu) return { draw: 0, recommended: 0 };
  const extras = Math.max(0, s.ram.length - 1) + Math.max(0, s.storage.length - 1);
  const draw = BASE_DRAW_W + (cpu?.specs.powerW ?? 0) + (gpu?.specs.tdp ?? 0) + extras * EXTRA_ITEM_W;
  const recommended = Math.max(450, Math.ceil((draw * 1.4) / 50) * 50);
  return { draw, recommended };
}

type Level = "error" | "warn";

export interface Issue {
  level: Level;
  text: string;
  cats: Category[];
  ids: string[];
  /** A missing-part requirement rather than a conflict: never blocks a candidate. */
  requirement?: boolean;
}

interface PairRule {
  a: Category;
  b: Category;
  level: Level;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  test: (a: any, b: any) => string | null;
}

const PAIR_RULES: PairRule[] = [
  {
    a: "cpu", b: "motherboard", level: "error",
    test: (c, m) =>
      c.specs.socket !== m.specs.socket
        ? `Socket distinto: ${c.name} es ${c.specs.socket} y ${m.name} es ${m.specs.socket}`
        : null,
  },
  {
    a: "motherboard", b: "ram", level: "error",
    test: (m, r) =>
      m.specs.memoryType !== r.specs.type
        ? `${m.name} usa ${m.specs.memoryType}; ${r.name} es ${r.specs.type}`
        : null,
  },
  {
    a: "cpu", b: "ram", level: "error",
    test: (c, r) => (!c.specs.memory.includes(r.specs.type) ? `${c.name} no soporta ${r.specs.type}` : null),
  },
  {
    a: "cpu", b: "cooler", level: "error",
    test: (c, k) =>
      !k.specs.sockets.includes(c.specs.socket) ? `${k.name} no trae soporte para ${c.specs.socket}` : null,
  },
  {
    a: "cpu", b: "cooler", level: "warn",
    test: (c, k) =>
      k.specs.tdpRating < c.specs.powerW
        ? `${k.name} disipa hasta ${k.specs.tdpRating} W; ${c.name} puede llegar a ${c.specs.powerW} W`
        : null,
  },
  {
    a: "motherboard", b: "case", level: "error",
    test: (m, g) =>
      !g.specs.boards.includes(m.specs.formFactor) ? `${g.name} no admite motherboards ${m.specs.formFactor}` : null,
  },
  {
    a: "gpu", b: "case", level: "error",
    test: (v, g) =>
      v.specs.lengthMm > g.specs.maxGpuMm
        ? `La placa mide ${v.specs.lengthMm} mm; ${g.name} admite hasta ${g.specs.maxGpuMm} mm`
        : null,
  },
  {
    a: "cooler", b: "case", level: "error",
    test: (k, g) => {
      if (k.specs.kind === "AIO" && k.specs.radiatorMm > g.specs.maxRadiatorMm)
        return `Radiador de ${k.specs.radiatorMm} mm; ${g.name} admite hasta ${g.specs.maxRadiatorMm} mm`;
      if (k.specs.kind === "Aire" && k.specs.heightMm > g.specs.maxCoolerMm)
        return `${k.name} mide ${k.specs.heightMm} mm; ${g.name} admite hasta ${g.specs.maxCoolerMm} mm`;
      return null;
    },
  },
  {
    a: "cpu", b: "gpu", level: "warn",
    test: (c, g) => {
      const gap = g.specs.tier - c.specs.tier;
      if (gap >= 2)
        return `Desbalance: ${c.name} puede limitar el rendimiento de la ${g.specs.chip} en juegos`;
      if (gap <= -2)
        return `Desbalance: la ${g.specs.chip} queda corta para ${c.name}; para juegos conviene invertir más en la placa de video`;
      return null;
    },
  },
  {
    a: "psu", b: "case", level: "error",
    test: (p, g) => (!g.specs.psu.includes(p.specs.formFactor) ? `${g.name} no admite fuentes ${p.specs.formFactor}` : null),
  },
];

const ids = (list: Product[]) => [...new Set(list.map((p) => p.id))];

/** Slot/bay limits for multi-item categories. */
function capacityIssues(s: Selected): Issue[] {
  const out: Issue[] = [];
  const mb = one(s, "motherboard");
  const chassis = one(s, "case");

  // RAM
  const modules = moduleCount(s.ram);
  const slots = mb?.specs.memorySlots ?? 4;
  if (modules > slots)
    out.push({
      level: "error",
      text: mb
        ? `No hay más lugar para RAM: ${mb.name} tiene ${slots} slots`
        : "No hay más lugar para RAM: las motherboards tienen hasta 4 slots",
      cats: mb ? ["ram", "motherboard"] : ["ram"],
      ids: [...(mb ? [mb.id] : []), ...ids(s.ram)],
    });
  const types = new Set(s.ram.map((r) => r.specs.type));
  if (types.size > 1)
    out.push({ level: "error", text: "No se pueden combinar memorias DDR4 y DDR5", cats: ["ram"], ids: ids(s.ram) });
  else if (new Set(s.ram.map((r) => r.id)).size > 1)
    out.push({
      level: "warn",
      text: "Combinar kits distintos puede hacer que la memoria funcione a menor velocidad",
      cats: ["ram"],
      ids: ids(s.ram),
    });

  // Storage
  const nvme = s.storage.filter((d) => d.specs.kind === "NVMe");
  const sata = s.storage.filter((d) => d.specs.kind !== "NVMe");
  if (mb && nvme.length > mb.specs.m2Slots)
    out.push({
      level: "error",
      text: `No hay más lugar para discos NVMe: ${mb.name} tiene ${mb.specs.m2Slots} ranuras M.2`,
      cats: ["storage", "motherboard"],
      ids: [mb.id, ...ids(nvme)],
    });
  if (chassis && sata.length > chassis.specs.sataBays)
    out.push({
      level: "error",
      text: `No hay más lugar para discos SATA: ${chassis.name} tiene ${chassis.specs.sataBays} bahías`,
      cats: ["storage", "case"],
      ids: [chassis.id, ...ids(sata)],
    });
  return out;
}

function psuIssue(s: Selected): Issue | null {
  const psu = one(s, "psu");
  if (!psu) return null;
  const { draw, recommended } = estimatePower(s);
  if (!draw) return null;
  const involved = [psu.id, one(s, "cpu")?.id, one(s, "gpu")?.id].filter(Boolean) as string[];
  if (psu.specs.watts < draw)
    return { level: "error", text: `La fuente no alcanza: el equipo consume ~${draw} W`, cats: ["psu"], ids: involved };
  if (psu.specs.watts < recommended)
    return {
      level: "warn",
      text: `Fuente justa: se recomiendan ${recommended} W para ~${draw} W de consumo`,
      cats: ["psu"],
      ids: involved,
    };
  return null;
}

/** Full audit of a build. */
export function auditBuild(s: Selected): Issue[] {
  const issues: Issue[] = [];
  const seen = new Set<string>();
  const push = (i: Issue) => {
    if (seen.has(i.text)) return;
    seen.add(i.text);
    issues.push(i);
  };

  for (const r of PAIR_RULES)
    for (const a of s[r.a] as Product[])
      for (const b of s[r.b] as Product[]) {
        const res = r.test(a, b);
        if (res) push({ level: r.level, text: res, cats: [r.a, r.b], ids: [a.id, b.id] });
      }

  capacityIssues(s).forEach(push);
  const psu = psuIssue(s);
  if (psu) push(psu);

  const cpu = one(s, "cpu");
  if (cpu && !cpu.specs.igpu && !s.gpu.length)
    push({
      level: "error",
      text: `${cpu.name} no tiene video integrado: necesitás una placa de video`,
      cats: ["cpu", "gpu"],
      ids: [cpu.id],
      requirement: true,
    });
  return issues;
}

/**
 * Single gate for every way of adding a product (list, chat chip, suggested build):
 * returns why it can't be added, or null. Hard limits are enforced here, so an
 * over-capacity or incompatible build can never be created in the first place.
 */
export function addBlockReason(p: Product, s: Selected): string | null {
  if (p.stock === 0) return "Sin stock";
  const inBuild = (s[p.category] as Product[]).filter((x) => x.id === p.id).length;
  if (MULTI.has(p.category) && inBuild >= p.stock)
    return p.stock === 1 ? "No hay más unidades: queda 1 en stock" : `No hay más unidades: quedan ${p.stock} en stock`;
  return checkCandidate(p, s).blocked[0] ?? null;
}

/**
 * Keep only what can legally be built from a list of ids: items are added one by
 * one through `addBlockReason`, so anything over capacity, out of stock or
 * incompatible with what came before is dropped. Used for stored builds and
 * suggested builds from the advisor.
 */
export function sanitizeBuild(build: Build, byId: Map<string, Product>): { build: Build; dropped: Product[] } {
  const out: Build = {};
  const dropped: Product[] = [];
  for (const cat of CATEGORY_ORDER) {
    for (const id of build[cat] ?? []) {
      const p = byId.get(id);
      if (!p || p.category !== cat) continue;
      if (addBlockReason(p, selectedFrom(out, byId))) {
        dropped.push(p);
        continue;
      }
      out[cat] = MULTI.has(cat) ? [...(out[cat] ?? []), id] : [id];
    }
  }
  return { build: out, dropped };
}

/** Problems adding `p` would introduce. */
export function checkCandidate(p: Product, s: Selected): { blocked: string[]; warnings: string[] } {
  const relevant = auditBuild(withProduct(s, p)).filter((i) => !i.requirement && i.ids.includes(p.id));
  return {
    blocked: relevant.filter((i) => i.level === "error").map((i) => i.text),
    warnings: relevant.filter((i) => i.level === "warn").map((i) => i.text),
  };
}

/** Required slots still empty, given what's chosen. */
export function missingRequired(s: Selected): Category[] {
  const cpu = one(s, "cpu");
  const req: Category[] = ["cpu", "motherboard", "ram", "storage", "psu", "case"];
  if (!cpu || !cpu.specs.igpu) req.splice(3, 0, "gpu");
  if (!cpu || !cpu.specs.includesCooler) req.push("cooler");
  return req.filter((c) => s[c].length === 0);
}

export const buildTotal = (s: Selected) =>
  CATEGORY_ORDER.reduce((sum, c) => sum + (s[c] as Product[]).reduce((n, p) => n + p.price, 0), 0);

export const itemCount = (s: Selected) => CATEGORY_ORDER.reduce((n, c) => n + s[c].length, 0);

/** Group repeated ids: [{product, qty}] in first-seen order. */
export function grouped<T extends Product>(list: T[]): { p: T; qty: number }[] {
  const map = new Map<string, { p: T; qty: number }>();
  for (const p of list) {
    const g = map.get(p.id);
    if (g) g.qty++;
    else map.set(p.id, { p, qty: 1 });
  }
  return [...map.values()];
}

/** Rebuild a Build from a flat id list (e.g. a [[build:…]] token). */
export function buildFromIds(list: string[], byId: Map<string, Product>): Build {
  const b: Build = {};
  for (const id of list) {
    const p = byId.get(id);
    if (!p || p.stock === 0) continue;
    b[p.category] = MULTI.has(p.category) ? [...(b[p.category] ?? []), id] : [id];
  }
  return b;
}
