import Link from "next/link";
import { listarProductosAdmin } from "../../../lib/admin.js";
import { formatearPrecio } from "../../../lib/formato.js";
import { rutaImagen } from "../../../lib/imagen.js";
import BotonEstadoPrenda from "../../../components/BotonEstadoPrenda.js";
import estilos from "./page.module.css";

export const dynamic = "force-dynamic";

const NOMBRES_CATEGORIAS = {
  mujer: "Mujer",
  hombre: "Hombre",
  ninos: "Niños",
};

export default async function Panel() {
  let prendas;

  try {
    prendas = await listarProductosAdmin();
  } catch {
    return (
      <section className={estilos.pagina}>
        <h1>Prendas</h1>
        <p className={estilos.aviso} role="alert">
          No pudimos cargar las prendas, probá de nuevo en un rato
        </p>
      </section>
    );
  }

  return (
    <section className={estilos.pagina}>
      <div className={estilos.encabezado}>
        <h1>Prendas</h1>
        <Link className={estilos.nueva} href="/admin/prenda/nueva">
          Nueva prenda
        </Link>
      </div>

      {prendas.length === 0 ? (
        <div className={estilos.vacio}>
          <p>Todavía no cargaste prendas</p>
          <Link className={estilos.nueva} href="/admin/prenda/nueva">
            Crear la primera prenda
          </Link>
        </div>
      ) : (
        <ul className={estilos.lista}>
          {prendas.map((prenda) => (
            <li className={estilos.tarjeta} key={prenda.id}>
              <img
                className={estilos.foto}
                src={rutaImagen(prenda)}
                alt={`Foto de ${prenda.nombre}`}
              />
              <div className={estilos.datos}>
                <h2>{prenda.nombre}</h2>
                <p>
                  Categoría:{" "}
                  {NOMBRES_CATEGORIAS[prenda.categoria] ?? prenda.categoria}
                </p>
                <p>Precio: {formatearPrecio(prenda.precio)}</p>
                <p>
                  Stock total:{" "}
                  {prenda.stockTotal === 0 ? (
                    <strong className={estilos.sinStock}>Sin stock</strong>
                  ) : (
                    <strong>{prenda.stockTotal}</strong>
                  )}
                </p>
                <p>
                  Estado: <strong>{prenda.activo ? "Activa" : "Oculta"}</strong>
                </p>
              </div>
              <div className={estilos.acciones}>
                <Link
                  className={estilos.editar}
                  href={`/admin/prenda/${prenda.id}`}
                >
                  Editar
                </Link>
                <BotonEstadoPrenda
                  activo={prenda.activo}
                  id={prenda.id}
                  nombre={prenda.nombre}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
