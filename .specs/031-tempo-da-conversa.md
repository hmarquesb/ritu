---
title: Tempo da conversa: troca de modelo no timeout e tempo próprio para a correção
status: implemented
implemented: 486338d
entrega: 5
created: 2026-12-14
---

# Tempo da conversa: troca de modelo no timeout e tempo próprio para a correção

> Depois da 030 a conversa chega ao Acompanhante, mas ainda termina na resposta segura quando o passo de correção estoura o tempo. Um timeout passa a trocar de modelo em vez de repetir o mesmo, o trecho para quando não sobra tempo para um passo, e a nova tentativa pedida pelo Juiz ganha o seu próprio tempo.

## Contexto

Teste como avaliador no site em 14/12/2026, depois do deploy de `0e540a8`, no perfil de demonstração:

- "estou com frio, o que eu como no jantar?": o Acompanhante entregou, o Juiz pediu outra versão, e o reforço (`gemini-3.6-flash`) deu `timeout` duas vezes. Resposta segura com motivo `juiz`, 25,1 s no total.
- "acordei com frio e agitada, o que eu como?": `finalizar` achou um ingrediente que não está em casa; no passo seguinte `gemini-3.5-flash-lite` deu `timeout` duas vezes, 20 ms uma da outra. Resposta segura com motivo `timeout`.

No código:

- `ativo_ms` soma os trechos do run, e o orçamento é `timeoutTrechoMs` (25 s) para o run todo. A nova tentativa do Juiz continua o mesmo checkpoint e fica só com o que sobrou, às vezes poucos segundos.
- Em `tratarFalha` (loop), um `timeout` repete uma vez no mesmo modelo. A repetição recebe `max(1, restante)` ms, então já nasce sem tempo: o segundo `timeout` 20 ms depois é isso.
- O fornecedor do router devolve de novo o mesmo modelo depois de um `timeout`, porque só a cota e o 429 o tiram da fila.

## Objetivo

- Um modelo que não respondeu a tempo dá a vez ao próximo do papel, dentro do mesmo passo.
- Nenhuma chamada de modelo sai com menos tempo do que um passo precisa.
- A correção pedida pelo Juiz tem tempo para rodar, e o run inteiro continua cabendo nos 60 s da rota.

## Escopo

- **Dentro:** `tratarFalha` e o orçamento do trecho em `src/core/runs/loop.ts`; o fornecedor de `src/core/llm/router.ts` (motivo `timeout` e rotas lentas puladas na sequência); `tempo_extra_ms` no checkpoint; `tempo_extra_ms` na nova tentativa de `juiz-do-run.ts`; `tempoMinimoDoPassoMs` em `config/loop.ts`, `tempoDaNovaTentativaMs` em `config/juiz.ts`; a frase da troca por timeout em Como pensei; o fornecedor fixo de teste.
- **Fora:** ordem dos modelos por papel; `timeoutTrechoMs` e `timeoutPassoMs`; o `chamarComPapel` do apoio e do Juiz; smoke de conversa na CI; o vídeo do README.

## Necessidade de negócio

Quem avalia o Ritu para a CSU Digital manda uma pergunta no site. Hoje a conversa roda, mas costuma terminar na resposta segura quando o modelo demora.

## Critérios de aceite

- [ ] No loop, um `timeout` conta a chamada e troca para o próximo modelo do papel, com a etapa `troca_de_modelo` de resumo `timeout`; sem outro modelo, o passo termina em erro `timeout` (não `sem_modelo`).
- [ ] Os outros erros do modelo ainda repetem uma vez no mesmo modelo.
- [ ] Com menos de `tempoMinimoDoPassoMs` (4 s) no orçamento, o trecho termina em limite `tempo` sem chamar o modelo, e uma falha não repete nem troca.
- [ ] O fornecedor do router pula, na mesma sequência, a rota que deu `timeout`, sem mexer na cota; um fornecedor novo começa de novo pelo primeiro modelo.
- [ ] A nova tentativa do Juiz tem pelo menos `tempoDaNovaTentativaMs` (18 s) a partir dela: com o trecho quase no fim, o passo da correção sai com `timeoutPassoMs`.
- [ ] Como pensei mostra "Troquei de modelo: o anterior demorou demais." na troca por timeout.
- [ ] `npm test`, `npm run test:db`, eval:det, lint, typecheck, jscpd e a CI passam; depois do deploy, as duas mensagens do contexto respondem no site sem a resposta segura, ou o Como pensei mostra a troca por timeout.

## O que fazer

- `tempoRestante(amb)`: `timeoutTrechoMs + tempo_extra_ms - ativo`, usado no limite e no timeout do passo.
- `tratarFalha`: conta a chamada; sem tempo, encerra; `timeout` troca; os outros repetem uma vez.
- Fornecedor: conjunto de rotas lentas e motivo da troca `cota | 429 | timeout`.
- Juiz: `tempo_extra_ms = max(atual, ativo + tempoDaNovaTentativaMs - timeoutTrechoMs)`.

## O que não fazer

- Aumentar o teto do run além dos 60 s da rota.
- Marcar o modelo lento como esgotado no ledger: lentidão não é cota.
- Logar texto da mensagem.

## Decisões

| Decisão | Opção escolhida | Racional |
| ------- | --------------- | -------- |
| O que fazer no timeout | Trocar de modelo | Repetir no mesmo modelo já nasce sem tempo e costuma demorar igual |
| Tempo da correção | 18 s a partir da nova tentativa | Intérprete (~3 s) + trecho (25 s) + Juiz (~3 s) + correção (18 s) + Juiz (~3 s) ≈ 52 s, abaixo dos 60 s da rota |
| Piso do passo | 4 s | Abaixo disso a chamada falha por tempo antes de responder; no Grafana, a mediana do `gemini-3.1-flash-lite` é 1,6 s e o p90, 10,8 s |
| Ordem dos modelos | Sem mudança | Os dados de latência por modelo ainda são poucos; a troca no timeout já usa a ordem atual |

## Contratos

- **Muda:** `Checkpoint.tempo_extra_ms?`; `MotivoDaTroca` ganha `timeout` (fornecedor, `Troca`, etapa `troca_de_modelo`, log `troca_de_modelo`, métrica `ritu_llm_troca_de_modelo_total`).
- **Usa:** `FornecedorDeModelo.falhou`; `loop.timeoutTrechoMs`, `loop.timeoutPassoMs`.

## Evals

Nenhum novo: o eval:det roda igual; o comportamento do agente não muda.

## Nível das partes

- **nucleo** (Sonnet): loop, fornecedor e Juiz.
- **mecanica** (Haiku): textos, config e fornecedor fixo.

## Leitura para a construção

- `.specs/030-conversa-no-postgres.md`: o teste que achou o problema.
- `.specs/006-modelos-e-cotas.md`: papéis, router e troca de modelo.
