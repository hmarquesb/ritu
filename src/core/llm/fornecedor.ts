import type { LlmError } from "./errors"
import type { MotivoDaTroca } from "./router"

export interface FornecedorDeModelo {
  /** null: sem modelo disponível. */
  proximo(): Promise<{ modelo: string; troca?: { de: string; motivo: MotivoDaTroca } } | null>
  usou(modelo: string, tokens: { entrada: number; saida: number }, duracaoMs: number): Promise<void>
  falhou(modelo: string, erro: LlmError): Promise<void>
}
