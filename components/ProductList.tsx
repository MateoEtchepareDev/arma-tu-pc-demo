"use client";

import { useMemo, useState } from "react";
import { brandFilterLabel, CATEGORIES, filterBrand, formatPrice, specChips } from "@/lib/catalog";
import { checkCandidate, moduleCount, MULTI, one } from "@/lib/compat";
import type { Category, Product, Selected } from "@/lib/types";
import ProductArt from "./ProductArt";

type Sort = "price-asc" | "price-desc";

interface Props {
  category: Category;
  products: Product[];
  selected: Selected;
  budget: number | null;
  total: number;
  onAdd: (p: Product) => void;
  onRemoveOne: (p: Product) => void;
}

export default function ProductList({ category, products, selected, budget, total, onAdd, onRemoveOne }: Props) {
  const [sort, setSort] = useState<Sort>("price-asc");
  const [showAll, setShowAll] = useState(false);
  /** Selected brands per category; empty = all brands. */
  const [brandSel, setBrandSel] = useState<Partial<Record<Category, string[]>>>({});
  const brands = brandSel[category] ?? [];
  const toggleBrand = (b: string) =>
    setBrandSel((m) => {
      const cur = m[category] ?? [];
      return { ...m, [category]: cur.includes(b) ? cur.filter((x) => x !== b) : [...cur, b] };
    });
  const meta = CATEGORIES.find((c) => c.id === category)!;
  const multi = MULTI.has(category);
  const chosen = selected[category] as Product[];
  const qtyOf = (id: string) => chosen.filter((p) => p.id === id).length;
  /** How much adding (or swapping in) this product would exceed the budget by. */
  const overBudget = (p: Product) => {
    if (!budget) return 0;
    const replaced = multi ? 0 : chosen.reduce((n, x) => n + x.price, 0);
    return Math.max(0, total - replaced + p.price - budget);
  };

  const rows = useMemo(() => {
    const list = products
      .filter((p) => p.category === category)
      .map((p) => ({ p, ...checkCandidate(p, selected) }))
      .sort((a, b) => (sort === "price-asc" ? a.p.price - b.p.price : b.p.price - a.p.price));
    return [...list.filter((r) => r.p.stock > 0), ...list.filter((r) => r.p.stock === 0)];
  }, [products, category, selected, sort]);

  const isVisible = (r: (typeof rows)[number]) => showAll || !r.blocked.length || qtyOf(r.p.id) > 0;
  const brandOk = (r: (typeof rows)[number]) => !brands.length || brands.includes(filterBrand(r.p)) || qtyOf(r.p.id) > 0;

  /** Brands in this category, with how many options each would show. */
  const brandOptions = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of rows) m.set(filterBrand(r.p), (m.get(filterBrand(r.p)) ?? 0) + (isVisible(r) ? 1 : 0));
    return [...m].sort((a, b) => a[0].localeCompare(b[0]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, showAll]);

  const inBrand = rows.filter(brandOk);
  const hidden = inBrand.filter((r) => !isVisible(r)).length;
  const visible = inBrand.filter(isVisible);

  return (
    <section className="parts-list" aria-labelledby="parts-title">
      <div className="parts-toolbar">
        <div className="parts-heading">
          <p className="eyebrow">{meta.code}</p>
          <h2 id="parts-title">{meta.label}</h2>
          {multi && <p className="parts-hint">{capacityHint(category, selected)}</p>}
        </div>
        <div className="toolbar-controls">
          <label className="field">
            <span className="sr-only">Ordenar</span>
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

      {brandOptions.length > 1 && (
        <div className="brand-filter" role="group" aria-label={`Filtrar por ${brandFilterLabel(category).toLowerCase()}`}>
          <span className="brand-filter-label">{brandFilterLabel(category)}</span>
          <ul>
            <li>
              <button className="brand-chip" aria-pressed={!brands.length} onClick={() => setBrandSel((m) => ({ ...m, [category]: [] }))}>
                Todas
              </button>
            </li>
            {brandOptions.map(([b, n]) => (
              <li key={b}>
                <button
                  className="brand-chip"
                  aria-pressed={brands.includes(b)}
                  disabled={n === 0 && !brands.includes(b)}
                  title={n === 0 ? `Ninguna opción de ${b} entra en tu build` : undefined}
                  onClick={() => toggleBrand(b)}
                >
                  {b} <span className="brand-chip-count">{n}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {hidden > 0 && (
        <p className="parts-note">
          {hidden === 1 ? "Ocultamos 1 opción" : `Ocultamos ${hidden} opciones`} que no entran en tu build.{" "}
          <button className="link" onClick={() => setShowAll(true)}>
            Ver por qué
          </button>
        </p>
      )}

      {visible.length === 0 ? (
        <div className="parts-empty">
          {brands.length ? (
            <>
              <p>Ninguna opción de {brands.join(" ni ")} entra en tu build tal como está.</p>
              <button className="btn btn-ghost" onClick={() => setBrandSel((m) => ({ ...m, [category]: [] }))}>
                Ver todas las marcas
              </button>
            </>
          ) : (
            <>
              <p>Ninguna opción en stock entra en tu build tal como está.</p>
              <button className="btn btn-ghost" onClick={() => setShowAll(true)}>
                Ver todas y por qué no entran
              </button>
            </>
          )}
        </div>
      ) : (
        <ul className="parts-grid">
          {visible.map(({ p, blocked, warnings }) => {
            const qty = qtyOf(p.id);
            const out = p.stock === 0;
            const noMoreStock = qty >= p.stock;
            const state = qty ? "current" : out ? "out" : blocked.length ? "blocked" : "ok";
            return (
              <li key={p.id} className="part" data-state={state}>
                <div className="part-art">
                  <ProductArt p={p} />
                  {qty > 0 && <span className="part-badge">{multi && qty > 1 ? `${qty}× en tu PC` : "En tu PC"}</span>}
                </div>
                <div className="part-body">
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
                  {(() => {
                    const over = !qty && !out && !blocked.length ? overBudget(p) : 0;
                    return over > 0 ? (
                      <p className="part-budget">Te pasás {formatPrice(over)} del presupuesto</p>
                    ) : null;
                  })()}
                  {(blocked.length > 0 || warnings.length > 0) && (
                    <ul className="part-issues">
                      {(qty && !multi ? [] : blocked).map((t) => (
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
                    {multi && qty > 0 ? (
                      <div className="stepper" role="group" aria-label={`Cantidad de ${p.name}`}>
                        <button onClick={() => onRemoveOne(p)} aria-label={`Quitar una unidad de ${p.name}`}>
                          −
                        </button>
                        <output aria-live="polite">{qty}</output>
                        <button
                          onClick={() => onAdd(p)}
                          disabled={noMoreStock || blocked.length > 0}
                          aria-label={`Sumar otra unidad de ${p.name}`}
                          title={noMoreStock ? "No hay más unidades en stock" : blocked[0]}
                        >
                          +
                        </button>
                      </div>
                    ) : qty > 0 ? (
                      <button className="btn btn-ghost btn-sm" onClick={() => onRemoveOne(p)}>
                        Quitar
                      </button>
                    ) : (
                      <button className="btn btn-sm" disabled={out || blocked.length > 0} onClick={() => onAdd(p)}>
                        {out ? "Sin stock" : !multi && chosen.length ? "Reemplazar" : "Agregar"}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function capacityHint(category: Category, s: Selected): string {
  const mb = one(s, "motherboard");
  if (category === "ram") {
    const used = moduleCount(s.ram);
    return mb
      ? `Podés sumar varios kits: ${used} de ${mb.specs.memorySlots} slots ocupados.`
      : `Podés sumar varios kits: ${used} de 4 slots ocupados (hasta elegir la motherboard).`;
  }
  const nvme = s.storage.filter((d) => d.specs.kind === "NVMe").length;
  const sata = s.storage.length - nvme;
  const chassis = one(s, "case");
  const parts = [
    mb ? `${nvme} de ${mb.specs.m2Slots} ranuras M.2` : null,
    chassis ? `${sata} de ${chassis.specs.sataBays} bahías SATA` : null,
  ].filter(Boolean);
  return parts.length ? `Podés sumar varios discos: ${parts.join(" · ")}.` : "Podés sumar varios discos.";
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
