import { NextResponse } from "next/server";

const NOMBRE_COOKIE = "lujuri-sesion";

export async function POST() {
  const response = NextResponse.json({ mensaje: "Sesion cerrada" });

  response.cookies.set(NOMBRE_COOKIE, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}
