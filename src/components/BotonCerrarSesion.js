"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import estilos from "./BotonCerrarSesion.module.css";

export default function BotonCerrarSesion() {
  const router = useRouter();
  const [cerrando, setCerrando] = useState(false);
  const [error, setError] = useState("");

  async function cerrarSesion() {
    setCerrando(true);
    setError("");

    try {
      const respuesta = await fetch("/api/admin/logout", {
        method: "POST",
      });

      if (!respuesta.ok) {
        throw new Error("No pudimos cerrar la sesión.");
      }

      router.push("/admin/login");
      router.refresh();
    } catch {
      setError("No pudimos cerrar la sesión. Probá de nuevo.");
    } finally {
      setCerrando(false);
    }
  }

  return (
    <>
      <button
        className={estilos.boton}
        type="button"
        onClick={cerrarSesion}
        disabled={cerrando}
      >
        {cerrando ? "Cerrando..." : "Cerrar sesión"}
      </button>
      {error ? (
        <p className={estilos.error} role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}
