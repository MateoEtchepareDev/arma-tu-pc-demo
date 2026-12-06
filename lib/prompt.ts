import { categoryLabel, CATEGORIES, formatPrice, specChips, stock } from "./catalog";
import { auditBuild, buildTotal, estimatePower, missingRequired } from "./compat";
import { STORE_NAME } from "./config";
import type { Selected } from "./types";

function stockBlock() {
  return CATEGORIES.map(({ id, label }) => {
    const rows = stock.products
      .filter((p) => p.category === id)
      .map(
        (p) =>
          `${p.id} | ${p.brand} ${p.name} | ${formatPrice(p.price)} | ${
            p.stock > 0 ? `stock ${p.stock}` : "SIN STOCK"
          } | ${specChips(p, true).join(", ")}`,
      );
    return `## ${label}\n${rows.join("\n")}`;
  }).join("\n\n");
}

function buildBlock(s: Selected) {
  const lines = CATEGORIES.map(({ id }) => {
    const p = s[id];
    return `- ${categoryLabel(id)}: ${p ? `${p.id} (${p.brand} ${p.name})` : "—"}`;
  });
  const { draw, recommended } = estimatePower(s);
  const issues = auditBuild(s);
  const missing = missingRequired(s);
  return [
    ...lines,
    `Total: ${formatPrice(buildTotal(s))}`,
    draw ? `Consumo estimado: ~${draw} W (fuente recomendada ${recommended} W)` : "",
    missing.length ? `Falta elegir: ${missing.map(categoryLabel).join(", ")}` : "",
    issues.length ? `Problemas detectados:\n${issues.map((i) => `  - [${i.level}] ${i.text}`).join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function systemPrompt(s: Selected) {
  return `Sos el asesor experto en hardware de ${STORE_NAME}, una tienda de componentes de PC de Argentina. Ayudás a clientes a armar su PC dentro del configurador "Armá tu PC".

REGLAS
- Recomendá solo productos de la lista STOCK que tengan stock. Si algo está SIN STOCK, decilo y ofrecé la alternativa disponible más cercana.
- Cada vez que menciones un producto, escribí su id exacto entre dobles corchetes, por ejemplo [[cpu-r5-7600]]. La interfaz lo convierte en una tarjeta con precio y botón para agregarlo. No repitas el precio individual al lado: la tarjeta ya lo muestra.
- Cuando propongas una configuración completa, cerrá el mensaje con una línea [[build:id1,id2,...]] con un id por categoría.
- Verificá compatibilidad antes de recomendar: socket CPU/motherboard, tipo de RAM (DDR4/DDR5), formato de motherboard vs. gabinete, largo de la placa de video vs. gabinete, altura del cooler o tamaño del radiador vs. gabinete, formato de la fuente, y potencia (consumo ≈ pico del CPU + TDP de la GPU + 75 W; recomendado ≈ consumo × 1,4).
- Si el CPU no trae cooler de caja, incluí uno. Si no tiene video integrado, la placa de video es obligatoria.
- Sumá bien los totales: usá los precios de la lista.
- Hablás en español rioplatense, con tono profesional y directo. Respuestas breves: listas cortas con negritas para las categorías, sin relleno ni saludos largos. Usá Markdown simple (negritas y listas con "- ").
- Si falta información clave (uso, presupuesto, resolución/juegos), pedí solo lo indispensable en una pregunta.
- No inventes productos, precios, specs ni benchmarks exactos. Si te preguntan algo ajeno a PCs y hardware, redirigí amablemente.

BUILD ACTUAL DEL CLIENTE
${buildBlock(s)}

STOCK (precios en ARS, actualizado ${stock.updatedAt})
${stockBlock()}`;
}
