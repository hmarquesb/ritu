import { exemploDaLanding } from "@config/textos-landing"
import type { SugestaoNaTela } from "@/core/conversation/visao"
import type { KnowledgeBase } from "@/core/knowledge/knowledge-base"
import { passosDoPreparo, tituloDoPreparo } from "@/core/knowledge/lacunas"

function nomeDoAlimento(kb: KnowledgeBase, id: string): string {
  return kb.alimento(id)?.nome ?? id
}

// Os blocos da conversa de exemplo da landing, montados só com o que a base diz (nome, como fazer,
// ingredientes), com as lacunas do preparo preenchidas como numa resposta de verdade.
export function sugestoesDoExemplo(kb: KnowledgeBase): SugestaoNaTela[] {
  const blocos: SugestaoNaTela[] = []
  for (const ref of exemploDaLanding.sugestoes) {
    const posicao = blocos.length + 1
    const base = { posicao, verbos: [], motivo: "", novidade: false, podeTrocar: false }
    if (ref.tipo === "pratica") {
      const pratica = kb.pratica(ref.id)
      if (!pratica) continue
      blocos.push({
        ...base,
        tipo: pratica.tipo,
        titulo: pratica.nome,
        como_fazer: pratica.preparo,
        itens: pratica.ingredientes.map((id) => ({
          alimento_id: id,
          nome: nomeDoAlimento(kb, id),
          verbos: [],
          incerto: false,
        })),
      })
      continue
    }
    const preparo = kb.preparo(ref.id)
    if (!preparo) continue
    const vagas = ref.ingredientes.map((i) => ({ alimento_id: i.id, funcao: i.funcao }))
    blocos.push({
      ...base,
      tipo: "refeicao",
      titulo: tituloDoPreparo(preparo, vagas, kb),
      como_fazer: passosDoPreparo(preparo, vagas, kb),
      itens: ref.ingredientes.map(({ id }) => ({
        alimento_id: id,
        nome: nomeDoAlimento(kb, id),
        verbos: [],
        incerto: false,
      })),
    })
  }
  return blocos
}
