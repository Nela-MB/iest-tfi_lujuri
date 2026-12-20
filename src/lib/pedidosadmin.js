// Consultas SQL del historial de pedidos del panel.
import { sql } from "./db.js";
import { validarEstado } from "./estadospedido.js";

const PEDIDOS_POR_PAGINA = 20;
const ESTADOS_BALANCE = ["confirmado", "entregado"];

function normalizarPagina(pagina) {
  const numero = Number(pagina);

  if (!Number.isSafeInteger(numero) || numero < 1) {
    return 1;
  }

  return numero;
}

function validarEstadoFiltro(estado) {
  if (estado === undefined || estado === null || estado === "") {
    return null;
  }

  const resultado = validarEstado(estado);

  if (!resultado.valido) {
    throw new RangeError(resultado.mensaje);
  }

  return resultado.estado;
}

function prepararPedido(fila) {
  return {
    id: Number(fila.id),
    total: Number(fila.total),
    estado: fila.estado,
    creadoEn: fila.creado_en,
  };
}

function prepararItem(fila) {
  const cantidad = Number(fila.cantidad);
  const precioUnitario = Number(fila.precio_unitario);

  return {
    id: Number(fila.id),
    productoId: Number(fila.producto_id),
    nombre: fila.nombre,
    talle: fila.talle,
    color: fila.color,
    cantidad,
    precioUnitario,
    subtotal: cantidad * precioUnitario,
  };
}

function prepararPedidoDetalle(fila) {
  return {
    ...prepararPedido(fila),
    items: (fila.items ?? []).map(prepararItem),
  };
}

function prepararFilaBalance(fila) {
  return {
    pedido_id: Number(fila.pedido_id),
    estado: fila.estado,
    creado_en: fila.creado_en,
    producto_id: Number(fila.producto_id),
    nombre: fila.nombre,
    cantidad: Number(fila.cantidad),
    precio_unitario: fila.precio_unitario,
  };
}

export async function listarPedidos({ estado, pagina } = {}) {
  const estadoValido = validarEstadoFiltro(estado);
  let filasTotal;

  if (estadoValido) {
    filasTotal = await sql`
      SELECT COUNT(*) AS total
      FROM pedidos
      WHERE estado = ${estadoValido}`;
  } else {
    filasTotal = await sql`
      SELECT COUNT(*) AS total
      FROM pedidos`;
  }

  const total = Number(filasTotal[0]?.total ?? 0);
  const totalPaginas = Math.ceil(total / PEDIDOS_POR_PAGINA);
  const paginaSolicitada = normalizarPagina(pagina);
  const paginaFinal =
    totalPaginas > 0 ? Math.min(paginaSolicitada, totalPaginas) : 1;
  const offset = (paginaFinal - 1) * PEDIDOS_POR_PAGINA;
  let filas;

  if (estadoValido) {
    filas = await sql`
      SELECT id, total, estado, creado_en
      FROM pedidos
      WHERE estado = ${estadoValido}
      ORDER BY creado_en DESC, id DESC
      LIMIT ${PEDIDOS_POR_PAGINA}
      OFFSET ${offset}`;
  } else {
    filas = await sql`
      SELECT id, total, estado, creado_en
      FROM pedidos
      ORDER BY creado_en DESC, id DESC
      LIMIT ${PEDIDOS_POR_PAGINA}
      OFFSET ${offset}`;
  }

  return {
    pedidos: filas.map(prepararPedido),
    total,
    pagina: paginaFinal,
    totalPaginas,
  };
}

export async function obtenerPedido(id) {
  const filas = await sql`
    SELECT p.id, p.total, p.estado, p.creado_en,
           COALESCE(
             json_agg(
               json_build_object(
                 'id', pi.id,
                 'producto_id', pi.producto_id,
                 'nombre', pr.nombre,
                 'talle', v.talle,
                 'color', v.color,
                 'cantidad', pi.cantidad,
                 'precio_unitario', pi.precio_unitario
               ) ORDER BY pi.id
             ) FILTER (WHERE pi.id IS NOT NULL),
             '[]'
           ) AS items
    FROM pedidos p
    LEFT JOIN pedido_items pi ON pi.pedido_id = p.id
    LEFT JOIN productos pr ON pr.id = pi.producto_id
    LEFT JOIN variantes v ON v.id = pi.variante_id
    WHERE p.id = ${id}
    GROUP BY p.id`;

  return filas.length > 0 ? prepararPedidoDetalle(filas[0]) : null;
}

export async function cambiarEstadoPedido(id, estado) {
  const resultado = validarEstado(estado);

  if (!resultado.valido) {
    throw new RangeError(resultado.mensaje);
  }

  const filas = await sql`
    UPDATE pedidos
    SET estado = ${resultado.estado}
    WHERE id = ${id}
    RETURNING id, total, estado, creado_en`;

  return filas.length > 0 ? prepararPedido(filas[0]) : null;
}

export async function itemsParaBalance({ desde, hasta } = {}) {
  const sinDesde = desde === undefined || desde === null;
  const sinHasta = hasta === undefined || hasta === null;
  let filas;

  if (sinDesde && sinHasta) {
    filas = await sql`
      SELECT p.id AS pedido_id, p.estado, p.creado_en,
             pi.producto_id, pr.nombre, pi.cantidad, pi.precio_unitario
      FROM pedido_items pi
      JOIN pedidos p ON p.id = pi.pedido_id
      LEFT JOIN productos pr ON pr.id = pi.producto_id
      WHERE p.estado = ANY(${ESTADOS_BALANCE})
      ORDER BY p.creado_en, p.id, pi.id`;
  } else if (sinDesde) {
    filas = await sql`
      SELECT p.id AS pedido_id, p.estado, p.creado_en,
             pi.producto_id, pr.nombre, pi.cantidad, pi.precio_unitario
      FROM pedido_items pi
      JOIN pedidos p ON p.id = pi.pedido_id
      LEFT JOIN productos pr ON pr.id = pi.producto_id
      WHERE p.estado = ANY(${ESTADOS_BALANCE})
        AND p.creado_en < ${hasta}
      ORDER BY p.creado_en, p.id, pi.id`;
  } else if (sinHasta) {
    filas = await sql`
      SELECT p.id AS pedido_id, p.estado, p.creado_en,
             pi.producto_id, pr.nombre, pi.cantidad, pi.precio_unitario
      FROM pedido_items pi
      JOIN pedidos p ON p.id = pi.pedido_id
      LEFT JOIN productos pr ON pr.id = pi.producto_id
      WHERE p.estado = ANY(${ESTADOS_BALANCE})
        AND p.creado_en >= ${desde}
      ORDER BY p.creado_en, p.id, pi.id`;
  } else {
    filas = await sql`
      SELECT p.id AS pedido_id, p.estado, p.creado_en,
             pi.producto_id, pr.nombre, pi.cantidad, pi.precio_unitario
      FROM pedido_items pi
      JOIN pedidos p ON p.id = pi.pedido_id
      LEFT JOIN productos pr ON pr.id = pi.producto_id
      WHERE p.estado = ANY(${ESTADOS_BALANCE})
        AND p.creado_en >= ${desde}
        AND p.creado_en < ${hasta}
      ORDER BY p.creado_en, p.id, pi.id`;
  }

  return filas.map(prepararFilaBalance);
}
