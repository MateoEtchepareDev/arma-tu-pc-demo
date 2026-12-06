"use client";

import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, categoryLabel, formatPrice, indexProducts } from "@/lib/catalog";
import { auditBuild, buildTotal, estimatePower, missingRequired, selectedFrom } from "@/lib/compat";
import type { Build, Category, Product } from "@/lib/types";
import Board, { type SlotState } from "./Board";
import ChatPanel from "./ChatPanel";
import ProductList from "./ProductList";

const STORAGE_KEY = "arma-tu-pc:build";

interface Props {
  products: Product[];
  updatedAt: string;
  aiEnabled: boolean;
  storeName: string;
}

export default function Configurator({ products, updatedAt, aiEnabled, storeName }: Props) {
  const byId = useMemo(() => indexProducts(products), [products]);
  const [build, setBuild] = useState<Build>({});
  const [active, setActive] = useState<Category>("cpu");
  const [chatOpen, setChatOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setBuild(JSON.parse(raw));
    } catch {
      /* ignore corrupt storage */
    }
    if (window.matchMedia("(min-width: 1280px)").matches) setChatOpen(true);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(build));
  }, [build, hydrated]);

  const selected = useMemo(() => selectedFrom(build, byId), [build, byId]);
  const issues = useMemo(() => auditBuild(selected), [selected]);
  const missing = missingRequired(selected);
  const power = estimatePower(selected);
  const total = buildTotal(selected);
  const errors = issues.filter((i) => i.level === "error");

  const states = useMemo(() => {
    const out = {} as Record<Category, SlotState>;
    for (const { id } of CATEGORIES) {
      const mine = issues.filter((i) => i.cats.includes(id) && selected[id]);
      out[id] = !selected[id]
        ? "empty"
        : mine.some((i) => i.level === "error")
          ? "error"
          : mine.length
            ? "warn"
            : "filled";
    }
    return out;
  }, [issues, selected]);

  function choose(p: Product) {
    const next = { ...build, [p.category]: p.id };
    setBuild(next);
    setNotice(null);
    // Advance to the next empty slot in build order
    const idx = CATEGORIES.findIndex((c) => c.id === p.category);
    const after = [...CATEGORIES.slice(idx + 1), ...CATEGORIES.slice(0, idx)];
    const nextEmpty = after.find((c) => !next[c.id]);
    if (nextEmpty) setActive(nextEmpty.id);
  }

  function remove(c: Category) {
    setBuild(({ [c]: _, ...rest }) => rest);
    setNotice(null);
  }

  function addFromChat(id: string) {
    const p = byId.get(id);
    if (!p) return;
    setBuild((b) => ({ ...b, [p.category]: id }));
    setActive(p.category);
  }

  function applyBuild(ids: string[]) {
    const b: Build = {};
    for (const id of ids) {
      const p = byId.get(id);
      if (p && p.stock > 0) b[p.category] = id;
    }
    setBuild(b);
    setNotice(null);
  }

  const ready = missing.length === 0 && errors.length === 0;
  const stamp = new Date(updatedAt).toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="app" data-chat={chatOpen ? "open" : "closed"}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-name">{storeName}</span>
          <span className="brand-sep" aria-hidden="true">/</span>
          <span className="brand-section">Armá tu PC</span>
        </div>
        <p className="stamp">Stock al {stamp}</p>
        <button className="btn btn-chat" onClick={() => setChatOpen((o) => !o)} aria-expanded={chatOpen}>
          {chatOpen ? "Ocultar experto" : "Consultar al experto"}
        </button>
      </header>

      <div className="workspace">
        <main className="builder">
          <section className="intro">
            <h1>Armá tu PC</h1>
            <p>
              Elegí cada componente. Solo te mostramos lo que es compatible con lo que ya elegiste y está en stock.
            </p>
          </section>

          <div className="builder-grid">
            <aside className="rig" aria-label="Tu build">
              <div className="rig-board">
                <Board selected={selected} states={states} active={active} onSelect={setActive} />
              </div>

              <dl className="readout">
                <div>
                  <dt>Consumo estimado</dt>
                  <dd>{power.draw ? `~${power.draw} W` : "—"}</dd>
                </div>
                <div>
                  <dt>Fuente recomendada</dt>
                  <dd>{power.recommended ? `${power.recommended} W` : "—"}</dd>
                </div>
              </dl>

              <ol className="manifest">
                {CATEGORIES.map(({ id, label, code }) => {
                  const p = selected[id];
                  return (
                    <li key={id} data-state={states[id]} data-active={active === id || undefined}>
                      <button className="manifest-pick" onClick={() => setActive(id)}>
                        <span className="manifest-code">{code}</span>
                        <span className="manifest-name">{p ? p.name : label}</span>
                        <span className="manifest-price">{p ? formatPrice(p.price) : ""}</span>
                      </button>
                      {p && (
                        <button className="manifest-remove" onClick={() => remove(id)} aria-label={`Quitar ${p.name}`}>
                          ×
                        </button>
                      )}
                    </li>
                  );
                })}
              </ol>

              <ul className="checks" aria-live="polite">
                {issues.map((i) => (
                  <li key={i.text} data-level={i.level}>
                    {i.text}
                  </li>
                ))}
                {missing.length > 0 && (
                  <li data-level="todo">Falta elegir: {missing.map((c) => categoryLabel(c).toLowerCase()).join(", ")}</li>
                )}
                {ready && issues.length === 0 && <li data-level="ok">Todo compatible. Listo para armar.</li>}
              </ul>

              <div className="total">
                <span>Total</span>
                <strong>{formatPrice(total)}</strong>
              </div>
              <div className="rig-actions">
                <button
                  className="btn btn-primary"
                  disabled={!ready}
                  onClick={() =>
                    setNotice(
                      `En la integración real, esto suma los ${Object.keys(selected).length} componentes al carrito de la tienda.`,
                    )
                  }
                >
                  Agregar build al carrito
                </button>
                <button className="btn btn-ghost" onClick={() => setBuild({})} disabled={total === 0}>
                  Vaciar
                </button>
              </div>
              {notice && (
                <p className="notice" role="status">
                  {notice}
                </p>
              )}
            </aside>

            <section className="parts">
              <nav className="tabs" aria-label="Componentes">
                {CATEGORIES.map(({ id, label, code }) => (
                  <button
                    key={id}
                    className="tab"
                    data-state={states[id]}
                    aria-current={active === id ? "true" : undefined}
                    onClick={() => setActive(id)}
                  >
                    <span className="tab-code">{code}</span>
                    <span className="tab-label">{label}</span>
                  </button>
                ))}
              </nav>
              <ProductList
                category={active}
                products={products}
                selected={selected}
                onChoose={choose}
                onRemove={remove}
              />
            </section>
          </div>
        </main>

        <ChatPanel
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          aiEnabled={aiEnabled}
          build={build}
          byId={byId}
          onAdd={addFromChat}
          onApplyBuild={applyBuild}
        />
      </div>
    </div>
  );
}
