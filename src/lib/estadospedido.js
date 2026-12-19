export const ESTADOS_PEDIDO = [
  "nuevo",
  "confirmado",
  "entregado",
  "cancelado",
];

const TEXTOS_ESTADO = {
  nuevo: "Nuevo",
  confirmado: "Confirmado",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

const MENSAJE_ESTADO_INVALIDO =
  "Revisá el estado del pedido e intentá de nuevo.";

export function validarEstado(estado) {
  if (!ESTADOS_PEDIDO.includes(estado)) {
    return { valido: false, mensaje: MENSAJE_ESTADO_INVALIDO };
  }

  return { valido: true, estado };
}

export function estadoCuentaParaBalance(estado) {
  return estado === "confirmado" || estado === "entregado";
}

export function textoEstado(estado) {
  return TEXTOS_ESTADO[estado];
}
