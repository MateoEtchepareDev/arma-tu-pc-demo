export type Category =
  | "cpu"
  | "motherboard"
  | "ram"
  | "gpu"
  | "storage"
  | "cooler"
  | "psu"
  | "case";

interface Base {
  id: string;
  brand: string;
  name: string;
  /** Price in ARS */
  price: number;
  /** Units available. 0 = out of stock */
  stock: number;
  /** Optional photo URL (absolute, or a path under /public). Falls back to an illustrated render. */
  image?: string;
}

export interface Cpu extends Base {
  category: "cpu";
  specs: {
    socket: string;
    cores: number;
    threads: number;
    boostGHz: number;
    tdp: number;
    /** Realistic peak package power, used for PSU sizing */
    powerW: number;
    igpu: boolean;
    includesCooler: boolean;
    memory: string[];
    /** Gaming performance tier 1–5, used to flag CPU/GPU imbalance */
    tier: number;
  };
}

export interface Motherboard extends Base {
  category: "motherboard";
  specs: {
    socket: string;
    chipset: string;
    formFactor: "ATX" | "mATX" | "ITX";
    memoryType: string;
    memorySlots: number;
    m2Slots: number;
    wifi: boolean;
  };
}

export interface Ram extends Base {
  category: "ram";
  specs: { type: string; capacityGB: number; modules: string; speed: number; cl: number };
}

export interface Gpu extends Base {
  category: "gpu";
  /** tier: gaming performance tier 1–5, used to flag CPU/GPU imbalance */
  specs: { chip: string; vramGB: number; lengthMm: number; tdp: number; tier: number };
}

export interface Storage extends Base {
  category: "storage";
  specs: { kind: "NVMe" | "SATA SSD" | "HDD"; capacityGB: number; readMBs: number; iface: string };
}

export interface Cooler extends Base {
  category: "cooler";
  specs: {
    kind: "Aire" | "AIO";
    sockets: string[];
    tdpRating: number;
    heightMm?: number;
    radiatorMm?: number;
  };
}

export interface Psu extends Base {
  category: "psu";
  specs: { watts: number; rating: string; modular: boolean; formFactor: "ATX" | "SFX" };
}

export interface Case extends Base {
  category: "case";
  specs: {
    boards: string[];
    maxGpuMm: number;
    maxCoolerMm: number;
    maxRadiatorMm: number;
    psu: string[];
    fans: number;
    sataBays: number;
  };
}

export type Product = Cpu | Motherboard | Ram | Gpu | Storage | Cooler | Psu | Case;

export interface StockFile {
  updatedAt: string;
  currency: string;
  products: Product[];
}

export interface ByCategory {
  cpu: Cpu;
  motherboard: Motherboard;
  ram: Ram;
  gpu: Gpu;
  storage: Storage;
  cooler: Cooler;
  psu: Psu;
  case: Case;
}

/**
 * Category -> selected product ids. Every slot is a list so RAM and storage
 * can hold several items (repeated ids = several units of the same product);
 * single-slot categories hold at most one id.
 */
export type Build = Partial<Record<Category, string[]>>;

/** Resolved products for a build. Always has every key (empty array = not chosen). */
export type Selected = { [K in Category]: ByCategory[K][] };

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  /** Part of the scripted example conversation (never sent to the model) */
  demo?: boolean;
}
