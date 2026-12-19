# Spec 006: Pedidos y balance

> Fase 1 del ciclo SDD. Borrador redactado con ayuda de Claude. Decisiones D1 a D6 aceptadas por la estudiante.
> **No hace falta migrar la base**: `pedidos` ya tiene `estado`, `total` y `creado_en`, y `pedido_items` ya guarda `precio_unitario`.

## 1. Contexto

Los pedidos se guardan en Neon cuando la clienta toca el botón de WhatsApp, pero la dueña no puede verlos. Un pedido de la web **no es una venta confirmada**: el cierre se hace por WhatsApp. Esta funcionalidad agrega, dentro de `/admin`:

- el **historial** de pedidos,
- el **cambio de estado** de cada pedido,
- un **balance** de lo vendido, que cuenta solo pedidos `confirmado` y `entregado`.

Reutiliza el acceso del panel (spec 005). Los pedidos no tienen datos personales.

## 2. Historias de usuario

- Como dueña, quiero ver todos los pedidos con fecha, prendas, talles, colores, cantidades y total.
- Como dueña, quiero marcar cada pedido como confirmado, entregado o cancelado, para que el balance refleje lo que realmente vendí.
- Como dueña, quiero ver cuáles son las prendas más vendidas, para decidir qué reponer.
- Como dueña, quiero ver cuánto vendí por día o por mes y el total, para controlar mis ventas.

## 3. Requisitos en notación EARS

### Historial y estados

| ID | Requisito |
|---|---|
| R1 | Cuando la dueña abre `/admin/pedidos`, el sistema deberá listar los pedidos del más nuevo al más viejo, con número, fecha y hora, total y estado, de a 20 por página |
| R2 | Cuando la dueña abre un pedido, el sistema deberá mostrar cada ítem con nombre de prenda, talle, color, cantidad, precio unitario y subtotal |
| R3 | El sistema deberá usar el `precio_unitario` guardado en cada ítem y nunca el precio actual de la prenda |
| R4 | El sistema deberá aceptar solo los estados `nuevo`, `confirmado`, `entregado` y `cancelado`, validándolos en el servidor; los pedidos creados por la clienta entran como `nuevo` |
| R5 | Cuando la dueña cambia el estado de un pedido, el sistema deberá guardarlo y reflejarlo en el historial y en el balance al recargar |
| R6 | Antes de guardar un cambio de estado, el sistema deberá pedir confirmación |
| R7 | El sistema deberá permitir filtrar el historial por estado |
| R8 | Si la prenda o la variante de un ítem está oculta, entonces el sistema deberá seguir mostrando su nombre, talle y color, con el precio del momento |

### Balance

| ID | Requisito |
|---|---|
| R9 | El sistema deberá calcular el balance **solo con pedidos `confirmado` y `entregado`** |
| R10 | Cuando la dueña abre `/admin/balance`, el sistema deberá mostrar el total vendido y la cantidad de pedidos del período elegido |
| R11 | El sistema deberá permitir elegir el período: hoy, últimos 7 días, mes actual y todo, calculados en hora de Argentina |
| R12 | El sistema deberá mostrar las 5 prendas más vendidas del período, por unidades, con unidades e importe |
| R13 | El sistema deberá mostrar lo vendido por día (hoy, 7 días y mes actual) o por mes (todo), en una tabla simple |
| R14 | Si no hay ventas en el período, entonces el sistema deberá mostrar «Todavía no hay ventas confirmadas en este período», sin errores ni ceros engañosos |
| R15 | Los cálculos deberán estar en funciones puras con tests, y los importes deberán sumarse en centavos enteros, sin errores de redondeo |

### Transversales

| ID | Requisito |
|---|---|
| R16 | Cada ruta de `/api/admin/pedidos` deberá comprobar la sesión primero y responder 401 si no es válida |
| R17 | Las consultas SQL deberán vivir solo en `src/lib/` y usar siempre parámetros |
| R18 | El sistema no deberá permitir borrar pedidos desde el panel |
| R19 | Las pantallas deberán llevar `noindex`, usarse en 360 px y con teclado, con botones de 44 × 44 px y mensajes con `role="alert"` o `role="status"` |
| R20 | Si falla la base de datos, entonces el sistema deberá mostrar un mensaje amable en voseo, sin detalles técnicos |

## 4. Casos límite

- Pedidos de prueba mezclados con reales: se borran en Neon antes de usar el balance (D6).
- Pedido sin ítems o con total en 0.
- Cambiar un pedido de `confirmado` a `cancelado`: el balance baja.
- Estado inventado enviado a la API: se rechaza.
- `creado_en` es `TIMESTAMP` sin zona horaria: hay que confirmar en qué zona se guardó (probablemente UTC) antes de calcular «hoy» y «mes actual».
- Muchos pedidos: paginación de a 20.
- Ítem cuyo `total` del pedido no coincide con la suma de sus ítems.

## 5. Fuera de alcance

- Ganancia (ventas menos costo): spec 007, con un campo «costo» por prenda.
- Descontar stock al confirmar.
- Datos de la clienta, envíos o pagos.
- Exportar a Excel o PDF, y gráficos.
- Avisar a la clienta del cambio de estado.

## 6. Criterios de finalización

- [ ] Tarea 0 hecha antes del código.
- [ ] R1 a R20 implementados o justificados.
- [ ] Tests de estados, períodos y cálculos del balance.
- [ ] `npm test` y `npm run build` sin errores.
- [ ] Ninguna ruta de `/api/admin/pedidos` responde sin sesión (probado a mano).
- [ ] Prueba en el celular con pedidos de prueba confirmados, entregados y cancelados.
- [ ] `verificacion.md` completo.

## 7. Decisiones

| N.º | Decisión | Mi decisión |
|---|---|---|
| D1 | ¿Qué cuenta el balance? | Aceptada: `confirmado` y `entregado` |
| D2 | ¿Estados? | Aceptada: los cuatro existentes, sin migración |
| D3 | ¿Ganancia? | Aceptada: solo total vendido; ganancia en spec 007 |
| D4 | ¿Precio en el pedido? | Resuelta: ya se guarda `precio_unitario` |
| D5 | ¿Pantallas? | Aceptada: `/admin/pedidos` y `/admin/balance` |
| D6 | ¿Pedidos de prueba? | Aceptada: borrarlos en Neon antes de usar el balance |