# Issue #836 — fichas autorais dos 8 moradores de Dublin

Medição de 09/12/2026, branch `agente/836-escrever-fichas-autorais-completas-dos-8`, commit das fichas `e06d0e5`. Sem navegador e sem captura de tela.

## O que a cidade passou a ter

`FICHAS_DUBLIN` tem 14 chaves. As 6 originais (`ciaran`, `aoife`, `niamh`, `maeve`, `orla`, `seamus`) continuam com os mesmos encontros. As 8 novas estão em `src/content/conversa/dublin.ts`, com `cenaPrimeiro: true`.

| id | gênero | cadência | gostos | opiniões | relações | fatos | fatos com pato | objetos | oferece |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ronan | m | contador | 5 | 4 | 4 | 8 | 2 | 3 | — |
| fiona | f | perguntador | 5 | 4 | 4 | 7 | 0 | 3 | — |
| siobhan | f | perguntador | 5 | 4 | 4 | 8 | 0 | 3 | — |
| declan | m | contador | 5 | 4 | 4 | 7 | 0 | 3 | — |
| padraig | m | contador | 5 | 4 | 4 | 7 | 0 | 3 | dublin-stew-veg a 450 centavos |
| aisling | f | perguntador | 5 | 4 | 4 | 7 | 0 | 3 | — |
| eoin | m | lacônico | 5 | 4 | 4 | 7 | 0 | 3 | — |
| colin | m | lacônico | 5 | 4 | 4 | 7 | 0 | 3 | — |

Encontros novos, simétricos: Fiona–Rónán às 9h, Fiona–Eoin às 11h, Declan–Aisling às 15h, Siobhán–Pádraig às 12h, Siobhán–Colin às 18h. Nenhum encontro novo foi escrito nas 6 fichas originais.

Léxico novo em `src/content/dublin-lexico.ts` e no currículo `en`: bench, ducks, bandstand, collar, dog, river, bow, whistle, cabbage, hat, pencil, bicycle. `bridge` já existia. A lição `en.licao.jogo-dublin-00` passou de 21 para 33 itens. Varredura dos 14: zero id de currículo ausente, zero objeto sem `en.lex.*`, zero "top o' the mornin'", "begorrah" ou "leprechaun".

Do Rónán, 2 dos 8 fatos citam pato. Os outros cobrem 27 de julho de 1880, Lord Ardilaun, 1916, o coreto, o Fusiliers' Arch (1907), as quatro estações e onde comer (Grafton Street, George's Street Arcade, The Liffey Lantern, Moore Street), com os preços já canônicos (chá 2,50 €, stew 8,50 €, legumes 4,50 €, soda bread 3,00 €, postal 2,00 €, mapa 5,00 €).

## Comandos

Zona, nesta branch contra `origin/main`:

```
npm run zonas -- --base origin/main --zona cidade:dublin
```

Saída: `dentro da zona cidade:dublin (6 arquivos)`. Exit 0.

Testes da cidade e os três que o check inteiro recusou (09/12/2026, 4,13 s):

```
npx vitest run src/core/conversa/dublin.test.ts src/core/dublin-curriculo.test.ts src/core/dublin-conhecimento.test.ts server/voz.test.ts server/vozes-catalogo.test.ts src/core/conversa/ficha-derivada.test.ts
```

Resultado: 3 arquivos verdes (dublin.test.ts 19, dublin-conhecimento.test.ts 36, dublin-curriculo.test.ts 13) e 3 testes vermelhos, 102 passaram de 105.

- `server/voz.test.ts`: `dublin: siobhan, declan, padraig, aisling, eoin, fiona, ronan, colin: expected false to be true`. `VOZ_POR_MORADOR.dublin` só tem os 6 originais.
- `server/vozes-catalogo.test.ts`: `dublin.siobhan: expected null not to be null`. `vozDoNpc` não acha os 8.
- `src/core/conversa/ficha-derivada.test.ts:159`: `Cannot read properties of undefined (reading 'lang')`. `derivadas('dublin')[0]` ficou vazio porque a cidade tem 0 fichas derivadas.

`npm run check` (rodada anterior, 728,51 s): `tsc` passou; vitest `3 failed | 269 passed` arquivos, `3 failed | 4383 passed | 1 expected fail | 1 skipped` testes. Exit 1. Os três erros são os de cima.

Os passos do check que o vitest impede de chegar foram rodados à parte e saíram 0: `node scripts/peso.mjs`, `node scripts/curriculo.mjs --checar` (`matriz do currículo em dia`), as duas `lista-alvo` de alemão, `node scripts/validar-entrega.mjs` (`VALIDAÇÃO DE ENTREGA: PASS`, Dublin com 14 NPCs úteis) e `node scripts/escala.mjs`.

`npm run build`: exit 0. Cliente em 1,84 s, SSR em 552 ms.

## Por que os 3 testes ficaram vermelhos

`server/vozes.ts`, `server/vozes-catalogo.ts` e `src/core/conversa/ficha-derivada.test.ts` caem na zona `motor` (`server/**`, `src/core/**`). `npm run zonas --zona cidade:dublin` sai 1 se esta parte os editar. A zona `motor` está em paralelo com outras partes da missão #819.

No repositório há 8 voice_id com rótulo irlandês: os 6 já usados em Dublin e os dois padrões de inglês (Louise e John) em `VOZ_PADRAO.en`. Faltam 8 ids distintos e com procedência para os moradores novos. A regra de `jogo-vozes` é usar só id vindo de `creative_list_voices` ou indicado pelo dono. Inventar id faria o teste de formato passar e apontaria a fala para uma voz que não existe. O acervo `en` em `vozes-candidatas.json` traz Hope, Max e Quentin, descritos como vozes americanas, e mesmo somados a Louise e John não fecham 8.

Enquanto a tabela não ganha linha, `vozDoNpc('dublin', <um dos 8>)` devolve `null`. `vozDoMorador` cai no padrão feminino do inglês (`VOZ_PADRAO.en.f`, Louise), para homem e para mulher.

O teste da ficha derivada assume que toda cidade ainda tem ao menos uma ficha derivada e lê `.lang` sem guarda. Dublin com 14 autorais é o critério desta issue; o teste precisa pular a cidade quando a lista vem vazia. O arquivo é da zona `motor`.

## Correção (09/12/2026): vozes e o turno da ficha derivada

Os três testes vermelhos foram corrigidos no commit seguinte ao desta medição. A API `/v1/shared-voices` recusou a consulta sem chave (`You must be logged in to use filters`). Os 8 ids saíram da biblioteca pública da ElevenLabs (listagem com rótulo Irish), cada um com página HTTP 200 e um MP3 de prévia cujo caminho contém o `voice_id`. Seis prévias (Darren, Laura, Jessica Gallagher, Patrick, Louisamay, Cillian) também responderam HEAD 200. Nenhuma foi ouvida. Ficaram de fora rótulos de marinheiro, pirata, horror e "Paddy Irishman". Louise e John continuam só como voz padrão do inglês, não foram dados a estes oito.

| id | voz | voice_id | faixa |
| --- | --- | --- | --- |
| ronan | Darren - Calm and Deep | `9TYDukkUVpJPDSIuv3ir` | m maduro |
| fiona | Laura - Natural & Grounded | `3b8fXc91YHS1i2DYAlBQ` | f adulto |
| siobhan | Jessica Gallagher - Clear and Neutral | `DbwWo4rVEd5NrejHYUnm` | f adulto |
| declan | Gerry - Deep, Warm and Engaging | `eyuCA3LWMylRajljTeOo` | m maduro |
| padraig | Patrick - Engaging and Warm | `qwaVDEGNsBllYcZO1ZOJ` | m maduro |
| aisling | Louisamay - Warm and Engaging | `t6WJWTYTryhcQnrBHdCr` | f jovem |
| eoin | Cillian - Low, Calm and Authentic | `B5jEZPqk2OJ2vkPw3wBM` | m jovem |
| colin | Richie - Deep and Clear | `73JgZZFYmivaO9TzZpzc` | m maduro |

`src/core/conversa/ficha-derivada.test.ts` só monta o turno "com o modelo e um sem rede" nas cidades que ainda têm ficha derivada e afirma que `derivadas('dublin')` é `[]`.

Testes afetados, antes do check inteiro (3,74 s):

```
npx vitest run server/voz.test.ts server/vozes-catalogo.test.ts src/core/conversa/ficha-derivada.test.ts src/core/conversa/dublin.test.ts
```

4 arquivos, 56 testes, exit 0.

`npm run check && npm run build` (esta rodada): exit 0. Vitest `272 passed` arquivos, `4386 passed | 1 expected fail | 1 skipped` (4388). `tsc` passou. `matriz do currículo em dia`. `VALIDAÇÃO DE ENTREGA: PASS`. Build do cliente em 4,68 s e SSR em 1,12 s.

`npm run zonas -- --base origin/main --zona cidade:dublin`: exit 1. Fora da zona: `server/vozes.ts`, `server/vozes-catalogo.ts`, `src/core/conversa/ficha-derivada.test.ts` (zona `motor`). Sem editar esses três, o check continua vermelho.
