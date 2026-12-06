import type { Motherboard, Product, Psu, Ram } from "./types";

/** Visual derivations shared by the product renders and the PC preview. */

export type GpuVendor = "nvidia" | "amd" | "intel";

export function gpuVendor(chip: string): GpuVendor {
  if (/^(RTX|GTX)/i.test(chip)) return "nvidia";
  if (/^RX/i.test(chip)) return "amd";
  return "intel";
}

export const VENDOR: Record<GpuVendor, { color: string; label: string }> = {
  nvidia: { color: "#76B900", label: "GEFORCE" },
  amd: { color: "#ED1C24", label: "RADEON" },
  intel: { color: "#3E8EDE", label: "ARC" },
};

/** Accent used for heatsinks / shrouds on a motherboard. */
export function boardAccent(m: Motherboard): string {
  const n = `${m.brand} ${m.name}`;
  if (/TUF/i.test(n)) return "#B8932E";
  if (/ROG|Strix/i.test(n)) return "#C8102E";
  if (/Aorus/i.test(n)) return "#E8731E";
  if (/MSI|Tomahawk/i.test(n)) return "#8C96A0";
  return "#A9B1BA";
}

/** Heat-spreader colour for a RAM kit. */
export function ramSpreader(r: Ram): string {
  if (/G\.?Skill/i.test(r.brand)) return "#9AA3AD";
  if (/Team/i.test(r.brand)) return "#E7E9EC";
  if (/Corsair/i.test(r.brand)) return "#2A2E33";
  return "#1E2125";
}

export const isRgb = (p: Product) => /RGB/i.test(p.name);

export function psuRatingColor(p: Psu): string {
  if (/Platinum/i.test(p.specs.rating)) return "#C9D2DA";
  if (/Gold/i.test(p.specs.rating)) return "#D4A940";
  return "#B0703A";
}

/** "Ryzen 7 9700X" -> ["RYZEN 7", "9700X"]; "Core i5-14400F" -> ["CORE i5", "14400F"] */
export function cpuLines(name: string): [string, string] {
  const parts = name.replace("-", " ").split(" ");
  const model = parts.pop() ?? "";
  return [parts.join(" ").toUpperCase().replace("I5", "i5").replace("I7", "i7"), model];
}

/** Short silkscreen-ish label for a GPU chip: "RTX 5070 Ti" */
export const gpuShort = (chip: string) => chip.toUpperCase().replace(" TI", " Ti");
