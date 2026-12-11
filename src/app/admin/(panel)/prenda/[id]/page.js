import Link from "next/link";
import FormularioPrenda from "../../../../../components/FormularioPrenda.js";
import EditorVariantes from "../../../../../components/EditorVariantes.js";
import { obtenerProductoAdmin } from "../../../../../lib/admin.js";
import estilos from "../page.module.css";

export const dynamic = "force-dynamic";

export default async function EditarPrenda({ params, searchParams }) {
  const { id } = await params;
  const parametros = await searchParams;
  let prenda;

  try {
    prenda = await obtenerProductoAdmin(id);
  } catch {
    return (
      <section className={estilos.pagina}>
        <h1>Editar prenda</h1>
        <p className={estilos.aviso} role="alert">
          No pudimos cargar esta prenda, probá de nuevo en un rato.
        </p>
        <Link className={estilos.volver} href="/admin">
          Volver a prendas
        </Link>
      </section>
    );
  }

  if (!prenda) {
    return (
      <section className={estilos.pagina}>
        <h1>Editar prenda</h1>
        <p className={estilos.aviso}>No encontramos esta prenda</p>
        <Link className={estilos.volver} href="/admin">
          Volver a prendas
        </Link>
      </section>
    );
  }

  return (
    <section className={estilos.pagina}>
      <h1>Editar prenda</h1>
      {parametros?.creada === "1" ? (
        <p className={estilos.avisoCreacion} role="status">
          Prenda guardada. Ahora cargá sus talles y colores.
        </p>
      ) : null}
      <Link className={estilos.volver} href="/admin">
        Volver a prendas
      </Link>
      <FormularioPrenda prenda={prenda} />
      <EditorVariantes productoId={prenda.id} variantes={prenda.variantes} />
    </section>
  );
}
