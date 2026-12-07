"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { categoryLabel, categoryInSentence } from "@/lib/catalog";
import { moduleCount, one } from "@/lib/compat";
import type { Category, Selected } from "@/lib/types";

export type SlotState = "empty" | "filled" | "warn" | "error";

interface Props {
  selected: Selected;
  states: Record<Category, SlotState>;
  active: Category;
  onSelect: (c: Category) => void;
}

const BOARD_H = { ATX: 432, mATX: 372, ITX: 300 } as const;

export default function Board({ selected, states, active, onSelect }: Props) {
  const mb = one(selected, "motherboard");
  const cpu = one(selected, "cpu");
  const cooler = one(selected, "cooler");
  const psu = one(selected, "psu");
  const gpu = one(selected, "gpu");
  const chassis = one(selected, "case");
  const drive = selected.storage[0];
  const boardH = mb ? BOARD_H[mb.specs.formFactor] : BOARD_H.ATX;
  const boardBottom = 44 + boardH;
  const sticks = moduleCount(selected.ram);
  const populated = sticks >= 4 ? [0, 1, 2, 3] : sticks >= 2 ? [1, 3] : sticks === 1 ? [1] : [];

  const slot = (cat: Category, children: ReactNode, extra?: string) => {
    const items = selected[cat];
    const p = items.length ? { brand: items[0].brand, name: items.map((x) => x.name).join(" + ") } : undefined;
    const state = states[cat];
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSelect(cat);
      }
    };
    return (
      <g
        className={`slot slot-${cat}${extra ? ` ${extra}` : ""}`}
        data-state={state}
        data-active={active === cat || undefined}
        role="button"
        tabIndex={0}
        aria-label={`${categoryLabel(cat)}: ${p ? `${p.brand} ${p.name}` : "sin elegir"}${
          state === "error" ? " (incompatible)" : state === "warn" ? " (revisar)" : ""
        }`}
        aria-pressed={active === cat}
        onClick={() => onSelect(cat)}
        onKeyDown={onKey}
      >
        <title>{p ? `${p.brand} ${p.name}` : `Elegir ${categoryInSentence(cat)}`}</title>
        {children}
      </g>
    );
  };

  const led = (x: number, y: number, cat: Category) => (
    <circle className="led" data-state={states[cat]} cx={x} cy={y} r={3.2} />
  );

  return (
    <svg
      className="board-svg"
      viewBox="0 0 420 520"
      data-board={mb ? "filled" : "empty"}
      aria-label="Esquema de tu build"
    >
      <defs>
        <pattern id="pins" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1" className="pin" />
        </pattern>
        <pattern id="vents" width="10" height="4" patternUnits="userSpaceOnUse">
          <rect width="6" height="1.5" className="vent" />
        </pattern>
      </defs>

      {/* Chassis */}
      {slot(
        "case",
        <>
          <rect className="shape chassis" x="8" y="8" width="404" height="504" rx="20" />
          {chassis && <rect className="vents" x="300" y="470" width="96" height="28" fill="url(#vents)" />}
          <text className="silk" x="28" y="30">
            CHASSIS{chassis ? ` · ${chassis.name.toUpperCase()}` : ""}
          </text>
          {led(20, 27, "case")}
        </>,
      )}

      {/* Motherboard */}
      {slot(
        "motherboard",
        <>
          <rect className="shape pcb" x="44" y="44" width="332" height={boardH} rx="10" />
          <text className="silk silk-title" x="60" y={boardBottom - 14}>
            {mb ? `${mb.brand.toUpperCase()} ${mb.name.toUpperCase()} · ${mb.specs.formFactor}` : "MOTHERBOARD"}
          </text>
          {led(52, boardBottom - 17, "motherboard")}
        </>,
      )}

      {/* Decorative traces + fixed parts (only when board present) */}
      <g className="traces" aria-hidden="true">
        <path d="M205 140 H240 V100 H268" />
        <path d="M205 160 H246 V180 H268" />
        <path d="M165 190 V240 H120 V262" />
        <path d="M205 176 H232 V300 H300 V318" />
        <path d="M346 150 H330 V230 H316" />
        <path d="M125 150 H90 V230" />
        {boardH >= 372 && <path d="M150 330 V380 H250" />}
      </g>
      {mb && (
        <g className="fixtures" aria-hidden="true">
          <circle cx="58" cy="58" r="4" /> <circle cx="362" cy="58" r="4" />
          <circle cx="58" cy={boardBottom - 36} r="4" /> <circle cx="362" cy={boardBottom - 36} r="4" />
          {boardH >= 372 && <rect x="64" y="392" width="90" height="10" rx="2" />}
          {boardH >= 372 && <rect className="heatsink" x="262" y="364" width="48" height="40" rx="4" />}
        </g>
      )}

      {/* Cooler ring around the socket */}
      {slot(
        "cooler",
        <>
          <circle className="shape ring" cx="165" cy="150" r="74" />
          {cooler && (
            <g className="fan" aria-hidden="true">
              {[0, 72, 144, 216, 288].map((a) => (
                <path key={a} d="M165 150 q 14 -40 -6 -58" transform={`rotate(${a} 165 150)`} />
              ))}
            </g>
          )}
          <text className="silk" x="84" y="72">
            CPU_FAN
          </text>
          {led(78, 69, "cooler")}
        </>,
      )}

      {/* CPU socket */}
      {slot(
        "cpu",
        <>
          <rect className="shape" x="125" y="110" width="80" height="80" rx="4" />
          <rect className="pins" x="133" y="118" width="64" height="64" fill="url(#pins)" />
          {cpu && (
            <text className="chip-label" x="165" y="154" textAnchor="middle">
              {cpu.specs.socket}
            </text>
          )}
          <text className="silk" x="125" y="104">
            CPU1
          </text>
          {led(198, 101, "cpu")}
        </>,
      )}

      {/* DIMM slots */}
      {slot(
        "ram",
        <>
          {[0, 1, 2, 3].map((i) => (
            <rect
              key={i}
              className={`shape stick${populated.includes(i) ? "" : " stick-off"}`}
              x={266 + i * 16}
              y="78"
              width="8"
              height="152"
              rx="2"
            />
          ))}
          <text className="silk" x="264" y="72">
            DIMM
          </text>
          {led(304, 69, "ram")}
        </>,
      )}

      {/* 24-pin power */}
      {slot(
        "psu",
        <>
          <rect className="shape" x="346" y="96" width="18" height="96" rx="2" />
          <text className="silk" x="356" y="210" textAnchor="middle">
            ATX
          </text>
          <text className="silk" x="356" y="221" textAnchor="middle">
            PWR
          </text>
          {led(355, 86, "psu")}
          {psu && (
            <text className="silk silk-strong" x="355" y="240" textAnchor="middle">
              {psu.specs.watts}W
            </text>
          )}
        </>,
      )}

      {/* M.2 */}
      {slot(
        "storage",
        <>
          <rect className="shape" x="74" y="262" width="176" height="14" rx="2" />
          <circle className="screw" cx="262" cy="269" r="3" />
          <text className="silk" x="74" y="256">
            {drive && drive.specs.kind !== "NVMe" ? "SATA_1" : "M.2_1"}
          </text>
          {led(124, 253, "storage")}
        </>,
      )}

      {/* PCIe x16 + GPU */}
      {slot(
        "gpu",
        gpu ? (
          <>
            <rect className="shape gpu-card" x="52" y="300" width="304" height="64" rx="6" />
            <circle className="gpu-fan" cx="130" cy="332" r="22" />
            <circle className="gpu-fan" cx="226" cy="332" r="22" />
            <text className="chip-label" x="340" y="336" textAnchor="end">
              {gpu.specs.chip}
            </text>
            {led(62, 310, "gpu")}
          </>
        ) : (
          <>
            <rect className="shape" x="64" y="318" width="262" height="12" rx="2" />
            <text className="silk" x="64" y="312">
              PCIEX16_1
            </text>
            {led(130, 309, "gpu")}
          </>
        ),
      )}
    </svg>
  );
}
