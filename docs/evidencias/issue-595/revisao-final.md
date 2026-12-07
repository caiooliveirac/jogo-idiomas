# Revisão final de aceite — missão #595 (parte t5 / issue #611)

Revisão adversarial independente de t1 (#597), t2 (#598) e t4 (#608) integradas na `mission/595`.
**t3 (#606) não estava na branch** no momento da revisão (o ciclo de vida de cena que existe é o da t4:
`render/carga.ts` + `ready/onProgress/dispose`). Julgamento visual é do dono, pelo preview — sem capturas
de tela nem análise de imagem por IA (regra do Caio, 05/12/2026).

IA revisora: qwen · dificuldade média · branch `agente/611-revisar-viagem-gratuita-cinco-estacoes-t`.

---

## 1. Achados e correções (cada correção travada por teste determinístico)

### Corrigidos

| # | Eixo | Defeito real | Correção | Teste que falharia antes |
|---|---|---|---|---|
| C1 | Memória/GPU | `montarAmbiente` não tinha `dispose`: composer (2 alvos), passes N8AO/bloom/SMAA/Output e o PMREM **não estão no grafo da cena**, então `liberarObjeto(scene)` nunca os liberava. Era a causa do crescimento de texturas a cada revisita (Freiburg 90→125→170 medido pela t4). | `ambiente.ts › dispose()` libera passes, composer, PMREM, céu de IBL e `envAtual`; `scene.dispose()` já o chamava (`amb.dispose?.()`), agora tem o que chamar. | `src/render/ambiente.test.ts › descarte do ambiente … dispose() libera composer, passes e PMREM` |
| C2 | Memória/GPU + race | `cenaMultidao` não tinha como parar: a cadeia de figurantes (1 modelo a cada 350 ms) **sobrevivia ao descarte da cena**, pedindo modelos para o `rastreio` da cidade nova (contaminando progresso/`ready`) e pendurando malha na `streetRoot` já descartada (GPU nunca liberada, cache crescendo). | `multidao.ts › parar()` + guardas `parado` em cada elo da cadeia e em `update`; `scene.dispose()` chama `multidaoCidade?.parar()` **antes** de `carga.encerrar()`. | `src/render/multidao-parar.test.ts › parar() interrompe a cadeia` (com controle que prova a cadeia carregando 5 sem parar) |
| C3 | Pedagogia/fr | Dica `fr-a2-quai-deux`: «Le train **de** Kyoto» = trem *proveniente de* Kyoto, mas o sentido (e o pt) é trem *para* Kyoto. | «Le train **pour** Kyoto part du quai deux.» / pt «O trem **para** Kyoto…». | `src/core/dicas-revisao-595.test.ts › fr … "pour Kyoto"` |
| C4 | Pedagogia/diretriz | As 5 dicas A1 de **compra de bilhete** (de/fr/ja/arz/zh: «Ein Ticket, bitte», «Un billet…», 切符をください, تذكرة لو سمحت, 请给我一张票) contradiziam a diretriz «sem passagem» — ensinavam comprar bilhete num jogo de viagem gratuita. | Substituídas por frases de **viagem gratuita** no idioma local (kostenlos / gratuit / 無料 / ببلاش / 免费), mantendo nível A1, romanização e vocabulário salvável. | `dicas-revisao-595.test.ts › nenhuma dica ensina comprar bilhete` + `cada cidade tem uma dica A1 de viagem gratuita` |
| C5 | Fatos canônicos | Feedback da recompensa da encomenda `weber-alsacia` enquadrava o presente em dinheiro como **tarifa de trem** («19,90 € pour le train de retour» / «le prix du retour en train»). | Reescrito como presente de agradecimento (A1/A2/B1), sem enquadrar como tarifa; o valor da recompensa (`money: 1990`) é mantido. Sem `audioClipId` e sem teste asserting o texto → sem regressão de áudio/manifesto. | Coberto por `encomendas*.test.ts` (integridade) e pela revisão do texto; não há tarifa de trem no feedback. |

### Identificados, NÃO corrigidos (com motivo)

| # | Eixo | Achado | Por que não corrigido aqui |
|---|---|---|---|
| P1 | Fatos canônicos/áudio | 3 falas gravadas do Weber ainda citam a tarifa antiga («80 Minuten, 19,90 Euro») em `freiburg-mundo.json` (nós de informação sobre o trem). | `mundo-integridade.test.ts › manifesto offline cobre todas as falas` exige que **todo** `clipId` de fala tenha MP3 real. Mudar o texto invalida o clipe (hash de `who+de`) e exigiria **regravação paga** (ElevenLabs / `jogo-vozes`, com aprovação do Caio). Confirmado na revisão: tentei a correção e o teste de integridade do manifesto reprova → revertido. **Pendência de regravação** (ver §5). Os fatos canônicos (`conhecimento.json`), o painel e o item já estão coerentes (t1). |
| P2 | Vault | Diretriz de viagens/cidades atualizada em `docs/vault-patch.md` + contratos, **não no Obsidian**. | Vault `~/Idiomas/Idiomas` ausente e sem `gh`/credencial no container. Conforme `AGENTS.md`, o patch fica no repo para reconciliar no Mac (ver §4). |
| P3 | Integração | t3 (#606) não chegou na `mission/595`. | O ciclo de vida de cena presente é o da t4. Se t3 trouxer outro, a integração deve deixar **um só** (`render/carga.ts` + `ready/onProgress/dispose`). As correções C1/C2 valem para o ciclo atual. |
| P4 | Render (menor) | `liberarObjeto(scene)` descarta o material/textura **global** de sombra de contato (`sombraMat`), reusado na cidade seguinte. | Não é vazamento nem quebra: o three recria o recurso no próximo uso (apenas recompila/re-sobe). Custo menor, sem defeito funcional. Registrado para ciência. |

### Verificações que passaram sem defeito (auditoria adversarial)

- **Viagem/estado:** 20 pares × A1/A2/B1 com `money = 0`, sem débito e sem avanço de `agoraJogo` (`viagem-gratuita.test.ts`, 15 testes). Retorno A→B→A preserva diário, inventário, amizades, coleção, encomendas, descobertas, perfil por idioma, evidências e vocabulário. Links diretos `?cidade=&nivel=` e `popstate` funcionam. **Relógio do jogo preservado na troca em página**: `t` não acumula com `cenaViva=false` e `jogoBase` continua de `saved.relogio = agoraJogo` na saída (`captureMemory`), logo `agoraJogo` na chegada = o da partida.
- **Pedagogia:** 60 dicas validadas (cobertura 5×3×4, romanização ja/kana, zh/pinyin com tons, arz/latim + frase RTL). `rtlAttr`/`langDisplayName` cobrem `arz`. Áudio só com clipe real (`audioDaDica`/`hasAudio`); nenhuma dica declara `audioLine` sem MP3. Salvar palavra deduplicado no `VocabStore` (fonte `estacao`, `heard=false`), **sem `Evidence` nem `demonstrado`**. Anti-repetição nos dois motores (`core/dicas-viagem.ts` determinístico e `core/dicas-estacao.ts` com rodízio). Sem bloqueio por exercício.
- **Estações/Tripo:** 5 silhuetas distintas (nunca clone), letreiro na escrita local, RTL no Cairo (`aplicarDirecao`), CJK em Kyoto/Xi'an, pivô `y≈0`, colisão pedestre + câmera e rotas caminháveis preservadas nas 5 cidades (`estacoes.test.ts`, `render/estacoes.test.ts`, `cairo-mapa`, `xian-mapa`, `kyoto-mapa`). **0 créditos Tripo, 0 gerações**; nenhum `<cidade>-estacao.glb`; catálogo sem `modelo` → nenhum pedido 404. Nenhum crédito usado fora das estações.
- **Race/fluxo:** cliques rápidos barrados (`estado==='carregando'` + `requestStationTravel` guarda `hero.city`); uma cena viva por vez; sem flash de greybox (revela só após `ready` + 1º quadro, transição cobre até lá); sem espera artificial em carga quente; falha de rede → descarta parcial, «Tentar novamente»/«Voltar», retry busca de novo (sai do cache). Listeners de `popstate`/teclado/`resize`/`webglcontextlost` registrados uma vez (renderer reusado não duplica `contextlost`).

---

## 2. Rota de teste das cinco estações (preview, para o Caio)

Preview/produção: `https://idiomas.mnrs.com.br/jogo/` (o preview da branch fica a cargo do orquestrador).
URLs diretas (todas com viagem gratuita, sem saldo):

- `?cidade=freiburg&nivel=A1` — Hauptbahnhof (marquise de aço/vidro, torre de relógio, faixa azul).
- `?cidade=strasbourg&nivel=A1` — Gare de Strasbourg (verrière curva de vidro, arenito rosa, arcos).
- `?cidade=kyoto&nivel=A1` — 京都駅 (grelha de aço/vidro, pórtico geométrico; conferir legibilidade CJK).
- `?cidade=cairo&nivel=A1` — محطة مصر / Ramsés (arcos pontudos, ablaq, cúpula, muxarabi; letreiro RTL).
- `?cidade=xian&nivel=A1` — 西安站 (telhado duplo curvo 飞檐, colunas vermelhas, lanternas à noite).

Roteiro passo a passo:
1. Abrir Freiburg com **saldo 0** (ou zerar o dinheiro). Ir à estação (oeste do Münsterplatz).
2. No painel, conferir os **4 destinos** com idioma correto (japonês/mandarim/árabe egípcio incluídos) e rótulo «grátis · instantâneo»; a pista ativa (ex.: livro do Weber) no topo.
3. Viajar para **Strasbourg → Kyoto → Cairo → Xi'an → Freiburg**, sem recarregar a página. Conferir o cartão-postal da transição: frase grande no idioma destino, romanização (ja/zh/arz), tradução, barra real, «Outra dica» sem repetição, «Salvar palavra para revisão».
4. Em cada chegada, conferir que a cidade aparece **inteira de uma vez** (sem pop-in) e que ninguém atravessa o prédio da estação nem a câmera entra nele.
5. Voltar a Freiburg e conferir que **saldo, diário, inventário e progresso por idioma** estão intactos.
6. No celular, conferir que a tela some **rápido** quando a cidade já foi visitada (carga quente).

**O que o Caio deve julgar visualmente/jogando** (lista curta):
- As 5 estações são **reconhecíveis e distintas** (não o mesmo prédio com letreiro trocado)?
- Letreiros legíveis: 京都駅 / 西安站 (CJK) e محطة مصر (RTL, da direita para a esquerda)?
- A transição é **leve e bonita**, e a cidade revela-se inteira (sem pop-in perceptível)?
- As dicas soam **naturais** no idioma destino (revisão de nativo ainda pendente)?
- No celular: fluidez de chegada e se a tela quente some rápido.

---

## 3. Referências visuais, assets/normalização e créditos Tripo3D

Consolidado de `docs/evidencias/issue-595/estacoes-referencias-e-assets.md` (t2). Fontes livres: categorias
do Wikimedia Commons conferidas por HTTP 200 em 07/12/2026 (imagens não baixadas nem analisadas; traços da
documentação pública dos prédios).

| Estação | Referência (Commons) | 3 traços no jogo |
|---|---|---|
| Freiburg · Hauptbahnhof | Category:Freiburg (Breisgau) Hauptbahnhof | marquise fina de aço/vidro; torre de relógio; faixa azul-marinho com letreiro branco |
| Strasbourg · Gare de Strasbourg | Category:Gare de Strasbourg | casca curva de vidro; arenito rosa com arcos redondos; relógio central no frontão |
| Kyoto · 京都駅 | Category:Kyoto Station | grelha de aço sobre vidro; pórtico cinza-grafite; placa branca 京都駅 (CJK) |
| Cairo · محطة مصر (Ramsés) | Category:Ramses Station | ablaq + arcos pontudos; torreão de relógio com cúpula; letreiro árabe RTL + muxarabi |
| Xi'an · 西安站 | Category:Xi'an Railway Station | telhado duplo de beiral curvo (飞檐); colunas vermelhas + arcos simétricos; lanternas vermelhas + letreiro dourado |

**Assets/normalização:** nenhum `<cidade>-estacao.glb` gerado. As 5 estações usam o **kit diorama procedural**
(`src/render/estacao.ts`): volume físico em `src/core/estacoes.ts` (pivô `y=0`, escala para o herói de 1,74 m,
colisão pedestre + câmera, rotas caminháveis). Quando um `.glb` for gerado: normalizar orientação/frente
(`scripts/frente.mjs`), escala/pivô, ≤ 2,5 MB, sha256 em `public/modelos/CREDITOS.md`; só `estacao-casca` some,
letreiro/luz/mobiliário ficam. Mapas (`stations`, `boxes`) não mudaram.

**Créditos Tripo3D:** **0 consumidos, 0 gerações** nesta entrega. O container não tem cliente Tripo
(`~/.config/tripo/tripo.mjs` ausente) nem credencial; não se buscou credencial por outro meio; saldo não
verificável aqui. Autorização do Caio **intacta** (≤ 1 geração por estação que precise de modelo novo).
Nenhum crédito usado fora das estações. Os modelos Tripo existentes em `CREDITOS.md` (heroi, kaufhaus, casario,
marcos, interiores) são de entregas anteriores (06/12), não desta. Registro do bloqueio em `CREDITOS.md › Estações
de trem (#595/#598)` e no documento de evidências da t2.

---

## 4. Diretriz de viagens/cidades atualizada (sem redundância, dentro dos tetos)

Vault Obsidian inacessível no container (`~/Idiomas/Idiomas` ausente; sem `gh`/credencial). Conforme `AGENTS.md`,
a diretriz foi atualizada no patch do repo para reconciliar no Mac, **substituindo a linha obsoleta** (não inchando):

- `docs/vault-patch.md` (4094 B / teto 4096): removida a **P-35** obsoleta («Trem: retorno Strasbourg→Freiburg
  cortesia sem saldo») e acrescentada a decisão **#595** em `00-decisoes`: «estações ligam todas as cidades;
  grátis/instantânea, sem nível/dinheiro/passagem; espera = dica CEFR, exposição sem evidência».
- `docs/contratos/mundo-cidade.md` (2549 B / teto 2560): bullet **Viagem (#595)** em §1.
- `docs/contratos/agenda-recompensas.md` (2518 B / teto 2560): §1 viagem grátis/instantânea; §3 «passe de trem
  habilita viagens» → «trem grátis liga as cidades» (o passe não mais bloqueia).
- `npm run peso` verde. Handoff desta revisão no `RESUMO.md` (vault sem escrita).

---

## 5. Pendências para o dono / próxima missão

1. **Regravação das 3 falas do Weber** sobre o trem (tarifa antiga) com `jogo-vozes` (pago, aprovação do Caio).
   Até lá, o texto canônico exibido ainda cita 80 min / 19,90 € nessas 3 falas de informação; fatos, painel e item
   já coerentes. Não corrigível sem MP3 novo (manifesto offline exige clipe real por fala).
2. **Revisão de nativo** das 60 dicas (naturalidade) — a revisão adversarial cobriu gramática/romanização/RTL e
   coerência com a diretriz, mas não substitui um falante nativo.
3. **Integração da t3 (#606)** se trouxer outro ciclo de vida de View: deixar um só.
4. **Julgamento visual** das 5 estações e da transição pelo Caio no preview (§2).
5. **Geração Tripo** das estações que precisarem de modelo pintado, na VPS com cliente/credencial (≤ 1/estação),
   registrando consumo + sha256; a autorização segue intacta.

---

## 6. Validação completa e telemetria mobile

_(preenchido após a execução — ver `docs/evidencias/issue-611/`)_
