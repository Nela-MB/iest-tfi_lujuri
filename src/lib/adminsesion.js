import { cookies } from "next/headers";
import { verificarToken } from "./sesion.js";

const NOMBRE_COOKIE = "lujuri-sesion";

export async function leerSesion() {
  const secreto = process.env.ADMIN_SECRETO;
  if (typeof secreto !== "string" || secreto.length === 0) {
    return false;
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(NOMBRE_COOKIE)?.value;

  return verificarToken(token, secreto, Date.now());
}

export async function exigirSesion() {
  return leerSesion();
}
