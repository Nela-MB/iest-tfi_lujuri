"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import estilos from "./BotonEstadoPrenda.module.css";

export default function BotonEstadoPrenda({ activo, id, nombre }) {
  const router = useRouter();
  const avisoRef = useRef(null);
  const botonRef = useRef(null);
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (confirmando) {
      avisoRef.current?.focus();
    }
  }, [confirmando]);

  function cancelar() {
    setConfirmando(false);
    botonRef.current?.focus();
  }

  async function cambiarEstado() {
    setEnviando(true);
    setError("");

    const formulario = new FormData();
    formulario.set("activo", String(!activo));

    try {
      const respuesta = await fetch(`/api/admin/productos/${id}`, {
        method: "PATCH",
        body: formulario,
      });

      if (respuesta.status === 401) {
        router.push("/admin/login");
        return;
      }

      const datos = await respuesta.json();
      if (!respuesta.ok) {
        setError(
          typeof datos.error === "string"
            ? datos.error
            : "No pudimos actualizar el estado de la prenda, probá de nuevo."
        );
        return;
      }

      setConfirmando(false);
      router.refresh();
    } catch {
      setError("No pudimos actualizar el estado de la prenda, probá de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  function solicitarCambio() {
    setError("");
    if (activo) {
      setConfirmando(true);
      return;
    }

    cambiarEstado();
  }

  return (
    <div className={estilos.contenedor}>
      <button
        className={estilos.boton}
        disabled={enviando}
        onClick={solicitarCambio}
        ref={botonRef}
        type="button"
      >
        {activo ? "Ocultar" : "Mostrar"}
      </button>

      {confirmando ? (
        <div
          aria-describedby={`detalle-confirmacion-${id}`}
          aria-labelledby={`titulo-confirmacion-${id}`}
          className={estilos.confirmacion}
          ref={avisoRef}
          role="alertdialog"
          tabIndex={-1}
        >
          <p id={`titulo-confirmacion-${id}`}>
            ¿Ocultar esta prenda del catálogo?
          </p>
          <p className={estilos.nombre} id={`detalle-confirmacion-${id}`}>
            {nombre}
          </p>
          <div className={estilos.acciones}>
            <button
              className={estilos.boton}
              disabled={enviando}
              onClick={cambiarEstado}
              type="button"
            >
              {enviando ? "Ocultando..." : "Sí, ocultar"}
            </button>
            <button
              className={estilos.cancelar}
              disabled={enviando}
              onClick={cancelar}
              type="button"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : null}

      {error ? (
        <p className={estilos.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
