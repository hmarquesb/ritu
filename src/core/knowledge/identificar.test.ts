import { describe, expect, it } from "vitest"
import { createMiniKnowledge } from "@/infra/fakes/mini-knowledge"
import { identificarAlimento, normalizar, resolverEvitar, singularDaPalavra } from "./identificar"

const kb = createMiniKnowledge()

describe("normalizar", () => {
  it("minúsculas, sem acento, pontuação trocada por espaço e espaços colapsados", () => {
    expect(normalizar("  Abóbora, Cabotiá! ")).toBe("abobora cabotia")
  })

  it("troca hífen por espaço", () => {
    expect(normalizar("Banana-prata")).toBe("banana prata")
  })
})

describe("identificarAlimento", () => {
  it("casa pelo id com hífen como espaço, sem diferenciar maiúsculas", () => {
    expect(identificarAlimento("BANANA-PRATA", kb)).toEqual({ tipo: "alimento", id: "banana" })
  })

  it("casa pelo nome com acento", () => {
    expect(identificarAlimento("abóbora", kb)).toEqual({ tipo: "alimento", id: "abobora" })
  })

  it("casa pelo sinônimo", () => {
    expect(identificarAlimento("Jerimum", kb)).toEqual({ tipo: "alimento", id: "abobora" })
  })

  it("nome sem casamento vira desconhecido com o nome original", () => {
    expect(identificarAlimento("Pitaia", kb)).toEqual({ tipo: "desconhecido", nome: "Pitaia" })
  })

  it("não faz semelhança aproximada", () => {
    expect(identificarAlimento("bananna", kb)).toEqual({ tipo: "desconhecido", nome: "bananna" })
  })

  it("casa o plural com o nome no singular", () => {
    expect(identificarAlimento("Bananas", kb)).toEqual({ tipo: "alimento", id: "banana" })
    expect(identificarAlimento("limões", kb)).toEqual({ tipo: "alimento", id: "limao" })
  })

  it("ignora quantidade e artigo antes do nome", () => {
    expect(identificarAlimento("um pouco de gengibre", kb)).toEqual({
      tipo: "alimento",
      id: "gengibre",
    })
    expect(identificarAlimento("500g de ghee", kb)).toEqual({ tipo: "alimento", id: "ghee" })
  })

  it("ignora adjetivo que não muda o alimento", () => {
    expect(identificarAlimento("gengibre fresco", kb)).toEqual({ tipo: "alimento", id: "gengibre" })
  })

  it("chá de uma erva casa com a erva", () => {
    expect(identificarAlimento("chá de canela", kb)).toEqual({ tipo: "alimento", id: "canela" })
  })

  it("não tira palavra que muda o alimento", () => {
    expect(identificarAlimento("leite de coco", kb)).toEqual({
      tipo: "desconhecido",
      nome: "leite de coco",
    })
  })
})

describe("singularDaPalavra", () => {
  it.each([
    ["limoes", "limao"],
    ["paes", "pao"],
    ["mamaos", "mamao"],
    ["maracujas", "maracuja"],
    ["nozes", "noz"],
    ["ovos", "ovo"],
    ["de", "de"],
    ["mel", "mel"],
  ])("%s → %s", (plural, esperado) => {
    expect(singularDaPalavra(plural)).toBe(esperado)
  })
})

describe("resolverEvitar", () => {
  it("nome de grupo inteiro vira grupo", () => {
    expect(resolverEvitar("camarão", kb)).toEqual({ tipo: "grupo", valor: "frutos_do_mar" })
  })

  it("nome de alimento inteiro ganha do grupo", () => {
    expect(resolverEvitar("leite", kb)).toEqual({ tipo: "alimento", valor: "leite" })
  })

  it("palavra de grupo dentro do texto vira grupo", () => {
    expect(resolverEvitar("queijo", kb)).toEqual({ tipo: "grupo", valor: "leite" })
  })

  it("texto sem casamento vira texto com o original", () => {
    expect(resolverEvitar("pitaia", kb)).toEqual({ tipo: "texto", valor: "pitaia" })
  })
})
