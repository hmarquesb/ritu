import { describe, expect, it } from "vitest"
import { identificarAlimento } from "@/core/knowledge/identificar"
import { getContainer } from "@/infra/container"

const kb = getContainer().knowledge

// Como as pessoas escrevem os alimentos na conversa e em "Minha casa", e o id que cada forma deve achar.
// `null` é o que não pode virar alimento da base: outro alimento, ou um que a base não tem.
const CASOS: [string, string | null][] = [
  ["maçã", "maca"],
  ["maçãs", "maca"],
  ["Bananas", "banana"],
  ["banana-prata", "banana"],
  ["cenouras", "cenoura"],
  ["tomates", "tomate"],
  ["abóboras", "abobora"],
  ["limões", "limao"],
  ["mamões", "mamao"],
  ["pães", "pao"],
  ["ovos", "ovo"],
  ["nozes", "noz"],
  ["amêndoas", "amendoa"],
  ["lentilhas", "lentilha"],
  ["grão de bico", "grao-de-bico"],
  ["grãos de bico", "grao-de-bico"],
  ["batatas-doces", "batata-doce"],
  ["batata doce", "batata-doce"],
  ["arroz branco", "arroz-branco"],
  ["aveia", "aveia"],
  ["gengibre", "gengibre"],
  ["gengibre fresco", "gengibre"],
  ["um pouco de gengibre", "gengibre"],
  ["meio kg de aveia", "aveia"],
  ["2 bananas", "banana"],
  ["500g de lentilha", "lentilha"],
  ["canela em pau", "canela"],
  ["cardamomo", "cardamomo"],
  ["erva-doce", "erva-doce"],
  ["hortelã", "hortela"],
  ["chá de camomila", "camomila"],
  ["camomila", "camomila"],
  ["açafrão", "curcuma"],
  ["açafrão-da-terra", "curcuma"],
  ["cúrcuma", "curcuma"],
  ["tâmaras", "tamara"],
  ["uvas-passas", "uva-passa"],
  ["ervilhas", "ervilha"],
  ["castanhas de caju", "castanha-de-caju"],
  ["leite", "leite"],
  ["leite de coco", "leite-de-coco"],
  ["leite de aveia", null],
  ["frango", null],
  ["peixe", null],
  ["novo", null],
  ["bananna", null],
]

describe("reconhecimento de nomes de alimento na base real", () => {
  it.each(CASOS)("%s → %s", (texto, esperado) => {
    const r = identificarAlimento(texto, kb)
    expect(r.tipo === "alimento" ? r.id : null).toBe(esperado)
  })
})
