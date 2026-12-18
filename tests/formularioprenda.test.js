import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { revisarFotoEnNavegador } from "../src/lib/formularioprenda.js";

describe("FormularioPrenda", () => {
  const ruta = path.resolve("src/components/FormularioPrenda.js");
  const codigo = fs.readFileSync(ruta, "utf8");
  const rutaCss = path.resolve("src/components/FormularioPrenda.module.css");
  const css = fs.readFileSync(rutaCss, "utf8");

  it("muestra en modo edición el aviso exacto y lo lleva a la vista", () => {
    expect(codigo).toContain('setExito("Cambios guardados")');
    expect(codigo).toContain('role="status"');
    expect(codigo).toContain("scrollIntoView");
  });

  it("muestra fallos con un rol de alerta sin detalles técnicos", () => {
    expect(codigo).toContain('role="alert"');
    expect(codigo).toContain(
      "No pudimos guardar la prenda, probá de nuevo."
    );
  });

  it("muestra exactamente el mensaje de fallo de subida de la foto", () => {
    expect(codigo).toContain("respuestaDatos.error");
    expect(codigo).toContain(
      "No pudimos subir la foto, probá de nuevo"
    );
  });

  it("permite confirmar la eliminacion escribiendo ELIMINAR", () => {
    expect(codigo).toContain('aria-label="Confirmar eliminación de la prenda"');
    expect(codigo).toContain("confirmacionEliminacionValida");
    expect(codigo).toContain('role="alert"');
    expect(codigo).toContain("DELETE");
    expect(css).toMatch(
      /\.botonEliminar,\s*\.cancelarEliminacion\s*{[^}]*min-height:\s*44px/s
    );
    expect(css).toMatch(/var\(--color-/);
  });

  it("deshabilita el guardado y cambia el texto mientras envia", () => {
    expect(codigo).toContain("disabled={enviando || eliminando}");
    expect(codigo).toContain('"Guardando..."');
  });

  it("incluye los enlaces de regreso y cancelar con 44 px", () => {
    expect(codigo).toContain('href="/admin"');
    expect(codigo).toContain("Volver a las prendas");
    expect(codigo).toContain("Cancelar");
    expect(codigo).toContain("estilos.acciones");
    expect(codigo).toContain("estilos.cancelar");
    expect(css).toMatch(/\.acciones\s*{/);
    expect(css).toMatch(/\.cancelar\s*{[^}]*min-height:\s*44px/s);
  });
});

describe("revisarFotoEnNavegador", () => {
  it.each([
    ["SVG", "image/svg+xml"],
    ["GIF", "image/gif"],
  ])("rechaza archivos %s", (_formato, type) => {
    expect(revisarFotoEnNavegador({ type, size: 1024 }).valida).toBe(false);
  });

  it("acepta una foto JPG de exactamente 4 MB", () => {
    expect(
      revisarFotoEnNavegador({
        type: "image/jpeg",
        size: 4 * 1024 * 1024,
      })
    ).toEqual({ valida: true });
  });

  it("rechaza una foto que supera 4 MB por un byte", () => {
    const resultado = revisarFotoEnNavegador({
      type: "image/png",
      size: 4 * 1024 * 1024 + 1,
    });

    expect(resultado.valida).toBe(false);
    expect(resultado.mensaje).toBeTruthy();
  });

  it("rechaza una foto vacía", () => {
    expect(
      revisarFotoEnNavegador({ type: "image/webp", size: 0 }).valida
    ).toBe(false);
  });

  it.each([null, undefined])("rechaza %s", (archivo) => {
    const resultado = revisarFotoEnNavegador(archivo);

    expect(resultado.valida).toBe(false);
    expect(resultado.mensaje).toBeTruthy();
  });

  it.each(["image/jpeg", "image/png", "image/webp"])(
    "acepta %s de 1 MB",
    (type) => {
      expect(
        revisarFotoEnNavegador({ type, size: 1024 * 1024 })
      ).toEqual({ valida: true });
    }
  );

  it.each(["image/jpg", "IMAGE/JPEG", "", undefined])(
    "rechaza el tipo %s",
    (type) => {
      expect(
        revisarFotoEnNavegador({ type, size: 1024 }).valida
      ).toBe(false);
    }
  );

  it.each([NaN, -1, 1.5, "100", Infinity, undefined])(
    "rechaza el tamaño %s",
    (size) => {
      expect(
        revisarFotoEnNavegador({ type: "image/jpeg", size }).valida
      ).toBe(false);
    }
  );

  it.each([42, "foto", []])("rechaza %s sin lanzar errores", (archivo) => {
    expect(() => revisarFotoEnNavegador(archivo)).not.toThrow();
    expect(revisarFotoEnNavegador(archivo).valida).toBe(false);
  });

  it("muestra mensajes amables, diferenciados y en voseo", () => {
    const mensajeTipo = revisarFotoEnNavegador({
      type: "application/pdf",
      size: 1024,
    }).mensaje;
    const mensajePeso = revisarFotoEnNavegador({
      type: "image/jpeg",
      size: 4 * 1024 * 1024 + 1,
    }).mensaje;
    const mensajeVacia = revisarFotoEnNavegador({
      type: "image/jpeg",
      size: 0,
    }).mensaje;
    const mensajes = [mensajeTipo, mensajePeso, mensajeVacia];

    expect(mensajeTipo).toMatch(/JPG, PNG o WEBP/);
    expect(mensajePeso).toContain("4 MB");
    expect(new Set(mensajes).size).toBe(mensajes.length);
    for (const mensaje of mensajes) {
      expect(mensaje).toMatch(/(elegí|revisá|subí|probá|podés)/i);
      expect(mensaje).not.toMatch(/image\/|NaN|Infinity|undefined|null|bytes?/i);
    }
  });
});
