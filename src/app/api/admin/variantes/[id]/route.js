import { NextResponse } from "next/server";
import {
  actualizarVariante,
  quitarVariante,
} from "../../../../../lib/admin.js";
import { exigirSesion } from "../../../../../lib/adminsesion.js";
import { validarVarianteAdmin } from "../../../../../lib/validaciones.js";

const MENSAJE_ERROR_SESION =
  "Necesitás iniciar sesión para continuar.";
const MENSAJE_ERROR_GUARDADO =
  "No pudimos guardar la variante, probá de nuevo.";

function convertirId(valor) {
  if (typeof valor !== "string" || !/^\d+$/.test(valor)) {
    return null;
  }

  const id = Number(valor);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function PATCH(request, contexto) {
  try {
    if (!(await exigirSesion())) {
      return NextResponse.json(
        { error: MENSAJE_ERROR_SESION },
        { status: 401 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: MENSAJE_ERROR_SESION },
      { status: 401 }
    );
  }

  const parametros = await contexto.params;
  const id = convertirId(parametros?.id);
  if (id === null) {
    return NextResponse.json(
      { error: "La variante indicada no es válida." },
      { status: 400 }
    );
  }

  let cuerpo;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer los datos de la variante. Revisalos e intentá de nuevo." },
      { status: 400 }
    );
  }

  const validacion = validarVarianteAdmin(cuerpo);
  if (!validacion.valido) {
    return NextResponse.json(
      {
        error: "Revisá los datos de la variante e intentá de nuevo.",
        errores: validacion.errores,
      },
      { status: 400 }
    );
  }

  try {
    const resultado = await actualizarVariante(id, validacion.datos);
    if (!resultado?.actualizada) {
      if (resultado?.encontrada === false) {
        return NextResponse.json(
          { error: "No encontramos esa variante." },
          { status: 404 }
        );
      }
      if (resultado?.duplicada) {
        return NextResponse.json(
          { error: resultado.mensaje },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: MENSAJE_ERROR_GUARDADO },
        { status: 500 }
      );
    }

    return NextResponse.json({ variante: resultado.variante });
  } catch {
    return NextResponse.json(
      { error: MENSAJE_ERROR_GUARDADO },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, contexto) {
  try {
    if (!(await exigirSesion())) {
      return NextResponse.json(
        { error: MENSAJE_ERROR_SESION },
        { status: 401 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: MENSAJE_ERROR_SESION },
      { status: 401 }
    );
  }

  const parametros = await contexto.params;
  const id = convertirId(parametros?.id);
  if (id === null) {
    return NextResponse.json(
      { error: "La variante indicada no es válida." },
      { status: 400 }
    );
  }

  try {
    const resultado = await quitarVariante(id);
    if (resultado === null) {
      return NextResponse.json(
        { error: "No encontramos esa variante." },
        { status: 404 }
      );
    }

    if (resultado.borrada) {
      return NextResponse.json({
        mensaje: "La variante se quitó correctamente.",
      });
    }

    return NextResponse.json({
      mensaje: "La variante ya estaba en un pedido y quedó con stock 0.",
      conservada: true,
    });
  } catch {
    return NextResponse.json(
      { error: MENSAJE_ERROR_GUARDADO },
      { status: 500 }
    );
  }
}
