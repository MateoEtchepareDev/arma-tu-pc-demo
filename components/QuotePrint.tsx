import { categoryLabel, formatPrice } from "@/lib/catalog";
import { buildTotal, CATEGORY_ORDER, grouped } from "@/lib/compat";
import type { Product, Selected } from "@/lib/types";

/**
 * Printable quote. Hidden on screen; when the user picks "Cotización PDF"
 * the browser's print dialog renders only this block ("Guardar como PDF").
 */
export default function QuotePrint({ selected, storeName, link }: { selected: Selected; storeName: string; link: string }) {
  const rows = CATEGORY_ORDER.flatMap((c) => grouped(selected[c] as Product[]).map((g) => ({ cat: c, ...g })));
  const date = new Date().toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Argentina/Buenos_Aires" });
  return (
    <section className="quote" aria-hidden="true">
      <header className="quote-head">
        <div>
          <p className="quote-store">{storeName}</p>
          <h1>Cotización de PC</h1>
        </div>
        <p className="quote-date">{date}</p>
      </header>
      <table>
        <thead>
          <tr>
            <th>Componente</th>
            <th>Producto</th>
            <th className="num">Cant.</th>
            <th className="num">Precio unit.</th>
            <th className="num">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ cat, p, qty }) => (
            <tr key={p.id}>
              <td>{categoryLabel(cat)}</td>
              <td>
                {p.brand} {p.name}
              </td>
              <td className="num">{qty}</td>
              <td className="num">{formatPrice(p.price)}</td>
              <td className="num">{formatPrice(p.price * qty)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={4}>Total</td>
            <td className="num">{formatPrice(buildTotal(selected))}</td>
          </tr>
        </tfoot>
      </table>
      <p className="quote-link">Ver esta configuración: {link}</p>
    </section>
  );
}
