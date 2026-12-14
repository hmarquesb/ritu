---
title: Site para quem avalia: erro registrado, exemplo preenchido e endereço no ar
status: implemented
implemented: 126efd6
entrega: 5
created: 2026-12-14
---

# Site para quem avalia: erro registrado, exemplo preenchido e endereço no ar

> Três correções que um avaliador vê no primeiro minuto: a conversa que cai na resposta segura passa a deixar o código do erro no log, a conversa de exemplo da landing sai sem lacunas cruas e o README, o sitemap e o `metadataBase` passam a usar o endereço do site.

## Contexto

Num teste de 14/12/2026 no site publicado (`39ee0a1`), navegando como alguém que chega pelo README:

- Toda conversa voltou com a resposta segura ("Não cheguei a uma resposta em que eu confie…"), em poucos segundos, com 0 tokens em Como pensei. `rodar()` em `conversar.ts` engole o erro e só loga `resposta_segura` com `motivo: erro_na_conversa`, sem dizer qual erro foi. Não dá para achar a causa pelos logs.
- O card do preparo na conversa de exemplo da landing mostrava `{gordura}`, `{tempero}`, `{base}`, `{liquido}` e `{adocante}` no como fazer: `exemplo.tsx` trocava só `{base}` e `{tempero}` do título e usava `passos` cru. Além disso, a abóbora estava no mingau, que não tem vaga para ela.
- O README mostrava "No ar em breve.", porque `publico.siteUrl` continuava `null` (DEPLOY.md, passo 11). O mesmo `null` deixa o sitemap vazio, o robots sem sitemap e o `metadataBase` indefinido (imagem do link quebrada em prévias).

## Objetivo

- Quando a conversa cai na resposta segura por um erro, o log diz qual erro foi, sem texto da pessoa.
- A conversa de exemplo da landing mostra título e como fazer preenchidos como numa resposta de verdade.
- O README, o sitemap, o robots e o `metadataBase` usam `https://ritu-wheat.vercel.app`.

## Escopo

- **Dentro:** `codigoDoErro` em `src/core/errors.ts`; `erro.codigo` no log `resposta_segura` de `conversar.ts` (erro_na_conversa) e `continuar.ts` (erro_na_retomada); `exemploDaLanding` com a função de cada ingrediente; a montagem dos blocos sai do componente para `src/app/_lib/exemplo.ts` (o componente não importa código do core, R4) e usa `tituloDoPreparo` e `passosDoPreparo`; `LandingSecoes` e `ConversaDeExemplo` recebem os blocos prontos; `publico.siteUrl`; os dois READMEs gerados por `npm run readme`.
- **Fora:** a causa da falha da conversa em produção (depende do log novo ou do Grafana); smoke de conversa na CI; o vídeo demo do README (spec própria, depois que a conversa funcionar).

## Necessidade de negócio

O Ritu é a vitrine do processo seletivo da CSU Digital. Quem avalia abre o README, entra no site e manda uma pergunta. Hoje ele não acha o link, vê um card com lacunas e recebe a resposta segura.

## Critérios de aceite

- [ ] `codigoDoErro(e)` devolve o `code` de um RituError (também de outra cópia do módulo, pela marca global), senão o `name` do Error quando casa com `^[A-Za-z][A-Za-z0-9_]{0,39}$`, senão `desconhecido`. Nunca a mensagem.
- [ ] `resposta_segura` com `motivo: erro_na_conversa` e com `motivo: erro_na_retomada` leva `erro.codigo`; o teste confere que a mensagem do erro não aparece no log.
- [ ] `exemploDaLanding` usa `arroz-papa` com `arroz-branco` (base) e `canela` (tempero); o card mostra "Papa de arroz branco com canela" e o como fazer sem `{…}`; o texto do agente fala em "arroz papa com uma pitada de canela".
- [ ] `publico.siteUrl` = `https://ritu-wheat.vercel.app`; o bloco `site` do README é "Experimente: …" e Bastidores vira link.
- [ ] `npm test`, lint, typecheck e o resto da CI passam.

## O que fazer

- Registrar o código do erro na saída segura, dentro da lista fechada de atributos (`erro.codigo` já existe).
- Montar o exemplo da landing com o mesmo preenchimento de lacunas das respostas.
- Preencher `siteUrl` e rodar `npm run readme`.

## O que não fazer

- Logar a mensagem ou a pilha do erro: pode trazer o que a pessoa escreveu.
- Mudar a base (`data/`) ou o texto de outras seções da landing.

## Decisões

| Decisão | Opção escolhida | Racional |
| ------- | --------------- | -------- |
| O que logar do erro | `code` do RituError ou `name` da classe | Diz o tipo de falha (cota, rede, banco) sem texto livre; cabe na lista fechada de atributos |
| Preparo do exemplo | `arroz-papa` (base arroz branco, tempero canela) | Usa só o que o perfil de demonstração tem em casa e cabe nas vagas do preparo; o mingau pedia um líquido que a casa não tem e a abóbora não tinha vaga |
| Endereço do site | `https://ritu-wheat.vercel.app` | É o domínio de produção da Vercel e o que o About do GitHub já mostra |

## Contratos

- **Cria:** `codigoDoErro(e: unknown): string` em `src/core/errors.ts`. `sugestoesDoExemplo(kb)` em `src/app/_lib/exemplo.ts`. `exemploDaLanding.sugestoes[].ingredientes` passa a ser `{ id, funcao }[]`. `LandingSecoes` troca `kb` por `exemplo: SugestaoNaTela[]` e `ConversaDeExemplo` recebe `sugestoes`.
- **Usa:** `tituloDoPreparo` e `passosDoPreparo` (`src/core/knowledge/lacunas.ts`); log `resposta_segura` e atributo `erro.codigo` (OBSERVABILITY.md §3); blocos do README (024).

## Evals

Nenhum: não toca agente, prompt, tool nem base.

## Nível das partes

- **nucleo** (Sonnet): o log da saída segura.
- **tela** (Sonnet): a conversa de exemplo da landing.
- **conteudo** (Opus): a frase do agente na conversa de exemplo.

## Leitura para a construção

- `DEPLOY.md` passo 11: `siteUrl` e `npm run readme`.
- `.specs/024-landing-e-readme.md`: conversa de exemplo e blocos do README.

## Dependências

- 007 (preparos e lacunas), 015 (logs e atributos), 024 (landing e README).

## Riscos e trade-offs

- O `name` de alguns erros de biblioteca é genérico (`Error`); nesse caso o log diz pouco, mas já separa erro nosso de erro de fora.
- O domínio `ritu-wheat.vercel.app` muda se o projeto ganhar domínio próprio; aí basta trocar `siteUrl` e rodar `npm run readme`.
