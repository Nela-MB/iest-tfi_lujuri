import Link from "next/link";
import { redirect } from "next/navigation";
import BotonCerrarSesion from "../../../components/BotonCerrarSesion.js";
import estilos from "./panel.module.css";
import { leerSesion } from "../../../lib/adminsesion.js";

export const metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function LayoutPanel({ children }) {
  const sesionValida = await leerSesion();

  if (!sesionValida) {
    redirect("/admin/login");
  }

  return (
    <div className={estilos.panel}>
      <header className={estilos.encabezado}>
        <Link className={estilos.marca} href="/">
          LujUri
        </Link>
        <Link className={estilos.volver} href="/">
          Volver al sitio
        </Link>
        <BotonCerrarSesion />
      </header>
      <main className={estilos.contenido}>{children}</main>
    </div>
  );
}
