"use client";

import { formatPrice } from "@/lib/catalog";
import { buildFromIds, buildTotal, selectedFrom } from "@/lib/compat";
import { PRESETS } from "@/lib/presets";
import type { Product } from "@/lib/types";

interface Props {
  byId: Map<string, Product>;
  total: number;
  budget: number | null;
  onBudget: (n: number | null) => void;
  onPreset: (ids: string[], name: string) => void;
  onComplete: () => void;
  canComplete: boolean;
}

/** Shortcuts: budget, preset bases and "Completá mi build". */
export default function Planner({ byId, total, budget, onBudget, onPreset, onComplete, canComplete }: Props) {
  const left = budget ? budget - total : 0;
  const pct = budget ? Math.min(100, (total / budget) * 100) : 0;

  return (
    <section className="planner" aria-label="Atajos">
      <div className="planner-budget">
        <label className="budget-field">
          <span>Presupuesto</span>
          <span className="budget-input">
            <span aria-hidden="true">$</span>
            <input
              inputMode="numeric"
              placeholder="Sin límite"
              value={budget ? budget.toLocaleString("es-AR") : ""}
              onChange={(e) => {
                const n = Number(e.target.value.replace(/\D/g, ""));
                onBudget(n > 0 ? Math.min(n, 99_999_999) : null);
              }}
              aria-describedby="budget-status"
            />
          </span>
        </label>
        <div className="budget-meter" data-over={left < 0 || undefined} aria-hidden={!budget}>
          <span style={{ width: `${pct}%` }} />
        </div>
        <p id="budget-status" className="budget-status" data-over={(budget && left < 0) || undefined}>
          {!budget
            ? "Definilo para ver cuánto te queda y completar el build a medida."
            : left >= 0
              ? `Quedan ${formatPrice(left)} de ${formatPrice(budget)}`
              : `Te pasás por ${formatPrice(-left)}`}
        </p>
        <button className="btn btn-primary planner-complete" onClick={onComplete} disabled={!canComplete}>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path d="M12 3l2.2 5.4L20 9l-4.4 3.8L17 19l-5-3-5 3 1.4-6.2L4 9l5.8-.6z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          </svg>
          Completá mi build
        </button>
      </div>

      <div className="planner-presets">
        <p className="planner-label">Empezá con una base</p>
        <ul className="preset-list">
          {PRESETS.map((p) => {
            const price = buildTotal(selectedFrom(buildFromIds(p.ids, byId), byId));
            return (
              <li key={p.id}>
                <button className="preset" onClick={() => onPreset(p.ids, p.name)}>
                  <span className="preset-name">{p.name}</span>
                  <span className="preset-desc">{p.description}</span>
                  <span className="preset-price" data-over={(budget && price > budget) || undefined}>
                    {formatPrice(price)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
