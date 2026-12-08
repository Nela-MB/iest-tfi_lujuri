const MAX_TAMANO_FOTO = 4 * 1024 * 1024;
const TIPOS_FOTO_VALIDOS = ["image/jpeg", "image/png", "image/webp"];

export function revisarFotoEnNavegador(archivo) {
  if (
    archivo === null ||
    typeof archivo !== "object" ||
    Array.isArray(archivo)
  ) {
    return {
      valida: false,
      mensaje: "Elegí una foto JPG, PNG o WEBP.",
    };
  }

  if (!TIPOS_FOTO_VALIDOS.includes(archivo.type)) {
    return {
      valida: false,
      mensaje: "Elegí una foto JPG, PNG o WEBP.",
    };
  }

  if (archivo.size === 0) {
    return {
      valida: false,
      mensaje: "Elegí una foto que no esté vacía.",
    };
  }

  if (
    typeof archivo.size !== "number" ||
    !Number.isFinite(archivo.size) ||
    !Number.isInteger(archivo.size) ||
    archivo.size < 0 ||
    archivo.size > MAX_TAMANO_FOTO
  ) {
    return {
      valida: false,
      mensaje: "Revisá el peso de la foto: tiene que ser de hasta 4 MB.",
    };
  }

  return { valida: true };
}
