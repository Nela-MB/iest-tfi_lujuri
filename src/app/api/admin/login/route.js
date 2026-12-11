import { NextResponse } from "next/server";
import { compararClave, crearToken } from "../../../../lib/sesion.js";

const NOMBRE_COOKIE = "lujuri-sesion";
const DURACION_SESION_MS = 8 * 60 * 60 * 1000;
const DURACION_COOKIE_SEGUNDOS = 8 * 60 * 60;

function esperar(milisegundos) {
  return new Promise((resolver) => setTimeout(resolver, milisegundos));
}

export async function POST(request) {
  let cuerpo;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json(
      {
        error:
          "No pudimos procesar el acceso. Revisá los datos e intentá de nuevo.",
      },
      { status: 400 }
    );
  }

  const claveEsperada = process.env.ADMIN_CLAVE;
  const secreto = process.env.ADMIN_SECRETO;

  if (!claveEsperada || !secreto) {
    return NextResponse.json(
      { error: "El acceso no está disponible por ahora" },
      { status: 500 }
    );
  }

  const claveIngresada =
    cuerpo !== null && typeof cuerpo === "object" ? cuerpo.clave : undefined;

  if (
    typeof claveIngresada !== "string" ||
    claveIngresada.length === 0 ||
    claveIngresada.length > 200
  ) {
    await esperar(1000);
    return NextResponse.json(
      { error: "La clave no es correcta" },
      { status: 401 }
    );
  }

  if (!compararClave(claveIngresada, claveEsperada)) {
    await esperar(1000);
    return NextResponse.json(
      { error: "La clave no es correcta" },
      { status: 401 }
    );
  }

  const token = crearToken(secreto, Date.now(), DURACION_SESION_MS);
  const response = NextResponse.json({ mensaje: "Acceso permitido" });

  response.cookies.set(NOMBRE_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DURACION_COOKIE_SEGUNDOS,
  });

  return response;
}
