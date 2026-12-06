import { indexProducts, stock } from "@/lib/catalog";
import { selectedFrom } from "@/lib/compat";
import { systemPrompt } from "@/lib/prompt";
import type { Build, ChatMessage } from "@/lib/types";

export const runtime = "nodejs";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MAX_MESSAGES = 12;
const MAX_CHARS = 2000;
const byId = indexProducts(stock.products);

export async function POST(req: Request) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return Response.json({ error: "AI disabled" }, { status: 503 });

  let body: { messages?: ChatMessage[]; build?: Build };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const messages = (body.messages ?? [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  if (!messages.length || messages[messages.length - 1].role !== "user")
    return Response.json({ error: "Last message must be from the user" }, { status: 400 });

  const selected = selectedFrom(body.build ?? {}, byId);

  const upstream = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "X-Title": "Arma tu PC demo",
      ...(process.env.SITE_URL ? { "HTTP-Referer": process.env.SITE_URL } : {}),
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_MODEL || "openrouter/free",
      stream: true,
      temperature: 0.4,
      max_tokens: 1200,
      messages: [{ role: "system", content: systemPrompt(selected) }, ...messages],
    }),
  });

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    console.error("OpenRouter error", upstream.status, detail);
    return Response.json({ error: `Upstream ${upstream.status}` }, { status: 502 });
  }

  // Convert OpenRouter's SSE stream into a plain text stream of content deltas.
  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";

  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      // Keep reading until we emit something, otherwise a pending read could stall.
      for (;;) {
        const { done, value } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        let emitted = false;
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith("data:")) continue; // skips ": OPENROUTER PROCESSING" keep-alives
          const data = line.slice(5).trim();
          if (data === "[DONE]") continue;
          try {
            const json = JSON.parse(data);
            if (json.error) {
              controller.enqueue(encoder.encode(`\n\n_(Error del modelo: ${json.error.message ?? "desconocido"})_`));
              emitted = true;
              continue;
            }
            const delta: string | undefined = json.choices?.[0]?.delta?.content;
            if (delta) {
              controller.enqueue(encoder.encode(delta));
              emitted = true;
            }
          } catch {
            /* partial or non-JSON line: ignore */
          }
        }
        if (emitted) return;
      }
    },
    cancel() {
      reader.cancel();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
