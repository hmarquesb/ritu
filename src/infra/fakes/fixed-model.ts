import type { LlmError } from "@/core/llm/errors"
import type { FornecedorDeModelo } from "@/core/llm/fornecedor"
import type { MotivoDaTroca } from "@/core/llm/router"

/** Fornecedor de teste: devolve o primeiro modelo até um rate_limit ou timeout, depois avança na lista. */
export function createFixedModel(
  modelos: string[] = ["modelo-a", "modelo-b"],
): FornecedorDeModelo & {
  usos: { modelo: string; tokens: { entrada: number; saida: number }; duracaoMs: number }[]
  falhas: { modelo: string; erro: LlmError }[]
} {
  const usos: { modelo: string; tokens: { entrada: number; saida: number }; duracaoMs: number }[] =
    []
  const falhas: { modelo: string; erro: LlmError }[] = []
  let indice = 0
  let esgotado = false
  let trocaPendente: { de: string; motivo: MotivoDaTroca } | undefined

  return {
    usos,
    falhas,
    async proximo() {
      const modelo = modelos[indice]
      if (esgotado || modelo === undefined) return null
      if (trocaPendente) {
        const troca = { de: trocaPendente.de, motivo: trocaPendente.motivo }
        trocaPendente = undefined
        return { modelo, troca }
      }
      return { modelo }
    },
    async usou(modelo, tokens, duracaoMs) {
      usos.push({ modelo, tokens, duracaoMs })
    },
    async falhou(modelo, erro) {
      falhas.push({ modelo, erro })
      if (erro.code !== "rate_limit" && erro.code !== "timeout") return
      if (indice + 1 < modelos.length) {
        trocaPendente = { de: modelo, motivo: erro.code === "timeout" ? "timeout" : "429" }
        indice += 1
      } else {
        esgotado = true
      }
    },
  }
}
