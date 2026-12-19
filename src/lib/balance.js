import { estadoCuentaParaBalance } from "./estadospedido.js";
import { fechaArgentina } from "./periodos.js";
import { formatearPrecio } from "./formato.js";

function convertirAPesosCentavos(valor) {
  if (
    (typeof valor !== "number" && typeof valor !== "string") ||
    (typeof valor === "number" && (!Number.isFinite(valor) || valor < 0))
  ) {
    return null;
  }

  const texto = String(valor).trim();
  const coincidencia = texto.match(/^(\d+)(?:[.,](\d+))?$/);

  if (!coincidencia) {
    return null;
  }

  const parteEntera = BigInt(coincidencia[1]);
  const parteDecimal = coincidencia[2] || "";
  let centavos =
    parteEntera * 100n + BigInt((parteDecimal + "00").slice(0, 2));

  if (parteDecimal.length > 2 && parteDecimal[2] >= "5") {
    centavos += 1n;
  }

  if (centavos > BigInt(Number.MAX_SAFE_INTEGER)) {
    return null;
  }

  return Number(centavos);
}

function obtenerFilasValidas(filas) {
  return filas.flatMap((fila) => {
    if (
      !fila ||
      typeof fila !== "object" ||
      !estadoCuentaParaBalance(fila.estado) ||
      !Number.isSafeInteger(fila.cantidad) ||
      fila.cantidad <= 0
    ) {
      return [];
    }

    const precioCentavos = convertirAPesosCentavos(fila.precio_unitario);

    if (precioCentavos === null) {
      return [];
    }

    const importeCentavos = precioCentavos * fila.cantidad;

    if (!Number.isSafeInteger(importeCentavos)) {
      return [];
    }

    return [{ ...fila, importeCentavos }];
  });
}

function sumarImporte(acumulado, importeCentavos) {
  const total = acumulado + importeCentavos;

  if (!Number.isSafeInteger(total)) {
    throw new RangeError("El importe acumulado supera el limite seguro.");
  }

  return total;
}

export function totalVendido(filas) {
  return obtenerFilasValidas(filas).reduce(
    (total, fila) => sumarImporte(total, fila.importeCentavos),
    0,
  );
}

export function cantidadPedidos(filas) {
  const pedidos = new Set(
    obtenerFilasValidas(filas).map((fila) => fila.pedido_id),
  );

  return pedidos.size;
}

export function topPrendas(filas, limite) {
  const prendas = new Map();

  for (const fila of obtenerFilasValidas(filas)) {
    const prenda = prendas.get(fila.producto_id) || {
      producto_id: fila.producto_id,
      nombre: fila.nombre,
      unidades: 0,
      importeCentavos: 0,
    };

    prenda.unidades += fila.cantidad;

    if (!Number.isSafeInteger(prenda.unidades)) {
      throw new RangeError("La cantidad de unidades supera el limite seguro.");
    }

    prenda.importeCentavos = sumarImporte(
      prenda.importeCentavos,
      fila.importeCentavos,
    );
    prendas.set(fila.producto_id, prenda);
  }

  const cantidadMaxima = Math.min(5, Math.max(0, Math.floor(limite)));

  return [...prendas.values()]
    .sort(
      (a, b) =>
        b.unidades - a.unidades ||
        b.importeCentavos - a.importeCentavos ||
        a.nombre.localeCompare(b.nombre, "es-AR"),
    )
    .slice(0, cantidadMaxima);
}

function ventasAgrupadas(filas, campoFecha) {
  const ventas = new Map();

  for (const fila of obtenerFilasValidas(filas)) {
    const fecha = fechaArgentina(fila.creado_en)[campoFecha];
    const importeCentavos = sumarImporte(
      ventas.get(fecha) || 0,
      fila.importeCentavos,
    );

    ventas.set(fecha, importeCentavos);
  }

  return [...ventas.entries()]
    .sort(([fechaA], [fechaB]) => fechaA.localeCompare(fechaB))
    .map(([fecha, importeCentavos]) => ({
      [campoFecha]: fecha,
      importeCentavos,
    }));
}

export function ventasPorDia(filas) {
  return ventasAgrupadas(filas, "dia");
}

export function ventasPorMes(filas) {
  return ventasAgrupadas(filas, "mes");
}

export function formatearImporte(centavos) {
  return formatearPrecio(centavos / 100);
}
