import { NextResponse } from "next/server";
import { crearVariante } from "../../../../lib/admin.js";
import { exigirSesion } from "../../../../lib/adminsesion.js";
import { validarVarianteAdmin } from "../../../../lib/validaciones.js";

const MENSAJE_ERROR_SESION =
  "Necesitás iniciar sesión para continuar.";
const MENSAJE_ERROR_GUARDADO =
  "No pudimos guardar la variante, probá de nuevo.";

function esIdPositivo(id) {
  return Number.isSafeInteger(id) && id > 0;
}

export async function POST(request) {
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

  let cuerpo;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer los datos de la variante. Revisalos e intentá de nuevo." },
      { status: 400 }
    );
  }

  if (
    cuerpo === null ||
    typeof cuerpo !== "object" ||
    Array.isArray(cuerpo) ||
    !esIdPositivo(cuerpo.productoId)
  ) {
    return NextResponse.json(
      { error: "Elegí una prenda válida para agregar la variante." },
      { status: 400 }
    );
  }

  const validacion = validarVarianteAdmin({
    talle: cuerpo.talle,
    color: cuerpo.color,
    stock: cuerpo.stock,
  });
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
    const resultado = await crearVariante(cuerpo.productoId, validacion.datos);
    if (!resultado?.creada) {
      if (resultado?.encontrada === false) {
        return NextResponse.json(
          { error: "No encontramos esa prenda." },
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

    return NextResponse.json(
      { variante: resultado.variante },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: MENSAJE_ERROR_GUARDADO },
      { status: 500 }
    );
  }
}
