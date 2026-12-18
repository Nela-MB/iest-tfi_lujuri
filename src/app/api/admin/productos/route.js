import { NextResponse } from "next/server";
import {
  crearProducto,
  listarCodigos,
} from "../../../../lib/admin.js";
import { exigirSesion } from "../../../../lib/adminsesion.js";
import { generarCodigoProducto } from "../../../../lib/codigos.js";
import { borrarFoto, subirFoto } from "../../../../lib/fotos.js";
import { validarFoto, validarProductoAdmin } from "../../../../lib/validaciones.js";

const MENSAJE_ERROR_SESION =
  "Necesitás iniciar sesión para continuar.";
const MENSAJE_ERROR_DATOS =
  "Revisá los datos de la prenda e intentá de nuevo.";
const MENSAJE_ERROR_GUARDADO =
  "No pudimos guardar la prenda, probá de nuevo";
const MENSAJE_ERROR_FOTO =
  "No pudimos subir la foto, probá de nuevo";

function esArchivo(valor) {
  return (
    valor !== null &&
    typeof valor === "object" &&
    typeof valor.arrayBuffer === "function" &&
    typeof valor.type === "string" &&
    typeof valor.size === "number"
  );
}

function obtenerArchivo(formulario) {
  const valor = formulario.get("foto");

  if (
    esArchivo(valor) &&
    valor.size === 0 &&
    valor.type === "" &&
    valor.name === ""
  ) {
    return null;
  }

  return valor;
}

function leerBooleano(formulario, campo, valorPorDefecto) {
  const valor = formulario.get(campo);

  if (valor === null) {
    return { valido: true, valor: valorPorDefecto };
  }
  if (valor === "true" || valor === "on") {
    return { valido: true, valor: true };
  }
  if (valor === "false" || valor === "off") {
    return { valido: true, valor: false };
  }

  return { valido: false };
}

async function limpiarFotoNueva(direccion) {
  if (!direccion) {
    return;
  }

  try {
    await borrarFoto(direccion);
  } catch {
    console.error("No pudimos limpiar la foto nueva después de un error de guardado.");
  }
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

  let formulario;
  try {
    formulario = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer los datos de la prenda. Revisalos e intentá de nuevo." },
      { status: 400 }
    );
  }

  const validacion = validarProductoAdmin({
    nombre: formulario.get("nombre"),
    descripcion: formulario.get("descripcion"),
    categoria: formulario.get("categoria"),
    precio: formulario.get("precio"),
  });
  if (!validacion.valido) {
    return NextResponse.json(
      {
        error: MENSAJE_ERROR_DATOS,
        errores: validacion.errores,
      },
      { status: 400 }
    );
  }

  const imagenIa = leerBooleano(formulario, "imagenIa", false);
  const destacado = leerBooleano(formulario, "destacado", false);
  const activo = leerBooleano(formulario, "activo", false);
  if (!imagenIa.valido || !destacado.valido || !activo.valido) {
    return NextResponse.json(
      { error: MENSAJE_ERROR_DATOS },
      { status: 400 }
    );
  }

  const archivo = obtenerArchivo(formulario);
  if (archivo === null) {
    return NextResponse.json(
      {
        error: "Revisá los datos de la prenda e intentá de nuevo.",
        errores: {
          foto: "Elegí una foto para la prenda.",
        },
      },
      { status: 400 }
    );
  }

  if (archivo !== null && !esArchivo(archivo)) {
    return NextResponse.json(
      { error: "Elegí una foto JPG, PNG o WEBP de hasta 4 MB." },
      { status: 400 }
    );
  }

  let imagen = null;
  if (archivo !== null) {
    const validacionFoto = validarFoto({
      tipo: archivo.type,
      tamano: archivo.size,
    });
    if (!validacionFoto.valido) {
      return NextResponse.json(
        {
          error: "Revisá la foto: tiene que ser JPG, PNG o WEBP de hasta 4 MB.",
          errores: validacionFoto.errores,
        },
        { status: 400 }
      );
    }

    try {
      imagen = await subirFoto(archivo, validacionFoto.datos.tipo);
    } catch {
      return NextResponse.json(
        { error: MENSAJE_ERROR_FOTO },
        { status: 500 }
      );
    }
  }

  try {
    const codigos = await listarCodigos();
    const codigo = generarCodigoProducto(
      validacion.datos.categoria,
      codigos
    );
    const producto = await crearProducto({
      ...validacion.datos,
      codigo,
      imagen,
      imagenIa: imagenIa.valor,
      destacado: destacado.valor,
      activo: activo.valor,
    });

    if (!producto) {
      await limpiarFotoNueva(imagen);
      return NextResponse.json(
        { error: MENSAJE_ERROR_GUARDADO },
        { status: 500 }
      );
    }

    return NextResponse.json(producto, { status: 201 });
  } catch {
    await limpiarFotoNueva(imagen);
    return NextResponse.json(
      { error: MENSAJE_ERROR_GUARDADO },
      { status: 500 }
    );
  }
}
