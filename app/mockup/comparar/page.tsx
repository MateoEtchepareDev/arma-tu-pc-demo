import type { Metadata } from "next";
import CompareView from "@/components/CompareView";
import { stock } from "@/lib/catalog";
import { STORE_NAME } from "@/lib/config";
import { DEMO_CONVERSATION } from "@/lib/demo-chat";

export const metadata: Metadata = { title: "Comparar configuraciones (maqueta), Armá tu PC" };

/** UI mockup: compares the two builds the advisor proposes in the demo conversation. */
export default function ComparePage() {
  const proposals = DEMO_CONVERSATION.filter((m) => m.role === "assistant").flatMap((m) =>
    [...m.content.matchAll(/\[\[build:([^\]]+)\]\]/g)].map((x) => x[1].split(",")),
  );
  return (
    <CompareView
      products={stock.products}
      storeName={STORE_NAME}
      builds={[
        { name: "Propuesta AMD", note: "Ryzen 5 7600 + Radeon RX 9070 XT", ids: proposals[0] },
        { name: "Propuesta NVIDIA", note: "Ryzen 7 9700X + RTX 5070, dos discos", ids: proposals[1] },
      ]}
    />
  );
}
