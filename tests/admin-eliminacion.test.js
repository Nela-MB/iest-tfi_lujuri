import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { transaccion } = vi.hoisted(() => ({
  transaccion: vi.fn(),
}));

vi.mock("../src/lib/db.js", () => ({ transaccion }));

import * as admin from "../src/lib/admin.js";

const ID_PRUEBA = 37;
const FOTO_BLOB =
  "https://tienda-inventada.public.blob.vercel-storage.com/prendas/prueba.jpg";

describe("eliminarProductoAdmin", () => {
  let consultas;

  beforeEach(() => {
    consultas = [];
    transaccion.mockReset();
    transaccion.mockImplementation((prepararConsultas) => {
      prepararConsultas((strings, ...valores) => {
        consultas.push({ texto: strings.join(" "), valores });
        return {};
      });
      return Promise.resolve(respuestasTransaccion);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("elimina prenda y variantes cuando no hay referencias en pedidos", async () => {
    respuestasTransaccion = [
      [{ id: ID_PRUEBA, imagen: FOTO_BLOB }],
      [],
      [],
      [{ imagen: FOTO_BLOB }],
    ];

    await expect(admin.eliminarProductoAdmin(ID_PRUEBA)).resolves.toEqual({
      eliminada: true,
      imagen: FOTO_BLOB,
    });

    expect(transaccion).toHaveBeenCalledOnce();
    expect(consultas).toHaveLength(4);
    expect(consultas[0].texto).toMatch(/FOR UPDATE/i);
    expect(consultas[1].texto).toMatch(/UPDATE productos/i);
    expect(consultas[1].texto).toMatch(/EXISTS[\s\S]*FROM pedido_items/i);
    expect(consultas[2].texto).toMatch(/DELETE FROM variantes/i);
    expect(consultas[3].texto).toMatch(/DELETE FROM productos/i);
    for (const consulta of consultas) {
      expect(consulta.valores).toContain(ID_PRUEBA);
      expect(consulta.texto).not.toContain(String(ID_PRUEBA));
    }
  });

  it("conserva y oculta la prenda si aparece en pedido_items", async () => {
    respuestasTransaccion = [
      [{ id: ID_PRUEBA, imagen: FOTO_BLOB }],
      [{ id: ID_PRUEBA }],
      [],
      [],
    ];

    await expect(admin.eliminarProductoAdmin(ID_PRUEBA)).resolves.toEqual(
      expect.objectContaining({
        eliminada: false,
        tienePedidos: true,
      })
    );

    expect(consultas[1].texto).toMatch(/activo\s*=\s*FALSE/i);
    expect(consultas[2].texto).toMatch(/NOT EXISTS[\s\S]*FROM pedido_items/i);
    expect(consultas[3].texto).toMatch(/NOT EXISTS[\s\S]*FROM pedido_items/i);
    expect(consultas.map((consulta) => consulta.texto).join(" ")).not.toMatch(
      /pedidos\.estado/i
    );
  });
});

let respuestasTransaccion = [];
