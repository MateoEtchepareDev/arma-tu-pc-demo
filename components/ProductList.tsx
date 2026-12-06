"use client";

import { useMemo, useState } from "react";
import { CATEGORIES, formatPrice, specChips } from "@/lib/catalog";
import { checkCandidate } from "@/lib/compat";
import type { Category, Product, Selected } from "@/lib/types";

type Sort = "price-asc" | "price-desc";

interface Props {
  category: Category;
  products: Product[];
  selected: Selected;
  onChoose: (p: Product) => void;
  onRemove: (c: Category) => void;
}

export default function ProductList({ category, products, selected, onChoose, onRemove }: Props) {
  const [sort, setSort] = useState<Sort>("price-asc");
  const [showAll, setShowAll] = useState(false);
  const meta = CATEGORIES.find((c) => c.id === category)!;
  const current = selected[category];

  const rows = useMemo(() => {
    const list = products
      .filter((p) => p.category === category)
      .map((p) => ({ p, ...checkCandidate(p, selected) }))
      .sort((a, b) => (sort === "price-asc" ? a.p.price - b.p.price : b.p.price - a.p.price));
    // Out of stock always last
    return [...list.filter((r) => r.p.stock > 0), ...list.filter((r) => r.p.stock === 0)];
  }, [products, category, selected, sort]);

  const hidden = rows.filter((r) => r.blocked.length && r.p.id !== current?.id).length;
  const visible = showAll ? rows : rows.filter((r) => !r.blocked.length || r.p.id === current?.id);

  return (
    <section className="parts-list" aria-labelledby="parts-title">
      <div className="parts-toolbar">
        <div>
          <p className="eyebrow">{meta.code}</p>
          <h2 id="parts-title">{meta.label}</h2>
        </div>
        <div className="toolbar-controls">
          <label className="field">
            <span>Ordenar</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="price-asc">Menor precio</option>
              <option value="price-desc">Mayor precio</option>
            </select>
          </label>
          <label className="toggle">
            <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />
            <span>Mostrar incompatibles</span>
          </label>
        </div>
      </div>

      {hidden > 0 && !showAll && (
        <p className="parts-note">
          {hidden === 1 ? "Ocultamos 1 opción incompatible" : `Ocultamos ${hidden} opciones incompatibles`} con tu
          build.{" "}
          <button className="link" onClick={() => setShowAll(true)}>
            Mostrarlas
          </button>
        </p>
      )}

      {visible.length === 0 ? (
        <div className="parts-empty">
          <p>Ninguna opción en stock es compatible con lo que elegiste.</p>
          <button className="btn btn-ghost" onClick={() => setShowAll(true)}>
            Ver todas y por qué no entran
          </button>
        </div>
      ) : (
        <ul className="parts-grid">
          {visible.map(({ p, blocked, warnings }) => {
            const isCurrent = current?.id === p.id;
            const out = p.stock === 0;
            const state = isCurrent ? "current" : out ? "out" : blocked.length ? "blocked" : "ok";
            return (
              <li key={p.id} className="part" data-state={state}>
                <div className="part-head">
                  <span className="part-brand">{p.brand}</span>
                  <StockBadge stock={p.stock} />
                </div>
                <h3 className="part-name">{p.name}</h3>
                <ul className="chips">
                  {specChips(p).map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
                {(blocked.length > 0 || warnings.length > 0) && (
                  <ul className="part-issues">
                    {blocked.map((t) => (
                      <li key={t} data-level="error">
                        {t}
                      </li>
                    ))}
                    {warnings.map((t) => (
                      <li key={t} data-level="warn">
                        {t}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="part-foot">
                  <span className="price">{formatPrice(p.price)}</span>
                  {isCurrent ? (
                    <button className="btn btn-ghost btn-sm" onClick={() => onRemove(category)}>
                      Quitar
                    </button>
                  ) : (
                    <button
                      className="btn btn-sm"
                      disabled={out || blocked.length > 0}
                      onClick={() => onChoose(p)}
                    >
                      {out ? "Sin stock" : current ? "Reemplazar" : "Agregar"}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function StockBadge({ stock }: { stock: number }) {
  if (stock === 0) return <span className="stock" data-level="out">Sin stock</span>;
  if (stock <= 3)
    return (
      <span className="stock" data-level="low">
        {stock === 1 ? "Última unidad" : `Últimas ${stock}`}
      </span>
    );
  return <span className="stock">{stock} en stock</span>;
}
