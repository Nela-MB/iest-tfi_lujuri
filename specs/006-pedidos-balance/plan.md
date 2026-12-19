# Plan de la spec 006: Pedidos y balance

## Enfoque

Mismas capas que la 005: funciones puras con test primero, un módulo con SQL, una ruta de API para el único cambio de datos (el estado) y pantallas de React. No se agregan tablas ni paquetes.

## Módulos (`src/lib/`)

| Archivo | Responsabilidad | Requisitos |
|---|---|---|
| `estadospedido.js` | Lista de estados válidos, `validarEstado`, textos en voseo | R4 |
| `periodos.js` | `rangoDelPeriodo(periodo, ahora)` en hora de Argentina (UTC-3, sin horario de verano) | R11 |
| `balance.js` | Funciones puras: total vendido, ranking de prendas, ventas por día o mes; todo en centavos enteros | R9, R10, R12 a R15 |
| `pedidosadmin.js` | **Único módulo con SQL**: listar con filtro y paginación, detalle con ítems, cambiar estado, traer ítems de pedidos confirmados y entregados del período | R1 a R3, R5, R7, R8, R17 |

## Rutas y pantallas

| Pieza | Función | Requisitos |
|---|---|---|
| `api/admin/pedidos/[id]/route.js` | `PATCH` del estado: sesión primero, valida estado | R4 a R6, R16 |
| `admin/(panel)/pedidos/page.js` | Lista con filtro por estado y paginación | R1, R7 |
| `admin/(panel)/pedidos/[id]/page.js` | Detalle y cambio de estado con confirmación | R2, R5, R6, R8 |
| `admin/(panel)/balance/page.js` | Selector de período, total, top 5 y tabla de ventas | R9 a R14 |
| Encabezado del panel | Enlaces a Prendas, Pedidos y Balance | R19 |

## Riesgos

| Riesgo | Mitigación |
|---|---|
| `creado_en` sin zona horaria: «hoy» podría correrse 3 horas | Tarea 0 consulta cómo se guarda; la conversión se testea |
| `estado` sin `CHECK` en la base | Validación en servidor con test; el `CHECK` queda como mejora opcional |
| Pedidos de prueba falsean el balance | Borrarlos en Neon antes de verificar (D6) |
| `total` del pedido distinto de la suma de ítems | El balance suma los ítems; un test lo cubre |
| Errores de redondeo | Cálculo en centavos enteros (R15) |

## Pruebas

Vitest primero para estados, períodos y balance. Manuales: 401 sin sesión, cambiar estados y ver el balance moverse, y prueba en el celular.