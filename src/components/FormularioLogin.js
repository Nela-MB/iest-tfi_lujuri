"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import estilos from "./FormularioLogin.module.css";

export default function FormularioLogin() {
  const router = useRouter();
  const [clave, setClave] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  async function ingresar(evento) {
    evento.preventDefault();
    setEnviando(true);
    setError("");

    try {
      const respuesta = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ clave }),
      });
      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setError(
          typeof datos.error === "string"
            ? datos.error
            : "No pudimos procesar el acceso. Probá de nuevo."
        );
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("No pudimos procesar el acceso. Probá de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className={estilos.formulario} onSubmit={ingresar}>
      <label className={estilos.etiqueta} htmlFor="clave-admin">
        Clave
      </label>
      <input
        className={estilos.campo}
        id="clave-admin"
        name="clave"
        type="password"
        autoComplete="current-password"
        maxLength={200}
        required
        value={clave}
        onChange={(evento) => setClave(evento.target.value)}
      />
      <button className={estilos.boton} type="submit" disabled={enviando}>
        {enviando ? "Ingresando..." : "Ingresar"}
      </button>
      {error ? (
        <p className={estilos.error} role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
