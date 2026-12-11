import Link from "next/link";
import FormularioPrenda from "../../../../../components/FormularioPrenda.js";
import estilos from "../page.module.css";

export const dynamic = "force-dynamic";

export default function NuevaPrenda() {
  return (
    <section className={estilos.pagina}>
      <h1>Nueva prenda</h1>
      <Link className={estilos.volver} href="/admin">
        Volver a prendas
      </Link>
      <FormularioPrenda />
      <p className={estilos.pendiente}>
        Después de guardar, vas a cargar los talles, colores y stock
      </p>
    </section>
  );
}
