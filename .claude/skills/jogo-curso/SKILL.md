---
name: jogo-curso
description: Estrutura do curso do jogo de idiomas (currículo por idioma com fonte, edição e seção; repertório; lacunas). Use antes de escrever fala, missão ou NPC que deva ensinar algo, ao ligar evidência da conversa a um objetivo, ou quando pedirem "o que falta ensinar", "preparação para a prova/viagem".
---
# Curso (currículo versionado)

Regras e fontes: `docs/curriculo/README.md`. Mede o que o jogo oferece, não certifica o jogador (T-15).

**Perguntar, não ler:** `npm run curriculo` (resumo e matriz em `docs/curriculo/matriz.md`) · `npm run curriculo -- ja` (cada item: estado no jogo e fonte) · `npm run curriculo -- ja --ate 800` (repertório da sequência até a ordem 800, ex. Irodori A1 lições 1–8).

**Objetivos:** `curriculoDe(lang)` e `itemCurriculo(id)` em `src/content/curriculo/index.ts`. Id `<idioma>.<tipo>.<slug>`, estável; cada item tem `fontes[{fonte, secao}]`, `exames[{…, interpretacao}]`, `formas`/`romanizacao`/`pt` para casar com a fala.

**Evidência do jogador** (conversa livre): `src/core/conversa/motor.ts` › `resumoItens`, `niveisPorItem`, `lacunas` sobre `EvidenciaCurriculo` (visto · entendido · recuperado · reutilizado; iniciativa; apoios). Revisões pendentes: `vocab.ts` › `dueWords`.

**Ao escrever conteúdo:**
1. Escolha 1–2 itens "falta" da matriz no ponto atual da sequência (o NPC tem motivo para falar disso).
2. Use as `formas` do item na fala e peça uma delas em `producoes`; rode `npm run lexico` (skill `jogo-aprender`).
3. Rode `npm run curriculo`: o item passa a "só ouve" ou "ouve e diz". Commit junto com a matriz.

**Mudar o currículo:** novo item com id novo e fonte + seção conferidas na web; nunca inventar edição ou unidade (sem confirmação, diga na `edicao`/`nota`). Associação a exame que é nossa: `interpretacao: true`. Suba a `versao`.
