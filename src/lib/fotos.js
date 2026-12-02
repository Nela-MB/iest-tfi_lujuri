import { randomBytes } from "node:crypto";
import { del, put } from "@vercel/blob";

const EXTENSIONES_FOTO = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const SUFIJO_DOMINIO_ALMACEN = ".public.blob.vercel-storage.com";

export function armarNombreFoto(tipo) {
  if (typeof tipo !== "string" || !Object.hasOwn(EXTENSIONES_FOTO, tipo)) {
    throw new Error("El tipo de foto no esta permitido.");
  }

  const extension = EXTENSIONES_FOTO[tipo];
  const fecha = new Date().toISOString().replace(/[:.]/g, "-");
  const aleatorio = randomBytes(16).toString("hex");

  return `prendas/${fecha}-${aleatorio}.${extension}`;
}

export function detectarTipoPorContenido(bytes) {
  if (!Array.isArray(bytes) && !(bytes instanceof Uint8Array)) {
    return null;
  }

  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function esDireccionDelAlmacen(direccion) {
  if (
    typeof direccion !== "string" ||
    direccion.includes("\\") ||
    direccion.trim() !== direccion
  ) {
    return false;
  }

  let url;
  try {
    url = new URL(direccion);
  } catch (error) {
    if (error instanceof TypeError) {
      return false;
    }

    throw error;
  }

  return (
    url.protocol === "https:" &&
    url.username === "" &&
    url.password === "" &&
    url.hostname.endsWith(SUFIJO_DOMINIO_ALMACEN) &&
    url.hostname.length > SUFIJO_DOMINIO_ALMACEN.length
  );
}

export async function subirFoto(archivo, tipo) {
  const token = obtenerTokenBlob();
  const nombre = armarNombreFoto(tipo);

  if (!archivo || typeof archivo.arrayBuffer !== "function") {
    throw new Error("El archivo de foto no es valido.");
  }

  const bytes = new Uint8Array(await archivo.arrayBuffer());

  if (bytes.length === 0 || bytes.length > 4 * 1024 * 1024) {
    throw new Error("La foto esta vacia o supera el tamano permitido.");
  }

  const tipoReal = detectarTipoPorContenido(bytes);

  if (tipoReal !== tipo) {
    throw new Error("El contenido de la foto no coincide con el tipo declarado.");
  }

  const resultado = await put(nombre, archivo, {
    access: "public",
    contentType: tipo,
    token,
  });

  if (typeof resultado.url !== "string" || !resultado.url.startsWith("https://")) {
    throw new Error("El almacenamiento no devolvio una direccion valida.");
  }

  return resultado.url;
}

export async function borrarFoto(direccion) {
  if (!esDireccionDelAlmacen(direccion)) {
    return;
  }

  await del(direccion, { token: obtenerTokenBlob() });
}

function obtenerTokenBlob() {
  const token = process.env.BLOB_READ_WRITE_TOKEN;

  if (typeof token !== "string" || token.trim() === "") {
    throw new Error("Falta configurar BLOB_READ_WRITE_TOKEN.");
  }

  return token;
}
