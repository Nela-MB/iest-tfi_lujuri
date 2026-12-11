"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { validarVarianteAdmin } from "../lib/validaciones.js";
import estilos from "./EditorVariantes.module.css";

function prepararVariante(variante) {
  return {
    ...variante,
    stock: String(variante.stock),
    errores: {},
    error: "",
  };
}

function mensajeDeError(datos, mensajeAlternativo) {
  return typeof datos?.error === "string" && datos.error
    ? datos.error
    : mensajeAlternativo;
}

export default function EditorVariantes({ productoId, variantes: iniciales }) {
  const router = useRouter();
  const [variantes, setVariantes] = useState(iniciales.map(prepararVariante));
  const [nueva, setNueva] = useState({ talle: "", color: "", stock: "0" });
  const [erroresNueva, setErroresNueva] = useState({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [exito, setExito] = useState("");
  const [confirmacionId, setConfirmacionId] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const confirmacionRef = useRef(null);

  useEffect(() => {
    confirmacionRef.current?.focus();
  }, [confirmacionId]);

  function cambiarNueva(evento) {
    const { name, value } = evento.target;
    setNueva((actual) => ({ ...actual, [name]: value }));
    setErroresNueva((actual) => {
      const nuevos = { ...actual };
      delete nuevos[name];
      return nuevos;
    });
    setErrorGeneral("");
    setExito("");
  }

  function cambiarVariante(id, evento) {
    const { name, value } = evento.target;
    setVariantes((actuales) =>
      actuales.map((variante) => {
        if (variante.id !== id) {
          return variante;
        }

        const errores = { ...variante.errores };
        delete errores[name];
        return { ...variante, [name]: value, errores, error: "" };
      })
    );
    setErrorGeneral("");
    setExito("");
  }

  async function leerRespuesta(respuesta) {
    try {
      return await respuesta.json();
    } catch {
      throw new Error("No pudimos leer la respuesta. Probá de nuevo.");
    }
  }

  async function agregar(evento) {
    evento.preventDefault();
    setErrorGeneral("");
    setExito("");

    const validacion = validarVarianteAdmin(nueva);
    if (!validacion.valido) {
      setErroresNueva(validacion.errores);
      return;
    }

    setEnviando(true);
    try {
      const respuesta = await fetch("/api/admin/variantes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productoId, ...validacion.datos }),
      });

      if (respuesta.status === 401) {
        router.push("/admin/login");
        return;
      }

      const datos = await leerRespuesta(respuesta);
      if (!respuesta.ok) {
        setErroresNueva(
          datos?.errores !== null &&
            typeof datos?.errores === "object" &&
            !Array.isArray(datos.errores)
            ? datos.errores
            : {}
        );
        setErrorGeneral(
          mensajeDeError(datos, "No pudimos agregar la variante, probá de nuevo.")
        );
        return;
      }

      if (!datos.variante) {
        setErrorGeneral("La variante se guardó, pero no pudimos actualizar la lista.");
        return;
      }

      setVariantes((actuales) => [...actuales, prepararVariante(datos.variante)]);
      setNueva({ talle: "", color: "", stock: "0" });
      setErroresNueva({});
      setExito("Agregaste el talle, color y stock.");
      router.refresh();
    } catch {
      setErrorGeneral("No pudimos agregar la variante, probá de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  async function guardar(evento, variante) {
    evento.preventDefault();
    setErrorGeneral("");
    setExito("");

    const validacion = validarVarianteAdmin(variante);
    if (!validacion.valido) {
      setVariantes((actuales) =>
        actuales.map((actual) =>
          actual.id === variante.id
            ? { ...actual, errores: validacion.errores, error: "" }
            : actual
        )
      );
      return;
    }

    setEnviando(true);
    try {
      const respuesta = await fetch(`/api/admin/variantes/${variante.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validacion.datos),
      });

      if (respuesta.status === 401) {
        router.push("/admin/login");
        return;
      }

      const datos = await leerRespuesta(respuesta);
      if (!respuesta.ok) {
        const mensaje = mensajeDeError(
          datos,
          "No pudimos guardar la variante, probá de nuevo."
        );
        setVariantes((actuales) =>
          actuales.map((actual) =>
            actual.id === variante.id
              ? {
                  ...actual,
                  errores:
                    datos?.errores !== null &&
                      typeof datos?.errores === "object" &&
                    !Array.isArray(datos.errores)
                      ? datos.errores
                      : {},
                  error: mensaje,
                }
              : actual
          )
        );
        return;
      }

      if (!datos.variante) {
        setErrorGeneral("La variante se guardó, pero no pudimos actualizar la lista.");
        return;
      }

      setVariantes((actuales) =>
        actuales.map((actual) =>
          actual.id === variante.id ? prepararVariante(datos.variante) : actual
        )
      );
      setExito("Guardaste los cambios de la variante.");
      router.refresh();
    } catch {
      setErrorGeneral("No pudimos guardar la variante, probá de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  async function quitar(variante) {
    setErrorGeneral("");
    setExito("");
    setEnviando(true);

    try {
      const respuesta = await fetch(`/api/admin/variantes/${variante.id}`, {
        method: "DELETE",
      });

      if (respuesta.status === 401) {
        router.push("/admin/login");
        return;
      }

      const datos = await leerRespuesta(respuesta);
      if (!respuesta.ok) {
        setErrorGeneral(
          mensajeDeError(datos, "No pudimos quitar la variante, probá de nuevo.")
        );
        return;
      }

      if (datos.conservada) {
        setVariantes((actuales) =>
          actuales.map((actual) =>
            actual.id === variante.id
              ? { ...actual, stock: "0", errores: {}, error: "" }
              : actual
          )
        );
        setExito("La variante ya estaba en un pedido y quedó con stock 0.");
      } else {
        setVariantes((actuales) =>
          actuales.filter((actual) => actual.id !== variante.id)
        );
        setExito("Quitaste el talle y el color.");
      }

      setConfirmacionId(null);
      router.refresh();
    } catch {
      setErrorGeneral("No pudimos quitar la variante, probá de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className={estilos.editor} aria-labelledby="titulo-variantes">
      <h2 id="titulo-variantes">Talles, colores y stock</h2>

      {errorGeneral ? (
        <p className={estilos.errorGeneral} role="alert">
          {errorGeneral}
        </p>
      ) : null}
      {exito ? (
        <p className={estilos.exito} role="status">
          {exito}
        </p>
      ) : null}

      {variantes.length === 0 ? (
        <p className={estilos.sinVariantes}>
          Esta prenda todavía no tiene talles ni colores: mientras tanto figura
          sin stock en el catálogo.
        </p>
      ) : (
        <ul className={estilos.lista}>
          {variantes.map((variante) => {
            const prefijo = `variante-${variante.id}`;
            return (
              <li className={estilos.fila} key={variante.id}>
                <form
                  className={estilos.formularioFila}
                  onSubmit={(evento) => guardar(evento, variante)}
                  aria-busy={enviando}
                >
                  <div className={estilos.campo}>
                    <label htmlFor={`${prefijo}-talle`}>Talle</label>
                    <input
                      aria-describedby={
                        variante.errores.talle
                          ? `${prefijo}-error-talle`
                          : undefined
                      }
                      aria-invalid={Boolean(variante.errores.talle)}
                      id={`${prefijo}-talle`}
                      maxLength={10}
                      name="talle"
                      onChange={(evento) => cambiarVariante(variante.id, evento)}
                      required
                      value={variante.talle}
                    />
                    {variante.errores.talle ? (
                      <p id={`${prefijo}-error-talle`} role="alert">
                        {variante.errores.talle}
                      </p>
                    ) : null}
                  </div>
                  <div className={estilos.campo}>
                    <label htmlFor={`${prefijo}-color`}>Color</label>
                    <input
                      aria-describedby={
                        variante.errores.color
                          ? `${prefijo}-error-color`
                          : undefined
                      }
                      aria-invalid={Boolean(variante.errores.color)}
                      id={`${prefijo}-color`}
                      maxLength={30}
                      name="color"
                      onChange={(evento) => cambiarVariante(variante.id, evento)}
                      required
                      value={variante.color}
                    />
                    {variante.errores.color ? (
                      <p id={`${prefijo}-error-color`} role="alert">
                        {variante.errores.color}
                      </p>
                    ) : null}
                  </div>
                  <div className={estilos.campo}>
                    <label htmlFor={`${prefijo}-stock`}>Stock</label>
                    <input
                      aria-describedby={
                        variante.errores.stock
                          ? `${prefijo}-error-stock`
                          : undefined
                      }
                      aria-invalid={Boolean(variante.errores.stock)}
                      id={`${prefijo}-stock`}
                      inputMode="numeric"
                      max="9999"
                      min="0"
                      name="stock"
                      onChange={(evento) => cambiarVariante(variante.id, evento)}
                      required
                      step="1"
                      type="number"
                      value={variante.stock}
                    />
                    {variante.errores.stock ? (
                      <p id={`${prefijo}-error-stock`} role="alert">
                        {variante.errores.stock}
                      </p>
                    ) : null}
                    {variante.stock !== "" && Number(variante.stock) === 0 ? (
                      <strong className={estilos.sinStock}>Sin stock</strong>
                    ) : null}
                  </div>
                  <div className={estilos.acciones}>
                    <button
                      className={estilos.boton}
                      disabled={enviando}
                      type="submit"
                    >
                      Guardar
                    </button>
                    <button
                      className={estilos.botonSecundario}
                      disabled={enviando}
                      onClick={() => {
                        setErrorGeneral("");
                        setExito("");
                        setConfirmacionId(variante.id);
                      }}
                      type="button"
                    >
                      Quitar
                    </button>
                  </div>
                </form>

                {variante.error ? (
                  <p className={estilos.errorFila} role="alert">
                    {variante.error}
                  </p>
                ) : null}

                {confirmacionId === variante.id ? (
                  <div
                    aria-labelledby={`${prefijo}-confirmar`}
                    className={estilos.confirmacion}
                    ref={confirmacionRef}
                    role="group"
                    tabIndex={-1}
                  >
                    <p id={`${prefijo}-confirmar`}>
                      ¿Quitar este talle y color?
                    </p>
                    <div className={estilos.acciones}>
                      <button
                        className={estilos.boton}
                        disabled={enviando}
                        onClick={() => quitar(variante)}
                        type="button"
                      >
                        Sí, quitar
                      </button>
                      <button
                        className={estilos.botonSecundario}
                        disabled={enviando}
                        onClick={() => setConfirmacionId(null)}
                        type="button"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <form className={estilos.formularioNueva} onSubmit={agregar} aria-busy={enviando}>
        <h3>Agregar talle, color y stock</h3>
        <div className={estilos.campo}>
          <label htmlFor="nuevo-talle">Talle</label>
          <input
            aria-describedby={erroresNueva.talle ? "nuevo-error-talle" : undefined}
            aria-invalid={Boolean(erroresNueva.talle)}
            id="nuevo-talle"
            maxLength={10}
            name="talle"
            onChange={cambiarNueva}
            required
            value={nueva.talle}
          />
          {erroresNueva.talle ? (
            <p id="nuevo-error-talle" role="alert">
              {erroresNueva.talle}
            </p>
          ) : null}
        </div>
        <div className={estilos.campo}>
          <label htmlFor="nuevo-color">Color</label>
          <input
            aria-describedby={erroresNueva.color ? "nuevo-error-color" : undefined}
            aria-invalid={Boolean(erroresNueva.color)}
            id="nuevo-color"
            maxLength={30}
            name="color"
            onChange={cambiarNueva}
            required
            value={nueva.color}
          />
          {erroresNueva.color ? (
            <p id="nuevo-error-color" role="alert">
              {erroresNueva.color}
            </p>
          ) : null}
        </div>
        <div className={estilos.campo}>
          <label htmlFor="nuevo-stock">Stock</label>
          <input
            aria-describedby={erroresNueva.stock ? "nuevo-error-stock" : undefined}
            aria-invalid={Boolean(erroresNueva.stock)}
            id="nuevo-stock"
            inputMode="numeric"
            max="9999"
            min="0"
            name="stock"
            onChange={cambiarNueva}
            required
            step="1"
            type="number"
            value={nueva.stock}
          />
          {erroresNueva.stock ? (
            <p id="nuevo-error-stock" role="alert">
              {erroresNueva.stock}
            </p>
          ) : null}
        </div>
        <button className={estilos.boton} disabled={enviando} type="submit">
          {enviando ? "Agregando..." : "Agregar variante"}
        </button>
      </form>
    </section>
  );
}
