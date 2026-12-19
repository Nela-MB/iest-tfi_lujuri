import { describe, expect, it } from "vitest";
import {
  cantidadPedidos,
  formatearImporte,
  topPrendas,
  totalVendido,
  ventasPorDia,
  ventasPorMes,
} from "../src/lib/balance.js";

function crearFila({
  pedido_id = 1,
  estado = "confirmado",
  creado_en = "2026-12-18T15:00:00.000Z",
  producto_id = 1,
  nombre = "Remera",
  cantidad = 1,
  precio_unitario = "100.00",
} = {}) {
  return {
    pedido_id,
    estado,
    creado_en,
    producto_id,
    nombre,
    cantidad,
    precio_unitario,
  };
}

describe("importes del balance", () => {
  it("convierte precios decimales con punto o coma a centavos enteros", () => {
    const filas = [
      crearFila({ precio_unitario: "15000.50" }),
      crearFila({ pedido_id: 2, precio_unitario: "15000,50" }),
    ];

    expect(totalVendido(filas)).toBe(3000100);
  });

  it("suma centavos sin errores de redondeo", () => {
    const filas = [
      crearFila({ precio_unitario: "0.10" }),
      crearFila({ pedido_id: 2, precio_unitario: "0.20" }),
    ];

    expect(totalVendido(filas)).toBe(30);
  });

  it("suma precios cortos en texto y números a 30 centavos", () => {
    const preciosTexto = [
      crearFila({ precio_unitario: "0.1" }),
      crearFila({ pedido_id: 2, precio_unitario: "0.2" }),
    ];
    const preciosNumero = [
      crearFila({ precio_unitario: 0.1 }),
      crearFila({ pedido_id: 2, precio_unitario: 0.2 }),
    ];

    expect(totalVendido(preciosTexto)).toBe(30);
    expect(totalVendido(preciosNumero)).toBe(30);
  });

  it("formatea centavos como pesos argentinos", () => {
    expect(formatearImporte(1500050)).toMatch(/\$\s*15\.000,50/);
    expect(formatearImporte(30)).toMatch(/\$\s*0,30/);
  });
});

describe("pedidos que cuentan para el balance", () => {
  it("solo suma los ítems confirmados o entregados", () => {
    const filas = [
      crearFila({ estado: "confirmado", precio_unitario: "100.00" }),
      crearFila({
        pedido_id: 2,
        estado: "entregado",
        precio_unitario: "25.50",
      }),
      crearFila({ pedido_id: 3, estado: "nuevo", precio_unitario: "500.00" }),
      crearFila({
        pedido_id: 4,
        estado: "cancelado",
        precio_unitario: "700.00",
      }),
    ];

    expect(totalVendido(filas)).toBe(12550);
    expect(cantidadPedidos(filas)).toBe(2);
  });

  it("cuenta pedidos distintos aunque cada uno tenga varios ítems", () => {
    const filas = [
      crearFila({ pedido_id: 10, producto_id: 1 }),
      crearFila({ pedido_id: 10, producto_id: 2 }),
      crearFila({ pedido_id: 11, producto_id: 1 }),
      crearFila({ pedido_id: 11, producto_id: 3 }),
    ];

    expect(cantidadPedidos(filas)).toBe(2);
  });
});

describe("topPrendas", () => {
  it("agrupa por producto y ordena por unidades, importe y nombre", () => {
    const filas = [
      crearFila({
        producto_id: 1,
        nombre: "Abrigo",
        cantidad: 2,
        precio_unitario: "10.00",
      }),
      crearFila({
        pedido_id: 2,
        producto_id: 1,
        nombre: "Abrigo",
        cantidad: 1,
        precio_unitario: "10.00",
      }),
      crearFila({
        pedido_id: 3,
        producto_id: 2,
        nombre: "Blusa",
        cantidad: 3,
        precio_unitario: "10.00",
      }),
      crearFila({
        pedido_id: 4,
        producto_id: 3,
        nombre: "Camisa",
        cantidad: 3,
        precio_unitario: "20.00",
      }),
      crearFila({
        pedido_id: 5,
        producto_id: 4,
        nombre: "Vestido",
        cantidad: 3,
        precio_unitario: "20.00",
      }),
      crearFila({
        pedido_id: 6,
        producto_id: 5,
        nombre: "Pollera",
        cantidad: 2,
        precio_unitario: "30.00",
      }),
      crearFila({
        pedido_id: 7,
        producto_id: 6,
        nombre: "Pantalón",
        cantidad: 1,
        precio_unitario: "40.00",
      }),
      crearFila({
        pedido_id: 8,
        producto_id: 7,
        nombre: "Buzo",
        cantidad: 1,
        precio_unitario: "20.00",
      }),
      crearFila({
        pedido_id: 9,
        producto_id: 8,
        nombre: "Campera",
        cantidad: 1,
        precio_unitario: "20.00",
      }),
    ];

    expect(topPrendas(filas, 5)).toEqual([
      { producto_id: 3, nombre: "Camisa", unidades: 3, importeCentavos: 6000 },
      { producto_id: 4, nombre: "Vestido", unidades: 3, importeCentavos: 6000 },
      { producto_id: 1, nombre: "Abrigo", unidades: 3, importeCentavos: 3000 },
      { producto_id: 2, nombre: "Blusa", unidades: 3, importeCentavos: 3000 },
      { producto_id: 5, nombre: "Pollera", unidades: 2, importeCentavos: 6000 },
    ]);
  });

  it("cuenta desde las 03:00 UTC exactas en el mismo día argentino", () => {
    const filas = [
      crearFila({
        creado_en: "2026-12-18T02:59:59.999Z",
        precio_unitario: "10.00",
      }),
      crearFila({
        pedido_id: 2,
        creado_en: "2026-12-18T03:00:00.000Z",
        precio_unitario: "20.00",
      }),
    ];

    expect(ventasPorDia(filas)).toEqual([
      { dia: "2026-12-17", importeCentavos: 1000 },
      { dia: "2026-12-18", importeCentavos: 2000 },
    ]);
  });

  it("no incluye prendas de pedidos nuevos o cancelados", () => {
    const filas = [
      crearFila({ estado: "nuevo", producto_id: 1, nombre: "Nueva" }),
      crearFila({
        estado: "cancelado",
        pedido_id: 2,
        producto_id: 2,
        nombre: "Cancelada",
      }),
    ];

    expect(topPrendas(filas, 5)).toEqual([]);
  });

  it("agrupa variantes del mismo producto y cuenta el pedido una sola vez", () => {
    const filas = [
      {
        ...crearFila({
          pedido_id: 12,
          producto_id: 20,
          nombre: "Campera",
          cantidad: 1,
          precio_unitario: "25.00",
        }),
        variante_id: 3,
      },
      {
        ...crearFila({
          pedido_id: 12,
          producto_id: 20,
          nombre: "Campera",
          cantidad: 2,
          precio_unitario: "25.00",
        }),
        variante_id: 4,
      },
    ];

    expect(topPrendas(filas, 5)).toEqual([
      { producto_id: 20, nombre: "Campera", unidades: 3, importeCentavos: 7500 },
    ]);
    expect(cantidadPedidos(filas)).toBe(1);
  });
});

describe("ventas agrupadas por fecha argentina", () => {
  it("agrupa por día argentino y devuelve los días en orden cronológico", () => {
    const filas = [
      crearFila({
        creado_en: "2026-12-19T02:30:00.000Z",
        precio_unitario: "20.00",
      }),
      crearFila({
        pedido_id: 2,
        creado_en: "2026-12-18T15:00:00.000Z",
        precio_unitario: "5.50",
      }),
      crearFila({
        pedido_id: 3,
        creado_en: "2026-12-18T02:30:00.000Z",
        precio_unitario: "10.00",
      }),
    ];

    expect(ventasPorDia(filas)).toEqual([
      { dia: "2026-12-17", importeCentavos: 1000 },
      { dia: "2026-12-18", importeCentavos: 2550 },
    ]);
  });

  it("agrupa por mes argentino y devuelve los meses en orden cronológico", () => {
    const filas = [
      crearFila({
        creado_en: "2027-01-01T02:30:00.000Z",
        precio_unitario: "20.00",
      }),
      crearFila({
        pedido_id: 2,
        creado_en: "2026-12-18T15:00:00.000Z",
        precio_unitario: "5.50",
      }),
      crearFila({
        pedido_id: 3,
        creado_en: "2027-01-01T03:30:00.000Z",
        precio_unitario: "7.00",
      }),
    ];

    expect(ventasPorMes(filas)).toEqual([
      { mes: "2026-12", importeCentavos: 2550 },
      { mes: "2027-01", importeCentavos: 700 },
    ]);
  });
});

describe("período sin ventas y filas inválidas", () => {
  it("devuelve listas vacías y valores cero sin ventas computables", () => {
    const filas = [
      crearFila({ estado: "nuevo" }),
      crearFila({ estado: "cancelado", pedido_id: 2 }),
    ];

    expect(totalVendido(filas)).toBe(0);
    expect(cantidadPedidos(filas)).toBe(0);
    expect(topPrendas(filas, 5)).toEqual([]);
    expect(ventasPorDia(filas)).toEqual([]);
    expect(ventasPorMes(filas)).toEqual([]);
  });

  it("ignora cantidades y precios inválidos sin romper los resultados", () => {
    const filas = [
      crearFila({ cantidad: 2, precio_unitario: "12.50" }),
      crearFila({ pedido_id: 2, cantidad: 0, precio_unitario: "100.00" }),
      crearFila({ pedido_id: 3, cantidad: -1, precio_unitario: "100.00" }),
      crearFila({ pedido_id: 4, cantidad: "dos", precio_unitario: "100.00" }),
      crearFila({ pedido_id: 5, cantidad: 1, precio_unitario: "inválido" }),
      crearFila({ pedido_id: 6, cantidad: 1, precio_unitario: "-1.00" }),
    ];

    expect(totalVendido(filas)).toBe(2500);
    expect(cantidadPedidos(filas)).toBe(1);
    expect(topPrendas(filas, 5)).toEqual([
      { producto_id: 1, nombre: "Remera", unidades: 2, importeCentavos: 2500 },
    ]);
  });
});
