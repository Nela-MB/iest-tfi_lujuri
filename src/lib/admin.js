// Consultas SQL del panel; todos los valores se envian como parametros.
import { sql, transaccion } from "./db.js";

const MENSAJE_VARIANTE_DUPLICADA =
  "Ya existe una variante con ese talle y color.";

function prepararVariante(fila) {
  return {
    id: Number(fila.id),
    productoId: Number(fila.producto_id),
    talle: fila.talle,
    color: fila.color,
    stock: Number(fila.stock),
  };
}

function prepararProducto(fila) {
  return {
    id: Number(fila.id),
    codigo: fila.codigo,
    nombre: fila.nombre,
    descripcion: fila.descripcion,
    categoria: fila.categoria,
    precio: Number(fila.precio),
    imagen: fila.imagen,
    imagenIa: Boolean(fila.imagen_ia),
    destacado: Boolean(fila.destacado),
    activo: Boolean(fila.activo),
    stockTotal: Number(fila.stock_total ?? 0),
    variantes: (fila.variantes ?? []).map(prepararVariante),
  };
}

export async function listarProductosAdmin() {
  const filas = await sql`
    SELECT p.id, p.codigo, p.nombre, p.descripcion, p.categoria, p.precio,
           p.imagen, p.imagen_ia, p.destacado, p.activo,
           COALESCE(SUM(v.stock), 0) AS stock_total,
           COALESCE(
             json_agg(json_build_object(
               'id', v.id,
               'producto_id', v.producto_id,
               'talle', v.talle,
               'color', v.color,
               'stock', v.stock
             ) ORDER BY v.id) FILTER (WHERE v.id IS NOT NULL),
             '[]'
           ) AS variantes
    FROM productos p
    LEFT JOIN variantes v ON v.producto_id = p.id
    GROUP BY p.id
    ORDER BY p.id`;

  return filas.map(prepararProducto);
}

export async function obtenerProductoAdmin(id) {
  const filas = await sql`
    SELECT p.id, p.codigo, p.nombre, p.descripcion, p.categoria, p.precio,
           p.imagen, p.imagen_ia, p.destacado, p.activo,
           COALESCE(SUM(v.stock), 0) AS stock_total,
           COALESCE(
             json_agg(json_build_object(
               'id', v.id,
               'producto_id', v.producto_id,
               'talle', v.talle,
               'color', v.color,
               'stock', v.stock
             ) ORDER BY v.id) FILTER (WHERE v.id IS NOT NULL),
             '[]'
           ) AS variantes
    FROM productos p
    LEFT JOIN variantes v ON v.producto_id = p.id
    WHERE p.id = ${id}
    GROUP BY p.id`;

  return filas.length > 0 ? prepararProducto(filas[0]) : null;
}

export async function listarCodigos() {
  const filas = await sql`
    SELECT codigo
    FROM productos
    WHERE codigo IS NOT NULL
    ORDER BY codigo`;

  return filas.map((fila) => fila.codigo);
}

export async function crearProducto(datos) {
  const filas = await sql`
    INSERT INTO productos (
      codigo, nombre, descripcion, categoria, precio, imagen,
      imagen_ia, destacado, activo
    )
    VALUES (
      ${datos.codigo}, ${datos.nombre}, ${datos.descripcion}, ${datos.categoria},
      ${datos.precio}, ${datos.imagen}, ${datos.imagenIa},
      ${datos.destacado}, ${datos.activo}
    )
    RETURNING id, codigo, nombre, descripcion, categoria, precio, imagen,
              imagen_ia, destacado, activo`;

  return filas.length > 0 ? prepararProducto(filas[0]) : null;
}

export async function actualizarProducto(id, datos) {
  const filas = await sql`
    UPDATE productos
    SET nombre = ${datos.nombre},
        descripcion = ${datos.descripcion},
        categoria = ${datos.categoria},
        precio = ${datos.precio},
        imagen = COALESCE(${datos.imagen ?? null}, imagen),
        imagen_ia = COALESCE(${datos.imagenIa ?? null}, imagen_ia),
        destacado = COALESCE(${datos.destacado ?? null}, destacado),
        activo = COALESCE(${datos.activo ?? null}, activo)
    WHERE id = ${id}
    RETURNING id, codigo, nombre, descripcion, categoria, precio, imagen,
              imagen_ia, destacado, activo`;

  return filas.length > 0 ? prepararProducto(filas[0]) : null;
}

export async function cambiarEstadoProducto(id, activo) {
  const filas = await sql`
    UPDATE productos
    SET activo = ${activo}
    WHERE id = ${id}
    RETURNING id, codigo, nombre, descripcion, categoria, precio, imagen,
              imagen_ia, destacado, activo`;

  return filas.length > 0 ? prepararProducto(filas[0]) : null;
}

export async function eliminarProductoAdmin(id) {
  const [productosBloqueados, productosOcultos, , productosEliminados] =
    await transaccion((consulta) => [
      consulta`SELECT id FROM productos WHERE id = ${id} FOR UPDATE`,
      consulta`
        UPDATE productos
        SET activo = FALSE
        WHERE id = ${id}
          AND EXISTS (
            SELECT 1
            FROM pedido_items
            WHERE producto_id = ${id}
          )
        RETURNING id`,
      consulta`
        DELETE FROM variantes
        WHERE producto_id = ${id}
          AND NOT EXISTS (
            SELECT 1
            FROM pedido_items
            WHERE producto_id = ${id}
          )
        RETURNING id`,
      consulta`
        DELETE FROM productos
        WHERE id = ${id}
          AND NOT EXISTS (
            SELECT 1
            FROM pedido_items
            WHERE producto_id = ${id}
          )
        RETURNING imagen`,
    ]);

  if (productosBloqueados.length === 0) {
    return null;
  }
  if (productosEliminados.length > 0) {
    return { eliminada: true, imagen: productosEliminados[0].imagen };
  }
  if (productosOcultos.length > 0) {
    return { eliminada: false, tienePedidos: true };
  }

  return null;
}

export async function crearVariante(productoId, datos) {
  const filas = await sql`
    WITH variante_creada AS (
      INSERT INTO variantes (producto_id, talle, color, stock)
      SELECT p.id, ${datos.talle}, ${datos.color}, ${datos.stock}
      FROM productos p
      WHERE p.id = ${productoId}
        AND NOT EXISTS (
          SELECT 1
          FROM variantes v
          WHERE v.producto_id = p.id
            AND LOWER(BTRIM(v.talle)) = LOWER(BTRIM(${datos.talle}))
            AND LOWER(BTRIM(v.color)) = LOWER(BTRIM(${datos.color}))
        )
      RETURNING id, producto_id, talle, color, stock
    )
    SELECT id, producto_id, talle, color, stock
    FROM variante_creada`;

  if (filas.length > 0) {
    return { creada: true, variante: prepararVariante(filas[0]) };
  }

  const productos = await sql`
    SELECT id FROM productos WHERE id = ${productoId}`;
  if (productos.length === 0) {
    return { creada: false, encontrada: false };
  }

  return {
    creada: false,
    duplicada: true,
    mensaje: MENSAJE_VARIANTE_DUPLICADA,
  };
}

export async function actualizarVariante(id, datos) {
  const filas = await sql`
    UPDATE variantes AS actual
    SET talle = ${datos.talle},
        color = ${datos.color},
        stock = ${datos.stock}
    WHERE actual.id = ${id}
      AND NOT EXISTS (
        SELECT 1
        FROM variantes otra
        WHERE otra.producto_id = actual.producto_id
          AND otra.id <> actual.id
          AND LOWER(BTRIM(otra.talle)) = LOWER(BTRIM(${datos.talle}))
          AND LOWER(BTRIM(otra.color)) = LOWER(BTRIM(${datos.color}))
      )
    RETURNING actual.id, actual.producto_id, actual.talle, actual.color, actual.stock`;

  if (filas.length > 0) {
    return { actualizada: true, variante: prepararVariante(filas[0]) };
  }

  const existentes = await sql`
    SELECT id FROM variantes WHERE id = ${id}`;
  if (existentes.length === 0) {
    return { actualizada: false, encontrada: false };
  }

  return {
    actualizada: false,
    duplicada: true,
    mensaje: MENSAJE_VARIANTE_DUPLICADA,
  };
}

export async function quitarVariante(id) {
  const filas = await sql`
    WITH referencia AS MATERIALIZED (
      SELECT EXISTS (
        SELECT 1 FROM pedido_items WHERE variante_id = ${id}
      ) AS usada
    ),
    variante_conservada AS (
      UPDATE variantes
      SET stock = 0
      WHERE id = ${id}
        AND (SELECT usada FROM referencia)
      RETURNING id
    ),
    variante_borrada AS (
      DELETE FROM variantes
      WHERE id = ${id}
        AND NOT (SELECT usada FROM referencia)
      RETURNING id
    )
    SELECT FALSE AS borrada FROM variante_conservada
    UNION ALL
    SELECT TRUE AS borrada FROM variante_borrada`;

  return filas.length > 0 ? { borrada: filas[0].borrada } : null;
}
