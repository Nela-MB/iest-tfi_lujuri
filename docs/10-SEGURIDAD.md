# 10-SEGURIDAD: cómo protegemos datos y sistema

> Responde a la pregunta: **¿Cómo protegemos datos y sistema?**

## Datos sensibles

| Dato | Dónde vive | Regla |
|---|---|---|
| `DATABASE_URL` (contraseña de la base) | `.env.local` y variables de Vercel | Nunca se muestra, se sube a GitHub ni llega al navegador |
| Contactos de las consultas | Tabla `consultas` | Solo se usan para responder; no se muestran en el sitio |
| Pedidos | Tablas `pedidos` y `pedido_items` | Solo se leen desde el servidor |
| Número de WhatsApp del negocio | Variable `WHATSAPP_NUMERO` | Se carga por variable de entorno y no se escribe fijo en el código |

> No se piden ni se guardan contraseñas, tarjetas ni documentos de identidad.

## Variables de entorno

```bash
# .env.local  (NO se sube a GitHub)
DATABASE_URL=postgresql://usuario:clave@host/basededatos
WHATSAPP_NUMERO=+54XXXXXXXXXX
```

- `.env.local` está en `.gitignore`.
- Ninguna variable de datos sensibles lleva el prefijo `NEXT_PUBLIC_`.
- En producción se cargan desde el panel de Vercel.
- El repositorio es **público**: en los archivos solo van valores de ejemplo, nunca el número ni las claves reales.

## Panel de administración

- La clave única vive en `ADMIN_CLAVE`; nunca se envía al navegador ni se escribe en el código.
- `ADMIN_SECRETO` firma una cookie `httpOnly`, `secure` y `sameSite=strict`, válida 8 horas.
- Cada página del panel y cada ruta `/api/admin/` comprueba la sesión en el servidor.
- El historial de pedidos, el detalle y el balance son privados y llevan `noindex`.
- `/api/admin/pedidos/[id]` comprobará la sesión antes de cambiar un estado y responderá 401 si no es válida.
- Solo se aceptarán `nuevo`, `confirmado`, `entregado` y `cancelado` como estados de pedido; cualquier otro valor se rechaza en el servidor.
- El cambio de estado pedirá confirmación antes de guardarse y no permitirá borrar pedidos desde el panel.
- Neon confirmó 8 pedidos, todos con estado `nuevo`; se consideran pedidos de prueba y deben borrarse antes de usar el balance.
- `creado_en` se guarda en UTC (GMT). «Hoy» y «mes actual» se calculan convirtiendo de UTC a hora de Argentina (UTC-3, sin horario de verano).
- La consulta manual confirmó que 0 pedidos tienen el `total` distinto de la suma de sus `pedido_items`.
- El balance contará solo pedidos `confirmado` y `entregado`, con fechas calculadas en hora de Argentina.
- Los totales del balance se calcularán en centavos enteros y partirán de los ítems si apareciera una diferencia con el total guardado.
- Las fotos se validan en el servidor: solo JPG, PNG y WEBP, máximo 4 MB.
- Las páginas del panel llevan `noindex` y no tienen enlace desde el menú público.
- Los intentos repetidos de clave se limitan con una espera de 1 segundo por intento. En Vercel no se garantiza contar intentos entre ejecuciones, por lo que se recomienda una clave larga.

## SQL seguro

```js
// MAL: pega el texto del usuario en la consulta
const consulta = "SELECT * FROM productos WHERE categoria = '" + cat + "'";

// BIEN: el valor viaja como parámetro
const filas = await sql`SELECT * FROM productos WHERE categoria = ${cat}`;
```

## Validaciones en la API

| Dato | Validación |
|---|---|
| `categoria` | Solo `mujer`, `hombre` o `ninos` |
| `cantidad` | Número entero entre 1 y 20 |
| `variante_id` | Debe existir y tener stock |
| `nombre` (consulta) | Obligatorio, hasta 80 caracteres |
| `contacto` (consulta) | Obligatorio, hasta 120 caracteres |
| `mensaje` (consulta) | Obligatorio, hasta 1000 caracteres |

- Se valida **siempre en el servidor** (`src/app/api/`): el navegador se puede manipular.
- Los errores devuelven mensajes amables, sin detalles técnicos ni de la base.

## Total del pedido

- El navegador envía solo los **identificadores** y las **cantidades**.
- `src/app/api/pedidos/route.js` busca los precios en la base y calcula el total.
- Nunca se confía en un precio o total que venga del navegador.

## Qué nunca debe llegar al navegador

- [ ] `DATABASE_URL` ni ninguna credencial.
- [ ] Consultas SQL ni mensajes de error de la base.
- [ ] Datos de otros pedidos o de otras clientas.
- [ ] Variables sin `NEXT_PUBLIC_` (se quedan en el servidor).

## Reglas para el código

- Nunca usar `dangerouslySetInnerHTML` (React ya escapa el texto).
- La base solo se usa desde `src/lib/db.js`.
- Usar HTTPS (Vercel lo activa automáticamente).
- Si una clave se expone por error, **cambiarla de inmediato** en Neon y Vercel.
- Mantener las dependencias actualizadas con `npm audit`.

## Uso seguro de la IA

- Nunca pegar en un prompt claves, contraseñas, `DATABASE_URL` ni datos personales reales de clientas.
- Leer y entender todo el código antes de aceptarlo; no autorizar comandos sin mirarlos.
- Leer completas las skills externas antes de instalarlas.
- Antes de cada commit, revisar que no haya secretos en los archivos que se suben.
