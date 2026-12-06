"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { categoryLabel, formatPrice } from "@/lib/catalog";
import { auditBuild, buildFromIds, CATEGORY_ORDER, grouped, selectedFrom } from "@/lib/compat";
import { DEMO_CONVERSATION, DEMO_REPLY } from "@/lib/demo-chat";
import type { Build, ChatMessage, Product } from "@/lib/types";
import ProductArt from "./ProductArt";

interface Props {
  open: boolean;
  onClose: () => void;
  aiEnabled: boolean;
  build: Build;
  byId: Map<string, Product>;
  onAdd: (id: string) => void;
  onApplyBuild: (ids: string[]) => void;
  /** Why a product can't be added right now, or null. */
  blockReason: (p: Product) => string | null;
}

const SUGGESTIONS = [
  "¿Me alcanza la fuente que elegí?",
  "Armame una PC para 1080p con $1.200.000",
  "¿Qué cambio para ganar más FPS?",
];

export default function ChatPanel({ open, onClose, aiEnabled, build, byId, onAdd, onApplyBuild, blockReason }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>(DEMO_CONVERSATION);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(false);

  useEffect(() => {
    if (stickToBottom.current && logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages]);

  const setLast = (content: string) =>
    setMessages((ms) => [...ms.slice(0, -1), { role: "assistant", content }]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    const next: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    stickToBottom.current = true;

    if (!aiEnabled) {
      await new Promise((r) => setTimeout(r, 600));
      setLast(DEMO_REPLY);
      setBusy(false);
      return;
    }

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.filter((m) => !m.demo), build }),
      });
      if (!res.ok || !res.body) throw new Error(String(res.status));
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setLast(acc);
      }
      if (!acc.trim()) setLast("El asistente no devolvió respuesta. Probá de nuevo en unos segundos.");
    } catch {
      setLast("No pude conectar con el asistente. Probá de nuevo en unos segundos.");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setMessages([]);
    stickToBottom.current = false;
  }

  const hasDemo = messages.some((m) => m.demo);

  return (
    <aside className="chat" data-open={open} aria-label="Experto en hardware" aria-hidden={!open}>
      <header className="chat-head">
        <div className="chat-id">
          <span className="chat-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18">
              <rect x="5" y="5" width="14" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor" />
              <path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </span>
          <div>
            <h2>Experto en hardware</h2>
            <p>Conoce el stock y tu build en tiempo real</p>
          </div>
        </div>
        <div className="chat-actions">
          {aiEnabled && messages.length > 0 && (
            <button className="btn btn-ghost btn-sm" onClick={reset} disabled={busy}>
              Nueva consulta
            </button>
          )}
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar chat" tabIndex={open ? 0 : -1}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      <div className="chat-log" ref={logRef} aria-live="polite">
        {hasDemo && <p className="chat-divider">Conversación de ejemplo</p>}
        {messages.length === 0 && (
          <div className="chat-empty">
            <p>Contale qué vas a hacer con la PC y cuánto querés gastar. Te armo una propuesta con lo que hay en stock.</p>
          </div>
        )}
        {messages.map((m, i) => (
          <Fragment key={i}>
            {i > 0 && messages[i - 1].demo && !m.demo && <p className="chat-divider">Tu consulta</p>}
            <div className="msg" data-role={m.role}>
              {m.role === "assistant" && !m.content && busy && i === messages.length - 1 ? (
                <span className="typing" aria-label="Escribiendo">
                  <i />
                  <i />
                  <i />
                </span>
              ) : m.role === "assistant" ? (
                <Rich
                  text={m.content}
                  byId={byId}
                  build={build}
                  onAdd={onAdd}
                  onApplyBuild={onApplyBuild}
                  blockReason={blockReason}
                />
              ) : (
                <p>{m.content}</p>
              )}
            </div>
          </Fragment>
        ))}
      </div>

      <div className="chat-foot">
        <div className="suggestions">
          {SUGGESTIONS.map((s) => (
            <button key={s} className="suggestion" onClick={() => send(s)} disabled={busy} tabIndex={open ? 0 : -1}>
              {s}
            </button>
          ))}
        </div>
        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <label className="sr-only" htmlFor="chat-input">
            Tu consulta
          </label>
          <textarea
            id="chat-input"
            rows={1}
            value={input}
            placeholder="Preguntá por compatibilidad, rendimiento o presupuesto…"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            tabIndex={open ? 0 : -1}
          />
          <button className="btn" type="submit" disabled={busy || !input.trim()} tabIndex={open ? 0 : -1}>
            Enviar
          </button>
        </form>
        {!aiEnabled && <p className="chat-mode">Demo sin IA en vivo: las respuestas nuevas son de ejemplo.</p>}
      </div>
    </aside>
  );
}

/* ---------- Minimal rich-text renderer for assistant messages ---------- */

interface RichCtx {
  byId: Map<string, Product>;
  build: Build;
  onAdd: (id: string) => void;
  onApplyBuild: (ids: string[]) => void;
  blockReason: (p: Product) => string | null;
}

function Rich({ text, ...ctx }: { text: string } & RichCtx) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) {
      blocks.push(
        <ul key={`l${blocks.length}`}>
          {list.map((l, i) => (
            <li key={i}>{inline(l, ctx)}</li>
          ))}
        </ul>,
      );
      list = [];
    }
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const build = line.match(/^\[\[build:([^\]]+)\]\]$/);
    if (/^[-*•]\s+/.test(line)) {
      list.push(line.replace(/^[-*•]\s+/, ""));
      continue;
    }
    flush();
    if (!line) continue;
    if (build) {
      blocks.push(<BuildCard key={`b${blocks.length}`} ids={build[1].split(",").map((s) => s.trim())} {...ctx} />);
    } else {
      blocks.push(<p key={`p${blocks.length}`}>{inline(line, ctx)}</p>);
    }
  }
  flush();
  return <>{blocks}</>;
}

function inline(text: string, ctx: RichCtx): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\[\[[^\]]+\]\])/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    const token = part.match(/^\[\[([^\]]+)\]\]$/);
    if (token) {
      if (token[1].startsWith("build:")) return null; // inline build tokens are rendered as cards only on their own line
      const p = ctx.byId.get(token[1]);
      return p ? <ProductChip key={i} p={p} {...ctx} /> : <code key={i}>{token[1]}</code>;
    }
    return part;
  });
}

function ProductChip({ p, build, onAdd, blockReason }: { p: Product } & RichCtx) {
  const inBuild = (build[p.category] ?? []).includes(p.id);
  const reason = p.stock > 0 && !inBuild ? blockReason(p) : null;
  return (
    <span className="pchip" data-out={p.stock === 0 || undefined}>
      <ProductArt p={p} className="pchip-art" />
      <span className="pchip-name">
        {p.brand} {p.name}
      </span>
      <span className="pchip-price">{formatPrice(p.price)}</span>
      {p.stock === 0 ? (
        <span className="pchip-status">Sin stock</span>
      ) : inBuild ? (
        <span className="pchip-status" data-ok>
          En tu build
        </span>
      ) : reason ? (
        <span className="pchip-status" title={reason} aria-label={`No entra: ${reason}`}>
          No entra
        </span>
      ) : (
        <button className="pchip-add" onClick={() => onAdd(p.id)} aria-label={`Agregar ${p.name} al build`}>
          Agregar
        </button>
      )}
    </span>
  );
}

const sameBuild = (a: Build, b: Build) =>
  CATEGORY_ORDER.every((c) => [...(a[c] ?? [])].sort().join() === [...(b[c] ?? [])].sort().join());

function BuildCard({ ids, byId, build, onApplyBuild }: { ids: string[] } & RichCtx) {
  const target = buildFromIds(ids, byId);
  const items = CATEGORY_ORDER.flatMap((c) =>
    grouped((target[c] ?? []).map((id) => byId.get(id)!).filter(Boolean)),
  );
  const total = items.reduce((s, { p, qty }) => s + p.price * qty, 0);
  const loaded = items.length > 0 && sameBuild(target, build);
  const errors = auditBuild(selectedFrom(target, byId)).filter((i) => i.level === "error" && !i.requirement);
  return (
    <div className="build-card">
      <ul>
        {items.map(({ p, qty }) => (
          <li key={p.id}>
            <ProductArt p={p} className="build-card-art" />
            <span>{categoryLabel(p.category)}</span>
            <span>
              {qty > 1 ? `${qty}× ` : ""}
              {p.name}
            </span>
          </li>
        ))}
      </ul>
      {errors.length > 0 && (
        <ul className="build-card-issues">
          {errors.map((i) => (
            <li key={i.text}>{i.text}</li>
          ))}
        </ul>
      )}
      <div className="build-card-foot">
        <span className="price">{formatPrice(total)}</span>
        <button className="btn btn-sm" disabled={loaded || errors.length > 0} onClick={() => onApplyBuild(ids)}>
          {loaded ? "Configuración cargada" : errors.length ? "No se puede cargar" : "Cargar esta configuración"}
        </button>
      </div>
    </div>
  );
}
