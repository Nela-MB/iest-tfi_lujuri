# memory: memoria del proyecto LujUri Boutique

> Responde a la pregunta: **¿Qué recuerda la IA de una sesión a otra?**
> Claude lee este archivo al empezar cada sesión, junto con `AGENTS.md`. Se actualiza a medida que el proyecto avanza.

## Resumen del proyecto

| Dato | Valor |
|---|---|
| Nombre | LujUri Boutique (siempre **LujUri**, junto y con la U mayúscula) |
| Qué es | Catálogo online de ropa para mujer, hombre y niños con pedido por WhatsApp |
| Eslogan | "Tu estilo, con cariño." |
| Stack | Next.js (React) + PostgreSQL (Neon) + Vitest + GitHub + Vercel |
| IA de desarrollo | Agente del chat de VS Code (GitHub Copilot); Claude (Anthropic) en chat aparte para specs, guiones e informe |
| Idioma | Textos en español rioplatense (voseo); código en español sin tildes |

## Decisiones tomadas

| Decisión | Motivo | Archivo |
|---|---|---|
| Variables CSS en `app/globals.css` | Un solo lugar para los colores y fuentes de la marca | `IDENTIDAD-MARCA.md` |
| Rosa Frambuesa `#C2415F` como color principal | Cumple contraste AA con texto blanco | `IDENTIDAD-MARCA.md` |
| Sin TypeScript, Tailwind ni Prisma por ahora | Mantener el proyecto simple | `03-TECNOLOGIAS.md` |
| Stock por talle y color en la tabla `variantes` | Una prenda puede estar agotada en un talle y no en otro | `05-DATOS.md` |
| Total del pedido calculado en el servidor | El navegador se puede manipular | `10-SEGURIDAD.md` |
| Precios en `$ 0` como marcador | No inventar datos | `AGENTS.md` |
| Pago por WhatsApp, sin pago online | Fuera del alcance por ahora | `01-CONTEXTO.md` |
| Fotos de prendas en Vercel Blob | La publicación no permite escribir archivos en `public/`; al reemplazar o eliminar, solo se borran fotos guardadas en Blob, nunca las de `public/media/prendas/` | `specs/005-panel-admin/spec.md` |
| Acceso de administración con una sola clave | El panel necesita administración sin cuentas de clientas; usa clave y cookie firmada | `specs/005-panel-admin/spec.md` |
| Solo se eliminan prendas que nunca aparecieron en pedidos; si ya aparecen, se conservan y se ocultan | Protege el historial de pedidos; las fotos solo se borran de Vercel Blob y nunca de `public/media/prendas/` | `specs/005-panel-admin/spec.md` |
| Consultas de prendas en `src/lib/productos.js` | Un solo módulo usado por páginas y API; menos código y mejor SEO | `docs/CONSTITUCION.md` |
| El balance cuenta solo `confirmado` y `entregado` | Distingue pedidos confirmados o cerrados de pedidos nuevos o cancelados | `specs/006-pedidos-balance/spec.md` |
| El panel tiene historial de pedidos y balance | Permite a la dueña administrar estados y revisar ventas sin cuentas de clientas | `specs/006-pedidos-balance/spec.md` |
| Los períodos del balance convierten UTC a hora de Argentina (UTC-3), sin horario de verano | `creado_en` se guarda en UTC (GMT); mantiene «hoy», 7 días y mes actual coherentes con el negocio | `specs/006-pedidos-balance/spec.md` |
| Los importes del balance se calculan en centavos enteros | Evita errores de redondeo | `specs/006-pedidos-balance/spec.md` |
| «Quedan pocas» con 1 a 3 unidades de stock total | Umbral simple y fácil de probar | `specs/001-catalogo/clarificacion.md` |
| Las opciones «Sin stock» usan `var(--color-texto)` sobre gris para cumplir contraste AA | El texto de apoyo no alcanzaba el ratio mínimo sobre ese fondo | `src/components/SelectorTalleColor.module.css` |

## Estado actual

- [x] Identidad de marca definida (nombre, paleta, tipografías y tono).
- [x] Kit de especificación redactado (`AGENTS.md` y los once archivos de `docs/`).
- [x] Logo (circular, horizontal e isotipo), favicon y paleta definidos en `marca/`.
- [x] Repositorio público `iest-tfi_lujuri` creado en GitHub.
- [x] Constitución redactada (`docs/CONSTITUCION.md`).
- [x] Comandos `/spec`, `/clarificar`, `/verificar` y skills `verificar-criterios` y `revisar-marca` creados.
- [x] Spec 004 (Quiénes somos) definida.
- [x] Spec 005 (panel de administración) definida; documentación base actualizada en T0.
- [ ] Cambio documental de eliminación segura en spec 005 pendiente de aprobación; no implementado.
- [ ] Matriz de herramientas (Anexo I) y `docs/PROMPTS.md`.
- [ ] Proyecto Next.js creado.
- [x] Base de datos creada en Neon (5 tablas y 3 prendas de prueba).
- [x] Catálogo y pedido por WhatsApp programados.
- [ ] T0 de spec 006 pendiente de aprobación: Neon confirmó 8 pedidos, todos `nuevo` y considerados de prueba; `creado_en` usa UTC (GMT); 0 pedidos tienen el `total` distinto de la suma de sus ítems.
- [ ] Contacto programado.
- [ ] Sitio publicado en Vercel.

> La lista detallada de tareas está en `docs/08-TAREAS.md`.

## Datos que faltan (preguntar, no inventar)

- [ ] Número real de WhatsApp del negocio (va solo en `.env.local` y Vercel, en `WHATSAPP_NUMERO`).
- [ ] Ciudad o zona de entrega (para `09-SEO.md` y `/contacto`).
- [ ] Catálogo real: nombres, fotos, talles, colores y precios.
- [x] Precios de las prendas de prueba cargados con `db/precios.sql`.
- [ ] Horarios de atención.

## Preferencias de trabajo

- Explicar los cambios en pocas líneas y con palabras simples.
- Mostrar qué archivos se crearon o modificaron.
- Pedir confirmación antes de borrar archivos o cambiar la estructura de carpetas.
- Revisar que los colores usen variables CSS y que el logo no se altere.

## Registro de sesiones

| Fecha | Qué se hizo | Qué sigue |
|---|---|---|
| 09-10-2026 | Se redactó el kit de especificación y el informe del TP N° 3 | Cargar el logo en `marca/` y empezar la Etapa 1 de `08-TAREAS.md` |
| 20-10-2026 | Se creó el repositorio del TFI, se corrigió el kit (carpeta `src/`, Vitest, variable `WHATSAPP_NUMERO`, número real fuera del repo) | Constitución, comandos, skills y primera spec |
| 01-11-2026 | Se cargaron los precios de las prendas de prueba con `db/precios.sql` | Continuar con el catálogo |
| 03-11-2026 | Se completó T10 de la spec 002: revisión de marca, seguridad y accesibilidad; se corrigió el contraste de «Sin stock». Pasaron 112 tests y la revisión manual a 360 px y con teclado | Completar T11: verificación pendiente, configuración de producción y prueba real |

## Cómo usar este archivo con el agente

El agente de VS Code lee `.github/copilot-instructions.md`, que le indica leer `AGENTS.md`, `memory.md` y `docs/CONSTITUCION.md`.

```text
Al terminar una sesión, pedirle al agente:
"Actualizá memory.md con lo que hicimos hoy".
```

> Una tarea, una conversación: lo que haya que recordar va acá, no al chat.
