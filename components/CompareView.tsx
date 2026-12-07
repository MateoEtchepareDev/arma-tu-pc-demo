"use client";

import Link from "next/link";
import { useMemo } from "react";
import { categoryLabel, formatPrice, indexProducts } from "@/lib/catalog";
import { auditBuild, buildFromIds, buildTotal, CATEGORY_ORDER, estimatePower, grouped, selectedFrom } from "@/lib/compat";
import type { Product } from "@/lib/types";
import ProductArt from "./ProductArt";
import ThemeToggle from "./ThemeToggle";

interface Props {
  products: Product[];
  storeName: string;
  builds: { name: string; note: string; ids: string[] }[];
}

export default function CompareView({ products, storeName, builds }: Props) {
  const byId = useMemo(() => indexProducts(products), [products]);
  const cols = builds.map((b) => {
    const s = selectedFrom(buildFromIds(b.ids, byId), byId);
    return { ...b, s, total: buildTotal(s), power: estimatePower(s), issues: auditBuild(s) };
  });
  const cheapest = Math.min(...cols.map((c) => c.total));
  const [a, b] = cols;
  const diff = b.total - a.total;

  return (
    <div className="app compare-page">
      <header className="topbar">
        <Link href="/" className="brand compare-brand">
          <span className="brand-name">{storeName}</span>
          <span className="brand-sep" aria-hidden="true">
            /
          </span>
          <span className="brand-section">Comparar</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="compare">
        <p className="mockup-flag">Maqueta de interfaz con datos del stock de ejemplo</p>
        <h1 className="compare-title">Comparar configuraciones</h1>
        <p className="compare-lede">
          {b.name} cuesta <strong>{formatPrice(Math.abs(diff))}</strong> {diff >= 0 ? "más" : "menos"} que {a.name}. Las filas
          marcadas son las piezas que cambian.
        </p>

        <div className="compare-table" role="table" aria-label="Comparación de configuraciones">
          <div className="compare-row compare-head" role="row">
            <span role="columnheader" className="compare-corner">
              <span className="sr-only">Componente</span>
            </span>
            {cols.map((c) => (
              <div key={c.name} role="columnheader" className="compare-col-head">
                <span className="compare-name">{c.name}</span>
                <span className="compare-note">{c.note}</span>
                <span className="compare-total">
                  {formatPrice(c.total)}
                  {c.total === cheapest && <span className="compare-tag">Más barata</span>}
                </span>
              </div>
            ))}
          </div>

          {CATEGORY_ORDER.map((cat) => {
            const cells = cols.map((c) => grouped(c.s[cat] as Product[]));
            if (cells.every((g) => !g.length)) return null;
            const key = (g: (typeof cells)[number]) => g.map((x) => `${x.p.id}×${x.qty}`).join();
            const same = key(cells[0]) === key(cells[1]);
            return (
              <div key={cat} className="compare-row" role="row" data-diff={!same || undefined}>
                <span className="compare-cat" role="rowheader">
                  {categoryLabel(cat)}
                  {!same && <span className="compare-dot" aria-label="Distinto" />}
                </span>
                {cells.map((g, i) => (
                  <div key={i} role="cell" className="compare-cell">
                    {g.length === 0 ? (
                      <span className="compare-empty">Sin elegir</span>
                    ) : (
                      g.map(({ p, qty }) => (
                        <div key={p.id} className="compare-item">
                          <span className="compare-thumb">
                            <ProductArt p={p} />
                          </span>
                          <span className="compare-item-text">
                            <span className="compare-item-name">
                              {qty > 1 && <b>{qty}× </b>}
                              {p.name}
                            </span>
                            <span className="compare-item-price">{formatPrice(p.price * qty)}</span>
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                ))}
              </div>
            );
          })}

          <div className="compare-row compare-metrics" role="row">
            <span className="compare-cat" role="rowheader">
              Consumo / fuente
            </span>
            {cols.map((c) => (
              <div key={c.name} role="cell" className="compare-cell compare-mono">
                <span>Consumo ~{c.power.draw} W</span>
                <span>Fuente recomendada {c.power.recommended} W</span>
              </div>
            ))}
          </div>
          <div className="compare-row compare-metrics" role="row">
            <span className="compare-cat" role="rowheader">
              Estado
            </span>
            {cols.map((c) => {
              const errors = c.issues.filter((i) => i.level === "error").length;
              const warns = c.issues.filter((i) => i.level === "warn").length;
              return (
                <div key={c.name} role="cell" className="compare-cell">
                  <span className="compare-status" data-level={errors ? "error" : warns ? "warn" : "ok"}>
                    {errors ? `${errors} incompatibilidades` : warns ? `${warns} para revisar` : "Todo compatible"}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="compare-row compare-actions" role="row">
            <span role="rowheader" className="compare-corner">
              <span className="sr-only">Acciones</span>
            </span>
            {cols.map((c) => (
              <div key={c.name} role="cell" className="compare-cell">
                <Link className="btn btn-primary" href={`/?b=${c.ids.join(",")}`}>
                  Elegir {c.name.replace("Propuesta ", "")}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
