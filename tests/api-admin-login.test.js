import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { cookies } = vi.hoisted(() => ({
  cookies: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies,
}));

vi.mock("../src/lib/sesion.js", async () => {
  const sesion = await vi.importActual("../src/lib/sesion.js");

  return {
    ...sesion,
    compararClave: vi.fn(sesion.compararClave),
    crearToken: vi.fn(sesion.crearToken),
  };
});

import { POST as login } from "../src/app/api/admin/login/route.js";
import { POST as logout } from "../src/app/api/admin/logout/route.js";
import { exigirSesion, leerSesion } from "../src/lib/adminsesion.js";
import { compararClave, crearToken } from "../src/lib/sesion.js";

const CLAVE_INVENTADA = "clave-falsa-para-tests";
const SECRETO_INVENTADO = "secreto-falso-para-tests";
const NOMBRE_COOKIE = "lujuri-sesion";
const DURACION_SESION_MS = 8 * 60 * 60 * 1000;

function crearRequest(cuerpo) {
  return {
    json: vi.fn().mockResolvedValue(cuerpo),
  };
}

function configurarCookie(token) {
  cookies.mockResolvedValue({
    get: vi.fn(() =>
      token ? { value: token } : undefined
    ),
  });
}

async function esperarRespuestaSinSecretos(response, secretos = []) {
  const texto = await response.clone().text();

  for (const secreto of [CLAVE_INVENTADA, SECRETO_INVENTADO, ...secretos]) {
    expect(texto).not.toContain(secreto);
  }
}

function obtenerCookie(response) {
  return response.headers.get("set-cookie") || "";
}

describe("API de acceso del panel", () => {
  beforeEach(() => {
    vi.stubEnv("ADMIN_CLAVE", CLAVE_INVENTADA);
    vi.stubEnv("ADMIN_SECRETO", SECRETO_INVENTADO);
    vi.stubEnv("NODE_ENV", "test");
    configurarCookie(undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  describe("POST /api/admin/login", () => {
    it.each([
      ["desarrollo", "development", false],
      ["produccion", "production", true],
    ])(
      "crea una cookie segura segun el entorno en %s",
      async (_nombre, entorno, debeSerSegura) => {
        vi.stubEnv("NODE_ENV", entorno);

        const response = await login(
          crearRequest({ clave: CLAVE_INVENTADA })
        );
        const cookie = obtenerCookie(response);

        expect(response.status).toBe(200);
        expect(cookie).toContain(`${NOMBRE_COOKIE}=`);
        expect(cookie).toMatch(/;\s*HttpOnly(?:;|$)/i);
        expect(cookie).toMatch(/;\s*SameSite=Strict(?:;|$)/i);
        expect(cookie).toMatch(/;\s*Path=\/(?:;|$)/i);
        expect(cookie).toMatch(/;\s*Max-Age=28800(?:;|$)/i);
        if (debeSerSegura) {
          expect(cookie).toMatch(/;\s*Secure(?:;|$)/i);
        } else {
          expect(cookie).not.toMatch(/;\s*Secure(?:;|$)/i);
        }
        expect(cookie).not.toContain(CLAVE_INVENTADA);
        expect(cookie).not.toContain(SECRETO_INVENTADO);
        expect(crearToken).toHaveBeenCalledWith(
          SECRETO_INVENTADO,
          expect.any(Number),
          DURACION_SESION_MS
        );
        await esperarRespuestaSinSecretos(response);
      }
    );

    it("responde 401 con el mismo mensaje luego de esperar un segundo si la clave es incorrecta", async () => {
      vi.useFakeTimers();

      let respondio = false;
      const promesa = login(
        crearRequest({ clave: "clave-incorrecta-inventada" })
      ).then((response) => {
        respondio = true;
        return response;
      });

      await vi.advanceTimersByTimeAsync(999);
      expect(respondio).toBe(false);

      await vi.advanceTimersByTimeAsync(1);
      const response = await promesa;

      expect(response.status).toBe(401);
      await esperarRespuestaSinSecretos(response, [
        "clave-incorrecta-inventada",
      ]);
      expect(await response.json()).toEqual({
        error: "La clave no es correcta",
      });
      expect(obtenerCookie(response)).toBe("");
    });

    it.each([
      ["vacia", { clave: "" }],
      ["ausente", {}],
      ["de otro tipo", { clave: 123 }],
      ["de mas de 200 caracteres", { clave: "x".repeat(201) }],
    ])(
      "responde 401 sin cookie y luego de esperar un segundo si la clave esta %s",
      async (_caso, cuerpo) => {
        vi.useFakeTimers();

        let respondio = false;
        const promesa = login(crearRequest(cuerpo)).then((response) => {
          respondio = true;
          return response;
        });

        await vi.advanceTimersByTimeAsync(999);
        expect(respondio).toBe(false);

        await vi.advanceTimersByTimeAsync(1);
        const response = await promesa;

        expect(response.status).toBe(401);
        await esperarRespuestaSinSecretos(response);
        expect(await response.json()).toEqual({
          error: "La clave no es correcta",
        });
        expect(obtenerCookie(response)).toBe("");
      }
    );

    it("responde 400 con un mensaje amable si el cuerpo no es JSON valido", async () => {
      const request = {
        json: vi.fn().mockRejectedValue(new SyntaxError("error inventado")),
      };

      const response = await login(request);
      await esperarRespuestaSinSecretos(response);
      const datos = await response.json();

      expect(response.status).toBe(400);
      expect(datos).toHaveProperty("error");
      expect(datos.error).toMatch(/No pudimos|revisá|intentá/i);
      expect(obtenerCookie(response)).toBe("");
      expect(JSON.stringify(datos)).not.toContain("error inventado");
    });

    it.each([
      ["ADMIN_CLAVE", undefined],
      ["ADMIN_CLAVE", ""],
      ["ADMIN_SECRETO", undefined],
      ["ADMIN_SECRETO", ""],
    ])(
      "no crea sesion ni compara la clave si falta %s o esta vacia",
      async (variable, valor) => {
        vi.stubEnv(variable, valor);

        const response = await login(
          crearRequest({ clave: CLAVE_INVENTADA })
        );

        expect(response.status).toBe(500);
        await esperarRespuestaSinSecretos(response);
        expect(await response.json()).toEqual({
          error: "El acceso no está disponible por ahora",
        });
        expect(obtenerCookie(response)).toBe("");
        expect(compararClave).not.toHaveBeenCalled();
      }
    );
  });

  describe("POST /api/admin/logout", () => {
    it("borra la cookie y responde 200 aunque no hubiera sesion", async () => {
      configurarCookie(undefined);

      const response = await logout();
      const cookie = obtenerCookie(response);

      expect(response.status).toBe(200);
      expect(cookie).toContain(`${NOMBRE_COOKIE}=`);
      expect(cookie).toMatch(/;\s*Max-Age=0(?:;|$)/i);
      await esperarRespuestaSinSecretos(response);
    });
  });

  describe("sesion de administracion", () => {
    const crearTokenValido = () =>
      crearToken(
        SECRETO_INVENTADO,
        Date.now(),
        DURACION_SESION_MS
      );

    it.each([
      ["valida", () => crearTokenValido(), true],
      [
        "vencida",
        () => crearToken(SECRETO_INVENTADO, Date.now() - 10000, 5000),
        false,
      ],
      [
        "alterada",
        () => {
          const token = crearTokenValido();
          const ultimaLetra = token.endsWith("a") ? "b" : "a";
          return `${token.slice(0, -1)}${ultimaLetra}`;
        },
        false,
      ],
      [
        "firmada con otro secreto",
        () => crearToken("otro-secreto-inventado", Date.now(), DURACION_SESION_MS),
        false,
      ],
      ["ausente", () => undefined, false],
    ])("leerSesion devuelve %s cuando corresponde", async (_caso, crearTokenCaso, esperado) => {
      configurarCookie(crearTokenCaso());

      await expect(leerSesion()).resolves.toBe(esperado);
      expect(cookies).toHaveBeenCalled();
    });

    it.each([
      ["con una sesion valida", () => crearTokenValido(), true],
      ["sin una sesion valida", () => undefined, false],
    ])("exigirSesion permite decidir el acceso %s", async (_caso, crearTokenCaso, permitido) => {
      configurarCookie(crearTokenCaso());

      await expect(exigirSesion()).resolves.toBe(permitido);
    });
  });
});
