export const loop = {
  maxChamadasDeModelo: 6,
  timeoutTrechoMs: 25_000,
  timeoutPassoMs: 15_000,
  tempoMinimoDoPassoMs: 4_000, // com menos que isso no orçamento, o trecho para em vez de chamar um modelo sem tempo de responder
  maxTokensPorRun: 60_000,
  maxEntregasRecusadas: 3,
  maxToolsPorPasso: 4,
  maxResultadoDeToolCaracteres: 4_000,
} as const
