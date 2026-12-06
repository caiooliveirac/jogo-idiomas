---
name: jogo-aprender
description: Fazer conteúdo novo do jogo de idiomas (fala, cena, morador, missão) ensinar de verdade, com a régua de aquisição. Use ao escrever ou revisar qualquer diálogo, ou quando `npm run lexico` reprovar.
---
# Aprender (régua de aquisição)

Por quê e fontes: vault `specs/aquisicao.md`. Nada aqui mede o jogador nem vira certificado (T-15); mede o que escrevemos.

**Antes de escrever:** escolha as palavras do capítulo pela skill `jogo-vocabulario` (`npm run lexico -- --mapa`: o que reusar, pedir e introduzir). `npm run lexico` dá o retrato por cidade e nível.

**Ao escrever cada cena (nó):**
1. **Cabe no nível.** Fala até 9 / 15 / 24 palavras (A1/A2/B1). Palavra fora da faixa de frequência do nível: trocar por comum ou pôr no `lexicon` da cidade (ganha glosa e entra na revisão). Nome próprio vai em `scripts/dados/regua-base.json › nomes`.
2. **Poucas novas.** No máximo 4 / 5 / 6 palavras-alvo que só existem nessa cena.
3. **Reencontro.** Reusar ao menos uma palavra-alvo de outra cena, de preferência na boca de outro morador e com outra intenção (pedir, recusar, avisar).
4. **Fala própria.** Ao menos uma resposta certa com `producoes` (variantes que o jogador pode dizer ou digitar). Palavra-alvo ouvida numa cena deve ser pedida ao jogador numa cena seguinte.
5. **Idioma decide a ação.** A fala muda o que acontece (embrulho, direção, preço); erro reformula com a forma certa na boca do morador, nunca só "errado".
6. **Blocos prontos.** Ensinar a frase inteira que serve amanhã ("Ich hätte gern …", "Ist hier noch frei?"), não palavra solta.
7. **Canais separados.** Dizer qual habilidade a cena pratica; escuta só com mp3 e sem o texto entregando a resposta, e sem palavra estreante; alternar canais entre cenas vizinhas.
8. **Volta em outro dia.** Dizer onde a expressão reaparece (outro dia, outro morador).

**Conferir:** `npm run lexico -- <nó>` mostra a regra quebrada e o que fazer; `npm run check` reprova nó novo fora da régua (itens 1 a 4). Itens 5 a 8 vão no PR em uma linha cada.

**Cena que conta para o elo** (clique nunca conta; no A1 a tradução à vista é ajuda): nó com `semGlosa: true`, aberto por escolha do jogador, pergunta que não diz a palavra-alvo e resposta na tela com lacuna (`'Eine …, bitte.'` + `producoes`). Modelo: `hug_ohne`. Não ancore `ChallengeDef` em cena que se repete: a ajuda usada gruda no desafio.

**Fugir de uma regra:** linha em `regua-base.json › excecoes` com motivo. **Idioma novo:** `scripts/dados/FONTES.md`.
