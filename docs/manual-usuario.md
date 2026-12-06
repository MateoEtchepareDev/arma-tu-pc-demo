# Manual de usuario — Armá tu PC

Guía para el cliente de la tienda. En el celular y en la computadora funciona igual; cambia la ubicación de algunos elementos.

## 1. La pantalla

- **Tu PC**: dibujo de la computadora vista a través del vidrio del gabinete. Cada pieza aparece cuando la elegís. Lo punteado es lo que falta.
  - Tocá una pieza del dibujo para ir a esa categoría.
  - "Gabinete" / "Esquema" cambia entre la vista del equipo y un esquema de la motherboard.
  - Debajo: **consumo estimado** del equipo y **fuente recomendada**.
- **Pestañas de componentes**: Procesador, Motherboard, Memoria RAM, Placa de video, Almacenamiento, Refrigeración, Fuente y Gabinete. En el celular se deslizan de costado. El punto de color indica el estado:
  - gris: sin elegir
  - verde: elegido y compatible
  - ámbar: elegido, pero conviene revisarlo
  - rojo: incompatible con otra pieza
- **Resumen**: todo lo que elegiste, con precio, problemas detectados y total.
- **Barra inferior** (celular y tablet): total, estado del build y botón **Experto**. Tocá el total para ir al resumen.
- **Ícono de luna/sol**: cambia entre tema claro y oscuro.
- **Armado rápido** (botón de la estrella, a la izquierda del experto): abre un panel con presupuesto, **Completá mi build** y bases para empezar. Un punto en el botón indica que definiste un presupuesto. Se cierra con el mismo botón, con Esc o al usar un atajo.

## 2. Armar la PC

1. Empezá por el **procesador**. Al agregarlo, pasás automáticamente a la siguiente categoría.
2. En cada categoría solo ves lo que es compatible con lo que ya elegiste y está en stock.
3. Para cambiar una pieza, tocá **Reemplazar** en otra opción o **Quitar** en la elegida.
4. Cuando el resumen dice **"Todo compatible. Listo para armar."**, consultá por WhatsApp o pedí la cotización (ver sección 7).

### Armado rápido

- **Presupuesto**: escribí cuánto querés gastar. La barra muestra cuánto usaste y cuánto queda; si te pasás, se pone en rojo. Cada producto que te haría pasar lo indica ("Te pasás $ X del presupuesto").
- **Empezá con una base**: Oficina, Gamer 1080p, Gamer 1440p, Edición y streaming o Tope de gama. Carga una PC completa que después podés cambiar.
- **Completá mi build**: llena lo que falta con piezas compatibles y en stock, según tu presupuesto (si no definiste uno, elige opciones de gama media). Lo que ya elegiste no se toca.

No es obligatorio:

- la **placa de video**, si el procesador tiene video integrado;
- el **cooler**, si el procesador incluye uno de caja (en el dibujo aparece el cooler de caja).

## 3. Varias memorias y discos

- En **Memoria RAM** y **Almacenamiento** podés sumar más de un producto.
- Una vez agregado, usá **−** y **+** para cambiar la cantidad.
- Arriba de la lista se indica cuánto lugar queda: slots de RAM, ranuras M.2 y bahías SATA.
- El **+** se deshabilita cuando no hay más lugar o no hay más unidades en stock. Pasá el mouse por encima para ver el motivo. El sistema nunca te deja superar el límite.
- Conviene usar un solo kit de RAM: mezclar kits distintos puede bajar la velocidad.

## 4. Opciones que no aparecen

- **Filtro por marca**: debajo del orden, tocá una o más marcas (por ejemplo **Intel** o **AMD**) para ver solo esas; **Todas** quita el filtro. En placas de video se filtra por chip: NVIDIA, AMD o Intel. El número es cuántas opciones de esa marca entran en tu build.

- Debajo del título de la categoría se indica cuántas opciones se ocultaron.
- Tocá **Ver por qué** o activá **Mostrar incompatibles**: cada opción explica el motivo, por ejemplo "La placa mide 348 mm; el gabinete admite hasta 330 mm".
- Los productos **sin stock** aparecen al final y no se pueden agregar. "Últimas 3" indica que quedan pocas unidades.

## 5. Experto en hardware

- Abrilo con **Consultar al experto** (arriba) o **Experto** (barra inferior). En pantallas grandes queda abierto al costado.
- Al abrirlo ves una **conversación de ejemplo**.
- Preguntá en lenguaje natural: uso que le vas a dar, presupuesto, juegos, resolución, dudas de compatibilidad. También podés tocar una de las sugerencias.
- El experto ve tu build actual y el stock de la tienda:
  - cada producto que menciona tiene su botón **Agregar**; si dice **No entra**, pasá el mouse por encima para ver el motivo (no es compatible con tu build o no hay más lugar);
  - si propone una PC completa, tocá **Cargar esta configuración** para reemplazar tu build por la propuesta.
- **Nueva consulta** borra la conversación (no borra tu build).

## 6. Guardar, compartir y cotizar

- El build se guarda en este navegador. Si cerrás la página y volvés desde el mismo dispositivo, sigue ahí. **Vaciar** borra todo.
- **Consultar por WhatsApp**: abre WhatsApp con la lista de piezas, el total y un link para que la tienda vea tu configuración.
- **Copiar link**: quien lo abra ve exactamente tu build, con precios y stock del momento.
- **Cotización PDF**: abre el diálogo de impresión con una hoja de cotización; elegí **Guardar como PDF**.

## 7. Comparar configuraciones (maqueta)

En `/mockup/comparar` hay una maqueta de cómo se verían dos configuraciones lado a lado: las filas marcadas son las piezas que cambian, y abajo están el total, el consumo y el estado de cada una.

## 8. Reglas que verifica el sistema

| Qué se compara | Regla |
| --- | --- |
| Procesador ↔ motherboard | Mismo socket (AM4, AM5, LGA1700, LGA1851). |
| Memoria ↔ motherboard y procesador | Mismo tipo (DDR4 o DDR5). |
| Memoria ↔ motherboard | Módulos totales ≤ slots. |
| Discos NVMe ↔ motherboard | Cantidad ≤ ranuras M.2. |
| Discos SATA ↔ gabinete | Cantidad ≤ bahías. |
| Motherboard ↔ gabinete | Formato admitido (ATX, mATX, ITX). |
| Placa de video ↔ gabinete | Largo ≤ máximo del gabinete. |
| Cooler ↔ gabinete | Altura (aire) o radiador (líquida) ≤ máximo del gabinete. |
| Cooler ↔ procesador | Socket soportado; advertencia si disipa menos de lo que consume el procesador. |
| Fuente ↔ gabinete | Formato admitido (ATX o SFX). |
| Fuente ↔ consumo | Error si no alcanza; advertencia si está por debajo de la recomendada (consumo × 1,4). |
| Procesador ↔ placa de video | Advertencia de desbalance si sus gamas (1–5) difieren en 2 o más. No bloquea. |
