# Dublin: pacote jogável com 14 moradores, elenco, itens e 7 atividades A1–B1 (issue #682, missão #674/t3)

## O que mudou e por quê
Montei o conteúdo de Dublin como pacote de cidade portável, seguindo o formato de Xi'an e Strasbourg. Não mexi em código de motor. Também não toquei em `world.ts`, `elenco.ts`, `rpg.ts`, `desafios.ts`, `conhecimento.json`, `conversa/dublin.ts` nem `zonas.json`: ligar tudo isso ao jogo é trabalho da t5.

| arquivo | conteúdo |
|---|---|
| `src/content/dublin.ts` | `CityContent` com os 14 moradores; o `pacote` (inglês, escrita latina, ltr, subtítulo, ligações com Freiburg e Strasbourg, `preservarEmNovaVisita`); 7 fios; comércio declarativo; 21 palavras no `lexicon`; tuning A1 com glosa sempre, A2 ao tocar, B1 sob ajuda. Também traz a ponte de currículo `curriculoEnDublin` (explicada abaixo) |
| `src/content/dublin-arco-mala.ts` | Atividade 1, **A Mala Esquecida**. Duas rotas que se excluem: (A) achar uma pista com a Siobhán, a Aoife ou a Maeve e devolver a mala em mãos ao Eoin, que dá o `dublin-eoin-thanks-note`; depois o Ciarán e a Maeve comentam. (B) Registrar a mala no Lost & Found com o Ciarán, que dá o `dublin-lost-found-receipt`; depois o Eoin agradece ao retirá-la. Quem começou pela rota A sem achar pista pode sempre voltar ao Ciarán e registrar |
| `src/content/dublin-mercado-pub.ts` | Atividade 2, **Moore Street e jantar com dez euros**: a Niamh vende pelo comércio declarativo e o Pádraig por `cost`. A 1ª venda sai pelo preço de referência; o desconto de freguês fica gravado em `priceDelta`. O jantar acontece com a Aoife no pub **ou** com o Séamus no tea room, e cada um lembra. Atividade 3, **sessão de folk**: o Declan pede o estilo (slow air ou jig) e o horário, a Aisling canta junto se você convidar, e na volta o Declan toca o estilo escolhido e dá a `dublin-trad-tune-sheet` |
| `src/content/dublin-cultura-parque.ts` | Atividade 4, **medalhão da Arcade** (fato de 1894 contra o boato de que era do Collins, cruzando a Maeve ou o Séamus; a Orla passa a dar desconto). Atividade 5, **coleira no St Stephen's Green** (preposições de lugar; a Fiona anda em ronda). Atividade 6, **aviso do Trinity e Book of Kells**. Atividade 7, **porta azul de Merrion Square** (uma placa de leitura entre as portas, depois o trem grátis do Colin por Connolly). A Siobhán também fica neste arquivo, com direções e fatos da ponte |
| `src/content/dublin-storylets.json` | 16 storylets |
| `src/content/dublin-elenco.ts` | `elencoDublin` (`satisfies Record<string, Papel>`): 14 corpos do acervo já rigados (base_m, keller, fig_senhora, fig_trabalhador, player_f, fig_estudante, fig_turista, base_old, base_young, meier, sommer, player_m), com os clipes de quem já usa o mesmo modelo. Nenhum .glb novo, nenhum gasto |
| `src/content/dublin-itens.ts` | `itensDublin`: os 7 itens compráveis com a tabela canônica de preços (`PRECOS_DUBLIN`) e 9 itens narrativos ou de procedência, cada um com `utility` e 2+ `routes` |
| `src/content/dublin-desafios.ts` | `DESAFIOS_DUBLIN` (8 desafios) e `QUESTS_DUBLIN` (7 quests). Nenhum bloqueia por nível; cada um tem `porNivel` A1/A2/B1, `oportunidades` e `evidencia` separando produção demonstrada de exposição. Modalidades usadas: `leitura-identificar`, `fala-livre` e `escolha-dialogo`. Nenhum declara escuta, porque não há .mp3 |
| `src/core/dublin-conteudo.test.ts` | 13 testes num `WorldDef` isolado (Dublin junto das cidades reais) |

O inglês é o irlandês do dia a dia (*grand*, *thanks a million*, *fair play*, *love*, *mam*, *no bother*), sem caricatura. Fatos reais usados: Book of Kells feito por monges por volta do ano 800, na Old Library; Ha'penny Bridge de 1816 com pedágio de meio penny; Connolly como terminal do trem para Belfast e estação do DART. Medalhão, Biscuit, casa nº 18 e moradores são ficção, e as falas dizem isso.

## Como testei
- `npx vitest run src/core/dublin-conteudo.test.ts`: **13/13 verde**. O teste confere `validarPacoteCidade = []`; `validateWorldContent` com `ok: true` e `errors: []`; `conferirNorte = []`; 14 moradores úteis e 14 opções simultâneas; mesmos nós nos três níveis; toda escolha errada com resposta; simulação das duas rotas da mala (flags, itens com procedência, memória e afinidade); compra na Moore Street com desconto lembrado e o jantar; turista do primeiro botão em A1/A2/B1 sem regressão; régua (`regua`, `duplicadas`, `revSemPalavra`, `estreiasCurtas`) sem achados.
- `npx tsc -p .`: limpo.
- `npm run check` (1ª rodada): 1 falha, em `mundo-integridade.test.ts`. Esse teste exige que todo JSON em `src/content/data/` seja de uma cidade já registrada no `world`. Para corrigir, tirei o JSON de lá; ele agora fica em `src/content/dublin-storylets.json`. Depois da mudança, o teste isolado e os testes que varrem `content/data` passam (62/62).
- `npm run check && npm run build` (rodada final, depois da correção): **verde**. São 218 arquivos de teste e 3547 testes passando; `curriculo --checar`, `lista-alvo`, `validar-entrega` e `escala` OK; build com saída 0.

Evidências: [docs/evidencias/issue-682/metricas.md](docs/evidencias/issue-682/metricas.md) · [docs/evidencias/issue-682/teste-dublin.txt](docs/evidencias/issue-682/teste-dublin.txt)

## Suposições e riscos
- **t1 e t2 ainda não estavam na base** (`mission/674` = `main` em 3112eac: sem `curriculo/en.ts`, `regua/en.json`, `freq-en.txt`, `dublin-mapa.ts` nem `dublin-interiores.ts`). Tratei assim:
  - **Currículo**: `curriculoEnDublin` (com `cidade: 'dublin'`) declara só os 25 itens `en.can.*` e `en.gram.*` que as cenas usam, com as formas de cada um. O teste carrega `curriculo/en.ts` por `import.meta.glob` quando o arquivo existir e roda `conferirNorte(dublin, curriculoEn, [curriculoEnDublin])`. Os ids podem não bater com os da t1; a t5 precisa conferir.
  - **Mapa**: as posições dos moradores são provisórias (`POSICOES_DUBLIN`). O teste usa `dublinMapa` quando ele existir e, enquanto isso, um mapa-fixture aberto. Com o mapa real da t2, as posições, a ronda da Fiona, a bicicleta do Colin e o ponto da placa de Merrion podem cair em lugar bloqueado.
  - **Régua**: sem `freq-en.txt`, a regra de raridade fica suspensa no teste (`semFrequencia.en`). As demais regras valem e passam.
- O tipo `IdiomaCurriculo` do motor ainda não tem `'en'`; a ponte usa um cast. Quem inclui `'en'` no tipo é a t1 ou a t5.
- Dublin **não aparece no jogo** até a t5 registrar `dublin` no `world` e somar `itensDublin`, `elencoDublin` e `QUESTS_DUBLIN`.
- Uma limpeza em `dublin.ts` tira das `producoes` as variantes idênticas ao botão ou a uma fala visível. A regra do validador (`production-copy`) proíbe essas cópias, porque clicar não é produzir.
- Julgamento do dono, jogando em A1, A2 e B1:
  1. Naturalidade do inglês irlandês das 35 cenas.
  2. Ritmo das duas rotas da mala.
  3. Se o desconto da Moore Street aparece claramente para o jogador.
  4. Se a placa das portas de Merrion lê bem.
- Preview: não gerado nesta rodada; só faz sentido depois da integração da t5.

## Pendências para o backlog
- [ ] Trocar `POSICOES_DUBLIN` (`src/content/dublin.ts`) pelas âncoras de `dublinMapa.anchors` e conferir a ronda da Fiona, a bicicleta do Colin e o ponto de `SPOT_PORTAS` contra os prédios do mapa da t2: o mapa não existia nesta rodada.
- [ ] Alinhar os ids de `curriculoEnDublin` (`src/content/dublin.ts`) com o `curriculo/en.ts` da t1 e apagar a ponte quando todos existirem lá: o currículo `en` não estava na base.
- [ ] Na integração (t5), devolver `src/content/dublin-storylets.json` a `src/content/data/` com o diálogo, e registrar Dublin em `world.ts`, `rpg.ts` (`itensDublin`), `elenco.ts` (`elencoDublin`) e `desafios.ts` (`QUESTS_DUBLIN`): esses arquivos estão fora da fronteira desta parte.
- [ ] Ligar a régua com `freq-en.txt` (o teste já usa o arquivo se ele existir) e acrescentar em `scripts/dados/regua/en.json` os nomes próprios que o teste hoje declara à mão: os dois dependem da t1.
