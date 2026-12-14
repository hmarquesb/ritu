---
title: Busca: nomes de alimento e cobertura por estado
status: implemented
implemented: 1b333db
entrega: 5
created: 2026-12-14
---

# Busca: nomes de alimento e cobertura por estado

> O Ritu passa a reconhecer os alimentos do jeito que as pessoas escrevem (plural, quantidade antes, "fresco" depois, "chá de" uma erva) e ganha dois evals determinísticos da busca: reconhecimento de nomes e cobertura por estado do que vai para o contexto do agente.

## Contexto

`identificarAlimento` só casava o nome exato normalizado com o id, o nome ou um sinônimo da base. "maçãs", "um pouco de gengibre" ou "chá de camomila" viravam desconhecidos: não entravam em Minha casa, não subiam no ranking (`config/ranking.ts`, `casa.confirmado`) e não eram filtrados em "não como" e "evitar". Também não havia medida de quanto o contexto do agente cobre os estados da pessoa; o eval com LLM só mostrava falhas como "Algo que aquece" e "Algo que refresca".

## Objetivo

- Num conjunto de 46 formas comuns, os 41 alimentos da base são reconhecidos (antes, 20) e os 5 que não são da base continuam desconhecidos.
- A cobertura por estado do contexto tem número, piso e meta: hoje 274 de 308 (89,0%), piso 88%, meta 95%.

## Escopo

- **Dentro:** `identificarAlimento` com formas reduzidas; sinônimo "açafrão" em `curcuma`; `evals/det/base/nomes.eval.ts`; `evals/det/acompanhante/busca.eval.ts`; linhas em `QA.md` e `evals/det/mapa.ts`.
- **Fora:** levar a cobertura à meta (mudança no ranking, spec seguinte); nomes genéricos que servem a mais de um item ("feijão", "queijo"); alimentos que a base não tem.

## Necessidade de negócio

A promessa do Ritu é responder com o que a pessoa tem em casa. Um item não reconhecido some da casa e da ordenação, e a resposta piora sem que ninguém veja.

## Critérios de aceite

- [x] Formas tentadas, nesta ordem, cada uma ainda precisando casar exato com um nome da base: a original; sem quantidade, artigo, unidade ou "chá de"/"pacote de"; sem "fresco" ou "maduro" no fim; e cada uma no singular.
- [x] Singular pelas regras regulares: `-ões`/`-ães`/`-ãos` → `-ão`, `-ais` → `-al`, `-éis` → `-el`, `-óis` → `-ol`, `-res`/`-zes` → sem `-es`, `-s` → sem `-s`; palavras de ligação e palavras de até 3 letras ficam como estão.
- [x] "leite de coco" não vira "leite"; "bananna" continua desconhecido (nada de semelhança aproximada).
- [x] `nomes.eval.ts`: 46 casos passam.
- [x] `busca.eval.ts`: cobertura ≥ 88%, com as lacunas listadas na falha.
- [x] Gates: testes, evals determinísticos, lint, typecheck, `base:check`.

## O que fazer

- Mudar só `identificarAlimento`; quem a usa (Intérprete, toques da casa e do perfil, `ayurveda.alimento`, `resolverEvitar`) ganha junto.

## O que não fazer

- Semelhança aproximada (distância de edição): troca um alimento por outro.

## Decisões

| Decisão | Opção escolhida | Racional |
| ------- | --------------- | -------- |
| Plural | Regras regulares do português, com casamento exato depois | Sem falso positivo: a forma reduzida ainda precisa ser um nome da base |
| "açafrão" | Sinônimo de cúrcuma | É o nome comum no Brasil; a base não tem o açafrão verdadeiro |
| Piso da cobertura | 88%, meta 95% | Trava regressão agora; a meta fica para a spec do ranking |

## Contratos

- **Cria:** `singularDaPalavra(palavra: string): string` em `src/core/knowledge/identificar.ts`.
- **Usa:** `identificarAlimento` (002), `montarCandidatos` e `cortarParaOContexto` (010), `qualidadesDoMomento` (002).

## Evals

- Determinísticos novos: `evals/det/base/nomes.eval.ts` e `evals/det/acompanhante/busca.eval.ts`.
- Com LLM: nenhum caso novo; o próximo checkpoint mede o efeito.

## Nível das partes

Tudo mecânica.

## Dependências

- Specs 002 e 010.

## Riscos e trade-offs

- O conjunto de 46 formas foi montado junto com a mudança; vale crescer com frases reais da conversa.
