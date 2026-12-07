"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIES,
  categoryLabel,
  formatPrice,
  indexProducts,
  categoryInSentence,
} from "@/lib/catalog";
import {
  addBlockReason,
  auditBuild,
  buildFromIds,
  buildTotal,
  CATEGORY_ORDER,
  estimatePower,
  grouped,
  itemCount,
  missingRequired,
  MULTI,
  sanitizeBuild,
  selectedFrom,
} from "@/lib/compat";
import { autoComplete } from "@/lib/autocomplete";
import { STORE_WHATSAPP } from "@/lib/config";
import {
  BUILD_PARAM,
  buildSummaryText,
  paramToIds,
  shareUrl,
  whatsappUrl,
} from "@/lib/share";
import type { Build, Category, Product } from "@/lib/types";
import Board from "./Board";
import ChatPanel from "./ChatPanel";
import PcView, { type SlotState } from "./PcView";
import Planner from "./Planner";
import ProductArt from "./ProductArt";
import ProductList from "./ProductList";
import QuotePrint from "./QuotePrint";
import ThemeToggle from "./ThemeToggle";

const STORAGE_KEY = "arma-tu-pc:build:v2";
const BUDGET_KEY = "arma-tu-pc:budget";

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
    for (const c of CATEGORY_ORDER)
      if (Array.isArray(raw[c]))
        b[c] = raw[c].filter((x: unknown) => typeof x === "string");
    return b;
  } catch {
    return {};
  }
}

export default function Configurator({
  products,
  updatedAt,
  aiEnabled,
  storeName,
}: Props) {
  const byId = useMemo(() => indexProducts(products), [products]);
  const [build, setBuild] = useState<Build>({});
  const [active, setActive] = useState<Category>("cpu");
  const [view, setView] = useState<"case" | "board">("case");
  const [chatOpen, setChatOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const quickBtn = useRef<HTMLButtonElement>(null);
  const quickPanel = useRef<HTMLDivElement>(null);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<{
    text: string;
    kind: "error" | "ok";
  } | null>(null);
  const [budget, setBudget] = useState<number | null>(null);
  const [origin, setOrigin] = useState("");
  const say = (text: string, kind: "error" | "ok" = "error") =>
    setToast({ text, kind });

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shared = paramToIds(params.get(BUILD_PARAM));
    if (shared.length) {
      setBuild(sanitizeBuild(buildFromIds(shared, byId), byId).build);
      params.delete(BUILD_PARAM);
      const rest = params.toString();
      window.history.replaceState(
        null,
        "",
        window.location.pathname + (rest ? `?${rest}` : ""),
      );
    } else {
      setBuild(sanitizeBuild(readStoredBuild(), byId).build);
    }
    const storedBudget = Number(localStorage.getItem(BUDGET_KEY));
    if (storedBudget > 0) setBudget(storedBudget);
    setOrigin(window.location.origin);
    if (window.matchMedia("(min-width: 1280px)").matches) setChatOpen(true);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(build));
  }, [build, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (budget) localStorage.setItem(BUDGET_KEY, String(budget));
    else localStorage.removeItem(BUDGET_KEY);
  }, [budget, hydrated]);

  // Lock page scroll only while the chat covers the page (phones).
  // On tablets it is a side drawer and on desktop a docked column: the page must keep scrolling.
  useEffect(() => {
    const phone = window.matchMedia("(max-width: 639px)");
    const apply = () => {
      document.body.style.overflow = chatOpen && phone.matches ? "hidden" : "";
    };
    apply();
    phone.addEventListener("change", apply);
    return () => {
      phone.removeEventListener("change", apply);
      document.body.style.overflow = "";
    };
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

  /** Every add goes through here. Returns false (and says why) when the product can't go in. */
  function addProduct(p: Product, advance = false): boolean {
    const reason = addBlockReason(p, selected);
    if (reason) {
      say(`No se puede agregar ${p.name}: ${reason}`);
      return false;
    }
    const cur = build[p.category] ?? [];
    const next: Build = {
      ...build,
      [p.category]: MULTI.has(p.category) ? [...cur, p.id] : [p.id],
    };
    setBuild(next);
    if (advance && !MULTI.has(p.category)) {
      const idx = CATEGORY_ORDER.indexOf(p.category);
      const after = [
        ...CATEGORY_ORDER.slice(idx + 1),
        ...CATEGORY_ORDER.slice(0, idx),
      ];
      const nextEmpty = after.find((c) => !next[c]?.length);
      if (nextEmpty) setActive(nextEmpty);
    }
    return true;
  }

  function removeOne(p: Product) {
    setBuild((b) => {
      const cur = [...(b[p.category] ?? [])];
      const i = cur.lastIndexOf(p.id);
      if (i >= 0) cur.splice(i, 1);
      return { ...b, [p.category]: cur };
    });
  }

  function removeAll(p: Product) {
    setBuild((b) => ({
      ...b,
      [p.category]: (b[p.category] ?? []).filter((id) => id !== p.id),
    }));
  }

  function addFromChat(id: string) {
    const p = byId.get(id);
    if (!p) return;
    if (addProduct(p)) setActive(p.category);
  }

  function applyBuild(ids: string[]) {
    const { build: clean, dropped } = sanitizeBuild(
      buildFromIds(ids, byId),
      byId,
    );
    setBuild(clean);
    if (dropped.length)
      say(
        `No se cargó ${dropped.map((p) => p.name).join(", ")}: no entra en la configuración.`,
      );
    return clean;
  }

  function loadPreset(ids: string[]) {
    applyBuild(ids);
    setQuickOpen(false);
  }

  function completeBuild() {
    const {
      build: next,
      added,
      failed,
    } = autoComplete(build, products, byId, budget ?? undefined);
    setBuild(next);
    setQuickOpen(false);
    if (failed.length)
      say(
        `No encontré opciones compatibles en stock para: ${failed.map((c) => categoryInSentence(c)).join(", ")}.`,
      );
    else if (added.length)
      say(
        `Agregamos ${added.length} ${added.length === 1 ? "componente" : "componentes"}. Revisalos en el resumen.`,
        "ok",
      );
  }

  useEffect(() => {
    if (!quickOpen) return;
    quickPanel.current?.querySelector<HTMLInputElement>("input")?.focus();
    const close = () => {
      setQuickOpen(false);
      quickBtn.current?.focus();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!quickPanel.current?.contains(t) && !quickBtn.current?.contains(t))
        setQuickOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [quickOpen]);

  function toggleQuick() {
    // On phones both panels cover the page: only one at a time.
    if (!quickOpen && window.matchMedia("(max-width: 639px)").matches)
      setChatOpen(false);
    setQuickOpen((o) => !o);
  }

  function toggleChat() {
    setQuickOpen(false);
    setChatOpen((o) => !o);
  }

  const link = origin ? shareUrl(origin, build) : "";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      say("Link copiado. Quien lo abra ve esta misma configuración.", "ok");
    } catch {
      say(
        "No se pudo copiar automáticamente. Copiá el link desde la barra del navegador.",
      );
    }
  }

  function printQuote() {
    const prev = document.title;
    document.title = `Cotizacion PC - ${storeName}`;
    window.print();
    document.title = prev;
  }

  const blockReason = (p: Product) => addBlockReason(p, selected);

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
        <button
          ref={quickBtn}
          className="btn btn-ghost btn-quick"
          onClick={toggleQuick}
          aria-expanded={quickOpen}
          aria-controls="quick-panel"
          aria-label="Armado rápido: presupuesto, completar y bases"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path
              d="M12 3l2.2 5.4L20 9l-4.4 3.8L17 19l-5-3-5 3 1.4-6.2L4 9l5.8-.6z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          </svg>
          <span>Armado rápido</span>
          {budget ? (
            <span className="btn-quick-dot" aria-hidden="true" />
          ) : null}
        </button>
        <button
          className="btn btn-chat"
          onClick={toggleChat}
          aria-expanded={chatOpen}
          aria-label={chatOpen ? "Ocultar experto" : "Consultar al experto"}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            {chatOpen ? (
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M4 5h16v11H9l-5 4z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            )}
          </svg>
          <span>{chatOpen ? "Ocultar experto" : "Consultar al experto"}</span>
        </button>
      </header>

      {quickOpen && (
        <div
          id="quick-panel"
          ref={quickPanel}
          className="quick-pop"
          role="dialog"
          aria-label="Armado rápido"
        >
          <Planner
            byId={byId}
            total={total}
            budget={budget}
            onBudget={setBudget}
            onPreset={loadPreset}
            onComplete={completeBuild}
            canComplete={missing.length > 0}
          />
        </div>
      )}

      <div className="workspace">
        <main className="builder">
          <section className="intro">
            <h1>Armá tu PC</h1>
            <p>
              Elegí cada componente. Solo te mostramos lo que es compatible con
              lo que ya elegiste y está en stock.
            </p>
          </section>

          <div className="builder-grid">
            <section className="stage" aria-label="Vista previa de tu PC">
              <div className="stage-head">
                <p className="stage-title">Tu PC</p>
                <div
                  className="segmented"
                  role="group"
                  aria-label="Tipo de vista"
                >
                  <button
                    aria-pressed={view === "case"}
                    onClick={() => setView("case")}
                  >
                    Gabinete
                  </button>
                  <button
                    aria-pressed={view === "board"}
                    onClick={() => setView("board")}
                  >
                    Esquema
                  </button>
                </div>
              </div>
              <div className="stage-canvas">
                {view === "case" ? (
                  <PcView
                    selected={selected}
                    states={states}
                    active={active}
                    onSelect={setActive}
                  />
                ) : (
                  <Board
                    selected={selected}
                    states={states}
                    active={active}
                    onSelect={setActive}
                  />
                )}
              </div>
              <p className="stage-hint">Tocá una pieza para elegirla.</p>
              <dl className="readout">
                <div>
                  <dt>Consumo estimado</dt>
                  <dd>{power.draw ? `~${power.draw} W` : <span className="readout-empty">Falta CPU o placa</span>}</dd>
                </div>
                <div>
                  <dt>Fuente recomendada</dt>
                  <dd>{power.recommended ? `${power.recommended} W` : <span className="readout-empty">Según el consumo</span>}</dd>
                </div>
              </dl>
            </section>

            <section className="parts">
              <nav className="tabs" aria-label="Componentes">
                {CATEGORIES.map(({ id, label }) => (
                  <button
                    key={id}
                    className="tab"
                    data-state={states[id]}
                    aria-current={active === id ? "true" : undefined}
                    onClick={() => setActive(id)}
                  >
                    <span className="tab-label">
                      {label}
                      {MULTI.has(id) && selected[id].length > 1 && (
                        <b className="tab-count">×{selected[id].length}</b>
                      )}
                      <span className="sr-only">
                        {states[id] === "error"
                          ? " (incompatible)"
                          : states[id] === "warn"
                            ? " (revisar)"
                            : states[id] === "filled"
                              ? " (elegido)"
                              : ""}
                      </span>
                    </span>
                  </button>
                ))}
              </nav>
              <ProductList
                category={active}
                products={products}
                selected={selected}
                budget={budget}
                total={total}
                onAdd={(p) => addProduct(p, true)}
                onRemoveOne={removeOne}
              />
            </section>

            <aside
              className="summary"
              id="resumen"
              aria-label="Resumen de tu build"
            >
              <h2 className="summary-title">Resumen</h2>
              <ul className="manifest">
                {CATEGORIES.map(({ id, label }) => {
                  const groups = grouped(selected[id] as Product[]);
                  if (!groups.length)
                    return (
                      <li
                        key={id}
                        data-state="empty"
                        data-active={active === id || undefined}
                      >
                        <button
                          className="manifest-pick"
                          onClick={() => setActive(id)}
                        >
                          <span
                            className="manifest-thumb manifest-thumb-empty"
                            aria-hidden="true"
                          />
                          <span className="manifest-text">
                            <span className="manifest-name">{label}</span>
                          </span>
                          <span className="manifest-price">Elegir</span>
                        </button>
                      </li>
                    );
                  return groups.map(({ p, qty }) => (
                    <li
                      key={`${id}-${p.id}`}
                      data-state={states[id]}
                      data-active={active === id || undefined}
                    >
                      <button
                        className="manifest-pick"
                        onClick={() => setActive(id)}
                      >
                        <ProductArt p={p} className="manifest-thumb" />
                        <span className="manifest-text">
                          <span className="manifest-cat">
                            {p.category === "storage"
                              ? `${label} ${p.specs.kind === "NVMe" ? "M.2" : "SATA"}`
                              : label}
                          </span>
                          <span className="manifest-name">
                            {qty > 1 && <b>{qty}× </b>}
                            {p.name}
                          </span>
                        </span>
                        <span className="manifest-price">
                          {formatPrice(p.price * qty)}
                        </span>
                      </button>
                      <button
                        className="manifest-remove"
                        onClick={() => removeAll(p)}
                        aria-label={`Quitar ${p.name}`}
                      >
                        <svg
                          viewBox="0 0 24 24"
                          width="14"
                          height="14"
                          aria-hidden="true"
                        >
                          <path
                            d="M6 6l12 12M18 6L6 18"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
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
                  <li data-level="todo">
                    Falta elegir:{" "}
                    {missing
                      .map((c) => categoryInSentence(c))
                      .join(", ")}
                  </li>
                )}
                {ready && issues.length === 0 && (
                  <li data-level="ok">Todo compatible. Listo para armar.</li>
                )}
              </ul>

              <div className="total">
                <span>Total</span>
                <strong>{formatPrice(total)}</strong>
              </div>
              <div className="summary-actions">
                <a
                  className="btn btn-primary btn-whatsapp"
                  href={
                    count
                      ? whatsappUrl(
                          buildSummaryText(selected, link),
                          STORE_WHATSAPP,
                        )
                      : undefined
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-disabled={!count}
                  onClick={(e) => !count && e.preventDefault()}
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="17"
                    height="17"
                    aria-hidden="true"
                  >
                    <path
                      d="M12 3.5a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.3-1.1A8.5 8.5 0 1 0 12 3.5Z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M9 8.5c0 3.6 2.9 6.5 6.5 6.5l1-1.6-2-1-1 .9a4.6 4.6 0 0 1-2.8-2.8l.9-1-1-2Z"
                      fill="currentColor"
                    />
                  </svg>
                  Consultar por WhatsApp
                </a>
                <div className="summary-secondary">
                  <button
                    className="btn btn-ghost"
                    onClick={copyLink}
                    disabled={!count}
                  >
                    Copiar link
                  </button>
                  <button
                    className="btn btn-ghost"
                    onClick={printQuote}
                    disabled={!count}
                  >
                    Cotización PDF
                  </button>
                  <button
                    className="btn btn-ghost"
                    onClick={() => setBuild({})}
                    disabled={count === 0}
                  >
                    Vaciar
                  </button>
                </div>
              </div>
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
          blockReason={blockReason}
        />
      </div>

      {toast && (
        <p
          className="toast"
          data-kind={toast.kind}
          role={toast.kind === "error" ? "alert" : "status"}
        >
          {toast.text}
        </p>
      )}

      <QuotePrint selected={selected} storeName={storeName} link={link} />

      {/* Mobile: total always in reach */}
      <div className="mobile-bar">
        <a className="mobile-total" href="#resumen">
          <span className="mobile-total-price">{formatPrice(total)}</span>
          <span
            className="mobile-total-status"
            data-level={
              errors.length ? "error" : missing.length ? "todo" : "ok"
            }
          >
            {statusLine}
          </span>
        </a>
        <button
          className="btn btn-primary"
          onClick={() => {
            setQuickOpen(false);
            setChatOpen(true);
          }}
        >
          Experto
        </button>
      </div>
    </div>
  );
}
