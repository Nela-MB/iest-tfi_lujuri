export const PERIODOS = ["hoy", "7dias", "mes", "todo"];

const DESFASE_ARGENTINA_MS = -3 * 60 * 60 * 1000;
const DIA_MS = 24 * 60 * 60 * 1000;
const MENSAJE_PERIODO_INVALIDO =
  "Elegí un período válido e intentá de nuevo.";

function obtenerFecha(fechaUtc) {
  const fecha =
    fechaUtc instanceof Date ? new Date(fechaUtc.getTime()) : new Date(fechaUtc);

  if (Number.isNaN(fecha.getTime())) {
    throw new TypeError("La fecha debe ser un instante UTC válido.");
  }

  return fecha;
}

function inicioDiaUtc(anio, mes, dia) {
  return Date.UTC(anio, mes - 1, dia) - DESFASE_ARGENTINA_MS;
}

function formatoDosDigitos(numero) {
  return String(numero).padStart(2, "0");
}

export function validarPeriodo(periodo) {
  if (!PERIODOS.includes(periodo)) {
    return { valido: false, mensaje: MENSAJE_PERIODO_INVALIDO };
  }

  return { valido: true, periodo };
}

export function rangoDelPeriodo(periodo, ahora) {
  if (!PERIODOS.includes(periodo)) {
    throw new RangeError(MENSAJE_PERIODO_INVALIDO);
  }

  if (periodo === "todo") {
    return { desde: null, hasta: null };
  }

  const fechaArgentina = obtenerFecha(ahora);
  fechaArgentina.setTime(fechaArgentina.getTime() + DESFASE_ARGENTINA_MS);

  const anio = fechaArgentina.getUTCFullYear();
  const mes = fechaArgentina.getUTCMonth() + 1;
  const dia = fechaArgentina.getUTCDate();
  let desde;
  let hasta;

  if (periodo === "mes") {
    desde = inicioDiaUtc(anio, mes, 1);
    hasta = inicioDiaUtc(anio, mes + 1, 1);
  } else {
    const primerDia =
      periodo === "7dias"
        ? new Date(Date.UTC(anio, mes - 1, dia) - 6 * DIA_MS)
        : fechaArgentina;

    desde = inicioDiaUtc(
      primerDia.getUTCFullYear(),
      primerDia.getUTCMonth() + 1,
      primerDia.getUTCDate(),
    );
    hasta = inicioDiaUtc(anio, mes, dia + 1);
  }

  return {
    desde: new Date(desde).toISOString(),
    hasta: new Date(hasta).toISOString(),
  };
}

export function fechaArgentina(fechaUtc) {
  const fecha = obtenerFecha(fechaUtc);
  fecha.setTime(fecha.getTime() + DESFASE_ARGENTINA_MS);

  const anio = fecha.getUTCFullYear();
  const mes = formatoDosDigitos(fecha.getUTCMonth() + 1);
  const dia = formatoDosDigitos(fecha.getUTCDate());

  return {
    dia: `${anio}-${mes}-${dia}`,
    mes: `${anio}-${mes}`,
  };
}
