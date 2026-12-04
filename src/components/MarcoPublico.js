"use client";

import { usePathname } from "next/navigation";
import { createElement, Fragment } from "react";

export default function MarcoPublico({ encabezado, children, pie }) {
  const ruta = usePathname();
  const esRutaAdmin = ruta === "/admin" || ruta.startsWith("/admin/");

  if (esRutaAdmin) {
    return children;
  }

  return createElement(Fragment, null, encabezado, children, pie);
}
