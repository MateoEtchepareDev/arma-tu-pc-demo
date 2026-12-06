"use client";

import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, categoryLabel, formatPrice, indexProducts } from "@/lib/catalog";
import {
  auditBuild,
  buildFromIds,
  buildTotal,
  CATEGORY_ORDER,
  estimatePower,
  grouped,
  itemCount,
  missingRequired,
  MULTI,
  selectedFrom,
} from "@/lib/compat";
import type { Build, Category, Product } from "@/lib/types";
import Board from "./Board";
import ChatPanel from "./ChatPanel";
import PcView, { type SlotState } from "./PcView";
import ProductArt from "./ProductArt";
import ProductList from "./ProductList";
import ThemeToggle from "./ThemeToggle";

const STORAGE_KEY = "arma-tu-pc:build:v2";

interface Props {
  products: Product[];
  updatedAt: string;
  aiEnabled: boolean;
  storeName: string;
}

function readStoredBuild(): Build {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    const b: Build = {};
    for (const c of CATEGORY_ORDER) if (Array.isArray(raw[c])) b[c] = raw[c].filter((x: unknown) => typeof x === "string");
    return b;
  } catch {
    return {};
  }
}

export default function Configurator({ products, updatedAt, aiEnabled, storeName }: Props) {
  const byId = useMemo(() => indexProducts(products), [products]);
  const [build, setBuild] = useState<Build>({});
  const [active, setActive] = useState<Category>("cpu");
  const [view, setView] = useState<"case" | "board">("case");
  const [chatOpen, setChatOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setBuild(readStoredBuild());
    if (window.matchMedia("(min-width: 1280px)").matches) setChatOpen(true);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(build));
  }, [build, hydrated]);

  // Lock page scroll while the chat is a full-screen sheet on small screens
  useEffect(() => {
    const small = window.matchMedia("(max-width: 1279px)").matches;
    document.body.style.overflow = chatOpen && small ? "hidden" : "";
  }, [chatOpen]);

  const selected = useMemo(() => selectedFrom(build, byId), [build, byId]);
  const issues = useMemo(() => auditBuild(selected), [selected]);
  const missing = missingRequired(selected);
  const power = estimatePower(selected);
  const total = buildTotal(selected);
  const count = itemCount(selected);
  const errors = issues.filter((i) => i.level === "error");
  const ready = missing.length === 0 && errors.length === 0;

  const states = useMemo(() => {
    const out = {} as Record<Category, SlotState>;
    for (const c of CATEGORY_ORDER) {
      const mine = issues.filter((i) => i.cats.includes(c));
      out[c] = !selected[c].length
        ? "empty"
        : mine.some((i) => i.level === "error")
          ? "error"
          : mine.length
            ? "warn"
            : "filled";
    }
    return out;
  }, [issues, selected]);

  function addProduct(p: Product, advance = false) {
    const cur = build[p.category] ?? [];
    const next: Build = { ...build, [p.category]: MULTI.has(p.category) ? [...cur, p.id] : [p.id] };
    setBuild(next);
    setNotice(null);
    if (advance && !MULTI.has(p.category)) {
      const idx = CATEGORY_ORDER.indexOf(p.category);
      const after = [...CATEGORY_ORDER.slice(idx + 1), ...CATEGORY_ORDER.slice(0, idx)];
      const nextEmpty = after.find((c) => !next[c]?.length);
      if (nextEmpty) setActive(nextEmpty);
    }
  }

  function removeOne(p: Product) {
    setBuild((b) => {
      const cur = [...(b[p.category] ?? [])];
      const i = cur.lastIndexOf(p.id);
      if (i >= 0) cur.splice(i, 1);
      return { ...b, [p.category]: cur };
    });
    setNotice(null);
  }

  function removeAll(p: Product) {
    setBuild((b) => ({ ...b, [p.category]: (b[p.category] ?? []).filter((id) => id !== p.id) }));
    setNotice(null);
  }

  function addFromChat(id: string) {
    const p = byId.get(id);
    if (!p) return;
    addProduct(p);
    setActive(p.category);
  }

  function applyBuild(ids: string[]) {
    setBuild(buildFromIds(ids, byId));
    setNotice(null);
  }

  const stamp = new Date(updatedAt).toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

  const statusLine = errors.length
    ? `${errors.length} ${errors.length === 1 ? "problema" : "problemas"} de compatibilidad`
    : missing.length
      ? `Faltan ${missing.length} ${missing.length === 1 ? "componente" : "componentes"}`
      : "Todo compatible";

  return (
    <div className="app" data-chat={chatOpen ? "open" : "closed"}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-name">{storeName}</span>
          <span className="brand-sep" aria-hidden="true">
            /
          </span>
          <span className="brand-section">Armá tu PC</span>
        </div>
        <p className="stamp">Stock al {stamp}</p>
        <ThemeToggle />
        <button className="btn btn-chat" onClick={() => setChatOpen((o) => !o)} aria-expanded={chatOpen}>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
              d="M4 5h16v11H9l-5 4z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
          <span>{chatOpen ? "Ocultar experto" : "Consultar al experto"}</span>
        </button>
      </header>

      <div className="workspace">
        <main className="builder">
          <section className="intro">
            <h1>Armá tu PC</h1>
            <p>Elegí cada componente. Solo te mostramos lo que es compatible con lo que ya elegiste y está en stock.</p>
          </section>

          <div className="builder-grid">
            <section className="stage" aria-label="Vista previa de tu PC">
              <div className="stage-head">
                <p className="stage-title">Tu PC</p>
                <div className="segmented" role="group" aria-label="Tipo de vista">
                  <button aria-pressed={view === "case"} onClick={() => setView("case")}>
                    Gabinete
                  </button>
                  <button aria-pressed={view === "board"} onClick={() => setView("board")}>
                    Esquema
                  </button>
                </div>
              </div>
              <div className="stage-canvas">
                {view === "case" ? (
                  <PcView selected={selected} states={states} active={active} onSelect={setActive} />
                ) : (
                  <Board selected={selected} states={states} active={active} onSelect={setActive} />
                )}
              </div>
              <p className="stage-hint">Tocá una pieza para elegirla.</p>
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
            </section>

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
                    <span className="tab-code">
                      {code}
                      {MULTI.has(id) && selected[id].length > 1 && <b>×{selected[id].length}</b>}
                    </span>
                    <span className="tab-label">{label}</span>
                  </button>
                ))}
              </nav>
              <ProductList
                category={active}
                products={products}
                selected={selected}
                onAdd={(p) => addProduct(p, true)}
                onRemoveOne={removeOne}
              />
            </section>

            <aside className="summary" id="resumen" aria-label="Resumen de tu build">
              <h2 className="summary-title">Resumen</h2>
              <ul className="manifest">
                {CATEGORIES.map(({ id, label, code }) => {
                  const groups = grouped(selected[id] as Product[]);
                  if (!groups.length)
                    return (
                      <li key={id} data-state="empty" data-active={active === id || undefined}>
                        <button className="manifest-pick" onClick={() => setActive(id)}>
                          <span className="manifest-thumb manifest-thumb-empty" aria-hidden="true" />
                          <span className="manifest-text">
                            <span className="manifest-code">{code}</span>
                            <span className="manifest-name">{label}</span>
                          </span>
                          <span className="manifest-price">Elegir</span>
                        </button>
                      </li>
                    );
                  return groups.map(({ p, qty }) => (
                    <li key={`${id}-${p.id}`} data-state={states[id]} data-active={active === id || undefined}>
                      <button className="manifest-pick" onClick={() => setActive(id)}>
                        <ProductArt p={p} className="manifest-thumb" />
                        <span className="manifest-text">
                          <span className="manifest-code">
                            {p.category === "storage" && p.specs.kind !== "NVMe" ? "SATA" : code}
                          </span>
                          <span className="manifest-name">
                            {qty > 1 && <b>{qty}× </b>}
                            {p.name}
                          </span>
                        </span>
                        <span className="manifest-price">{formatPrice(p.price * qty)}</span>
                      </button>
                      <button className="manifest-remove" onClick={() => removeAll(p)} aria-label={`Quitar ${p.name}`}>
                        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </button>
                    </li>
                  ));
                })}
              </ul>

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
              <div className="summary-actions">
                <button
                  className="btn btn-primary"
                  disabled={!ready}
                  onClick={() =>
                    setNotice(`En la integración real, esto suma los ${count} productos al carrito de la tienda.`)
                  }
                >
                  Agregar build al carrito
                </button>
                <button className="btn btn-ghost" onClick={() => setBuild({})} disabled={count === 0}>
                  Vaciar
                </button>
              </div>
              {notice && (
                <p className="notice" role="status">
                  {notice}
                </p>
              )}
            </aside>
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

      {/* Mobile: total always in reach */}
      <div className="mobile-bar">
        <a className="mobile-total" href="#resumen">
          <span className="mobile-total-price">{formatPrice(total)}</span>
          <span className="mobile-total-status" data-level={errors.length ? "error" : missing.length ? "todo" : "ok"}>
            {statusLine}
          </span>
        </a>
        <button className="btn btn-primary" onClick={() => setChatOpen(true)}>
          Experto
        </button>
      </div>
    </div>
  );
}
