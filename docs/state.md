# Estado del proyecto

Última actualización: 2026-12-06.

## Implementado y funcionando

### Configurador
- Selección por categoría con avance automático a la siguiente vacía.
- RAM y almacenamiento múltiples con selector de cantidad, límite por stock y por capacidad.
- Motor de compatibilidad: reglas de pares, capacidad (RAM, M.2, SATA), potencia y requisitos condicionales (GPU / cooler).
- Opciones incompatibles ocultas, con motivo visible al mostrarlas.
- Resumen con fotos, cantidades, problemas, faltantes y total.
- Presupuesto con barra de uso y avisos por producto; bases para empezar; "Completá mi build" por reglas.
- Advertencia de desbalance procesador / placa de video.
- Compartir: WhatsApp (con número de la tienda opcional), link `?b=` y cotización imprimible.
- Maqueta de comparación en `/mockup/comparar`.
- Filtro por marca por categoría (placas de video por fabricante del chip).
- Límites bloqueados al agregar desde cualquier lugar (lista, chat, configuraciones sugeridas); builds guardados saneados al cargar.
- Persistencia en `localStorage` (`arma-tu-pc:build:v2`, con validación de formato).

### Visual
- Vista lateral del gabinete con piezas a escala, estados (correcto / advertencia / error) y piezas tocables por mouse, toque y teclado.
- Vista esquema de la motherboard.
- Renders ilustrados por producto, derivados de las specs; soporte de foto real con el campo `image`.
- Tema claro / oscuro con preferencia del sistema, selector manual y sin parpadeo al cargar.
- Mobile-first: columna única, pestañas deslizables, tarjetas compactas, barra inferior fija, chat a pantalla completa; panel lateral en tablet; tres columnas en escritorio.

### Revisión de diseño (anti-AI-slop)
- Pulido con las reglas de [hallmark](https://github.com/Nutlope/hallmark) (profundidad *polish*: mismo diseño, solo lo que marcan sus reglas): etiquetas en mayúsculas espaciadas pasadas a texto normal, códigos de serigrafía (CPU1, DIMM…) quitados de pestañas y resumen, colores sueltos llevados a tokens, anillos de foco con contraste ≥ 3:1 (también sobre el escenario oscuro), bordes de campos visibles, estados deshabilitados y presionados, barra superior sólida, sin transiciones de ancho/alto, panel del experto visible sin JavaScript. Su linter queda en 0 FAIL (estático y en navegador).
- Textos revisados con [anti-ai-slop](https://github.com/misbahsy/anti-ai-slop): sin guiones largos ni separadores con punto medio, "¡Hola!", "memoria RAM" en minúscula correcta, sin aviso redundante al cargar una base.

### Asesor
- Conversación de ejemplo con productos reales del stock.
- Modo en vivo vía OpenRouter (stream), con stock y build auditado en el prompt.
- Tarjetas de producto y de configuración cargable dentro del chat.
- Entrada saneada en el servidor; API key nunca expuesta al cliente.

## Verificado

- `next build` y chequeo de TypeScript sin errores.
- CI de GitHub Actions en verde (typecheck, tests, build).
- 40 tests de Vitest sobre `lib/`: reglas, capacidad, consumo, saneamiento, bases completas y sin conflictos, autocompletado en 4 presupuestos, totales de la conversación de ejemplo y links.
- Recorrido de las funciones nuevas: presupuesto + autocompletado, copiar link y abrirlo en otro dispositivo, WhatsApp, bases, desbalance, hoja de impresión, comparación en celular y escritorio.
- Recorridos en navegador headless: celular (390 px) y escritorio (1440 px), en ambos temas; build completo, build con conflictos (socket, DDR, fuente) y build excedido (RAM, M.2) con mensajes correctos.
- `/api/chat` sin API key responde `503 AI disabled`.
- Límites: "+" deshabilitado al llenar los slots; tarjetas del chat con "No entra" (M.2 llenas, socket distinto); build guardado con 6 módulos se recorta a 4; build guardado con CPU AM5 y motherboard AM4 descarta la motherboard.
- Chat: no tapa el encabezado en ningún ancho; la página sigue desplazándose con el chat abierto en tablet y escritorio.

## Pendiente de verificar



- **Modo en vivo del asesor con una API key real**: el código está completo pero no se probó contra OpenRouter en este entorno.

## Limitaciones conocidas

- El dibujo del gabinete tiene una única silueta (torre media); los gabinetes ITX compactos se dibujan con la misma forma.
- La segunda ranura M.2 de las motherboards ITX queda detrás de la placa de video y no se dibuja (el disco sí cuenta en el resumen y en las reglas).
- El consumo es una estimación simple (CPU + GPU + base + extras), no un cálculo por componente.
- Los precios del stock de ejemplo son ilustrativos.
- Sin rate limiting en `/api/chat`: con una key pública, cualquiera podría consumir el cupo gratuito.

## Roadmap

### Para una tienda real
- Reemplazar `data/stock.json` por la API o una sincronización del sistema de stock de la tienda.
- Configurar `NEXT_PUBLIC_STORE_WHATSAPP` con el número de la tienda.
- Fotos reales en el campo `image`.
- Rate limiting por IP en `/api/chat` (Upstash / Vercel KV) y registro de consultas.

### Producto
- Links cortos (`SavedBuild` con código) si los links con ids resultan largos.
- Conectar la comparación al flujo: elegir dos builds (actual, guardado, propuesta del asesor).
- Estimación de rendimiento por juego/resolución.
- Más reglas: soporte de BIOS para CPUs nuevos, espacio para RAM alta bajo coolers de aire, conectores de la fuente (12V-2x6).
- Siluetas de gabinete por formato (ITX, mid tower, full tower).

### Asesor
- Tool calling en lugar de stock completo en el prompt, para catálogos grandes.
- Modelo fijo pago para demos con latencia estable.
