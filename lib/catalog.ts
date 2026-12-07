import stockJson from "@/data/stock.json";
import type { Category, Product, StockFile } from "./types";
import { gpuVendor } from "./visual";

export const stock = stockJson as StockFile;

export const CATEGORIES: { id: Category; label: string; code: string }[] = [
  { id: "cpu", label: "Procesador", code: "CPU1" },
  { id: "motherboard", label: "Motherboard", code: "MB" },
  { id: "ram", label: "Memoria RAM", code: "DIMM" },
  { id: "gpu", label: "Placa de video", code: "PCIEX16" },
  { id: "storage", label: "Almacenamiento", code: "M.2" },
  { id: "cooler", label: "Refrigeración", code: "CPU_FAN" },
  { id: "psu", label: "Fuente", code: "ATX_PWR" },
  { id: "case", label: "Gabinete", code: "CHASSIS" },
];

export const categoryLabel = (c: Category) =>
  CATEGORIES.find((x) => x.id === c)?.label ?? c;

export function indexProducts(products: Product[]) {
  return new Map(products.map((p) => [p.id, p]));
}

const ars = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});
export const formatPrice = (n: number) => ars.format(n);

const capacity = (gb: number) => (gb >= 1000 ? `${gb / 1000} TB` : `${gb} GB`);

/** Short, human-readable spec chips. `detailed` adds fields useful to the AI. */
export function specChips(p: Product, detailed = false): string[] {
  const out: (string | false)[] = [];
  switch (p.category) {
    case "cpu": {
      const s = p.specs;
      out.push(s.socket, `${s.cores}C/${s.threads}T`, `${s.boostGHz} GHz`, `TDP ${s.tdp} W`);
      if (detailed) out.push(`pico ${s.powerW} W`, `RAM ${s.memory.join("/")}`, `gama ${s.tier}/5`);
      out.push(s.igpu ? "Video integrado" : "Sin video integrado", s.includesCooler && "Incluye cooler");
      if (detailed && !s.includesCooler) out.push("sin cooler de caja");
      break;
    }
    case "motherboard": {
      const s = p.specs;
      out.push(s.socket, s.chipset, s.formFactor, s.memoryType, `${s.m2Slots}× M.2`, s.wifi && "Wi-Fi");
      break;
    }
    case "ram": {
      const s = p.specs;
      out.push(s.type, `${s.capacityGB} GB (${s.modules})`, `${s.speed} MT/s`, `CL${s.cl}`);
      break;
    }
    case "gpu": {
      const s = p.specs;
      out.push(`${s.vramGB} GB`, `${s.lengthMm} mm`, `${s.tdp} W`);
      if (detailed) out.push(`gama ${s.tier}/5`);
      break;
    }
    case "storage": {
      const s = p.specs;
      out.push(s.kind, capacity(s.capacityGB), `${s.readMBs.toLocaleString("es-AR")} MB/s`);
      if (detailed) out.push(s.iface);
      break;
    }
    case "cooler": {
      const s = p.specs;
      out.push(
        s.kind === "AIO" ? `AIO ${s.radiatorMm} mm` : `Aire · ${s.heightMm} mm alto`,
        `hasta ${s.tdpRating} W`,
      );
      if (detailed) out.push(`sockets ${s.sockets.join("/")}`);
      break;
    }
    case "psu": {
      const s = p.specs;
      out.push(`${s.watts} W`, s.rating, s.modular && "Modular", s.formFactor);
      break;
    }
    case "case": {
      const s = p.specs;
      out.push(
        s.boards.join(" / "),
        `GPU ≤ ${s.maxGpuMm} mm`,
        `Cooler ≤ ${s.maxCoolerMm} mm`,
        `Radiador ≤ ${s.maxRadiatorMm} mm`,
        `${s.sataBays} bahías SATA`,
      );
      if (detailed) out.push(`fuente ${s.psu.join("/")}`);
      break;
    }
  }
  return out.filter((x): x is string => Boolean(x));
}

const GPU_MAKER = { nvidia: "NVIDIA", amd: "AMD", intel: "Intel" } as const;

/**
 * Brand used by the list filter. Graphics cards are grouped by chip maker
 * (NVIDIA / AMD / Intel), which is what shoppers choose by; everything else
 * by the product's brand.
 */
/** Category name inside a sentence: first letter lowered, acronyms kept ("memoria RAM"). */
export function categoryInSentence(c: Category): string {
  const l = categoryLabel(c);
  return l.charAt(0).toLowerCase() + l.slice(1);
}

export function filterBrand(p: Product): string {
  return p.category === "gpu" ? GPU_MAKER[gpuVendor(p.specs.chip)] : p.brand;
}

export function brandFilterLabel(category: Category): string {
  return category === "gpu" ? "Chip" : "Marca";
}
