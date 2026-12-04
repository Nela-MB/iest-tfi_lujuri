import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { usePathname } = vi.hoisted(() => ({
  usePathname: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname,
}));

import MarcoPublico from "../src/components/MarcoPublico.js";

describe("MarcoPublico", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(["/admin", "/admin/login", "/admin/prenda/nueva"])(
    "oculta el encabezado y el pie en %s",
    (ruta) => {
      usePathname.mockReturnValue(ruta);

      const html = renderToStaticMarkup(
        MarcoPublico({
          encabezado: createElement("header", null, "Encabezado"),
          children: createElement("main", null, "Contenido"),
          pie: createElement("footer", null, "Pie"),
        })
      );

      expect(html).toContain("Contenido");
      expect(html).not.toContain("Encabezado");
      expect(html).not.toContain("Pie");
    }
  );

  it("mantiene el encabezado y el pie en las rutas publicas", () => {
    usePathname.mockReturnValue("/catalogo");

    const html = renderToStaticMarkup(
      MarcoPublico({
        encabezado: createElement("header", null, "Encabezado"),
        children: createElement("main", null, "Contenido"),
        pie: createElement("footer", null, "Pie"),
      })
    );

    expect(html).toContain("Encabezado");
    expect(html).toContain("Contenido");
    expect(html).toContain("Pie");
  });

  it("no confunde rutas que solo empiezan con /admin", () => {
    usePathname.mockReturnValue("/administracion");

    const html = renderToStaticMarkup(
      MarcoPublico({
        encabezado: createElement("header", null, "Encabezado"),
        children: createElement("main", null, "Contenido"),
        pie: createElement("footer", null, "Pie"),
      })
    );

    expect(html).toContain("Encabezado");
    expect(html).toContain("Pie");
  });
});
