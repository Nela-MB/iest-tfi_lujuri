import { redirect } from "next/navigation";
import FormularioLogin from "../../../components/FormularioLogin.js";
import { leerSesion } from "../../../lib/adminsesion.js";

export const metadata = {
  title: "Ingresar · LujUri Boutique",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function Login() {
  const sesionValida = await leerSesion();

  if (sesionValida) {
    redirect("/admin");
  }

  return (
    <main className="contenido">
      <h1>Ingresá al panel</h1>
      <FormularioLogin />
    </main>
  );
}
