import { describe, expect, it } from "vitest";
import {
  ESTADOS_PEDIDO,
  estadoCuentaParaBalance,
  textoEstado,
  validarEstado,
} from "../src/lib/estadospedido.js";

const estadosValidos = ["nuevo", "confirmado", "entregado", "cancelado"];

describe("estados de pedido", () => {
  it("exporta exactamente los cuatro estados permitidos", () => {
    expect(ESTADOS_PEDIDO).toEqual(estadosValidos);
  });

  it.each(estadosValidos)("acepta el estado %s y devuelve su valor", (estado) => {
    expect(validarEstado(estado)).toEqual({ valido: true, estado });
  });

  it.each([
    ["texto vacio", ""],
    ["null", null],
    ["undefined", undefined],
    ["un numero", 1],
    ["un objeto", {}],
    ["otro texto", "pendiente"],
    ["mayusculas distintas", "Confirmado"],
    ["espacios al inicio", " confirmado"],
    ["espacios al final", "confirmado "],
    ["espacios de mas", "con  firmado"],
  ])("rechaza %s con un mensaje amable en voseo", (_, estado) => {
    const resultado = validarEstado(estado);

    expect(resultado).toMatchObject({
      valido: false,
      mensaje: expect.any(String),
    });
    expect(resultado.mensaje).toMatch(/(revisá|elegí|usá|probá|intentá)/i);
  });
});

describe("estadoCuentaParaBalance", () => {
  it.each([
    ["nuevo", false],
    ["confirmado", true],
    ["entregado", true],
    ["cancelado", false],
  ])("indica si %s cuenta para el balance", (estado, cuenta) => {
    expect(estadoCuentaParaBalance(estado)).toBe(cuenta);
  });
});

describe("textoEstado", () => {
  it.each([
    ["nuevo", "Nuevo"],
    ["confirmado", "Confirmado"],
    ["entregado", "Entregado"],
    ["cancelado", "Cancelado"],
  ])("muestra una etiqueta legible para %s", (estado, texto) => {
    expect(textoEstado(estado)).toBe(texto);
  });
});
