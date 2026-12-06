import { describe, expect, it } from "vitest";
import { autoComplete } from "@/lib/autocomplete";
import { auditBuild, buildFromIds, buildTotal, missingRequired } from "@/lib/compat";
import { DEMO_CONVERSATION } from "@/lib/demo-chat";
import { PRESETS } from "@/lib/presets";
import { buildSummaryText, buildToParam, paramToIds, shareUrl, whatsappUrl } from "@/lib/share";
import { byId, products, sel } from "./helpers";

const clean = (b: Parameters<typeof sel>[0]) => auditBuild(sel(b)).filter((i) => i.level === "error");

describe("presets", () => {
  it.each(PRESETS.map((p) => [p.name, p] as const))("%s is complete, in stock and conflict-free", (_, preset) => {
    for (const id of preset.ids) expect(byId.get(id)?.stock, id).toBeGreaterThan(0);
    const b = buildFromIds(preset.ids, byId);
    expect(missingRequired(sel(b))).toEqual([]);
    expect(clean(b)).toEqual([]);
  });
});

describe("demo conversation", () => {
  it("only proposes valid builds", () => {
    const tokens = DEMO_CONVERSATION.flatMap((m) => [...m.content.matchAll(/\[\[build:([^\]]+)\]\]/g)].map((x) => x[1]));
    expect(tokens.length).toBeGreaterThan(0);
    for (const t of tokens) expect(clean(buildFromIds(t.split(","), byId))).toEqual([]);
  });

  it("states totals that match the stock", () => {
    const [first, second] = DEMO_CONVERSATION.filter((m) => m.role === "assistant");
    const total = (m: typeof first) => buildTotal(sel(buildFromIds(m.content.match(/\[\[build:([^\]]+)\]\]/)![1].split(","), byId)));
    expect(first.content).toContain(`$2.212.000`);
    expect(total(first)).toBe(2_212_000);
    expect(total(second)).toBe(2_245_000);
  });
});

describe("autoComplete", () => {
  it.each([800_000, 1_500_000, 2_500_000, 4_000_000])("fills a complete, conflict-free build for $%i", (budget) => {
    const { build, failed } = autoComplete({}, products, byId, budget);
    expect(failed).toEqual([]);
    expect(missingRequired(sel(build))).toEqual([]);
    expect(clean(build)).toEqual([]);
  });

  it("adds a graphics card when the budget allows one, and an iGPU CPU when it doesn't", () => {
    const mid = autoComplete({}, products, byId, 1_500_000).build;
    expect(mid.gpu).toHaveLength(1);
    const low = autoComplete({}, products, byId, 700_000).build;
    expect(low.gpu).toBeUndefined();
    expect(byId.get(low.cpu![0])!.specs).toMatchObject({ igpu: true });
  });

  it("stays within a reasonable budget and doesn't overspend on supporting parts", () => {
    for (const budget of [1_500_000, 2_500_000]) {
      const { build } = autoComplete({}, products, byId, budget);
      expect(buildTotal(sel(build))).toBeLessThanOrEqual(budget);
    }
    const psu = byId.get(autoComplete({}, products, byId, 1_500_000).build.psu![0])!;
    expect(psu.specs).not.toMatchObject({ watts: 1000 });
  });

  it("spends more with a bigger budget", () => {
    const low = buildTotal(sel(autoComplete({}, products, byId, 1_000_000).build));
    const high = buildTotal(sel(autoComplete({}, products, byId, 3_500_000).build));
    expect(high).toBeGreaterThan(low);
  });

  it("keeps what the user already chose", () => {
    const start = { cpu: ["cpu-i5-14400f"] };
    const { build, added } = autoComplete(start, products, byId, 1_500_000);
    expect(build.cpu).toEqual(["cpu-i5-14400f"]);
    expect(added.map((p) => p.category)).not.toContain("cpu");
    expect(byId.get(build.motherboard![0])!.specs).toMatchObject({ socket: "LGA1700" });
  });

  it("works without a budget and adds nothing to a complete build", () => {
    const { build } = autoComplete({}, products, byId);
    expect(missingRequired(sel(build))).toEqual([]);
    expect(autoComplete(build, products, byId).added).toEqual([]);
  });
});

describe("share", () => {
  const build = { cpu: ["cpu-r5-7600"], ram: ["ram-ddr5-32-6000", "ram-ddr5-32-6000"] };

  it("round-trips a build through the link, keeping repeated units", () => {
    const url = new URL(shareUrl("https://demo.example", build));
    expect(url.searchParams.get("b")).toBe("cpu-r5-7600,ram-ddr5-32-6000,ram-ddr5-32-6000");
    expect(buildFromIds(paramToIds(url.searchParams.get("b")), byId)).toEqual(build);
    expect(buildToParam({})).toBe("");
  });

  it("ignores malformed ids in the link", () => {
    expect(paramToIds("cpu-r5-7600,<script>,../x,")).toEqual(["cpu-r5-7600"]);
  });

  it("writes a WhatsApp summary with quantities, total and link", () => {
    const text = buildSummaryText(sel(build), "https://demo.example/?b=x");
    expect(text).toContain("2× G.Skill Flare X5 32 GB DDR5 6000");
    expect(text).toMatch(/Total: \$\s?555\.000/);
    expect(whatsappUrl(text, "+54 9 11 1234-5678")).toMatch(/^https:\/\/wa\.me\/5491112345678\?text=/);
    expect(whatsappUrl("hola")).toBe("https://wa.me/?text=hola");
  });
});
