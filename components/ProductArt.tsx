/* eslint-disable @next/next/no-img-element */
import { useId, type ReactNode } from "react";
import type { Product } from "@/lib/types";
import {
  boardAccent,
  cpuLines,
  gpuShort,
  gpuVendor,
  isRgb,
  psuRatingColor,
  ramSpreader,
  VENDOR,
} from "@/lib/visual";

/**
 * Product "photo". Uses `product.image` when the store provides one;
 * otherwise draws an illustrated render derived from the product's specs
 * (vendor colours, fan count, cooler type, RAM spreader, PSU rating…).
 */
export default function ProductArt({ p, className }: { p: Product; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  if (p.image) return <img className={className} src={p.image} alt={`${p.brand} ${p.name}`} loading="lazy" />;
  const id = (k: string) => `${k}${uid}`;
  return (
    <svg className={className} viewBox="0 0 160 120" role="img" aria-label={`${p.brand} ${p.name}`}>
      <defs>
        <linearGradient id={id("metal")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F1F3F5" />
          <stop offset="0.45" stopColor="#C4CBD2" />
          <stop offset="1" stopColor="#8F98A2" />
        </linearGradient>
        <linearGradient id={id("dark")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#30353C" />
          <stop offset="1" stopColor="#14171A" />
        </linearGradient>
        <linearGradient id={id("rgb")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FF4D6D" />
          <stop offset="0.33" stopColor="#FFB020" />
          <stop offset="0.66" stopColor="#3DDC84" />
          <stop offset="1" stopColor="#4D9DFF" />
        </linearGradient>
        <pattern id={id("gold")} width="3" height="6" patternUnits="userSpaceOnUse">
          <rect width="2" height="6" fill="#D4A940" />
        </pattern>
        <pattern id={id("fins")} width="4" height="3" patternUnits="userSpaceOnUse">
          <rect width="4" height="1" fill="#7D8691" />
        </pattern>
      </defs>
      <ellipse cx="80" cy="112" rx="58" ry="5" fill="#000" opacity="0.18" />
      {render(p, id)}
    </svg>
  );
}

function Fan({ cx, cy, r, accent }: { cx: number; cy: number; r: number; accent?: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#0D0F12" stroke="#3A4148" strokeWidth="1.5" />
      {accent && <circle cx={cx} cy={cy} r={r - 1.5} fill="none" stroke={accent} strokeWidth="1.2" opacity="0.8" />}
      {[0, 51, 103, 154, 206, 257, 308].map((a) => (
        <path
          key={a}
          d={`M${cx} ${cy} q ${r * 0.55} ${-r * 0.2} ${r * 0.62} ${-r * 0.78}`}
          stroke="#4A525B"
          strokeWidth={Math.max(1.4, r / 7)}
          fill="none"
          strokeLinecap="round"
          transform={`rotate(${a} ${cx} ${cy})`}
        />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.28} fill="#262B31" stroke="#3A4148" />
    </g>
  );
}

function render(p: Product, id: (k: string) => string): ReactNode {
  const metal = `url(#${id("metal")})`;
  const dark = `url(#${id("dark")})`;

  switch (p.category) {
    case "cpu": {
      const intel = p.brand === "Intel";
      const [line, model] = cpuLines(p.name);
      return (
        <g>
          <rect x="36" y="14" width="88" height="88" rx="6" fill={intel ? "#1F4A3A" : "#1F5A3A"} stroke="#0F2E1D" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={42 + i * 13} y="17" width="5" height="3" rx="0.5" fill="#B9893E" />
          ))}
          <rect x="44" y="22" width="72" height="72" rx={intel ? 4 : 9} fill={metal} stroke="#7D8691" />
          <path d="M44 60 L80 22 H96 L44 76 Z" fill="#fff" opacity="0.18" />
          <text x="80" y="47" textAnchor="middle" fontSize="8" fontWeight="800" fill="#2A2F35" letterSpacing="1">
            {intel ? "intel" : "AMD"}
          </text>
          <text x="80" y="62" textAnchor="middle" fontSize={line.length > 9 ? 8 : 10} fontWeight="800" fill="#121417">
            {line}
          </text>
          <text x="80" y="75" textAnchor="middle" fontSize="8" fontFamily="monospace" fill="#2A2F35">
            {model}
          </text>
          <path d="M40 98 l6 0 l-6 -6 z" fill="#D4A940" />
        </g>
      );
    }

    case "motherboard": {
      const accent = boardAccent(p);
      const ff = p.specs.formFactor;
      const w = ff === "ITX" ? 76 : 92;
      const h = ff === "ATX" ? 100 : ff === "mATX" ? 88 : 76;
      const x = 80 - w / 2;
      const y = 60 - h / 2;
      const slots = p.specs.memorySlots;
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} rx="4" fill="#16191D" stroke="#2C3238" />
          <path d={`M${x + 4} ${y + 60} h20 v12 h18`} stroke="#2C3238" fill="none" />
          <rect x={x} y={y} width="20" height={h * 0.42} rx="3" fill={accent} opacity="0.9" />
          <rect x={x + 22} y={y + 2} width={w * 0.42} height="10" rx="2" fill={accent} opacity="0.75" />
          <rect x={x + 26} y={y + 18} width="24" height="24" rx="2" fill={metal} stroke="#6B747E" />
          <rect x={x + 31} y={y + 23} width="14" height="14" fill="#2A2F35" opacity="0.4" />
          {Array.from({ length: slots }, (_, i) => (
            <rect key={i} x={x + w - 22 + i * (slots > 2 ? 5 : 8)} y={y + 10} width="3" height={h * 0.45} rx="1" fill="#3A4047" />
          ))}
          <rect x={x + 8} y={y + h * 0.62} width={w - 26} height="5" rx="1" fill={metal} />
          <rect x={x + 10} y={y + h * 0.62 + 10} width={w * 0.45} height="7" rx="1.5" fill={accent} opacity="0.7" />
          {ff !== "ITX" && (
            <rect x={x + w - 26} y={y + h - 22} width="18" height="16" rx="2" fill={accent} opacity="0.85" />
          )}
          <rect x={x + w - 6} y={y + 18} width="3" height="22" fill="#4A525B" />
          {p.specs.wifi && <rect x={x + 2} y={y + h * 0.42 + 4} width="8" height="10" rx="1" fill="#D4A940" opacity="0.8" />}
        </g>
      );
    }

    case "ram": {
      const spreader = ramSpreader(p);
      const light = spreader === "#E7E9EC" || spreader === "#9AA3AD";
      const rgb = isRgb(p);
      const stick = (dx: number, dy: number, shade: number) => (
        <g transform={`translate(${dx} ${dy})`} opacity={shade}>
          <rect x="18" y="50" width="124" height="26" rx="2" fill="#1F5A3A" />
          <rect x="21" y="70" width="118" height="6" fill={`url(#${id("gold")})`} />
          <rect x="16" y="34" width="128" height="34" rx="3" fill={spreader} stroke={light ? "#8F98A2" : "#3A4148"} />
          <path d="M16 46 L144 40" stroke={light ? "#fff" : "#4A525B"} opacity="0.5" />
          {rgb ? (
            <rect x="16" y="27" width="128" height="9" rx="3" fill={`url(#${id("rgb")})`} />
          ) : (
            <rect x="16" y="30" width="128" height="5" rx="2" fill={light ? "#C4CBD2" : "#2A2F35"} />
          )}
        </g>
      );
      return (
        <g transform="rotate(-10 80 60)">
          {stick(-6, -10, 0.75)}
          {stick(0, 4, 1)}
          <text x="24" y="60" fontSize="7" fontWeight="800" fill={light ? "#2A2F35" : "#E6E9EC"} letterSpacing="1">
            {p.brand.toUpperCase()}
          </text>
          <text x="136" y="60" textAnchor="end" fontSize="7" fontFamily="monospace" fill={light ? "#2A2F35" : "#C9CED4"}>
            {p.specs.type} · {p.specs.capacityGB}GB
          </text>
        </g>
      );
    }

    case "gpu": {
      const v = VENDOR[gpuVendor(p.specs.chip)];
      const fans = p.specs.lengthMm >= 300 ? 3 : 2;
      const len = p.specs.lengthMm >= 300 ? 144 : p.specs.lengthMm >= 240 ? 128 : 112;
      const x = 80 - len / 2 + 4;
      const r = fans === 3 ? 20 : 23;
      const step = (len - 8) / fans;
      return (
        <g>
          <rect x={x - 8} y="26" width="6" height="64" rx="1" fill={metal} />
          <rect x={x} y="22" width={len} height="10" rx="3" fill="#2A2F35" />
          <text x={x + 6} y="29.5" fontSize="6" fontWeight="800" fill={v.color} letterSpacing="1">
            {v.label} {gpuShort(p.specs.chip)}
          </text>
          <rect x={x} y="30" width={len} height="58" rx="8" fill={dark} stroke="#3A4148" />
          <path d={`M${x + 4} 86 L${x + len - 4} 86`} stroke={v.color} strokeWidth="2" opacity="0.9" />
          {Array.from({ length: fans }, (_, i) => (
            <Fan key={i} cx={x + 4 + step / 2 + i * step} cy={59} r={r} />
          ))}
          <rect x={x + 22} y="88" width="46" height="5" fill={`url(#${id("gold")})`} />
        </g>
      );
    }

    case "storage": {
      if (p.specs.kind === "NVMe") {
        const label = p.brand === "Samsung" ? "#1D1D1F" : p.brand === "WD" ? "#0E0F11" : "#202326";
        return (
          <g transform="rotate(-8 80 60)">
            <rect x="12" y="46" width="136" height="28" rx="2" fill="#121417" stroke="#2C3238" />
            <circle cx="17" cy="60" r="3" fill="none" stroke="#6B747E" />
            <rect x="141" y="48" width="7" height="24" fill={`url(#${id("gold")})`} />
            <rect x="34" y="50" width="96" height="20" rx="1.5" fill={label} stroke="#3A4148" />
            <text x="40" y="59" fontSize="6.5" fontWeight="800" fill="#E6E9EC" letterSpacing="0.5">
              {p.brand.toUpperCase()}
            </text>
            <text x="40" y="67" fontSize="6" fontFamily="monospace" fill={p.brand === "Samsung" ? "#E8731E" : "#9AA3AD"}>
              {p.name.toUpperCase()}
            </text>
          </g>
        );
      }
      if (p.specs.kind === "SATA SSD")
        return (
          <g>
            <rect x="34" y="18" width="92" height="80" rx="6" fill={dark} stroke="#3A4148" />
            <rect x="42" y="26" width="76" height="46" rx="3" fill="#2A2F35" />
            <text x="80" y="46" textAnchor="middle" fontSize="9" fontWeight="800" fill="#E6E9EC">
              {p.brand.toUpperCase()}
            </text>
            <text x="80" y="58" textAnchor="middle" fontSize="7" fontFamily="monospace" fill="#9AA3AD">
              {p.name.toUpperCase()}
            </text>
            <rect x="46" y="86" width="26" height="6" fill={`url(#${id("gold")})`} />
          </g>
        );
      return (
        <g>
          <rect x="32" y="12" width="96" height="94" rx="6" fill={metal} stroke="#7D8691" />
          <circle cx="80" cy="50" r="31" fill="none" stroke="#8F98A2" strokeWidth="1.5" />
          <circle cx="80" cy="50" r="4" fill="#8F98A2" />
          <rect x="40" y="80" width="80" height="20" rx="2" fill="#F1F3F5" stroke="#C4CBD2" />
          <text x="80" y="93" textAnchor="middle" fontSize="7" fontWeight="800" fill="#2A2F35">
            {p.brand.toUpperCase()} · HDD
          </text>
        </g>
      );
    }

    case "cooler": {
      const s = p.specs;
      if (s.kind === "AIO") {
        const fans = Math.round((s.radiatorMm ?? 240) / 120);
        const w = fans === 3 ? 140 : 104;
        const x = 80 - w / 2;
        return (
          <g>
            <path d={`M${x + 14} 46 C ${x + 10} 80, 80 70, 92 88`} stroke="#23272D" strokeWidth="5" fill="none" />
            <path d={`M${x + 24} 46 C ${x + 22} 74, 70 74, 82 86`} stroke="#2C3238" strokeWidth="5" fill="none" />
            <rect x={x} y="12" width={w} height="36" rx="3" fill="#1B1E22" stroke="#3A4148" />
            {Array.from({ length: fans }, (_, i) => (
              <Fan key={i} cx={x + 18 + i * 34 + (w - fans * 34) / 2 - 1} cy={30} r={15} accent={p.brand === "NZXT" ? "#9B7BFF" : undefined} />
            ))}
            <circle cx="92" cy="94" r="17" fill="#1B1E22" stroke="#3A4148" strokeWidth="1.5" />
            <circle cx="92" cy="94" r="11" fill="none" stroke={p.brand === "NZXT" ? "#9B7BFF" : "#4D9DFF"} strokeWidth="2.5" opacity="0.85" />
          </g>
        );
      }
      if ((s.heightMm ?? 150) < 80)
        return (
          <g>
            <rect x="26" y="58" width="108" height="26" rx="2" fill={`url(#${id("fins")})`} stroke="#8F98A2" />
            <rect x="26" y="40" width="108" height="18" rx="4" fill="#14171A" stroke="#3A4148" />
            <path d="M40 49 h80" stroke="#3A4148" strokeWidth="6" strokeDasharray="10 4" />
            {[0, 1, 2, 3].map((i) => (
              <path key={i} d={`M${54 + i * 16} 84 v12`} stroke="#C47A35" strokeWidth="3" />
            ))}
            <rect x="46" y="94" width="68" height="6" rx="1" fill="#C47A35" />
          </g>
        );
      return (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M${72 + i * 9} 104 v-90`} stroke="#C47A35" strokeWidth="3" />
          ))}
          <rect x="62" y="14" width="56" height="86" rx="2" fill={`url(#${id("fins")})`} stroke="#8F98A2" />
          <rect x="60" y="8" width="60" height="9" rx="2" fill={p.brand === "DeepCool" ? "#2A2F35" : "#C4CBD2"} />
          <rect x="30" y="22" width="40" height="72" rx="5" fill="#14171A" stroke="#3A4148" />
          <Fan cx={50} cy={58} r={17} />
          <rect x="66" y="100" width="46" height="7" rx="1" fill="#C47A35" />
        </g>
      );
    }

    case "psu": {
      const rating = psuRatingColor(p);
      const sfx = p.specs.formFactor === "SFX";
      const w = sfx ? 86 : 112;
      const x = 80 - w / 2;
      return (
        <g>
          <rect x={x} y="24" width={w} height="72" rx="6" fill={dark} stroke="#3A4148" />
          <circle cx={x + 34} cy="60" r="27" fill="#0D0F12" stroke="#3A4148" />
          {[22, 16, 10].map((r) => (
            <circle key={r} cx={x + 34} cy="60" r={r} fill="none" stroke="#2C3238" />
          ))}
          <path d={`M${x + 7} 60 h54 M${x + 34} 33 v54`} stroke="#2C3238" />
          <text x={x + w - 8} y="56" textAnchor="end" fontSize="15" fontWeight="800" fill="#E6E9EC">
            {p.specs.watts}
          </text>
          <text x={x + w - 8} y="66" textAnchor="end" fontSize="6" fontFamily="monospace" fill="#9AA3AD">
            WATTS
          </text>
          <rect x={x + w - 30} y="72" width="22" height="9" rx="2" fill={rating} />
          <text x={x + w - 19} y="78.5" textAnchor="middle" fontSize="5" fontWeight="800" fill="#121417">
            80+
          </text>
        </g>
      );
    }

    case "case": {
      const itxOnly = !p.specs.boards.includes("ATX") && !p.specs.boards.includes("mATX");
      const mesh = /Flow|Air|Airflow|Lancool|NR200/i.test(p.name);
      const x = itxOnly ? 30 : 44;
      const y = itxOnly ? 30 : 8;
      const w = itxOnly ? 86 : 70;
      const h = itxOnly ? 70 : 104;
      const glow = p.specs.fans >= 3 ? "#4D9DFF" : "#C47A35";
      return (
        <g>
          <path d={`M${x + w} ${y} l16 6 v${h - 12} l-16 6 z`} fill="#23272D" stroke="#3A4148" />
          {mesh &&
            Array.from({ length: Math.floor((h - 20) / 6) }, (_, i) => (
              <path key={i} d={`M${x + w + 3} ${y + 12 + i * 6} l10 2`} stroke="#3A4148" strokeWidth="1.5" />
            ))}
          <rect x={x} y={y} width={w} height={h} rx="5" fill="#1B1E22" stroke="#3A4148" />
          <rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} rx="3" fill="#0D0F12" />
          <rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} rx="3" fill={glow} opacity="0.14" />
          <rect x={x + w * 0.42} y={y + 10} width={w * 0.44} height={h * 0.42} rx="1" fill="#16191D" stroke="#2C3238" />
          <rect x={x + 8} y={y + h * 0.56} width={w * 0.7} height="7" rx="1" fill="#2A2F35" />
          <rect x={x + 4} y={y + h - 18} width={w - 8} height="14" fill="#23272D" />
          <circle cx={x + w - 10} cy={y + 22} r="5" fill="none" stroke={glow} opacity="0.8" />
          <circle cx={x + w - 10} cy={y + 40} r="5" fill="none" stroke={glow} opacity="0.8" />
          <path d={`M${x + 6} ${y + 6} L${x + w * 0.45} ${y + 6} L${x + 6} ${y + h * 0.5} Z`} fill="#fff" opacity="0.06" />
        </g>
      );
    }
  }
}
