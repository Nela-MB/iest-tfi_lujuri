import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { del, put } from "@vercel/blob";
import {
  armarNombreFoto,
  borrarFoto,
  detectarTipoPorContenido,
  esDireccionDelAlmacen,
  subirFoto,
} from "../src/lib/fotos.js";

vi.mock("@vercel/blob", () => ({
  del: vi.fn(),
  put: vi.fn(),
}));

const TOKEN_INVENTADO = "token-inventado-para-tests";
const DIRECCION_BLOB =
  "https://abc123.public.blob.vercel-storage.com/prendas/foto.jpg";

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", TOKEN_INVENTADO);
  put.mockResolvedValue({ url: DIRECCION_BLOB });
  del.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("armarNombreFoto", () => {
  it.each([
    ["image/jpeg", "jpg"],
    ["image/png", "png"],
    ["image/webp", "webp"],
  ])("genera un nombre seguro para %s", (tipo, extension) => {
    const nombre = armarNombreFoto(tipo);

    expect(nombre).toMatch(
      new RegExp(`^prendas/[A-Za-z0-9_-]+\\.${extension}$`)
    );
    expect(nombre).not.toContain("..");
    expect(nombre).not.toMatch(/[ áéíóúÁÉÍÓÚñÑ]/);
  });

  it("no usa el nombre enviado por el navegador", () => {
    const nombreDelNavegador = "../ vestido con tilde á.jpg";
    const nombre = armarNombreFoto("image/jpeg", nombreDelNavegador);

    expect(nombre).not.toContain(nombreDelNavegador);
    expect(nombre).toMatch(/^prendas\/[A-Za-z0-9_-]+\.jpg$/);
  });

  it("genera nombres distintos en llamadas seguidas en el mismo milisegundo", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T12:00:00.000Z"));

    const primerNombre = armarNombreFoto("image/jpeg");
    const segundoNombre = armarNombreFoto("image/jpeg");

    expect(segundoNombre).not.toBe(primerNombre);
  });

  it.each([
    "image/svg+xml",
    "image/gif",
    "application/pdf",
    "toString",
    "__proto__",
    "",
    null,
    undefined,
  ])("rechaza el tipo no permitido %s", (tipo) => {
    expect(() => armarNombreFoto(tipo)).toThrow();
  });
});

describe("detectarTipoPorContenido", () => {
  it("reconoce JPG por su firma", () => {
    expect(detectarTipoPorContenido(new Uint8Array([0xff, 0xd8, 0xff]))).toBe(
      "image/jpeg"
    );
  });

  it("reconoce PNG por su firma", () => {
    expect(
      detectarTipoPorContenido(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
      )
    ).toBe("image/png");
  });

  it("reconoce WEBP por la firma RIFF y WEBP", () => {
    expect(
      detectarTipoPorContenido(
        new Uint8Array([
          0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42,
          0x50,
        ])
      )
    ).toBe("image/webp");
  });

  it("devuelve null para un archivo RIFF que contiene WAV en lugar de WEBP", () => {
    const bytesWav = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x41, 0x56, 0x45,
    ]);

    expect(detectarTipoPorContenido(bytesWav)).toBeNull();
  });

  it("reconoce un Buffer de Node", () => {
    const bytesPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);

    expect(detectarTipoPorContenido(bytesPng)).toBe("image/png");
  });

  it("detecta el formato real cuando el navegador declara otro tipo", () => {
    const tipoDeclarado = "image/jpeg";
    const tipoReal = detectarTipoPorContenido(
      new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    );

    expect(tipoReal).toBe("image/png");
    expect(tipoReal).not.toBe(tipoDeclarado);
  });

  it.each([
    ["bytes vacios", new Uint8Array()],
    ["bytes muy cortos", new Uint8Array([0xff, 0xd8])],
    ["bytes sin firma conocida", new Uint8Array([0x00, 0x01, 0x02])],
  ])("devuelve null para %s", (_, bytes) => {
    expect(detectarTipoPorContenido(bytes)).toBeNull();
  });

  it.each([null, undefined, {}, "bytes", 123])(
    "devuelve null sin lanzar error si la entrada no es un arreglo: %s",
    (bytes) => {
      expect(() => detectarTipoPorContenido(bytes)).not.toThrow();
      expect(detectarTipoPorContenido(bytes)).toBeNull();
    }
  );
});

describe("esDireccionDelAlmacen", () => {
  it("acepta una direccion HTTPS del dominio publico de Vercel Blob", () => {
    expect(
      esDireccionDelAlmacen(
        "https://abc123.public.blob.vercel-storage.com/prendas/foto.jpg"
      )
    ).toBe(true);
  });

  it.each([
    "https://sitio-ajeno.example/.public.blob.vercel-storage.com",
    "https://usuario@sitio-ajeno.example/foto.jpg",
    "https:\\\\abc123.public.blob.vercel-storage.com\\prendas\\foto.jpg",
    "https://abc123.public.blob.vercel-storage.com\\@sitio-ajeno.example/foto.jpg",
  ])(
    "rechaza direcciones manipuladas o con barras invertidas: %s",
    (direccion) => {
      expect(esDireccionDelAlmacen(direccion)).toBe(false);
    }
  );

  it.each([
    "/media/prendas/foto.jpg",
    "public/media/prendas/foto.jpg",
    "http://abc123.public.blob.vercel-storage.com/prendas/foto.jpg",
    "https://imagenes.example/prendas/foto.jpg",
    "https://abc123.public.blob.vercel-storage.com.example/prendas/foto.jpg",
    "https://abc123.public.blob.vercel-storage.com@imagenes.example/foto.jpg",
    null,
    undefined,
    "texto raro",
  ])("rechaza la direccion que no pertenece al almacen: %s", (direccion) => {
    expect(esDireccionDelAlmacen(direccion)).toBe(false);
  });
});

describe("subirFoto", () => {
  it("rechaza una foto de mas de 4 MB sin llamar a put", async () => {
    const bytes = new Uint8Array(4 * 1024 * 1024 + 1);
    bytes.set([0xff, 0xd8, 0xff]);
    const archivo = new Blob([bytes]);

    await expect(subirFoto(archivo, "image/jpeg")).rejects.toThrow(
      "La foto esta vacia o supera el tamano permitido."
    );
    expect(put).not.toHaveBeenCalled();
  });

  it("acepta una foto de exactamente 4 MB", async () => {
    const bytes = new Uint8Array(4 * 1024 * 1024);
    bytes.set([0xff, 0xd8, 0xff]);
    const archivo = new Blob([bytes]);

    await expect(subirFoto(archivo, "image/jpeg")).resolves.toBe(
      DIRECCION_BLOB
    );
    expect(put).toHaveBeenCalledTimes(1);
  });

  it("rechaza bytes PNG declarados como JPG sin llamar a put", async () => {
    const archivo = new Blob([
      new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    ]);

    await expect(subirFoto(archivo, "image/jpeg")).rejects.toThrow();
    expect(put).not.toHaveBeenCalled();
  });

  it("rechaza bytes de tipo desconocido sin llamar a put", async () => {
    const archivo = new Blob([new Uint8Array([0x00, 0x01, 0x02])]);

    await expect(subirFoto(archivo, "image/jpeg")).rejects.toThrow();
    expect(put).not.toHaveBeenCalled();
  });

  it("sube la foto como publica y devuelve su direccion completa", async () => {
    const archivo = new Blob([
      new Uint8Array([0xff, 0xd8, 0xff, 0x00]),
    ]);

    await expect(subirFoto(archivo, "image/jpeg")).resolves.toBe(
      DIRECCION_BLOB
    );
    expect(put).toHaveBeenCalledTimes(1);
    expect(put.mock.calls[0][2]).toEqual(
      expect.objectContaining({
        access: "public",
        token: TOKEN_INVENTADO,
      })
    );
  });

  it("lanza un error claro sin exponer el token si falta la variable", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
    const archivo = new Blob([
      new Uint8Array([0xff, 0xd8, 0xff, 0x00]),
    ]);

    let error;
    try {
      await subirFoto(archivo, "image/jpeg");
    } catch (errorCapturado) {
      error = errorCapturado;
    }

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toMatch(/BLOB_READ_WRITE_TOKEN/);
    expect(error.message).not.toContain(TOKEN_INVENTADO);
    expect(put).not.toHaveBeenCalled();
  });
});

describe("borrarFoto", () => {
  it("no borra una ruta local del catalogo", async () => {
    await borrarFoto("/media/prendas/vestido.jpg");

    expect(del).not.toHaveBeenCalled();
  });

  it.each(["vestido.jpg", "public/media/prendas/vestido.jpg"])(
    "no envia a Blob un nombre o una ruta local: %s",
    async (direccion) => {
      await borrarFoto(direccion);

      expect(del).not.toHaveBeenCalled();
    }
  );

  it("no borra una direccion de un almacen ajeno", async () => {
    await borrarFoto("https://sitio-ajeno.example/prendas/vestido.jpg");

    expect(del).not.toHaveBeenCalled();
  });

  it("borra una direccion del almacen", async () => {
    await borrarFoto(DIRECCION_BLOB);

    expect(del).toHaveBeenCalledTimes(1);
    expect(del.mock.calls[0][0]).toBe(DIRECCION_BLOB);
  });
});
