import type { EvitarItem } from "./filtros"
import type { KnowledgeBase } from "./knowledge-base"
import type { Alimento } from "./schemas"

export type Identificacao =
  | { tipo: "alimento"; id: string }
  | { tipo: "desconhecido"; nome: string }

export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[\p{P}\p{S}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function nomesDoAlimento(alimento: Alimento): string[] {
  return [alimento.id.replace(/-/g, " "), alimento.nome, ...alimento.sinonimos].map(normalizar)
}

// Palavras que a pessoa põe antes do alimento e que não fazem parte do nome ("um pouco de gengibre").
const PREFIXOS = [
  /^(?:\d+(?:[.,]\d+)?\s*(?:kg|g|gr|ml|l)?\s+(?:de\s+)?)/,
  /^(?:um|uma|uns|umas|o|a|os|as|meu|minha|meus|minhas)\s+/,
  /^(?:pouco|pouca|poucos|poucas|meio|meia|alguns|algumas|bastante|muito|muita|muitos|muitas|mais|resto)\s+(?:de\s+)?/,
  /^(?:kg|g|gr|grama|gramas|quilo|quilos|ml|litro|litros|xicara|xicaras|colher|colheres)\s+de\s+/,
  /^(?:cha|saquinho|saquinhos|pacote|pacotes|po)\s+de\s+/,
]

// Adjetivos no fim que não mudam o alimento ("gengibre fresco").
const SUFIXOS = /\s+(?:fresco|fresca|frescos|frescas|maduro|madura|maduros|maduras)$/

const LIGACOES = new Set(["de", "da", "do", "das", "dos", "e", "em", "com"])

// Singular de uma palavra já normalizada, pelas regras regulares do português.
export function singularDaPalavra(palavra: string): string {
  if (palavra.length <= 3 || LIGACOES.has(palavra)) return palavra
  if (/(?:oes|aes|aos)$/.test(palavra)) return `${palavra.slice(0, -3)}ao`
  if (/ais$/.test(palavra)) return `${palavra.slice(0, -3)}al`
  if (/eis$/.test(palavra)) return `${palavra.slice(0, -3)}el`
  if (/ois$/.test(palavra)) return `${palavra.slice(0, -3)}ol`
  if (/(?:res|zes)$/.test(palavra)) return palavra.slice(0, -2)
  if (palavra.endsWith("s")) return palavra.slice(0, -1)
  return palavra
}

function singular(texto: string): string {
  return texto.split(" ").map(singularDaPalavra).join(" ")
}

function semPrefixos(texto: string): string {
  let atual = texto
  for (let i = 0; i < 4; i++) {
    const antes = atual
    for (const prefixo of PREFIXOS) atual = atual.replace(prefixo, "")
    if (atual === antes) break
  }
  return atual.trim()
}

// Formas a tentar, da mais fiel à mais limpa. Cada uma ainda precisa casar com um nome da base:
// não há semelhança aproximada, só a forma que a pessoa usou reduzida ao nome do alimento.
function formasDoNome(alvo: string): string[] {
  const limpo = semPrefixos(alvo)
  const semAdjetivo = limpo.replace(SUFIXOS, "")
  const bases = [alvo, limpo, semAdjetivo].filter((forma) => forma !== "")
  return [...new Set([...bases, ...bases.map(singular)])]
}

export function identificarAlimento(nome: string, kb: KnowledgeBase): Identificacao {
  const alvo = normalizar(nome)
  for (const forma of formasDoNome(alvo)) {
    const achado = kb.alimentos.find((alimento) => nomesDoAlimento(alimento).includes(forma))
    if (achado) return { tipo: "alimento", id: achado.id }
  }
  return { tipo: "desconhecido", nome }
}

// Palavra inteira: "queijo" casa com "queijo branco", mas "ovo" não casa com "novo".
function contemPalavra(texto: string, palavra: string): boolean {
  return ` ${texto} `.includes(` ${palavra} `)
}

function grupoDoTexto(texto: string, kb: KnowledgeBase): string | undefined {
  const n = normalizar(texto)
  return kb.gruposEvitar.find((grupo) =>
    grupo.palavras
      .map(normalizar)
      .filter((palavra) => palavra !== "")
      .some((palavra) => contemPalavra(n, palavra)),
  )?.id
}

export function resolverEvitar(texto: string, kb: KnowledgeBase): EvitarItem {
  const alimento = identificarAlimento(texto, kb)
  if (alimento.tipo === "alimento") return { tipo: "alimento", valor: alimento.id }

  const grupo = grupoDoTexto(texto, kb)
  if (grupo) return { tipo: "grupo", valor: grupo }

  return { tipo: "texto", valor: texto }
}
