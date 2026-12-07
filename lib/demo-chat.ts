import type { ChatMessage } from "./types";

/**
 * Scripted example conversation shown on load. It uses the same
 * [[id]] / [[build:...]] tokens the live model is instructed to emit,
 * so the UI renders it exactly like a real answer.
 */
export const DEMO_CONVERSATION: ChatMessage[] = [
  {
    role: "user",
    demo: true,
    content:
      "¡Hola! Quiero armar una PC para jugar en 1440p (Cyberpunk, Warzone) y editar video de vez en cuando. Tengo unos $2.500.000.",
  },
  {
    role: "assistant",
    demo: true,
    content: `Buen presupuesto para 1440p. Con lo que hay hoy en stock te propongo esto:

- **CPU:** [[cpu-r5-7600]] 6 núcleos en AM5: rinde muy bien en juegos y deja camino para actualizar.
- **Motherboard:** [[mb-b650m-ds3h]] B650 mATX, DDR5 y dos M.2.
- **RAM:** [[ram-ddr5-32-6000]] 32 GB a 6000 CL30, el punto justo para Ryzen.
- **Video:** [[gpu-rx9070xt]] la mejor relación precio/rendimiento en 1440p que tenemos.
- **SSD:** [[ssd-wd-sn7100-1tb]]
- **Cooler:** [[cool-pa120]] el de caja alcanza, pero este mantiene todo más silencioso.
- **Fuente:** [[psu-750-gold]] el equipo consume ~467 W; 750 W Gold te deja margen.
- **Gabinete:** [[case-montech-air903]] entra la placa de 320 mm sin problema y tiene muy buen flujo de aire.

Total: **$2.212.000**. Te quedan unos $290.000 de margen.

[[build:cpu-r5-7600,mb-b650m-ds3h,ram-ddr5-32-6000,gpu-rx9070xt,ssd-wd-sn7100-1tb,cool-pa120,psu-750-gold,case-montech-air903]]`,
  },
  {
    role: "user",
    demo: true,
    content: "¿Y si prefiero NVIDIA? Edito en Premiere y me dijeron que conviene.",
  },
  {
    role: "assistant",
    demo: true,
    content: `Tiene sentido: NVENC y la aceleración CUDA en Premiere se notan al exportar.

- **Video:** cambiá a [[gpu-rtx5070]]. En 1440p rinde algo menos que la 9070 XT, pero suma DLSS 4 y NVENC. Ahorrás $265.000.
- **CPU:** con esa diferencia subí a [[cpu-r7-9700x]]. Los 8 núcleos ayudan en el render y la línea de tiempo. Es AM5, así que la motherboard sigue sirviendo. No trae cooler de caja, pero el Peerless Assassin ya está en el build.
- **Almacenamiento:** sumá [[ssd-nv3-1tb]] como disco de proyectos y caché. La B650M tiene dos ranuras M.2, así que entran los dos.
- La [[gpu-rtx5080]] sería el salto siguiente, pero hoy está sin stock.

Consumo estimado ~418 W: la fuente de 750 W queda sobrada. Nuevo total: **$2.245.000**.

[[build:cpu-r7-9700x,mb-b650m-ds3h,ram-ddr5-32-6000,gpu-rtx5070,ssd-wd-sn7100-1tb,ssd-nv3-1tb,cool-pa120,psu-750-gold,case-montech-air903]]`,
  },
];

export const DEMO_REPLY =
  "Esta es una demo: la conversación de arriba es un ejemplo con productos reales del stock. En la versión en vivo, el experto responde tus preguntas con el stock y tu build actual.";
