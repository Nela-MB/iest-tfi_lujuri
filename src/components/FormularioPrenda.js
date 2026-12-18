"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { revisarFotoEnNavegador } from "../lib/formularioprenda.js";
import { rutaImagen } from "../lib/imagen.js";
import { confirmacionEliminacionValida } from "../lib/validaciones.js";
import estilos from "./FormularioPrenda.module.css";

const MENSAJE_ERROR_FOTO =
  "No pudimos subir la foto, probá de nuevo";

export default function FormularioPrenda({ prenda = null }) {
  const router = useRouter();
  const editando = prenda !== null;
  const [datos, setDatos] = useState({
    nombre: prenda?.nombre ?? "",
    descripcion: prenda?.descripcion ?? "",
    categoria: prenda?.categoria ?? "",
    precio:
      prenda?.precio === undefined
        ? ""
        : String(prenda.precio).replace(".", ","),
    imagenIa: prenda?.imagenIa ?? false,
    destacado: prenda?.destacado ?? false,
    activo: prenda?.activo ?? true,
  });
  const [archivo, setArchivo] = useState(null);
  const [vistaPrevia, setVistaPrevia] = useState("");
  const [errores, setErrores] = useState({});
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [mostrarConfirmacionEliminar, setMostrarConfirmacionEliminar] =
    useState(false);
  const [textoConfirmacionEliminar, setTextoConfirmacionEliminar] =
    useState("");
  const [errorEliminacion, setErrorEliminacion] = useState("");
  const [eliminando, setEliminando] = useState(false);
  const referenciaExito = useRef(null);

  useEffect(() => {
    if (exito) {
      referenciaExito.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [exito]);

  useEffect(() => {
    if (!archivo) {
      setVistaPrevia("");
      return undefined;
    }

    const direccion = URL.createObjectURL(archivo);
    setVistaPrevia(direccion);

    return () => URL.revokeObjectURL(direccion);
  }, [archivo]);

  function cambiarCampo(evento) {
    const { name, type, value, checked } = evento.target;
    setDatos((actuales) => ({
      ...actuales,
      [name]: type === "checkbox" ? checked : value,
    }));
    setErrores((actuales) => {
      const nuevos = { ...actuales };
      delete nuevos[name];
      return nuevos;
    });
    setError("");
    setExito("");
  }

  function cambiarFoto(evento) {
    const elegida = evento.target.files?.[0] ?? null;
    setArchivo(null);
    setError("");
    setExito("");
    setErrores((actuales) => {
      const nuevos = { ...actuales };
      delete nuevos.foto;
      return nuevos;
    });

    if (!elegida) {
      return;
    }

    const validacion = revisarFotoEnNavegador(elegida);
    if (!validacion.valida) {
      setErrores((actuales) => ({
        ...actuales,
        foto: validacion.mensaje,
      }));
      evento.target.value = "";
      return;
    }

    setArchivo(elegida);
  }

  async function guardar(evento) {
    evento.preventDefault();
    setError("");
    setExito("");
    setErrores({});

    if (!editando && !archivo) {
      const validacion = revisarFotoEnNavegador(null);
      setErrores({ foto: validacion.mensaje });
      return;
    }

    if (archivo) {
      const validacion = revisarFotoEnNavegador(archivo);
      if (!validacion.valida) {
        setErrores({ foto: validacion.mensaje });
        return;
      }
    }

    setEnviando(true);
    const formulario = new FormData();
    formulario.set("nombre", datos.nombre);
    formulario.set("descripcion", datos.descripcion);
    formulario.set("categoria", datos.categoria);
    formulario.set("precio", datos.precio);
    formulario.set("imagenIa", String(datos.imagenIa));
    formulario.set("destacado", String(datos.destacado));
    formulario.set("activo", String(datos.activo));
    if (archivo) {
      formulario.set("foto", archivo);
    }

    try {
      const respuesta = await fetch(
        editando
          ? `/api/admin/productos/${prenda.id}`
          : "/api/admin/productos",
        {
          method: editando ? "PATCH" : "POST",
          body: formulario,
        }
      );

      if (respuesta.status === 401) {
        router.push("/admin/login");
        return;
      }

      const respuestaDatos = await respuesta.json();
      if (!respuesta.ok) {
        const erroresServidor =
          respuestaDatos.errores !== null &&
          typeof respuestaDatos.errores === "object" &&
          !Array.isArray(respuestaDatos.errores)
            ? { ...respuestaDatos.errores }
            : {};
        if (!erroresServidor.foto) {
          erroresServidor.foto =
            erroresServidor.tipo ?? erroresServidor.tamano;
        }
        delete erroresServidor.tipo;
        delete erroresServidor.tamano;
        setErrores(erroresServidor);
        setError(
          respuestaDatos.error === MENSAJE_ERROR_FOTO
            ? MENSAJE_ERROR_FOTO
            : typeof respuestaDatos.error === "string"
            ? respuestaDatos.error
            : "No pudimos guardar la prenda, probá de nuevo."
        );
        return;
      }

      if (!editando) {
        const idCreado = Number(respuestaDatos?.id);
        if (!Number.isSafeInteger(idCreado) || idCreado <= 0) {
          setError("La prenda se guardó, pero no pudimos abrirla.");
          return;
        }
        router.push(`/admin/prenda/${idCreado}?creada=1`);
        return;
      }

      setExito("Cambios guardados");
      router.refresh();
    } catch {
      setError("No pudimos guardar la prenda, probá de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  async function eliminarPrenda() {
    setErrorEliminacion("");
    if (!confirmacionEliminacionValida(textoConfirmacionEliminar)) {
      setErrorEliminacion("Escribí ELIMINAR exactamente para confirmar.");
      return;
    }

    setEliminando(true);
    try {
      const respuesta = await fetch(`/api/admin/productos/${prenda.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmacion: textoConfirmacionEliminar,
        }),
      });

      if (respuesta.status === 401) {
        router.push("/admin/login");
        return;
      }

      const respuestaDatos = await respuesta.json();
      if (!respuesta.ok) {
        setErrorEliminacion(
          typeof respuestaDatos.error === "string"
            ? respuestaDatos.error
            : "No pudimos eliminar la prenda, probá de nuevo."
        );
        return;
      }

      router.push("/admin");
    } catch {
      setErrorEliminacion("No pudimos eliminar la prenda, probá de nuevo.");
    } finally {
      setEliminando(false);
    }
  }

  function mostrarError(campo) {
    if (!errores[campo]) {
      return null;
    }

    return (
      <p className={estilos.errorCampo} id={`error-${campo}`} role="alert">
        {errores[campo]}
      </p>
    );
  }

  return (
    <form
      className={estilos.formulario}
      onSubmit={guardar}
      aria-busy={enviando || eliminando}
    >
      {exito ? (
        <p
          className={estilos.exito}
          ref={referenciaExito}
          role="status"
        >
          {exito}
        </p>
      ) : null}

      <div className={estilos.campo}>
        <label htmlFor="nombre-prenda">Nombre</label>
        <input
          aria-describedby={errores.nombre ? "error-nombre" : undefined}
          aria-invalid={Boolean(errores.nombre)}
          autoComplete="off"
          id="nombre-prenda"
          maxLength={120}
          name="nombre"
          onChange={cambiarCampo}
          required
          value={datos.nombre}
        />
        {mostrarError("nombre")}
      </div>

      <div className={estilos.campo}>
        <label htmlFor="descripcion-prenda">Descripción</label>
        <textarea
          aria-describedby={
            errores.descripcion ? "error-descripcion" : undefined
          }
          aria-invalid={Boolean(errores.descripcion)}
          id="descripcion-prenda"
          maxLength={500}
          name="descripcion"
          onChange={cambiarCampo}
          rows={4}
          value={datos.descripcion}
        />
        {mostrarError("descripcion")}
      </div>

      <div className={estilos.campo}>
        <label htmlFor="categoria-prenda">Categoría</label>
        <select
          aria-describedby={errores.categoria ? "error-categoria" : undefined}
          aria-invalid={Boolean(errores.categoria)}
          id="categoria-prenda"
          name="categoria"
          onChange={cambiarCampo}
          required
          value={datos.categoria}
        >
          <option value="">Elegí una categoría</option>
          <option value="mujer">Mujer</option>
          <option value="hombre">Hombre</option>
          <option value="ninos">Niños</option>
        </select>
        {mostrarError("categoria")}
      </div>

      <div className={estilos.campo}>
        <label htmlFor="precio-prenda">Precio</label>
        <input
          aria-describedby={
            errores.precio ? "ayuda-precio error-precio" : "ayuda-precio"
          }
          aria-invalid={Boolean(errores.precio)}
          id="precio-prenda"
          inputMode="decimal"
          name="precio"
          onChange={cambiarCampo}
          required
          type="text"
          value={datos.precio}
        />
        <p className={estilos.ayuda} id="ayuda-precio">
          Escribilo sin puntos de miles, por ejemplo 15000 o 15000,50
        </p>
        {mostrarError("precio")}
      </div>

      <div className={estilos.campo}>
        <label htmlFor="foto-prenda">Foto</label>
        <input
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          aria-describedby={
            errores.foto ? "aviso-foto error-foto" : "aviso-foto"
          }
          aria-invalid={Boolean(errores.foto)}
          id="foto-prenda"
          name="foto"
          onChange={cambiarFoto}
          required={!editando}
          type="file"
        />
        <p className={estilos.ayuda} id="aviso-foto">
          JPG, PNG o WEBP de hasta 4 MB
        </p>
        {mostrarError("foto")}
        {prenda?.imagen ? (
          <div className={estilos.vistaPrevia}>
            <p>Foto actual</p>
            <img
              alt={`Foto actual de ${prenda.nombre}`}
              src={rutaImagen(prenda)}
            />
          </div>
        ) : null}
        {vistaPrevia ? (
          <div className={estilos.vistaPrevia}>
            <p>{editando ? "Vista previa de la foto nueva" : "Vista previa"}</p>
            <img alt="Vista previa de la foto seleccionada" src={vistaPrevia} />
          </div>
        ) : null}
      </div>

      <fieldset className={estilos.opciones}>
        <legend>Opciones de la prenda</legend>
        <label className={estilos.casilla}>
          <input
            checked={datos.imagenIa}
            name="imagenIa"
            onChange={cambiarCampo}
            type="checkbox"
          />
          Foto generada con IA
        </label>
        <label className={estilos.casilla}>
          <input
            checked={datos.destacado}
            name="destacado"
            onChange={cambiarCampo}
            type="checkbox"
          />
          Destacada
        </label>
        <label className={estilos.casilla}>
          <input
            checked={datos.activo}
            name="activo"
            onChange={cambiarCampo}
            type="checkbox"
          />
          Activa
        </label>
      </fieldset>

      {error ? (
        <p className={estilos.errorGeneral} role="alert">
          {error}
        </p>
      ) : null}
      <button
        className={estilos.boton}
        disabled={enviando || eliminando}
        type="submit"
      >
        {enviando
          ? "Guardando..."
          : editando
            ? "Guardar cambios"
            : "Crear prenda"}
      </button>

      {editando ? (
        <section
          aria-labelledby="confirmar-eliminacion-titulo"
          className={estilos.eliminacion}
        >
          <h2 id="confirmar-eliminacion-titulo">Eliminar prenda</h2>
          <p>
            Si ya forma parte de un pedido, la vamos a dejar oculta para cuidar
            el historial.
          </p>
          {!mostrarConfirmacionEliminar ? (
            <button
              className={estilos.botonEliminar}
              disabled={enviando || eliminando}
              onClick={() => {
                setErrorEliminacion("");
                setMostrarConfirmacionEliminar(true);
              }}
              type="button"
            >
              Eliminar prenda
            </button>
          ) : (
            <div className={estilos.confirmacionEliminacion}>
              <label htmlFor="confirmacion-eliminacion">
                Escribí ELIMINAR para confirmar
              </label>
              <input
                autoComplete="off"
                id="confirmacion-eliminacion"
                onChange={(evento) => {
                  setTextoConfirmacionEliminar(evento.target.value);
                  setErrorEliminacion("");
                }}
                value={textoConfirmacionEliminar}
              />
              {errorEliminacion ? (
                <p className={estilos.errorGeneral} role="alert">
                  {errorEliminacion}
                </p>
              ) : null}
              <div className={estilos.accionesEliminacion}>
                <button
                  aria-label="Confirmar eliminación de la prenda"
                  className={estilos.botonEliminar}
                  disabled={eliminando || enviando}
                  onClick={eliminarPrenda}
                  type="button"
                >
                  {eliminando ? "Eliminando..." : "Confirmar eliminación"}
                </button>
                <button
                  className={estilos.cancelarEliminacion}
                  disabled={eliminando}
                  onClick={() => {
                    setMostrarConfirmacionEliminar(false);
                    setTextoConfirmacionEliminar("");
                    setErrorEliminacion("");
                  }}
                  type="button"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </section>
      ) : null}

      <div className={estilos.acciones}>
        <Link className={estilos.cancelar} href="/admin">
          Cancelar
        </Link>
        <Link className={estilos.cancelar} href="/admin">
          Volver a las prendas
        </Link>
      </div>
    </form>
  );
}
