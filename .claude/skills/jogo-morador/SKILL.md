---
name: jogo-morador
description: Criar, portar ou aprofundar um morador (NPC) do jogo de idiomas e dar consequência ao que ele lembra. Use para "novo personagem", "NPC", "o morador X devia lembrar", ou ao portar alguém do jogo antigo.
---
# Morador

**Contexto mínimo (não leia `src/content/<cidade>.ts` inteiro):**
- `npm run fatia -- <quem>` · falas, escolhas e flags só dele (`--nivel B1`, `--cidade`).
- `npm run consequencias` · escolhas que ninguém lembra e escolhas que só quem gravou lembra. `-- <flag>` mostra quem grava e quem reage.
- Elenco, ordem de produção e premissa: vault `roteiro/inicio.md` e skill `jogo-premissa`.

**1. Portar antes de inventar.** Procure o morador em `docs/inventario/jogo-antigo.json` e no legado (`~/idiomas/src/lib/rpg`, só leitura). Se existe, porte nome, rotina e falas com mp3 sem mudar o texto (o mp3 é achado pelo texto exato). Nome novo não pode colidir com o elenco do legado (ex.: Jonas, Hanna, Klara já colidem: veja `roteiro/inicio.md`).

**2. Ficha (cabe numa linha por item, em `conteudo/<cidade>/` no vault):**
papel e lugar · rotina por dia da semana · o que sabe e a quem encaminha quando não sabe · um favor que pede e um gosto que menciona · tratamento (du/Sie, tu/vous) e quando oferece o du · voz e perfil de gestos (`src/content/elenco.ts`).

**3. Consequência (a parte que mais falta).** Pegue uma linha de `npm run consequencias` e siga até a pessoa afetada: quem lembra, onde o jogador percebe e que ação nova abre. Lembrar = fala com `if: '<flag>'` em outro morador, nunca só no autor. Recusa deixa marca, não castigo (P-06). Vínculo cresce por capítulo vivido, com o du como marco (T-17); prêmio visível por elo, medalha ou conquista (`specs/elos-e-conquistas.md`).

**4. Regras do motor:** só dado em `src/content/`; nada de `if` de personagem em `src/core/game.ts`; mesmos nós em A1/A2/B1; toda escolha errada reformula; recompensa repetível com `rewardOnce`.
Tropeços (modelo `strasbourg-dedicace.ts`; detalhe no vault `codigo/dialogo`): `fim` esconde capítulo posterior → `antes: true`; visita nova só guarda `theo:*`/`pista:*`; escolha certa condicionada pede par `flag`/`!flag`; `\\b` falha após acento no `lexicon`.

**5. Provar:** `npm run lexico` (falas dentro da régua: skill `jogo-aprender`), `npm run consequencias` (a flag que você tratou sai da lista), `npm run check`. No PR: quem lembra o quê, e o que só o Caio julga jogando.
Norte: `curriculo: [ids]` no morador e nas cenas (skill `jogo-curso`).
