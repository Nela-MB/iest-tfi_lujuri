import { NextResponse } from "next/server";
import {
  actualizarProducto,
  cambiarEstadoProducto,
  eliminarProductoAdmin,
  obtenerProductoAdmin,
} from "../../../../../lib/admin.js";
import { exigirSesion } from "../../../../../lib/adminsesion.js";
import {
  borrarFoto,
  esDireccionDelAlmacen,
  subirFoto,
} from "../../../../../lib/fotos.js";
import {
  confirmacionEliminacionValida,
  validarFoto,
  validarProductoAdmin,
} from "../../../../../lib/validaciones.js";

const MENSAJE_ERROR_SESION =
  "Necesitás iniciar sesión para continuar.";
const MENSAJE_ERROR_DATOS =
  "Revisá los datos de la prenda e intentá de nuevo.";
const MENSAJE_ERROR_GUARDADO =
  "No pudimos guardar la prenda, probá de nuevo";
const MENSAJE_ERROR_FOTO =
  "No pudimos subir la foto, probá de nuevo";

function convertirId(valor) {
  if (typeof valor !== "string" || !/^\d+$/.test(valor)) {
    return null;
  }

  const id = Number(valor);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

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

function responderValidacion(validacion) {
  return NextResponse.json(
    {
      error: MENSAJE_ERROR_DATOS,
      errores: validacion.errores,
    },
    { status: 400 }
  );
}

export async function DELETE(request, contexto) {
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
      { error: "La prenda indicada no es válida." },
      { status: 400 }
    );
  }

  let cuerpo;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer la confirmación. Revisala e intentá de nuevo." },
      { status: 400 }
    );
  }

  if (
    cuerpo === null ||
    typeof cuerpo !== "object" ||
    !confirmacionEliminacionValida(cuerpo.confirmacion)
  ) {
    return NextResponse.json(
      { error: "Escribí ELIMINAR exactamente para confirmar." },
      { status: 400 }
    );
  }

  let resultado;
  try {
    resultado = await eliminarProductoAdmin(id);
  } catch {
    return NextResponse.json(
      { error: "No pudimos eliminar la prenda, probá de nuevo." },
      { status: 500 }
    );
  }

  if (!resultado) {
    return NextResponse.json(
      { error: "No encontramos esa prenda." },
      { status: 404 }
    );
  }

  if (resultado.tienePedidos) {
    return NextResponse.json(
      {
        error:
          "Esta prenda ya forma parte de un pedido, así que no podemos eliminarla. La dejamos oculta para cuidar el historial.",
      },
      { status: 409 }
    );
  }

  if (!resultado.eliminada) {
    return NextResponse.json(
      { error: "No encontramos esa prenda." },
      { status: 404 }
    );
  }

  if (esDireccionDelAlmacen(resultado.imagen)) {
    try {
      await borrarFoto(resultado.imagen);
    } catch {
      return NextResponse.json(
        {
          error:
            "La prenda se eliminó, pero no pudimos borrar su foto. Probá de nuevo más tarde.",
        },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({
    mensaje: "La prenda se eliminó correctamente.",
  });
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
      { error: "La prenda indicada no es válida." },
      { status: 400 }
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

  const camposDeEdicion = [
    "nombre",
    "descripcion",
    "categoria",
    "precio",
    "foto",
    "imagenIa",
    "destacado",
  ];
  const soloEstado =
    formulario.get("activo") !== null &&
    camposDeEdicion.every((campo) => formulario.get(campo) === null);

  if (soloEstado) {
    const activo = leerBooleano(formulario, "activo", undefined);
    if (!activo.valido) {
      return NextResponse.json(
        { error: "Elegí si querés activar o desactivar la prenda." },
        { status: 400 }
      );
    }

    try {
      const producto = await cambiarEstadoProducto(id, activo.valor);
      if (!producto) {
        return NextResponse.json(
          { error: "No encontramos esa prenda." },
          { status: 404 }
        );
      }
      return NextResponse.json(producto);
    } catch {
      return NextResponse.json(
        { error: MENSAJE_ERROR_GUARDADO },
        { status: 500 }
      );
    }
  }

  const validacion = validarProductoAdmin({
    nombre: formulario.get("nombre"),
    descripcion: formulario.get("descripcion"),
    categoria: formulario.get("categoria"),
    precio: formulario.get("precio"),
  });
  if (!validacion.valido) {
    return responderValidacion(validacion);
  }

  const imagenIa = leerBooleano(formulario, "imagenIa", undefined);
  const destacado = leerBooleano(formulario, "destacado", undefined);
  const activo = leerBooleano(formulario, "activo", undefined);
  if (!imagenIa.valido || !destacado.valido || !activo.valido) {
    return NextResponse.json(
      { error: MENSAJE_ERROR_DATOS },
      { status: 400 }
    );
  }

  const archivo = obtenerArchivo(formulario);
  if (archivo !== null && !esArchivo(archivo)) {
    return NextResponse.json(
      { error: "Elegí una foto JPG, PNG o WEBP de hasta 4 MB." },
      { status: 400 }
    );
  }

  let validacionFoto;
  if (archivo !== null) {
    validacionFoto = validarFoto({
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
  }

  let productoAnterior;
  try {
    productoAnterior = await obtenerProductoAdmin(id);
  } catch {
    return NextResponse.json(
      { error: MENSAJE_ERROR_GUARDADO },
      { status: 500 }
    );
  }
  if (!productoAnterior) {
    return NextResponse.json(
      { error: "No encontramos esa prenda." },
      { status: 404 }
    );
  }

  let imagen;
  if (archivo !== null) {
    try {
      imagen = await subirFoto(archivo, validacionFoto.datos.tipo);
    } catch {
      return NextResponse.json(
        { error: MENSAJE_ERROR_FOTO },
        { status: 500 }
      );
    }
  }

  let producto;
  try {
    producto = await actualizarProducto(id, {
      ...validacion.datos,
      imagen: archivo === null ? null : imagen,
      imagenIa: imagenIa.valor,
      destacado: destacado.valor,
      activo: activo.valor,
    });
  } catch {
    await limpiarFotoNueva(imagen);
    return NextResponse.json(
      { error: MENSAJE_ERROR_GUARDADO },
      { status: 500 }
    );
  }

  if (!producto) {
    await limpiarFotoNueva(imagen);
    return NextResponse.json(
      { error: "No encontramos esa prenda." },
      { status: 404 }
    );
  }

  if (archivo !== null && productoAnterior.imagen) {
    try {
      await borrarFoto(productoAnterior.imagen);
    } catch {
      return NextResponse.json(
        { error: MENSAJE_ERROR_GUARDADO },
        { status: 500 }
      );
    }
  }

  return NextResponse.json(producto);
}
