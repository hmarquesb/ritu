import { textosLanding } from "@config/textos-landing"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import type { estadoDaEntrada } from "@/core/accounts/entrada"
import type { SugestaoNaTela } from "@/core/conversation/visao"
import { ChamadaFinal } from "./chamada-final"
import { ConversaDeExemplo } from "./exemplo"
import { LandingSecoes } from "./secoes"

// Blocos prontos: a montagem a partir da base é testada em src/app/_lib/exemplo.test.ts.
const exemplo: SugestaoNaTela[] = [
  {
    posicao: 1,
    tipo: "refeicao",
    titulo: "Papa de arroz branco com canela",
    como_fazer: "Cozinhar arroz branco até virar papa.",
    itens: [{ alimento_id: "arroz-branco", nome: "Arroz branco", verbos: [], incerto: false }],
    verbos: [],
    motivo: "",
    novidade: false,
    podeTrocar: false,
  },
]
const acao = async () => undefined
const estado = (p: { google: boolean; demosHoje: number }): ReturnType<typeof estadoDaEntrada> => {
  const demo = p.demosHoje < 10
  return demo ? { demo, google: p.google } : { demo, google: p.google, aviso: "demo_limite_global" }
}

describe("ConversaDeExemplo", () => {
  const html = renderToStaticMarkup(<ConversaDeExemplo sugestoes={exemplo} />)

  it("mostra os blocos recebidos", () => {
    expect(html).toContain("Papa de arroz branco com canela")
    expect(html).toContain("Cozinhar arroz branco até virar papa.")
  })

  it("é um figure com figcaption, sem log e sem nada tocável", () => {
    expect(html).toContain("<figure")
    expect(html).toContain(`<figcaption`)
    expect(html).not.toContain('role="log"')
    expect(html).not.toContain("<button")
    expect(html).not.toContain("<a ")
    expect(html).toContain(textosLanding.exemplo.aviso)
  })
})

describe("LandingSecoes", () => {
  it("tem os cinco h2 em ordem", () => {
    const html = renderToStaticMarkup(
      <LandingSecoes
        estado={estado({ google: true, demosHoje: 0 })}
        exemplo={exemplo}
        acaoDemo={acao}
        acaoGoogle={acao}
      />,
    )
    const titulos = [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map((m) => m[1])
    expect(titulos).toEqual([
      "Como funciona",
      "Uma conversa de exemplo",
      "O que ele faz / O que ele não faz",
      "Por dentro",
      "Quer ver com os seus olhos?",
    ])
    expect(html).toContain('id="conheca"')
    expect(html).toContain('href="/bastidores#mcp"')
  })
})

describe("ChamadaFinal", () => {
  const render = (p: { google: boolean; demosHoje: number }) =>
    renderToStaticMarkup(<ChamadaFinal estado={estado(p)} acaoDemo={acao} acaoGoogle={acao} />)

  it("com demonstração, mostra o botão da demonstração", () => {
    expect(render({ google: false, demosHoje: 0 })).toContain("Testar com perfil de demonstração")
  })

  it("sem demonstração e com Google, só Entrar com Google", () => {
    const html = render({ google: true, demosHoje: 10 })
    expect(html).toContain("Entrar com Google")
    expect(html).not.toContain("Testar com perfil")
  })

  it("sem os dois, só o texto do estado", () => {
    const html = render({ google: false, demosHoje: 10 })
    expect(html).not.toContain("<button")
    expect(html).not.toContain("<form")
    expect(html).toContain("hoje")
  })
})
