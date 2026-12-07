"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { categoryLabel, categoryInSentence } from "@/lib/catalog";
import { moduleCount, one } from "@/lib/compat";
import type { Category, Selected } from "@/lib/types";
import { boardAccent, gpuShort, gpuVendor, isRgb, psuRatingColor, ramSpreader, VENDOR } from "@/lib/visual";

export type SlotState = "empty" | "filled" | "warn" | "error";

interface Props {
  selected: Selected;
  states: Record<Category, SlotState>;
  active: Category;
  onSelect: (c: Category) => void;
}

/*
 * Side view of the build through the tempered-glass panel.
 * Rear of the case on the left, front on the right. Real dimensions drive
 * the drawing: board form factor, GPU length, cooler height, radiator size,
 * number of RAM modules, NVMe vs SATA drives, case fan count.
 * Parts not chosen yet are drawn as dashed "ghost" outlines you can click.
 */

const MM = 0.78; // px per mm
const BOARD = { ATX: { w: 190, h: 238 }, mATX: { w: 190, h: 210 }, ITX: { w: 134, h: 134 } } as const;
const BX = 44;
const BY = 58;

export default function PcView({ selected, states, active, onSelect }: Props) {
  const cpu = one(selected, "cpu");
  const mb = one(selected, "motherboard");
  const gpu = one(selected, "gpu");
  const cooler = one(selected, "cooler");
  const psu = one(selected, "psu");
  const chassis = one(selected, "case");

  const ff = mb?.specs.formFactor ?? "ATX";
  const { w: bw, h: bh } = BOARD[ff];
  const itx = ff === "ITX";
  const cx = BX + (itx ? 62 : 92);
  const cy = BY + (itx ? 50 : 72);
  const ramX = BX + (itx ? 106 : 140);
  const ramSlots = mb?.specs.memorySlots ?? (itx ? 2 : 4);
  const pciY = BY + (itx ? 106 : 150);
  const boardBottom = BY + bh - 2;
  const m2Slots = [pciY - 22, pciY + 50, pciY + 78]
    .filter((y) => y + 8 <= boardBottom)
    .slice(0, mb?.specs.m2Slots ?? 2);

  const modules = moduleCount(selected.ram);
  const fillOrder = ramSlots >= 4 ? [1, 3, 0, 2] : [0, 1];
  const ramPerModule = selected.ram.flatMap((r) => Array.from({ length: parseInt(r.specs.modules, 10) || 1 }, () => r));
  const nvme = selected.storage.filter((d) => d.specs.kind === "NVMe");
  const sata = selected.storage.filter((d) => d.specs.kind !== "NVMe");
  const glowColor = gpu ? VENDOR[gpuVendor(gpu.specs.chip)].color : "#C47A35";
  const filledCount = Object.values(states).filter((s) => s !== "empty").length;

  const part = (cat: Category, children: ReactNode, label?: string) => {
    const items = selected[cat];
    const state = states[cat];
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSelect(cat);
      }
    };
    const name = items.length ? items.map((p) => p.name).join(" + ") : "sin elegir";
    return (
      <g
        className={`part part-${cat}`}
        data-state={state}
        data-active={active === cat || undefined}
        role="button"
        tabIndex={0}
        aria-label={`${categoryLabel(cat)}: ${name}${state === "error" ? " (incompatible)" : state === "warn" ? " (revisar)" : ""}`}
        aria-pressed={active === cat}
        onClick={() => onSelect(cat)}
        onKeyDown={onKey}
      >
        <title>{label ?? (items.length ? name : `Elegir ${categoryInSentence(cat)}`)}</title>
        {children}
      </g>
    );
  };

  const ghostLabel = (x: number, y: number, text: string) => (
    <text className="ghost-label" x={x} y={y} textAnchor="middle">
      {text}
    </text>
  );

  return (
    <svg className="pc-svg" viewBox="0 0 420 460" data-complete={filledCount >= 7 || undefined} aria-label="Vista previa de tu PC">
      <defs>
        <linearGradient id="pc-case" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2B3036" />
          <stop offset="1" stopColor="#17191D" />
        </linearGradient>
        <linearGradient id="pc-gpu" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#30353C" />
          <stop offset="1" stopColor="#15181B" />
        </linearGradient>
        <linearGradient id="pc-metal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E6E9EC" />
          <stop offset="1" stopColor="#8F98A2" />
        </linearGradient>
        <radialGradient id="pc-glow" cx="0.45" cy="0.45" r="0.6">
          <stop offset="0" stopColor={glowColor} stopOpacity="0.32" />
          <stop offset="1" stopColor={glowColor} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pc-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.09" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.02" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <pattern id="pc-fins" width="6" height="3" patternUnits="userSpaceOnUse">
          <rect width="6" height="1.1" fill="#8F98A2" />
        </pattern>
        <pattern id="pc-vents" width="8" height="5" patternUnits="userSpaceOnUse">
          <rect width="5" height="1.6" rx="0.8" fill="#3A4148" />
        </pattern>
        <clipPath id="pc-inside">
          <rect x="22" y="22" width="376" height="416" rx="10" />
        </clipPath>
      </defs>

      {/* ---------- Case shell ---------- */}
      {part(
        "case",
        <>
          <rect className="case-shell" x="10" y="10" width="400" height="440" rx="18" />
          <rect className="case-inside" x="22" y="22" width="376" height="416" rx="10" />
          {!chassis && ghostLabel(210, 452, "GABINETE")}
        </>,
      )}

      <g clipPath="url(#pc-inside)">
        <rect className="ambient" x="22" y="22" width="376" height="416" fill="url(#pc-glow)" opacity={Math.min(1, filledCount / 6)} />

        {/* Cable-management grommets beside the board */}
        {chassis && (
          <g className="grommets" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <rect key={i} x="262" y={78 + i * 92} width="14" height="56" rx="7" />
            ))}
          </g>
        )}

        {/* Case fans: rear exhaust + front intakes */}
        {chassis && (
          <g className="fans" aria-hidden="true">
            <rect x="26" y={BY + 4} width="9" height="74" rx="3" />
            {Array.from({ length: Math.min(3, Math.max(1, chassis.specs.fans - 1)) }, (_, i) => (
              <rect key={i} x="385" y={40 + i * 104} width="9" height="92" rx="3" />
            ))}
          </g>
        )}

        {/* ---------- Motherboard ---------- */}
        {part(
          "motherboard",
          <>
            <rect className="mb-pcb" x={BX} y={BY} width={bw} height={bh} rx="5" />
            {mb ? (
              <g aria-hidden="true">
                <rect x={BX} y={BY} width="34" height="84" rx="4" fill={boardAccent(mb)} opacity="0.85" />
                <rect x={BX + 38} y={BY + 2} width={itx ? 50 : 90} height="12" rx="3" fill={boardAccent(mb)} opacity="0.7" />
                <path d={`M${BX + 40} ${BY + 120} h40 v20 h60`} stroke="#2C3238" fill="none" />
                <path d={`M${BX + 20} ${BY + 100} v40 h30`} stroke="#2C3238" fill="none" />
                {!itx && (
                  <rect x={BX + bw - 52} y={boardBottom - 48} width="40" height="34" rx="4" fill={boardAccent(mb)} opacity="0.75" />
                )}
                <rect x={BX + bw - 10} y={BY + 34} width="6" height="52" rx="1" fill="#3A4148" />
                <text className="mb-label" x={BX + bw - 8} y={boardBottom - 6} textAnchor="end">
                  {mb.name.toUpperCase().split(" ").slice(0, 2).join(" ")}
                </text>
              </g>
            ) : (
              <text className="ghost-label" x={BX + bw - 8} y={boardBottom - 6} textAnchor="end">
                MOTHERBOARD
              </text>
            )}
            {/* sockets & slots always visible as part of the board */}
            <rect className="socket" x={cx - 22} y={cy - 22} width="44" height="44" rx="3" />
            <rect className="pcie" x={BX + 18} y={pciY} width={itx ? 100 : 150} height="7" rx="1.5" />
          </>,
        )}

        {/* ---------- M.2 drives (on board) ---------- */}
        {part(
          "storage",
          <>
            {m2Slots.map((y, i) => {
              const d = nvme[i];
              return d ? (
                <g key={i}>
                  <rect className="m2-drive" x={BX + 36} y={y} width="76" height="10" rx="1.5" />
                  <rect x={BX + 44} y={y + 2} width="40" height="6" rx="1" fill="#2A2F35" />
                </g>
              ) : (
                <rect key={i} className="slot-ghost" x={BX + 36} y={y} width="76" height="10" rx="1.5" />
              );
            })}
            {/* SATA drives sitting on the PSU shroud, near the front */}
            {sata.map((d, i) => (
              <g key={`s${i}`}>
                <rect
                  className="sata-drive"
                  data-kind={d.specs.kind}
                  x="292"
                  y={344 - i * 20}
                  width={d.specs.kind === "HDD" ? 82 : 70}
                  height="16"
                  rx="2"
                />
                <text className="drive-label" x="298" y={355 - i * 20}>
                  {d.brand.toUpperCase()} {d.specs.kind === "HDD" ? "HDD" : "SSD"}
                </text>
              </g>
            ))}
            {!selected.storage.length && ghostLabel(BX + 74, (m2Slots[0] ?? pciY - 22) - 4, "M.2")}
          </>,
        )}

        {/* ---------- RAM ---------- */}
        {part(
          "ram",
          <>
            {Array.from({ length: ramSlots }, (_, i) => {
              const pos = fillOrder.indexOf(i);
              const r = pos >= 0 && pos < modules ? ramPerModule[pos] : undefined;
              const x = ramX + i * (ramSlots >= 4 ? 10 : 14);
              return r ? (
                <g key={i}>
                  <rect className="ram-stick" x={x} y={BY + 18} width="7" height="104" rx="1.5" fill={ramSpreader(r)} />
                  <rect x={x} y={BY + 14} width="7" height="7" rx="1.5" className={isRgb(r) ? "rgb-bar" : "ram-cap"} />
                </g>
              ) : (
                <rect key={i} className="slot-ghost" x={x} y={BY + 18} width="7" height="104" rx="1.5" />
              );
            })}
            {!modules && ghostLabel(ramX + 16, BY + 136, "RAM")}
          </>,
        )}

        {/* ---------- CPU ---------- */}
        {part(
          "cpu",
          <>
            {cpu ? (
              <>
                <rect x={cx - 18} y={cy - 18} width="36" height="36" rx="3" fill="url(#pc-metal)" />
                <text className="cpu-label" x={cx} y={cy + 3} textAnchor="middle">
                  {cpu.brand === "AMD" ? "AMD" : "intel"}
                </text>
              </>
            ) : (
              <>
                <rect className="slot-ghost" x={cx - 18} y={cy - 18} width="36" height="36" rx="3" />
                {ghostLabel(cx, cy + 3, "CPU")}
              </>
            )}
          </>,
        )}

        {/* ---------- Cooler ---------- */}
        {part(
          "cooler",
          cooler ? (
            cooler.specs.kind === "AIO" ? (
              <>
                <path d={`M${cx - 6} ${cy - 14} C ${cx - 10} ${cy - 50}, ${BX + 70} 60, ${BX + 64} 46`} className="tube" />
                <path d={`M${cx + 6} ${cy - 14} C ${cx + 4} ${cy - 56}, ${BX + 92} 64, ${BX + 92} 46`} className="tube" />
                <rect x={BX + 30} y="26" width={(cooler.specs.radiatorMm ?? 240) * MM} height="12" rx="2" fill="#1B1E22" stroke="#3A4148" />
                <rect x={BX + 30} y="38" width={(cooler.specs.radiatorMm ?? 240) * MM} height="8" rx="2" fill="#0D0F12" stroke="#2C3238" />
                <circle cx={cx} cy={cy} r="20" fill="#1B1E22" stroke="#3A4148" strokeWidth="1.5" />
                <circle className="pump-ring" cx={cx} cy={cy} r="13" />
              </>
            ) : (
              (() => {
                const h = Math.max(34, (cooler.specs.heightMm ?? 150) * 0.62);
                const top = cy - Math.min(h * 0.55, cy - BY - 4);
                return (
                  <>
                    <rect x={cx - 30} y={top} width="60" height={h} rx="2" fill="#3A4148" />
                    <rect x={cx - 30} y={top} width="60" height={h} rx="2" fill="url(#pc-fins)" stroke="#8F98A2" />
                    <rect x={cx - 31} y={top - 4} width="62" height="6" rx="2" fill="#2A2F35" />
                    <rect className="cooler-fan" x={cx - 42} y={top + 4} width="11" height={h - 8} rx="3" />
                  </>
                );
              })()
            )
          ) : cpu?.specs.includesCooler ? (
            <>
              <circle cx={cx} cy={cy} r="27" fill="#14171A" stroke="#3A4148" strokeWidth="1.5" />
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <path key={a} d={`M${cx} ${cy} q 10 -4 12 -18`} stroke="#4A525B" strokeWidth="3" fill="none" transform={`rotate(${a} ${cx} ${cy})`} />
              ))}
              <circle cx={cx} cy={cy} r="7" fill="#262B31" />
            </>
          ) : (
            <circle className="slot-ghost ring-ghost" cx={cx} cy={cy} r="32" />
          ),
          cooler ? undefined : cpu?.specs.includesCooler ? "Cooler de caja (incluido con el procesador)" : undefined,
        )}

        {/* ---------- GPU ---------- */}
        {part(
          "gpu",
          gpu ? (
            (() => {
              const v = VENDOR[gpuVendor(gpu.specs.chip)];
              const len = gpu.specs.lengthMm * MM;
              return (
                <>
                  <rect x="27" y={pciY - 8} width="6" height="56" rx="1" fill="url(#pc-metal)" />
                  <rect x="33" y={pciY - 4} width={len} height="44" rx="6" fill="url(#pc-gpu)" stroke="#3A4148" />
                  <rect className="gpu-strip" x="40" y={pciY - 2} width={len - 14} height="3" rx="1.5" fill={v.color} />
                  <text className="gpu-label" x={33 + len - 10} y={pciY + 24} textAnchor="end" fill={v.color}>
                    {v.label} {gpuShort(gpu.specs.chip)}
                  </text>
                  <rect x="33" y={pciY + 36} width={len} height="4" rx="1" fill="#0D0F12" opacity="0.6" />
                </>
              );
            })()
          ) : (
            <>
              <rect className="slot-ghost" x="33" y={pciY - 4} width={260 * MM} height="44" rx="6" />
              {ghostLabel(33 + 130 * MM, pciY + 22, "PLACA DE VIDEO")}
            </>
          ),
        )}

        {/* ---------- PSU shroud ---------- */}
        {part(
          "psu",
          <>
            <rect className="shroud" x="22" y="366" width="376" height="72" />
            <rect x="22" y="366" width="376" height="2" fill="#3A4148" />
            <rect x="200" y="384" width="80" height="34" fill="url(#pc-vents)" opacity="0.8" />
            {psu ? (
              <>
                <text className="psu-label" x="40" y="398">
                  {psu.brand.toUpperCase()}
                </text>
                <text className="psu-watts" x="40" y="418">
                  {psu.specs.watts} W
                </text>
                <rect x="104" y="408" width="30" height="11" rx="2" fill={psuRatingColor(psu)} />
                <text x="119" y="416.5" textAnchor="middle" fontSize="7" fontWeight="800" fill="#121417">
                  80+
                </text>
              </>
            ) : (
              <>
                <rect className="slot-ghost" x="34" y="380" width="120" height="46" rx="3" />
                {ghostLabel(94, 407, "FUENTE")}
              </>
            )}
          </>,
        )}

        <rect className="glass" x="22" y="22" width="376" height="416" rx="10" fill="url(#pc-glass)" pointerEvents="none" />
      </g>
    </svg>
  );
}
