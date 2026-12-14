import { exemploDaLanding, textosLanding } from "@config/textos-landing"
import { describe, expect, it } from "vitest"
import type { KnowledgeBase } from "@/core/knowledge/knowledge-base"
import { sugestoesDoExemplo } from "./exemplo"

// Base mínima: o teste dos ids contra a base real fica em config/index.test.ts.
const kb = {
  alimento: (id: string) => ({ id, nome: id === "arroz-branco" ? "Arroz branco" : id }),
  pratica: (id: string) =>
    id === "cha-gengibre-canela"
      ? {
          id,
          tipo: "cha",
          nome: "Chá de gengibre com canela",
          preparo: "Ferva.",
          ingredientes: ["gengibre", "canela"],
        }
      : { id, tipo: "pratica", nome: "Respiração lenta", preparo: "Respire.", ingredientes: [] },
  preparo: (id: string) => ({
    id,
    nome: "Arroz papa",
    titulo: "Papa de {base} com {tempero}",
    passos: "Se tiver, aquecer {gordura}. Cozinhar {base} até virar papa.",
  }),
} as unknown as KnowledgeBase

describe("sugestoesDoExemplo", () => {
  it("os ids existem na base e os nomes aparecem no texto do agente", () => {
    for (const ref of exemploDaLanding.sugestoes) {
      const item = ref.tipo === "pratica" ? kb.pratica(ref.id) : kb.preparo(ref.id)
      expect(item, ref.id).toBeDefined()
      for (const { id } of "ingredientes" in ref ? ref.ingredientes : [])
        expect(kb.alimento(id), id).toBeDefined()
      expect(textosLanding.exemplo.agente.toLocaleLowerCase("pt-BR")).toContain(
        (item?.nome ?? "").toLocaleLowerCase("pt-BR"),
      )
    }
    expect(sugestoesDoExemplo(kb)).toHaveLength(3)
  })

  it("o preparo sai preenchido, sem lacuna crua no título nem no como fazer", () => {
    const preparo = sugestoesDoExemplo(kb).find((s) => s.tipo === "refeicao")
    expect(preparo?.titulo).toBe("Papa de arroz branco com canela")
    expect(preparo?.como_fazer).toBe("Cozinhar arroz branco até virar papa.")
    for (const s of sugestoesDoExemplo(kb))
      expect(`${s.titulo} ${s.como_fazer}`).not.toMatch(/\{\w+\}/)
  })
})
