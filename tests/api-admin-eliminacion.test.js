import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { admin, exigirSesion, fotos } = vi.hoisted(() => ({
  admin: {
    actualizarProducto: vi.fn(),
    cambiarEstadoProducto: vi.fn(),
    eliminarProductoAdmin: vi.fn(),
    obtenerProductoAdmin: vi.fn(),
  },
  exigirSesion: vi.fn(),
  fotos: {
    borrarFoto: vi.fn(),
    esDireccionDelAlmacen: vi.fn(
      (direccion) =>
        typeof direccion === "string" &&
        direccion.startsWith(
          "https://tienda-inventada.public.blob.vercel-storage.com/"
        )
    ),
    subirFoto: vi.fn(),
  },
}));

vi.mock("../src/lib/admin.js", () => admin);
vi.mock("../src/lib/adminsesion.js", () => ({ exigirSesion }));
vi.mock("../src/lib/fotos.js", () => fotos);

import * as rutaProducto from "../src/app/api/admin/productos/[id]/route.js";

const eliminarProducto = rutaProducto.DELETE;
const FOTO_BLOB =
  "https://tienda-inventada.public.blob.vercel-storage.com/prendas/prueba.jpg";

function crearRequest(cuerpo) {
  return {
    json: vi.fn().mockResolvedValue(cuerpo),
  };
}

function crearContexto(id = "8") {
  return { params: Promise.resolve({ id }) };
}

describe("DELETE /api/admin/productos/[id]", () => {
  beforeEach(() => {
    exigirSesion.mockResolvedValue(true);
    fotos.esDireccionDelAlmacen.mockImplementation(
      (direccion) =>
        typeof direccion === "string" &&
        direccion.startsWith(
          "https://tienda-inventada.public.blob.vercel-storage.com/"
        )
    );
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("comprueba la sesion antes de leer el cuerpo", async () => {
    exigirSesion.mockResolvedValue(false);
    const request = crearRequest({ confirmacion: "ELIMINAR" });

    const response = await eliminarProducto(request, crearContexto());

    expect(response.status).toBe(401);
    expect(request.json).not.toHaveBeenCalled();
    expect(admin.eliminarProductoAdmin).not.toHaveBeenCalled();
    expect(fotos.borrarFoto).not.toHaveBeenCalled();
  });

  it.each([
    ["minusculas", "eliminar"],
    ["con espacios", " ELIMINAR "],
    ["texto adicional", "ELIMINAR ahora"],
    ["sin palabra", undefined],
  ])(
    "rechaza la confirmacion %s sin cambiar la prenda",
    async (_caso, confirmacion) => {
      const cuerpo =
        confirmacion === undefined ? {} : { confirmacion };
      const request = crearRequest(cuerpo);

      const response = await eliminarProducto(request, crearContexto());
      const datos = await response.json();

      expect(response.status).toBe(400);
      expect(request.json).toHaveBeenCalledOnce();
      expect(admin.eliminarProductoAdmin).not.toHaveBeenCalled();
      expect(fotos.borrarFoto).not.toHaveBeenCalled();
      expect(datos.error).toMatch(/escribí|confirmá|revisá|intentá/i);
      expect(JSON.stringify(datos)).not.toMatch(/pedido_items|DELETE FROM/i);
    }
  );

  it("conserva y oculta una prenda con pedidos con un mensaje amable", async () => {
    admin.eliminarProductoAdmin.mockResolvedValue({
      eliminada: false,
      tienePedidos: true,
    });

    const response = await eliminarProducto(
      crearRequest({ confirmacion: "ELIMINAR" }),
      crearContexto()
    );
    const datos = await response.json();

    expect(response.status).toBe(409);
    expect(datos.error).toMatch(/pedido/i);
    expect(datos.error).toMatch(/ocult/i);
    expect(fotos.borrarFoto).not.toHaveBeenCalled();
    expect(JSON.stringify(datos)).not.toMatch(/pedido_items|SQL|DELETE FROM/i);
  });

  it("borra la foto de Blob solo despues de eliminar la prenda", async () => {
    admin.eliminarProductoAdmin.mockResolvedValue({
      eliminada: true,
      imagen: FOTO_BLOB,
    });
    fotos.borrarFoto.mockResolvedValue(undefined);

    const response = await eliminarProducto(
      crearRequest({ confirmacion: "ELIMINAR" }),
      crearContexto()
    );

    expect(response.status).toBe(200);
    expect(admin.eliminarProductoAdmin).toHaveBeenCalledWith(8);
    expect(fotos.borrarFoto).toHaveBeenCalledWith(FOTO_BLOB);
    expect(admin.eliminarProductoAdmin.mock.invocationCallOrder[0]).toBeLessThan(
      fotos.borrarFoto.mock.invocationCallOrder[0]
    );
  });

  it("no expone detalles tecnicos si falla el borrado de la foto", async () => {
    admin.eliminarProductoAdmin.mockResolvedValue({
      eliminada: true,
      imagen: FOTO_BLOB,
    });
    fotos.borrarFoto.mockRejectedValue(
      new Error("fallo inventado al borrar en Blob")
    );

    const response = await eliminarProducto(
      crearRequest({ confirmacion: "ELIMINAR" }),
      crearContexto()
    );
    const datos = await response.json();

    expect(admin.eliminarProductoAdmin).toHaveBeenCalledOnce();
    expect(response.status).toBe(500);
    expect(datos.error).toMatch(/No pudimos|probá|intentá/i);
    expect(JSON.stringify(datos)).not.toContain(
      "fallo inventado al borrar en Blob"
    );
  });
});
