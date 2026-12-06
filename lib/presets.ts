/**
 * Starting points shown above the parts list. Each preset is a flat id list
 * (repeat an id for several units) and goes through sanitizeBuild when loaded,
 * so an out-of-stock or incompatible item is simply skipped.
 * tests/presets.test.ts checks every preset is complete and conflict-free.
 */
export interface Preset {
  id: string;
  name: string;
  description: string;
  ids: string[];
}

export const PRESETS: Preset[] = [
  {
    id: "oficina",
    name: "Oficina y estudio",
    description: "Video integrado, silenciosa y económica",
    ids: ["cpu-r5-8600g", "mb-b650m-ds3h", "ram-ddr5-16-5600", "ssd-nv3-500", "psu-550-bronze", "case-versa-h18"],
  },
  {
    id: "gamer-1080",
    name: "Gamer 1080p",
    description: "Juegos actuales a 1080p en alto",
    ids: ["cpu-r5-7600", "mb-b650m-ds3h", "ram-ddr5-16-5600", "gpu-rtx5060", "ssd-nv3-1tb", "psu-650-gold", "case-versa-h18"],
  },
  {
    id: "gamer-1440",
    name: "Gamer 1440p",
    description: "1440p fluido, buena relación precio/rendimiento",
    ids: [
      "cpu-r5-7600",
      "mb-b650m-ds3h",
      "ram-ddr5-32-6000",
      "gpu-rx9070xt",
      "ssd-wd-sn7100-1tb",
      "cool-pa120",
      "psu-750-gold",
      "case-montech-air903",
    ],
  },
  {
    id: "edicion",
    name: "Edición y streaming",
    description: "8 núcleos, NVENC y dos discos",
    ids: [
      "cpu-r7-9700x",
      "mb-b650m-ds3h",
      "ram-ddr5-32-6000",
      "gpu-rtx5070",
      "ssd-wd-sn7100-1tb",
      "ssd-nv3-1tb",
      "cool-pa120",
      "psu-750-gold",
      "case-montech-air903",
    ],
  },
  {
    id: "tope",
    name: "Tope de gama",
    description: "Máximo rendimiento en juegos y 4K",
    ids: [
      "cpu-r7-9800x3d",
      "mb-b850-aorus",
      "ram-ddr5-64-6000",
      "gpu-rtx5070ti",
      "ssd-990pro-2tb",
      "cool-kraken-360",
      "psu-850-gold",
      "case-lancool-216",
    ],
  },
];
