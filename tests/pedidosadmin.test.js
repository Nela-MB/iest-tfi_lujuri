import { beforeEach, describe, expect, it, vi } from "vitest";

const { sql } = vi.hoisted(() => ({
  sql: vi.fn(),
}));

vi.mock("../src/lib/db.js", () => ({ sql }));

import * as pedidosAdmin from "../src/lib/pedidosadmin.js";

const ID_PEDIDO = 37;

function capturarConsulta(consulta) {
  return {
    texto: consulta.strings.join(" "),
    valores: consulta.valores,
  };
}

describe("pedidosadmin", () => {
  let consultas;
  let respuestas;

  beforeEach(() => {
    consultas = [];
    respuestas = [];
    sql.mockReset();
    sql.mockImplementation((strings, ...valores) => {
      consultas.push(capturarConsulta({ strings, valores }));
      return Promise.resolve(respuestas.shift() ?? []);
    });
  });

  it("envia estado, pagina y limite como parametros", async () => {
    respuestas = [[{ total: "21" }], []];

    await pedidosAdmin.listarPedidos({
      estado: "confirmado",
      pagina: 2,
    });

    expect(consultas).toHaveLength(2);
    expect(consultas[0].valores).toContain("confirmado");
    expect(consultas[1].valores).toContain("confirmado");
    expect(consultas[1].valores).toContain(20);
    expect(consultas[1].valores).toContain(20);
    for (const consulta of consultas) {
      expect(consulta.texto).not.toContain("confirmado");
      expect(consulta.texto).not.toContain("37");
    }
  });

  it("limita la pagina a valores validos", async () => {
    respuestas = [[{ total: "21" }], []];

    const resultado = await pedidosAdmin.listarPedidos({
      pagina: 0,
    });

    expect(resultado.pagina).toBe(1);
    expect(consultas[1].valores).toContain(0);
  });

  it("rechaza un estado invalido antes de consultar la base", async () => {
    await expect(
      pedidosAdmin.cambiarEstadoPedido(ID_PEDIDO, "inventado"),
    ).rejects.toThrow();

    expect(sql).not.toHaveBeenCalled();
  });

  it("obtiene los items con LEFT JOIN para conservar prendas ocultas", async () => {
    respuestas = [[]];

    await pedidosAdmin.obtenerPedido(ID_PEDIDO);

    expect(consultas).toHaveLength(1);
    expect(consultas[0].texto).toMatch(
      /LEFT JOIN productos[\s\S]*LEFT JOIN variantes/i,
    );
    expect(consultas[0].valores).toContain(ID_PEDIDO);
    expect(consultas[0].texto).not.toContain(String(ID_PEDIDO));
  });
});
