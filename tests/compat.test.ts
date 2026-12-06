import { describe, expect, it } from "vitest";
import {
  addBlockReason,
  auditBuild,
  buildTotal,
  checkCandidate,
  estimatePower,
  missingRequired,
  moduleCount,
  sanitizeBuild,
} from "@/lib/compat";
import { filterBrand } from "@/lib/catalog";
import { byId, get, products, sel } from "./helpers";

const errors = (b: Parameters<typeof sel>[0]) => auditBuild(sel(b)).filter((i) => i.level === "error");
const warns = (b: Parameters<typeof sel>[0]) => auditBuild(sel(b)).filter((i) => i.level === "warn");

describe("pair rules", () => {
  it("flags a CPU/motherboard socket mismatch", () => {
    const e = errors({ cpu: ["cpu-r5-7600"], motherboard: ["mb-b550-tuf"] });
    expect(e.map((i) => i.text)).toEqual([expect.stringContaining("Socket distinto")]);
  });

  it("flags DDR4 memory on a DDR5 board and CPU", () => {
    const e = errors({ cpu: ["cpu-r5-7600"], motherboard: ["mb-b650m-ds3h"], ram: ["ram-ddr4-16-3200"] });
    expect(e).toHaveLength(2); // board + CPU
  });

  it("accepts a GPU that fits the case and rejects one that doesn't", () => {
    expect(errors({ gpu: ["gpu-rx9070xt"], case: ["case-nr200p"] })).toHaveLength(0); // 320 ≤ 330
    expect(errors({ gpu: ["gpu-rtx5070ti"], case: ["case-nr200p"] })[0].text).toContain("348 mm");
  });

  it("checks radiator size and air-cooler height against the case", () => {
    expect(errors({ cooler: ["cool-kraken-360"], case: ["case-nzxt-h5"] })[0].text).toContain("Radiador de 360");
    expect(errors({ cooler: ["cool-pa120"], case: ["case-versa-h18"] })).toHaveLength(0); // 155 ≤ 155
  });

  it("rejects an SFX-only mismatch and ATX boards in an ITX case", () => {
    expect(errors({ motherboard: ["mb-b650m-ds3h"], case: ["case-nr200p"] })[0].text).toContain("mATX");
    expect(errors({ psu: ["psu-sf750"], case: ["case-versa-h18"] })[0].text).toContain("SFX");
  });

  it("warns (but does not block) on CPU/GPU imbalance", () => {
    const b = { cpu: ["cpu-r5-5600"], gpu: ["gpu-rtx5070ti"] };
    expect(errors(b)).toHaveLength(0);
    expect(warns(b).map((i) => i.text)).toEqual([expect.stringContaining("puede limitar")]);
    expect(warns({ cpu: ["cpu-r7-9800x3d"], gpu: ["gpu-rtx5060"] })[0].text).toContain("queda corta");
    expect(warns({ cpu: ["cpu-r5-7600"], gpu: ["gpu-rtx5070"] })).toHaveLength(0);
  });
});

describe("power", () => {
  it("estimates draw and rounds the recommendation up to 50 W", () => {
    expect(estimatePower(sel({ cpu: ["cpu-r5-7600"], gpu: ["gpu-rx9070xt"] }))).toEqual({ draw: 467, recommended: 700 });
  });

  it("adds 5 W per extra RAM kit or drive", () => {
    const p = estimatePower(sel({ cpu: ["cpu-r7-9700x"], gpu: ["gpu-rtx5070"], storage: ["ssd-nv3-1tb", "ssd-nv3-500"] }));
    expect(p.draw).toBe(418);
  });

  it("errors when the PSU can't cover the draw and warns when it's under the recommendation", () => {
    expect(errors({ cpu: ["cpu-u7-265k"], gpu: ["gpu-rx9070xt"], psu: ["psu-550-bronze"] })[0].text).toContain("no alcanza");
    expect(warns({ cpu: ["cpu-r5-7600"], gpu: ["gpu-rx9070xt"], psu: ["psu-650-gold"] })[0].text).toContain("Fuente justa");
  });
});

describe("capacity", () => {
  it("counts modules per kit", () => {
    expect(moduleCount(sel({ ram: ["ram-ddr5-32-6000", "ram-ddr5-32-6000"] }).ram)).toBe(4);
  });

  it("blocks a third kit with no motherboard (4-slot default)", () => {
    const s = sel({ ram: ["ram-ddr5-32-6000", "ram-ddr5-32-6000"] });
    expect(addBlockReason(get("ram-ddr5-32-6000"), s)).toContain("No hay más lugar para RAM");
  });

  it("blocks a second kit on a 2-slot ITX board", () => {
    const s = sel({ motherboard: ["mb-x870i-strix"], ram: ["ram-ddr5-32-6000"] });
    expect(addBlockReason(get("ram-ddr5-16-5600"), s)).toContain("2 slots");
  });

  it("blocks mixing DDR4 and DDR5 and warns on mixed kits of the same type", () => {
    expect(addBlockReason(get("ram-ddr4-16-3200"), sel({ ram: ["ram-ddr5-16-5600"] }))).toContain("DDR4 y DDR5");
    expect(checkCandidate(get("ram-ddr5-32-6000"), sel({ ram: ["ram-ddr5-16-5600"] })).warnings[0]).toContain("kits distintos");
  });

  it("limits NVMe drives to M.2 slots and SATA drives to case bays", () => {
    const m2 = sel({ motherboard: ["mb-x870i-strix"], storage: ["ssd-nv3-1tb", "ssd-nv3-500"] });
    expect(addBlockReason(get("ssd-990pro-2tb"), m2)).toContain("ranuras M.2");
    expect(addBlockReason(get("hdd-barracuda-2tb"), m2)).toBeNull(); // SATA doesn't use M.2

    const bays = sel({ case: ["case-nr200p"], storage: ["ssd-mx500-1tb", "hdd-barracuda-2tb"] });
    expect(addBlockReason(get("ssd-mx500-1tb"), bays)).toContain("bahías");
  });

  it("refuses more units than in stock", () => {
    const twoLeft = get("ram-ddr5-64-6000"); // stock 3
    expect(addBlockReason(twoLeft, sel({ ram: ["ram-ddr5-64-6000", "ram-ddr5-64-6000", "ram-ddr5-64-6000"] }))).toContain(
      "No hay más unidades",
    );
    expect(addBlockReason(get("gpu-rtx5080"), sel({}))).toBe("Sin stock");
  });
});

describe("candidates", () => {
  it("does not block an unrelated product because of an existing conflict", () => {
    const s = sel({ cpu: ["cpu-r5-7600"], motherboard: ["mb-b550-tuf"] }); // already conflicting
    expect(checkCandidate(get("gpu-rtx5060"), s).blocked).toHaveLength(0);
  });

  it("never blocks a CPU without integrated graphics just because the GPU is missing", () => {
    expect(addBlockReason(get("cpu-r5-5600"), sel({}))).toBeNull();
    expect(missingRequired(sel({ cpu: ["cpu-r5-5600"] }))).toContain("gpu");
    expect(missingRequired(sel({ cpu: ["cpu-r5-7600"] }))).not.toContain("gpu");
  });
});

describe("sanitizeBuild", () => {
  it("trims a stored build with 6 modules down to what fits", () => {
    const { build, dropped } = sanitizeBuild({ ram: ["ram-ddr5-32-6000", "ram-ddr5-32-6000", "ram-ddr5-32-6000"] }, byId);
    expect(build.ram).toHaveLength(2);
    expect(dropped).toHaveLength(1);
  });

  it("drops parts incompatible with what came before and unknown ids", () => {
    const { build } = sanitizeBuild({ cpu: ["cpu-r5-7600"], motherboard: ["mb-b550-tuf"], gpu: ["nope"] }, byId);
    expect(build).toEqual({ cpu: ["cpu-r5-7600"] });
  });

  it("keeps a valid build untouched", () => {
    const valid = { cpu: ["cpu-r5-7600"], motherboard: ["mb-b650m-ds3h"], ram: ["ram-ddr5-32-6000"] };
    expect(sanitizeBuild(valid, byId).build).toEqual(valid);
    expect(buildTotal(sel(valid))).toBe(265000 + 195000 + 145000);
  });
});

describe("brand filter", () => {
  it("groups graphics cards by chip maker and the rest by brand", () => {
    expect(filterBrand(get("gpu-rx9070xt"))).toBe("AMD");
    expect(filterBrand(get("gpu-rtx5070"))).toBe("NVIDIA");
    expect(filterBrand(get("gpu-arc-b580"))).toBe("Intel");
    expect(filterBrand(get("cpu-i5-14400f"))).toBe("Intel");
    expect(new Set(products.filter((p) => p.category === "cpu").map(filterBrand))).toEqual(new Set(["AMD", "Intel"]));
  });
});
