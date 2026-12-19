# Tareas de la spec 006: Pedidos y balance

## Tarea 0

- [ ] **T0. Documentos y consulta de la base** (solo lectura).
  - Listo cuando: `05-DATOS.md`, `04-ARQUITECTURA.md`, `10-SEGURIDAD.md` y `memory.md` mencionan pedidos y balance en el panel; se anotó cómo se guarda `creado_en` (zona horaria), los estados que hay hoy en Neon y si `total` coincide con la suma de ítems. Vos leíste y aprobaste.
  - Commit: `actualiza la documentacion para pedidos y balance`

## Lógica con tests

- [ ] **T1. `estadospedido.js`** (R4). Test primero: acepta los cuatro estados; rechaza vacío, otro texto, mayúsculas distintas y tipos raros.
  - Commit: `agrega los estados de pedido con tests`
- [ ] **T2. `periodos.js`** (R11). Test primero: hoy, 7 días, mes actual y todo en hora de Argentina, incluido el borde de medianoche.
  - Commit: `agrega los periodos del balance con tests`
- [ ] **T3. `balance.js`** (R9, R10, R12 a R15). Test primero: solo estados que cuentan, ranking de 5, ventas por día y por mes, período vacío, centavos sin errores.
  - Commit: `agrega los calculos del balance con tests`

## Datos y API

- [ ] **T4. `pedidosadmin.js`** (R1 a R3, R5, R7, R8, R17). Todo con parámetros; probado a mano.
  - Commit: `crea el modulo sql de pedidos del panel`
- [ ] **T5. API `PATCH /api/admin/pedidos/[id]`** (R4 a R6, R16, R20). 401 sin sesión, estado inválido rechazado, mensajes amables.
  - Commit: `crea la api de estado de pedidos`

## Pantallas

- [ ] **T6. Lista de pedidos** (R1, R7, R19): filtro por estado, paginación, 360 px.
  - Commit: `crea la lista de pedidos del panel`
- [ ] **T7. Detalle y cambio de estado** (R2, R5, R6, R8, R19), con confirmación.
  - Commit: `crea el detalle de pedido y el cambio de estado`
- [ ] **T8. Pantalla de balance** (R9 a R14, R19).
  - Commit: `crea la pantalla de balance`
- [ ] **T9. Menú del panel**: enlaces a Prendas, Pedidos y Balance.
  - Commit: `agrega los enlaces de pedidos y balance al panel`

## Cierre

- [ ] **T10. Revisión de marca y seguridad** (colores, `git grep`, 401, `noindex`).
  - Commit: `revisa marca y seguridad de pedidos y balance`
- [ ] **T11. Verificación y publicación.** Borrar pedidos de prueba en Neon, crear algunos nuevos y probar en el celular.
  - Commit: `verifica y publica la spec 006`
  