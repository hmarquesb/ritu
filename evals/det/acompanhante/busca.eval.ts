import { describe, expect, it } from "vitest"
import { filtroVazio } from "@/core/knowledge/filtros"
import { qualidadesDoMomento } from "@/core/knowledge/momento"
import { type Estado, MOMENTOS_DO_DIA, type MomentoDoDia } from "@/core/knowledge/vocab"
import { cortarParaOContexto, montarCandidatos } from "@/core/ranking/candidatos"
import type { Candidato } from "@/core/ranking/tipos"
import { getContainer } from "@/infra/container"

const kb = getContainer().knowledge

// Cobertura da busca: para cada estado (sozinho ou com outro de eixo diferente), cada momento do dia e
// cada tipo (refeição e chá), o que vai para o contexto do agente traz ao menos um candidato que
// contribui com uma qualidade que o estado favorece. Se não traz, o agente não tem como atender.
// O piso trava regressão; a meta é a que a busca deve alcançar.
const PISO = 0.88
const META = 0.95

function combinacoes(): Estado[][] {
  const unicos = kb.estados.map((e) => [e.id])
  const pares = kb.estados.flatMap((a, i) =>
    kb.estados.slice(i + 1).flatMap((b) => (a.eixo === b.eixo ? [] : [[a.id, b.id]])),
  )
  return [...unicos, ...pares]
}

type Lacuna = { estados: Estado[]; momento: MomentoDoDia; tipo: string; faltou: Estado }
type Medida = { total: number; lacunas: Lacuna[] }

function contextoDe(estados: Estado[], momento: MomentoDoDia): Candidato[] {
  return cortarParaOContexto(
    montarCandidatos(
      {
        qualidades: qualidadesDoMomento({ estados }, kb),
        estados,
        momento_do_dia: momento,
        filtro: filtroVazio,
        restricoes: [],
        casa: { confirmados: [], incertos: [] },
        preferencias: [],
        sugeridos_hoje: [],
      },
      kb,
    ),
  )
}

function cobre(candidatos: Candidato[], estado: Estado): boolean {
  const favorece = kb.estados.find((e) => e.id === estado)?.favorecer ?? []
  return candidatos.some((c) => c.contribui.some((g) => favorece.includes(g)))
}

function medirMomento(estados: Estado[], momento: MomentoDoDia, medida: Medida): void {
  const contexto = contextoDe(estados, momento)
  for (const tipo of ["refeicao", "cha"] as const) {
    const doTipo = contexto.filter((c) => c.tipo === tipo)
    if (doTipo.length === 0) continue
    for (const estado of estados) {
      medida.total++
      if (!cobre(doTipo, estado)) medida.lacunas.push({ estados, momento, tipo, faltou: estado })
    }
  }
}

function medirCobertura() {
  const medida: Medida = { total: 0, lacunas: [] }
  for (const estados of combinacoes()) {
    for (const momento of MOMENTOS_DO_DIA) medirMomento(estados, momento, medida)
  }
  const { total, lacunas } = medida
  return { total, lacunas, cobertura: (total - lacunas.length) / total }
}

describe("cobertura da busca por estado", () => {
  const { total, lacunas, cobertura } = medirCobertura()

  it(`cobertura acima do piso (${PISO * 100}%; meta ${META * 100}%)`, () => {
    const resumo = lacunas
      .map((l) => `${l.estados.join("+")} @${l.momento} ${l.tipo}: nada para ${l.faltou}`)
      .join("\n")
    console.info(
      `cobertura por estado: ${total - lacunas.length}/${total} (${(cobertura * 100).toFixed(1)}%)`,
    )
    expect(cobertura, resumo).toBeGreaterThanOrEqual(PISO)
  })
})
