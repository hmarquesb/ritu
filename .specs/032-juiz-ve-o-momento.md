---
title: Juiz vê o momento: linhas dos estados na revisão do motivo
status: draft
entrega: 5
created: 2026-12-14
---

# Juiz vê o momento: linhas dos estados na revisão do motivo

> Depois da 031 o tempo deixou de derrubar a conversa, mas "acordei com frio e agitada, o que eu como?" ainda termina na resposta segura: o Juiz reprova as duas versões por `motivo_sem_base`. O motivo fala do momento, e o Juiz não recebe as linhas do momento. Ele passa a recebê-las, e o Como pensei para de dizer "corrigido" na última reprovação.

## Contexto

Teste como avaliador no site em 14/12/2026, depois do deploy de `486338d`, no perfil de demonstração:

- "estou com frio, o que eu como no jantar?": resposta com sugestões em ~17 s.
- "acordei com frio e agitada, o que eu como?": resposta segura em ~27 s. No Grafana, o reforço `gemini-3.6-flash` deu `timeout` e trocou para `gemini-3.5-flash-lite` (a 031 funcionou), e o Juiz reprovou a primeira e a segunda versão por `motivo_sem_base`. Na métrica `ritu_juiz_reprovacoes_total` dos últimos 30 dias, `motivo_sem_base` é o único motivo que aparece.

No código:

- O prompt do Acompanhante (v8) pede o motivo "sobre por que a sugestão serve ao momento (momento.presentes, momento.buscadas)".
- O código monta `linhas_base` da sugestão só com a linha do candidato (`completar.ts`), e o Juiz recebe em `<linhas_da_base>` só essa linha e as dos itens: gunas e verbos do alimento ou do preparo.
- As linhas do momento (`estados:com_frio`, `estados:agitada`, com `presentes`, `favorecer` e `evitar`) ficam em `dados.qualidades.linhas_base` e não chegam ao Juiz. Um motivo como "assenta quem está agitada" não tem, para o Juiz, linha que o sustente.
- O texto do motivo não vai para os logs, então a causa é inferida do código e do padrão (só a pergunta com "agitada" reprovou), não do trecho que o Juiz apontou.

Em Como pensei, toda reprovação do Juiz leva a marca "corrigido no passo seguinte", também a última, depois da qual o run entrega a resposta segura.

## Objetivo

- O Juiz confere o motivo contra o momento e contra a base citada.
- O Como pensei não diz que corrigiu o que não corrigiu.

## Escopo

- **Dentro:** `montarEntradaDoJuiz` e `linhasDaBase` em `src/core/agents/judge/entrada.ts`; o parâmetro `momento` de `Judge.julgar`; `juiz-do-run.ts` passa `dados.qualidades.linhas_base`; o juiz roteirizado de teste; `corpoDoJuiz` em `src/core/como-pensei/linha-do-tempo.ts` e a frase `revisao.reprovadaNoFim`.
- **Fora:** o prompt do Juiz (`juiz.v1`) e o do Acompanhante; os motivos que reprovam; logar o trecho apontado; o vídeo do README.

## Necessidade de negócio

Quem avalia o Ritu para a CSU Digital tende a escrever como se sente com mais de um estado ("com frio e agitada"). Hoje essa mensagem cai na resposta segura, e o Como pensei ainda diz que a reprovação foi corrigida.

## Critérios de aceite

- [ ] `<linhas_da_base>` traz primeiro as linhas do momento (estados e incômodo), sem repetir, e depois as citadas pela saída; sem momento, fica como antes.
- [ ] `juiz-do-run` passa ao Juiz `dados.qualidades.linhas_base`.
- [ ] Em Como pensei, uma reprovação seguida de outra leitura do Juiz continua "Revisei a resposta e pedi outra versão." com a marca "corrigido no passo seguinte"; a última leitura reprovada vira "Revisei a resposta de novo e não aprovei.", sem marca.
- [ ] `npm test`, `npm run test:db`, eval:det, lint, typecheck, jscpd e a CI passam; depois do deploy, "acordei com frio e agitada, o que eu como?" responde no site sem a resposta segura, ou, se ainda cair nela, o Como pensei mostra a última reprovação sem "corrigido".

## O que fazer

- `linhasDaBase(saida, momento, kb)`: refs do momento antes das da saída, sem repetir.
- `Judge.julgar({ ..., momento })` e `montarEntradaDoJuiz({ ..., momento })`.
- `corpoDoJuiz(e, ctx)`: compara `e.ordem` com a maior ordem das etapas `juiz` do run.

## O que não fazer

- Mudar o prompt do Juiz sem um eval de LLM: aqui só entram dados que a regra `motivo_sem_base` já pede.
- Afrouxar o Juiz tirando `motivo_sem_base` dos graves.
- Logar texto da mensagem, da resposta ou do trecho apontado.

## Decisões

| Decisão | Opção escolhida | Racional |
| ------- | --------------- | -------- |
| Onde pôr o momento | Dentro de `<linhas_da_base>`, antes das citadas | A regra `motivo_sem_base` já manda conferir contra essas linhas; não pede prompt novo |
| Prompt do Juiz | Sem mudança | Mudar o prompt pede eval de LLM; os dados do momento bastam para a regra atual |
| Última reprovação | Frase própria, sem marca | Depois dela não há passo seguinte; a resposta segura vem logo abaixo |

## Contratos

- **Muda:** `Judge.julgar` ganha `momento?: string[]`; a entrada do Juiz ganha as linhas do momento.
- **Usa:** `MomentoQualidades.linhas_base`; `linhaParaOJuiz` para `estados:` e `incomodos:`.

## Evals

Nenhum novo no eval:det. Vale rodar `npm run eval:llm` no caso `c1-01-frio-agitada` com a chave do Gemini, para ver o Juiz com o momento.

## Nível das partes

- **nucleo** (Sonnet): entrada do Juiz e `juiz-do-run`.
- **mecanica** (Haiku): textos de Como pensei e o juiz de teste.

## Leitura para a construção

- `.specs/031-tempo-da-conversa.md`: o teste que achou o problema.
- `.specs/013-guardrails-e-juiz.md`: o Juiz e os seus motivos.
