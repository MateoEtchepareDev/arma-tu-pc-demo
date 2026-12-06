import Configurator from "@/components/Configurator";
import { stock } from "@/lib/catalog";
import { STORE_NAME } from "@/lib/config";

// Read env at request time so toggling OPENROUTER_API_KEY on Vercel needs no rebuild.
export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <Configurator
      products={stock.products}
      updatedAt={stock.updatedAt}
      aiEnabled={Boolean(process.env.OPENROUTER_API_KEY)}
      storeName={STORE_NAME}
    />
  );
}
