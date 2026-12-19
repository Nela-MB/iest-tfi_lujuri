import { describe, expect, it } from "vitest";
import {
  PERIODOS,
  fechaArgentina,
  rangoDelPeriodo,
  validarPeriodo,
} from "../src/lib/periodos.js";

const periodosValidos = ["hoy", "7dias", "mes", "todo"];

describe("periodos del balance", () => {
  it("exporta exactamente los cuatro periodos permitidos", () => {
    expect(PERIODOS).toEqual(periodosValidos);
  });

  it.each(periodosValidos)(
    "acepta el periodo %s y devuelve su valor",
    (periodo) => {
      expect(validarPeriodo(periodo)).toEqual({ valido: true, periodo });
    },
  );

  it.each([
    ["texto vacio", ""],
    ["null", null],
    ["undefined", undefined],
    ["un numero", 1],
    ["un objeto", {}],
    ["otro texto", "ayer"],
    ["mayusculas distintas", "Hoy"],
    ["espacios al inicio", " hoy"],
    ["espacios al final", "hoy "],
  ])("rechaza %s con un mensaje amable en voseo", (_, periodo) => {
    const resultado = validarPeriodo(periodo);

    expect(resultado).toMatchObject({
      valido: false,
      mensaje: expect.any(String),
    });
    expect(resultado.mensaje).toMatch(
      /(eleg[ií]|revis[aá]|us[aá]|prob[aá]|intent[aá])/i,
    );
  });
});

describe("rangoDelPeriodo", () => {
  it("devuelve limites UTC exclusivos para hoy en hora argentina", () => {
    const ahora = new Date("2026-12-18T15:45:00.000Z");

    expect(rangoDelPeriodo("hoy", ahora)).toEqual({
      desde: "2026-12-18T03:00:00.000Z",
      hasta: "2026-12-19T03:00:00.000Z",
    });
  });

  it("considera las 02:59 UTC como ayer y las 03:00 UTC como hoy", () => {
    expect(rangoDelPeriodo("hoy", new Date("2026-12-18T02:59:00.000Z"))).toEqual({
      desde: "2026-12-17T03:00:00.000Z",
      hasta: "2026-12-18T03:00:00.000Z",
    });
    expect(rangoDelPeriodo("hoy", new Date("2026-12-18T03:00:00.000Z"))).toEqual({
      desde: "2026-12-18T03:00:00.000Z",
      hasta: "2026-12-19T03:00:00.000Z",
    });
  });

  it("incluye hoy y los seis dias anteriores en el periodo de 7 dias", () => {
    const ahora = new Date("2026-12-18T15:45:00.000Z");

    expect(rangoDelPeriodo("7dias", ahora)).toEqual({
      desde: "2026-12-12T03:00:00.000Z",
      hasta: "2026-12-19T03:00:00.000Z",
    });
  });

  it("empieza el mes a medianoche argentina y contempla el cambio de mes", () => {
    const ahora = new Date("2026-12-01T02:30:00.000Z");

    expect(rangoDelPeriodo("mes", ahora)).toEqual({
      desde: "2026-11-01T03:00:00.000Z",
      hasta: "2026-12-01T03:00:00.000Z",
    });
  });

  it("contempla el cambio de año al determinar el mes argentino", () => {
    const ahora = new Date("2027-01-01T02:30:00.000Z");

    expect(rangoDelPeriodo("mes", ahora)).toEqual({
      desde: "2026-12-01T03:00:00.000Z",
      hasta: "2027-01-01T03:00:00.000Z",
    });
  });

  it("no limita el periodo todo por fecha", () => {
    const ahora = new Date("2026-12-18T15:45:00.000Z");

    expect(rangoDelPeriodo("todo", ahora)).toEqual({
      desde: null,
      hasta: null,
    });
  });
});

describe("fechaArgentina", () => {
  it("devuelve el dia y mes argentinos de un instante UTC", () => {
    expect(fechaArgentina(new Date("2026-12-01T02:30:00.000Z"))).toEqual({
      dia: "2026-11-30",
      mes: "2026-11",
    });
  });

  it("contempla el cambio de año al agrupar un instante por fecha", () => {
    expect(fechaArgentina("2027-01-01T02:30:00.000Z")).toEqual({
      dia: "2026-12-31",
      mes: "2026-12",
    });
  });
});
