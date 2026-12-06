import type { Build, Category, Product, Selected } from "./types";

/**
 * Compatibility engine. Every rule relates two categories and is evaluated
 * both when listing candidates (is this product OK with what's already
 * chosen?) and when auditing the whole build — one source of truth.
 */

export function selectedFrom(build: Build, byId: Map<string, Product>): Selected {
  const s: Record<string, Product> = {};
  for (const [cat, id] of Object.entries(build)) {
    const p = id ? byId.get(id) : undefined;
    if (p && p.category === cat) s[cat] = p;
  }
  return s as Selected;
}

const BASE_DRAW_W = 75; // motherboard, RAM, storage, fans

export function estimatePower(s: Selected) {
  if (!s.cpu && !s.gpu) return { draw: 0, recommended: 0 };
  const draw = BASE_DRAW_W + (s.cpu?.specs.powerW ?? 0) + (s.gpu?.specs.tdp ?? 0);
  const recommended = Math.max(450, Math.ceil((draw * 1.4) / 50) * 50);
  return { draw, recommended };
}

type Level = "error" | "warn";
interface Rule {
  a: Category;
  b: Category;
  level: Level;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  test: (a: any, b: any) => string | null;
}

const RULES: Rule[] = [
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
        ? `${m.name} usa ${m.specs.memoryType}; la memoria elegida es ${r.specs.type}`
        : null,
  },
  {
    a: "cpu", b: "ram", level: "error",
    test: (c, r) =>
      !c.specs.memory.includes(r.specs.type) ? `${c.name} no soporta ${r.specs.type}` : null,
  },
  {
    a: "cpu", b: "cooler", level: "error",
    test: (c, k) =>
      !k.specs.sockets.includes(c.specs.socket)
        ? `${k.name} no trae soporte para ${c.specs.socket}`
        : null,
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
      !g.specs.boards.includes(m.specs.formFactor)
        ? `${g.name} no admite motherboards ${m.specs.formFactor}`
        : null,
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
    a: "psu", b: "case", level: "error",
    test: (p, g) =>
      !g.specs.psu.includes(p.specs.formFactor)
        ? `${g.name} no admite fuentes ${p.specs.formFactor}`
        : null,
  },
];

export interface Issue {
  level: Level;
  text: string;
  cats: Category[];
}

function psuIssue(psu: Selected["psu"], s: Selected): Issue | null {
  if (!psu) return null;
  const { draw, recommended } = estimatePower(s);
  if (!draw) return null;
  if (psu.specs.watts < draw)
    return { level: "error", text: `La fuente no alcanza: el equipo consume ~${draw} W`, cats: ["psu"] };
  if (psu.specs.watts < recommended)
    return {
      level: "warn",
      text: `Fuente justa: se recomiendan ${recommended} W para ~${draw} W de consumo`,
      cats: ["psu"],
    };
  return null;
}

/** Problems a candidate product would have against the current build. */
export function checkCandidate(p: Product, s: Selected): { blocked: string[]; warnings: string[] } {
  const others: Selected = { ...s, [p.category]: p };
  const blocked: string[] = [];
  const warnings: string[] = [];
  for (const r of RULES) {
    let res: string | null = null;
    if (r.a === p.category && s[r.b]) res = r.test(p, s[r.b]);
    else if (r.b === p.category && s[r.a]) res = r.test(s[r.a], p);
    if (res) (r.level === "error" ? blocked : warnings).push(res);
  }
  if (p.category === "psu" || p.category === "cpu" || p.category === "gpu") {
    const issue = psuIssue(others.psu, others);
    if (issue) (issue.level === "error" ? blocked : warnings).push(issue.text);
  }
  return { blocked, warnings };
}

/** Required slots still empty, given what's chosen. */
export function missingRequired(s: Selected): Category[] {
  const req: Category[] = ["cpu", "motherboard", "ram", "storage", "psu", "case"];
  if (!s.cpu || !s.cpu.specs.igpu) req.splice(3, 0, "gpu");
  if (!s.cpu || !s.cpu.specs.includesCooler) req.push("cooler");
  return req.filter((c) => !s[c]);
}

/** Full audit of the current build. */
export function auditBuild(s: Selected): Issue[] {
  const issues: Issue[] = [];
  for (const r of RULES) {
    const a = s[r.a];
    const b = s[r.b];
    if (!a || !b) continue;
    const res = r.test(a, b);
    if (res) issues.push({ level: r.level, text: res, cats: [r.a, r.b] });
  }
  const psu = psuIssue(s.psu, s);
  if (psu) issues.push(psu);
  if (s.cpu && !s.cpu.specs.igpu && !s.gpu)
    issues.push({ level: "error", text: `${s.cpu.name} no tiene video integrado: necesitás una placa de video`, cats: ["cpu", "gpu"] });
  return issues;
}

export const buildTotal = (s: Selected) =>
  Object.values(s).reduce((sum, p) => sum + (p?.price ?? 0), 0);
