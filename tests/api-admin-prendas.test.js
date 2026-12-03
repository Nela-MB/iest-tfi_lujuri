import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { admin, exigirSesion, fotos, generarCodigoProducto } = vi.hoisted(() => ({
  admin: {
    actualizarProducto: vi.fn(),
    actualizarVariante: vi.fn(),
    cambiarEstadoProducto: vi.fn(),
    crearProducto: vi.fn(),
    crearVariante: vi.fn(),
    listarCodigos: vi.fn(),
    obtenerProductoAdmin: vi.fn(),
    quitarVariante: vi.fn(),
  },
  exigirSesion: vi.fn(),
  fotos: {
    borrarFoto: vi.fn(),
    subirFoto: vi.fn(),
  },
  generarCodigoProducto: vi.fn(),
}));

vi.mock("../src/lib/admin.js", () => admin);
vi.mock("../src/lib/adminsesion.js", () => ({ exigirSesion }));
vi.mock("../src/lib/fotos.js", () => fotos);
vi.mock("../src/lib/codigos.js", () => ({ generarCodigoProducto }));

import { POST as crearProducto } from "../src/app/api/admin/productos/route.js";
import { PATCH as editarProducto } from "../src/app/api/admin/productos/[id]/route.js";
import { POST as crearVariante } from "../src/app/api/admin/variantes/route.js";
import {
  DELETE as quitarVariante,
  PATCH as editarVariante,
} from "../src/app/api/admin/variantes/[id]/route.js";

const URL_FOTO_ANTERIOR =
  "https://tienda-inventada.public.blob.vercel-storage.com/prendas/anterior.jpg";
const URL_FOTO_NUEVA =
  "https://tienda-inventada.public.blob.vercel-storage.com/prendas/nueva.jpg";

function crearRequestForm(datos = {}) {
  const campos = new Map(Object.entries(datos));
  const formulario = {
    get: vi.fn((nombre) => campos.get(nombre) ?? null),
  };

  return {
    formulario,
    request: { formData: vi.fn().mockResolvedValue(formulario) },
  };
}

function crearRequestJson(cuerpo) {
  return {
    json: vi.fn().mockResolvedValue(cuerpo),
  };
}

function crearFoto({ type = "image/jpeg", size = 128 } = {}) {
  return {
    type,
    size,
    arrayBuffer: vi.fn().mockResolvedValue(
      new Uint8Array([0xff, 0xd8, 0xff]).buffer
    ),
  };
}

function datosProductoValidos(foto = crearFoto()) {
  return {
    nombre: "Prenda de prueba",
    descripcion: "Descripcion inventada para los tests",
    categoria: "mujer",
    precio: "1500,50",
    foto,
    imagenIa: "false",
    destacado: "false",
    activo: "true",
  };
}

function expectServiciosSinUsar() {
  for (const funcion of Object.values(admin)) {
    expect(funcion).not.toHaveBeenCalled();
  }
  for (const funcion of Object.values(fotos)) {
    expect(funcion).not.toHaveBeenCalled();
  }
}

function crearContexto(id) {
  return { params: Promise.resolve({ id }) };
}

describe("API de prendas y variantes del panel", () => {
  beforeEach(() => {
    exigirSesion.mockResolvedValue(false);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe("sesion", () => {
    it.each([
      ["POST /api/admin/productos", crearProducto, "formData", false],
      ["PATCH /api/admin/productos/[id]", editarProducto, "formData", true],
      ["POST /api/admin/variantes", crearVariante, "json", false],
      ["PATCH /api/admin/variantes/[id]", editarVariante, "json", true],
      ["DELETE /api/admin/variantes/[id]", quitarVariante, null, true],
    ])(
      "%s responde 401 antes de leer el cuerpo o llamar a servicios",
      async (_ruta, handler, parser, dinamica) => {
        const request =
          parser === "formData"
            ? crearRequestForm().request
            : parser === "json"
              ? crearRequestJson({})
              : undefined;
        const response = dinamica
          ? await handler(request, crearContexto("1"))
          : await handler(request);

        expect(response.status).toBe(401);
        expect(exigirSesion).toHaveBeenCalledOnce();
        if (parser) {
          expect(request[parser]).not.toHaveBeenCalled();
        }
        expectServiciosSinUsar();
      }
    );

    it.each([
      ["POST /api/admin/productos", crearProducto, "formData", false],
      ["PATCH /api/admin/productos/[id]", editarProducto, "formData", true],
      ["POST /api/admin/variantes", crearVariante, "json", false],
      ["PATCH /api/admin/variantes/[id]", editarVariante, "json", true],
      ["DELETE /api/admin/variantes/[id]", quitarVariante, null, true],
    ])(
      "%s responde 401 o 500 si exigirSesion rechaza y no llama servicios",
      async (_ruta, handler, parser, dinamica) => {
        exigirSesion.mockRejectedValue(
          new Error("error inventado de sesion")
        );
        const request =
          parser === "formData"
            ? crearRequestForm().request
            : parser === "json"
              ? crearRequestJson({})
              : undefined;
        const response = dinamica
          ? await handler(request, crearContexto("1"))
          : await handler(request);

        expect([401, 500]).toContain(response.status);
        if (parser) {
          expect(request[parser]).not.toHaveBeenCalled();
        }
        expectServiciosSinUsar();
      }
    );

    it.each([
      ["PATCH /api/admin/productos/[id]", editarProducto, "formData"],
      ["PATCH /api/admin/variantes/[id]", editarVariante, "json"],
      ["DELETE /api/admin/variantes/[id]", quitarVariante, null],
    ])(
      "%s responde 401 antes de validar un id invalido si no hay sesion",
      async (_ruta, handler, parser) => {
        const request =
          parser === "formData"
            ? crearRequestForm().request
            : parser === "json"
              ? crearRequestJson({})
              : undefined;
        const response = await handler(request, crearContexto("1abc"));

        expect(response.status).toBe(401);
        if (parser) {
          expect(request[parser]).not.toHaveBeenCalled();
        }
        expectServiciosSinUsar();
      }
    );
  });

  describe("validaciones", () => {
    beforeEach(() => {
      exigirSesion.mockResolvedValue(true);
      admin.obtenerProductoAdmin.mockResolvedValue({ id: 1 });
    });

    it.each([
      ["POST", crearProducto, "formData"],
      ["PATCH", editarProducto, "formData"],
    ])("%s de producto responde 400 si los datos no son validos", async (metodo, handler, parser) => {
      const { request } = crearRequestForm();
      const response =
        metodo === "POST"
          ? await handler(request)
          : await handler(request, crearContexto("1"));

      expect(response.status).toBe(400);
      expect(request[parser]).toHaveBeenCalledOnce();
      expect(admin.crearProducto).not.toHaveBeenCalled();
      expect(admin.actualizarProducto).not.toHaveBeenCalled();
      expect(fotos.subirFoto).not.toHaveBeenCalled();
    });

    it.each([
      ["POST", crearVariante],
      ["PATCH", editarVariante],
    ])("%s de variante responde 400 si los datos no son validos", async (metodo, handler) => {
      const request = crearRequestJson({});
      const response =
        metodo === "POST"
          ? await handler(request)
          : await handler(request, crearContexto("1"));

      expect(response.status).toBe(400);
      expect(request.json).toHaveBeenCalledOnce();
      expect(admin.crearVariante).not.toHaveBeenCalled();
      expect(admin.actualizarVariante).not.toHaveBeenCalled();
    });

    it("responde 400 si el id de producto del alta de variante no es positivo", async () => {
      const response = await crearVariante(
        crearRequestJson({
          productoId: 0,
          talle: "M",
          color: "Azul",
          stock: 2,
        })
      );

      expect(response.status).toBe(400);
      expect(admin.crearVariante).not.toHaveBeenCalled();
    });

    it.each([
      ["POST /api/admin/productos", crearProducto, "formData", false],
      ["PATCH /api/admin/productos/[id]", editarProducto, "formData", true],
      ["POST /api/admin/variantes", crearVariante, "json", false],
      ["PATCH /api/admin/variantes/[id]", editarVariante, "json", true],
    ])("%s responde 400 si falla la lectura del cuerpo", async (_ruta, handler, parser, dinamica) => {
      const request = {
        [parser]: vi.fn().mockRejectedValue(
          new Error("error inventado al leer el cuerpo")
        ),
      };
      const response = dinamica
        ? await handler(request, crearContexto("1"))
        : await handler(request);

      expect(response.status).toBe(400);
      expect(JSON.stringify(await response.json())).not.toContain(
        "error inventado al leer el cuerpo"
      );
    });
  });

  describe("ids de las rutas dinamicas", () => {
    beforeEach(() => {
      exigirSesion.mockResolvedValue(true);
    });

    it.each([
      "cualquiera",
      "0",
      "-2",
      "1.5",
      "9007199254740993",
      "1e3",
      "1abc",
      "",
    ])(
      "PATCH de producto responde 400 para el id %s sin leer el formulario",
      async (id) => {
        const { request } = crearRequestForm();
        const response = await editarProducto(request, crearContexto(id));

        expect(response.status).toBe(400);
        expect(request.formData).not.toHaveBeenCalled();
        expectServiciosSinUsar();
      }
    );

    it.each([
      "cualquiera",
      "0",
      "-2",
      "1.5",
      "9007199254740993",
      "1e3",
      "1abc",
      "",
    ])(
      "PATCH y DELETE de variante responden 400 para el id %s",
      async (id) => {
        const request = crearRequestJson({});
        const responsePatch = await editarVariante(request, crearContexto(id));
        const responseDelete = await quitarVariante(
          undefined,
          crearContexto(id)
        );

        expect(responsePatch.status).toBe(400);
        expect(responseDelete.status).toBe(400);
        expect(request.json).not.toHaveBeenCalled();
        expectServiciosSinUsar();
      }
    );
  });

  describe("alta y edicion de prendas", () => {
    beforeEach(() => {
      exigirSesion.mockResolvedValue(true);
    });

    it("no guarda la prenda y responde un mensaje amable si falla la foto", async () => {
      const { request } = crearRequestForm(datosProductoValidos());
      fotos.subirFoto.mockRejectedValue(new Error("fallo inventado del almacen"));

      const response = await crearProducto(request);
      const datos = await response.json();

      expect(datos.error).toBe(
        "No pudimos subir la foto, probá de nuevo"
      );
      expect(admin.crearProducto).not.toHaveBeenCalled();
      expect(JSON.stringify(datos)).not.toContain(
        "fallo inventado del almacen"
      );
    });

    it.each([
      ["SVG", crearFoto({ type: "image/svg+xml" })],
      ["de mas de 4 MB", crearFoto({ size: 4 * 1024 * 1024 + 1 })],
      ["no es un archivo", "texto inventado"],
    ])("responde 400 y no sube la foto si el archivo %s", async (_caso, foto) => {
      const { request } = crearRequestForm(datosProductoValidos(foto));

      const response = await crearProducto(request);

      expect(response.status).toBe(400);
      expect(fotos.subirFoto).not.toHaveBeenCalled();
      expect(admin.crearProducto).not.toHaveBeenCalled();
    });

    it("crea una prenda sin foto y guarda imagen null", async () => {
      const datos = datosProductoValidos();
      delete datos.foto;
      const { request } = crearRequestForm(datos);
      admin.listarCodigos.mockResolvedValue([]);
      generarCodigoProducto.mockReturnValue("MUJ-001");
      admin.crearProducto.mockResolvedValue({ id: 1 });

      const response = await crearProducto(request);

      expect(response.status).toBe(201);
      expect(fotos.subirFoto).not.toHaveBeenCalled();
      expect(admin.crearProducto).toHaveBeenCalledWith(
        expect.objectContaining({
          codigo: "MUJ-001",
          imagen: null,
          precio: 1500.5,
        })
      );
    });

    it("crea con precio numerico y codigo generado, ignorando id y codigo del formulario", async () => {
      const { request } = crearRequestForm({
        ...datosProductoValidos(),
        id: "999",
        codigo: "CODIGO-INVENTADO",
      });
      admin.listarCodigos.mockResolvedValue(["MUJ-007"]);
      generarCodigoProducto.mockReturnValue("MUJ-008");
      fotos.subirFoto.mockResolvedValue(URL_FOTO_NUEVA);
      admin.crearProducto.mockResolvedValue({ id: 1 });

      const response = await crearProducto(request);
      const datosGuardados = admin.crearProducto.mock.calls[0][0];

      expect(response.status).toBe(201);
      expect(generarCodigoProducto).toHaveBeenCalled();
      expect(admin.crearProducto).toHaveBeenCalledWith(
        expect.objectContaining({
          codigo: "MUJ-008",
          imagen: URL_FOTO_NUEVA,
          precio: 1500.5,
        })
      );
      expect(datosGuardados).not.toHaveProperty("id");
      expect(datosGuardados.codigo).not.toBe("CODIGO-INVENTADO");
    });

    it("responde 404 al editar una prenda inexistente sin subir o borrar fotos", async () => {
      const { request } = crearRequestForm(datosProductoValidos());
      admin.obtenerProductoAdmin.mockResolvedValue(null);

      const response = await editarProducto(request, crearContexto("8"));

      expect(response.status).toBe(404);
      expect(fotos.subirFoto).not.toHaveBeenCalled();
      expect(fotos.borrarFoto).not.toHaveBeenCalled();
      expect(admin.actualizarProducto).not.toHaveBeenCalled();
    });

    it("borra la foto anterior solo despues de guardar la nueva direccion", async () => {
      const { request } = crearRequestForm(datosProductoValidos());
      admin.obtenerProductoAdmin.mockResolvedValue({
        id: 8,
        imagen: URL_FOTO_ANTERIOR,
      });
      fotos.subirFoto.mockResolvedValue(URL_FOTO_NUEVA);
      admin.actualizarProducto.mockResolvedValue({
        id: 8,
        imagen: URL_FOTO_NUEVA,
      });

      const response = await editarProducto(request, crearContexto("8"));

      expect(response.status).toBe(200);
      expect(admin.actualizarProducto).toHaveBeenCalled();
      expect(fotos.borrarFoto).toHaveBeenCalledWith(URL_FOTO_ANTERIOR);
      expect(admin.actualizarProducto.mock.invocationCallOrder[0]).toBeLessThan(
        fotos.borrarFoto.mock.invocationCallOrder[0]
      );
    });

    it("conserva la foto al editar sin enviar una foto nueva", async () => {
      const datos = datosProductoValidos();
      delete datos.foto;
      const { request } = crearRequestForm(datos);
      admin.obtenerProductoAdmin.mockResolvedValue({
        id: 8,
        imagen: URL_FOTO_ANTERIOR,
      });
      admin.actualizarProducto.mockResolvedValue({
        id: 8,
        imagen: URL_FOTO_ANTERIOR,
      });

      const response = await editarProducto(request, crearContexto("8"));

      expect(response.status).toBe(200);
      expect(fotos.subirFoto).not.toHaveBeenCalled();
      expect(fotos.borrarFoto).not.toHaveBeenCalled();
      expect(admin.actualizarProducto).toHaveBeenCalledWith(
        8,
        expect.objectContaining({
          imagen: null,
        })
      );
    });

    it("cambia solo el estado sin exigir los datos ni la foto de la prenda", async () => {
      const { request } = crearRequestForm({ activo: "false" });
      admin.cambiarEstadoProducto.mockResolvedValue({
        id: 8,
        activo: false,
      });

      const response = await editarProducto(request, crearContexto("8"));

      expect(response.status).toBe(200);
      expect(admin.cambiarEstadoProducto).toHaveBeenCalledWith(8, false);
      expect(admin.actualizarProducto).not.toHaveBeenCalled();
      expect(fotos.subirFoto).not.toHaveBeenCalled();
    });

    it("borra la foto nueva si falla el guardado al crear la prenda", async () => {
      const { request } = crearRequestForm(datosProductoValidos());
      admin.listarCodigos.mockResolvedValue([]);
      generarCodigoProducto.mockReturnValue("MUJ-001");
      fotos.subirFoto.mockResolvedValue(URL_FOTO_NUEVA);
      admin.crearProducto.mockRejectedValue(
        new Error("error inventado al guardar")
      );

      const response = await crearProducto(request);
      const datos = await response.json();

      expect(response.status).toBe(500);
      expect(fotos.borrarFoto).toHaveBeenCalledWith(URL_FOTO_NUEVA);
      expect(datos.error).toMatch(/No pudimos|probá|intentá/i);
      expect(JSON.stringify(datos)).not.toContain(
        "error inventado al guardar"
      );
    });

    it("borra la foto nueva si falla la edicion y conserva la anterior", async () => {
      const { request } = crearRequestForm(datosProductoValidos());
      admin.obtenerProductoAdmin.mockResolvedValue({
        id: 8,
        imagen: URL_FOTO_ANTERIOR,
      });
      fotos.subirFoto.mockResolvedValue(URL_FOTO_NUEVA);
      admin.actualizarProducto.mockRejectedValue(
        new Error("error inventado al actualizar")
      );

      const response = await editarProducto(request, crearContexto("8"));
      const datos = await response.json();

      expect(response.status).toBe(500);
      expect(fotos.borrarFoto).toHaveBeenCalledWith(URL_FOTO_NUEVA);
      expect(fotos.borrarFoto).not.toHaveBeenCalledWith(URL_FOTO_ANTERIOR);
      expect(datos.error).toMatch(/No pudimos|probá|intentá/i);
      expect(JSON.stringify(datos)).not.toContain(
        "error inventado al actualizar"
      );
    });

    it("no expone errores de clave unica al crear una prenda", async () => {
      const { request } = crearRequestForm(datosProductoValidos());
      const error = new Error("detalle interno inventado");
      error.code = "23505";
      generarCodigoProducto.mockReturnValue("MUJ-001");
      fotos.subirFoto.mockResolvedValue(URL_FOTO_NUEVA);
      admin.listarCodigos.mockResolvedValue([]);
      admin.crearProducto.mockRejectedValue(error);

      const response = await crearProducto(request);
      const datos = await response.json();

      expect(datos.error).toBe(
        "No pudimos guardar la prenda, probá de nuevo"
      );
      expect(fotos.borrarFoto).toHaveBeenCalledWith(URL_FOTO_NUEVA);
      expect(JSON.stringify(datos)).not.toContain(
        "detalle interno inventado"
      );
    });
  });

  describe("variantes", () => {
    beforeEach(() => {
      exigirSesion.mockResolvedValue(true);
    });

    it("responde 409 si al crear ya existe el talle y color", async () => {
      admin.crearVariante.mockResolvedValue({
        creada: false,
        duplicada: true,
        mensaje: "Ya existe una variante con ese talle y color.",
      });

      const response = await crearVariante(
        crearRequestJson({
          productoId: 3,
          talle: "M",
          color: "Azul",
          stock: 2,
        })
      );

      expect(response.status).toBe(409);
    });

    it("responde 409 si al editar ya existe el talle y color", async () => {
      admin.actualizarVariante.mockResolvedValue({
        actualizada: false,
        duplicada: true,
        mensaje: "Ya existe una variante con ese talle y color.",
      });

      const response = await editarVariante(
        crearRequestJson({ talle: "M", color: "Azul", stock: 2 }),
        crearContexto("4")
      );

      expect(response.status).toBe(409);
    });

    it("responde 404 si el producto de la variante no existe", async () => {
      admin.crearVariante.mockResolvedValue({
        creada: false,
        encontrada: false,
      });

      const response = await crearVariante(
        crearRequestJson({
          productoId: 99,
          talle: "M",
          color: "Azul",
          stock: 2,
        })
      );

      expect(response.status).toBe(404);
    });

    it("responde 404 si la variante que se edita no existe", async () => {
      admin.actualizarVariante.mockResolvedValue({
        actualizada: false,
        encontrada: false,
      });

      const response = await editarVariante(
        crearRequestJson({ talle: "M", color: "Azul", stock: 2 }),
        crearContexto("4")
      );

      expect(response.status).toBe(404);
    });

    it("avisa si quitar la variante la conserva con stock cero por un pedido", async () => {
      admin.quitarVariante.mockResolvedValue({ borrada: false });

      const response = await quitarVariante(
        undefined,
        crearContexto("4")
      );
      const datos = await response.json();

      expect(response.status).toBe(200);
        expect(datos).toHaveProperty("conservada", true);
      });

      it("responde 404 si quitarVariante no encuentra la variante", async () => {
        admin.quitarVariante.mockResolvedValue(null);

        const response = await quitarVariante(
          undefined,
          crearContexto("4")
        );

        expect(response.status).toBe(404);
      });

      it("responde 200 sin aviso cuando la variante se borra", async () => {
        admin.quitarVariante.mockResolvedValue({ borrada: true });

        const response = await quitarVariante(
          undefined,
          crearContexto("4")
        );
        const datos = await response.json();

        expect(response.status).toBe(200);
        expect(datos).not.toHaveProperty("conservada", true);
        expect(JSON.stringify(datos)).not.toMatch(/pedido|stock cero/i);
      });

      it.each([
        ["POST de variante", crearVariante, "POST"],
        ["PATCH de variante", editarVariante, "PATCH"],
        ["DELETE de variante", quitarVariante, "DELETE"],
      ])(
        "%s responde 500 con un mensaje amable si falla admin.js",
        async (_ruta, handler, metodo) => {
          const error = new Error("detalle interno inventado");
          let response;

          if (metodo === "POST") {
            admin.crearVariante.mockRejectedValue(error);
            response = await handler(
              crearRequestJson({
                productoId: 3,
                talle: "M",
                color: "Azul",
                stock: 2,
              })
            );
          } else if (metodo === "PATCH") {
            admin.actualizarVariante.mockRejectedValue(error);
            response = await handler(
              crearRequestJson({ talle: "M", color: "Azul", stock: 2 }),
              crearContexto("4")
            );
          } else {
            admin.quitarVariante.mockRejectedValue(error);
            response = await handler(undefined, crearContexto("4"));
          }

          const datos = await response.json();

          expect(response.status).toBe(500);
          expect(datos.error).toMatch(/No pudimos|probá|intentá/i);
          expect(JSON.stringify(datos)).not.toContain(
            "detalle interno inventado"
          );
        }
      );
    });
  });
