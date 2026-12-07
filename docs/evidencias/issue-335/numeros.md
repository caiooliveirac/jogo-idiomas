# Issue #335 (t4 da #309) — revisão adversarial do Cairo: achados e números

Revisão do trabalho integrado de t1 (#321), t2 (#322) e t3 (#333) na branch `mission/309`.
Sem navegador, sem captura de tela: tudo por código, testes e números (regra do Caio, 05/12/2026).

## Fronteiras (item 1 do pedido)

- `git diff --name-only beb3ad6..HEAD` (merge-base com a `main` → HEAD): **zero** toques em
  `src/content/strasbourg-mapa.ts`, `src/content/kyoto*.ts` ou `scripts/visual/**`.
- O diff de dois pontos contra `origin/main` lista esses arquivos porque a **main andou**
  (#320 Strasbourg, #331 Kyoto visual, #336 interior da Tanaka) depois do merge-base — não são toques nossos.
- `git merge-tree --write-tree origin/main HEAD`: saída 0, **sem conflito** (convivência com a main atual).
- Corpos/rigs/clipes: `sayyid` = `fig_trabalhador`, `hasan` = `fig_estudante`, multidão = `corposFigurantes`
  (homem/mulher/idoso/crianca) — só acervo existente; `elenco.test.ts` ("todo clipe citado no elenco existe")
  e `cairo.test.ts` (multidão caminhável) verdes. Nenhum `.glb` novo no diff.

## Achados corrigidos (cada um com teste de regressão)

| # | Achado | Correção | Teste |
|---|--------|----------|-------|
| 1 | `curriculo` do morador Ḥasan listava `dar-numeros`, `falar-do-trabalho`, `perguntar-onde-fica` (Módulos 3/5/8): nenhuma cena dele ensina isso e ele não tem ficha de conversa livre. A trilha (`servidoPor` → `renderTrilhaHtml`) mostrava "Onde praticar: Ḥasan" para lições que ele não toca. | Lista = os 5 itens que as cenas dele declaram (`apresentar-se`, `cumprimentar`, `pronomes`, `nisba`, `g-e-hamza-do-cairo`). Matriz regenerada. | `cairo.test.ts`: "morador sem ficha … só lista o que as suas cenas ensinam" (nosDe + servidoPor) |
| 2 | `sayFree('و عليكم السلام')` (و separado, grafia natural de teclado) **não era reconhecida** e contava como erro: `matchChoice` dava 0,25 (< 0,34) e nenhuma `producoes` cobria a variante. | +2 producoes: `و عليكم السلام`, `و عليكم السلام يا عم سيد`. | `cairo.test.ts`: "a resposta com و separado avança, sem contar como erro" (nodeMistakes = 0) |
| 3 | Ficha da conversa livre: `oferece.preco: 10` (0,10 € na moeda do jogo) contra `cost: 150` (1,50 €) da missão — o mesmo copo de chá com dois preços. Kyoto usa a convenção certa (dango 200 ↔ 200). | `preco: 150`. | `cairo.test.ts`: "preço da conversa livre = custo da missão que dá o mesmo item" (varre todas as cidades com ficha; Kyoto conferida junto) |
| 4 | Ficha do Sayyid ainda era da **barraca de kušari**: rotina "cozinhando lentilha e arroz / servindo a fila do almoço", motivo "provar o prato do pai dele", fato "custa 10 جنيه". O motor de conversa livre alimenta o LLM com isso — ele interpretaria um cozinheiro, não o dono da ahwa. | Rotina/motivo/fato da ahwa (chaleira, chá e café, gamão, preço de bairro sem número contraditório). | `cairo.test.ts`: "a ficha do Sayyid é da ahwa … sem resto da barraca de kušari" |
| 5 | Seis glosas **A2/B1 com romanização solta** ("Diga: ana barazīli", "Ṣabāḥ in-nūr responde a ṣabāḥ il-xēr", "Diga: ʾahwa, por favor") — a ajuda que some depois do A1 voltava por fora dos «». O teste existente só olhava a presença de «». | Glosas viram tradução pura ou citam a escrita árabe (o par صباح الخير/صباح النور continua explícito). | `cairo.test.ts`: varredura do alfabeto da romanização (š ā ē ī ū ṣ ḥ ṭ ḍ ġ ʾ ʿ…, menos nomes próprios Ḥasan/ʿAmm Sayyid) em falas, replies, escolhas e barks de A2/B1 |
| 6 | Cartão de inspeção: **título, kicker e subtítulo** em árabe sem `dir`/`lang` (alinhados à esquerda); banner do interior idem. Só o `<p class="de">` tinha RTL. | `dirDeTexto` via `rotuloDir` (direção pelo texto, como os rótulos do mundo); banner recebe `g.city.lang`. Freiburg/Strasbourg/Kyoto seguem sem `dir` (texto latino). | `cairo-rtl.test.ts`: h2/kicker/banner RTL; título latino (fallback do Sayyid) e Freiburg sem dir |
| 7 | Campo RTL da conversa livre: placeholder em português sem `direction: ltr` isolado — a reticência final pulava para o outro lado (o HUD já tinha a regra; o `.cl-form` não). | `.cl-form input[dir="rtl"]::placeholder { direction: ltr; text-align: right; }`. | `cairo-rtl.test.ts`: as duas regras CSS presentes |

## Auditado sem defeito (o que foi conferido e passou)

- **Rua e motor visual (item 2):** eixo norte = `-z` livre de ponta a ponta (teste a cada 25 cm + walkingRoute);
  estação z=28 → ahwa z=4 → Qalawun z=-20 → Katkhuda z=-44 → arco z=-52; casario dos dois lados com fachada
  na borda da rua (oeste `+x`, leste `-x`, conferido contra `streetSide`/`fachada` do egito.ts);
  Qalawun 18×22 (lado menor ≥ 7 → cúpula+minarete), Katkhuda 6×6,5 (< 7 → sabil-kuttab), arco com pilares
  de 0,9 m **iguais aos sólidos de colisão** (vão livre 8,2 m; altura livre sob o painel 2,62 m > 1,74 m do adulto);
  âncoras, moradores, estação e 8 pontos da multidão em pontos livres (testes existentes).
- **Interior da ahwa (item 3):** portal (-5,6; 4) dentro do vestíbulo calculado por `buildingSolids`
  (recuo de 1,85 m, vão de 1,04 m centrado em z=4); `returnAt` (-3,8; 4) livre e > 2,6 m dos dois moradores;
  `validateInteriorDef` sem erros; ciclo entrar → andar → inspecionar cardápio árabe → sair sem diálogo
  acidental coberto em `interiores.test.ts`; `entradaJogavel (cairo · ahwa)` no `scripts/escala.mjs` = OK;
  `validar-conteudo.test.ts` cobre Cairo (4 cidades) e detecta NPC no Qalawun, âncora na ahwa, returnAt
  bloqueado, nó inexistente e flag órfã.
- **RTL e ar-EG (item 4):** `speechLang('arz'|'ar') === 'ar-EG'` no microfone do diálogo (`hud.ts`), na voz
  sintetizada da conversa livre e nas descobertas; RTL só no texto-alvo (falas, escolhas, apoio, despedida,
  input, balão, `#rotulos` inclusive estação `🚉 محطة مصر`, vocabulário, conversa livre, cartão de inspeção,
  `textSign`/`boardTexture` com `ctx.direction` por linha); glosas/romanização LTR isoladas por CSS;
  nomes latinos (Ḥasan, ʿAmm Sayyid) ficam LTR no Cairo; Freiburg, Strasbourg e Kyoto sem `dir` (testes).
- **Pedagogia arz (item 5):** egípcio falado real (إزيك، إنت، منين، أبويا، هو = huwwa، أوي، بقى، ده، يلا،
  تشرفنا، بالهنا والشفا), nada de fuṣḥā mascarado; ج = g (gamīl) e ق = ʾ (ʾahwa) na romanização e nas notas;
  «…» só no A1 (agora também sem romanização solta no A2/B1); Módulo 1 do Kallimni Bishweesh inteiro
  (01-01 e 01-02) nas cenas; erro plausível com reformulação em toda cena; `npm run novo` sem PREENCHER
  (testes gerados verdes); `npm run lexico` → "Nós novos: dentro da régua" (cairo A1: 4,8 palavras/fala;
  exceção `semFrequencia` documentada em regua-base.json/FONTES.md); `curriculo --checar` verde após
  regenerar a matriz.
- **Rebase/convivência (item 6):** `git merge-tree` contra `origin/main` limpo; `world.ts` (trem 360 min,
  1990, returnIfBroke), `elenco.ts`, `rpg.ts` (item shai) e toda a suíte existente verdes no check completo.

## Limitações e decisões que ficam para o dono (não travadas)

- Pedir **قهوة** na ahwa termina no mesmo nó `sayyid_ahwa_shai` e dá o item `shai` (chá): a missão é "chá na
  ahwa" e o café é exercício fonético (ق = ʾ). Um item/ramo próprio para o café é decisão de produto.
- O Sayyid diz "إنت برازيلي" (masculino) mesmo se a jogador escolheu "أنا برازيلية": o jogo não tem estado de
  gênero do herói; a forma feminina existe como escolha, mas a memória não a distingue.
- A entrada da ahwa não ganha placa 3D de madeira (o marcador só põe placa quando **não** há vestíbulo);
  a leitura em árabe por fora vem do rótulo flutuante e da placa da estação; por dentro, o quadro do cardápio
  mostra `المشروبات` (o menu completo abre no cartão de inspeção).
- `textPt` dos cartões de inspeção mantém «romanização» em todos os níveis: é apoio de **leitura** de placa,
  não andaime de produção (a regra do A1 vale para as glosas de diálogo).
- Sem lista de frequência para `arz` (exceção documentada): raridade não medida.
- Preço/tempo do trem são proposta, como os de Kyoto (P-24).

## Comandos verificados (resultados finais)

- `npm run check` → **exit 0**: tsc, vitest **80 arquivos / 921 testes** (914 na t3 + 7 de regressão),
  peso, `curriculo --checar` ("matriz do currículo em dia"), validar-entrega e escala
  (`entradaJogavel (cairo · قهوة عم سيد · ahwa do ʿAmm Sayyid)` = 1,0000). Log: `check.log`.
- `npm run build` → **exit 0** (cliente + servidor). Log: `build.log`.
- `npm run lexico` → **exit 0**, "Nós novos: dentro da régua" (cairo A1: 5 cenas, 14 falas, 4,8 palavras/fala). Log: `lexico.log`.
- `node scripts/curriculo.mjs` (regenera matriz) e `--checar` → "matriz do currículo em dia".
- Iteração: `npx vitest run` só nos arquivos alterados (cairo, cairo-rtl, interior, hud, ahwa, minen, conversa) → verdes.