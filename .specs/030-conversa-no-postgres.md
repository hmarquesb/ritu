---
title: Conversa no Postgres: intenções gravadas sem sql.array
status: implemented
implemented: 05719a0
entrega: 5
created: 2026-12-14
---

# Conversa no Postgres: intenções gravadas sem sql.array

> Toda conversa com texto caía na resposta segura em produção porque gravar as intenções do run usava `sql.array()`, que o driver `postgres` v4 tirou. A correção passa o array como está, um teste de contrato cobre a gravação das intenções no banco e o código do erro no log passa a trazer o código fixo da biblioteca.

## Contexto

Com o log da 029, o Grafana mostrou `resposta_segura` com `erro.codigo = "Error"` na conversa de 14/12/2026 às 16h31 (deploy de `126efd6`): o Intérprete respondeu, e o run falhou cerca de 25 ms depois, sem nenhum passo do Acompanhante.

Reproduzido localmente com Postgres 16 e as migrações, o modo de E2E para o resto e o Intérprete roteirizado: `seguirCaminho` chama `stores.runs.atualizar(..., { caminho, intencoes })`, e `paraAtualizacao` em `src/infra/db/runs.ts` monta `sql.array(intencoes, 1009)`. No `postgres` 4.1.1 (o do lockfile desde a 001), `sql.array()` lança `Error` com `code: "ARRAY_REMOVED"` ("sql.array() is removed in v4, pass the array as it is"). Os testes e o E2E usam os stores em memória, e o contrato de runs não grava `intencoes` num `atualizar`, por isso nada pegou antes.

O `codigoDoErro` da 029 devolveu só o nome da classe (`Error`), que não dizia de onde vinha.

## Objetivo

- A conversa com texto chega ao Acompanhante em produção.
- O contrato de runs cobre a gravação das intenções, nos stores em memória e no Postgres.
- O código do erro no log diz qual falha de biblioteca foi, ainda sem texto da pessoa.

## Escopo

- **Dentro:** `paraAtualizacao` em `src/infra/db/runs.ts` (o array vai como está; a coluna `text[]` dá o tipo); um caso no contrato `test/contracts/runs.contract.ts`; `codigoDoErro` em `src/core/errors.ts` junta ao nome o `code` da biblioteca quando ele só tem maiúsculas, dígitos e `_`.
- **Fora:** smoke de conversa na CI (fica como sugestão); o vídeo demo do README.

## Necessidade de negócio

Quem avalia o Ritu para a CSU Digital entra no site e manda uma pergunta. Hoje recebe sempre a resposta segura.

## Critérios de aceite

- [ ] `runs.atualizar` grava `intencoes` com itens e com a lista vazia, no Postgres e em memória; o caso novo falha no Postgres sem a correção.
- [ ] Nenhum `sql.array` em `src/`.
- [ ] `codigoDoErro` devolve `Error:ARRAY_REMOVED` para o erro do driver e `PostgresError:23505` para um erro do banco; um `code` com texto livre fica de fora. O resultado cabe nos 64 caracteres de um atributo.
- [ ] A mensagem sugerida da demonstração, no modo de E2E com os stores do Postgres, termina em `waiting_for_approval` com as propostas.
- [ ] `npm test`, `npm run test:db`, eval:det, lint, typecheck e a CI passam; depois do deploy, uma conversa no site responde sem a resposta segura.

## O que fazer

- Trocar `sql.array(valor, OID_TEXT_ARRAY)` pelo próprio array.
- Acrescentar o caso ao contrato de runs.
- Acrescentar o código de biblioteca ao `codigoDoErro`.

## O que não fazer

- Logar a mensagem ou a pilha do erro.
- Atualizar ou trocar o driver.

## Decisões

| Decisão | Opção escolhida | Racional |
| ------- | --------------- | -------- |
| Como gravar `text[]` | O array como está | É o que o driver v4 pede; o `insert` de runs já faz assim (`${r.intencoes}::text[]`) |
| Onde testar | Contrato de runs | Roda nos dois stores; o Postgres entra no job `db` da CI |
| Formato do código | `Nome:CODIGO`, com o código em `^[A-Z0-9_]{1,23}$` | Códigos de biblioteca e SQLSTATE são fixos; com o nome (até 40), cabe no limite de 64 |

## Contratos

- **Muda:** `codigoDoErro(e)` pode devolver `Nome:CODIGO`.
- **Usa:** `RunRepository.atualizar`; log `resposta_segura` e atributo `erro.codigo`.

## Evals

Nenhum: não toca agente, prompt, tool nem base.

## Nível das partes

- **mecanica** (Haiku): a gravação das intenções e o teste.
- **nucleo** (Sonnet): o código do erro.

## Leitura para a construção

- `.specs/029-site-para-avaliador.md`: o log da saída segura.
