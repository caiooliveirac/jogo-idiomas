# #47 — A edição errada e a encomenda da Bäckerei Hug

Revisão independente da parte t3 (#67), dezembro de 2026. Esta entrega é autônoma sobre a main `3646251`; não importa o mundo de #46. O ensaio de integração com #46 ocorreu exclusivamente em clone local descartável. Não houve navegador, screenshot, deploy, push ou merge nas branches do projeto.

## Roteiro jogável — cerca de 5 minutos (preview)

**Link:** usar o preview que o orquestrador anexar ao [PR final / missão #47](https://github.com/caiooliveirac/jogo-idiomas/issues/47). A URL concreta do preview ainda não foi fornecida neste ambiente; não usar o site de produção como substituto da revisão. Os parâmetros abaixo são relativos a esse link; conservar o mesmo domínio/caminho e o mesmo save em todos os passos.

Sugestão: começar numa sessão nova isolada (não apagar o save habitual), com herói de €30,00, nenhuma encomenda concluída. Em cada recarga/viagem, conferir o botão de som e tocar em 🔊 se necessário (🔇 = mudo; o botão é por página). As duas encomendas não têm MP3 próprios e funcionam integralmente por texto. A duração é roteiro estimado, não cronometragem em navegador. Para ganhar tempo nas voltas, usar **Encomendas → Abrir encomenda** na cidade correta; a primeira entrada é física na praça.

| Tempo | Ação no jogo | O que deve acontecer |
|---|---|---|
| 0:00–0:40 | Abrir o preview com `?cidade=freiburg&nivel=B1`. Fechar a previsão de Missões. Silenciar. Abrir **Encomendas → A edição errada → Ir até Buchhandlung Weber · Carta**. Na praça, perto da estante oriental, tocar **Ler carta de Herr Weber** (ou E). Ler no original: *Rheinbrücke*; guardar. | Carta em alemão, item único, etapa 1 marcada. O pedido inicial é pela gravura da ponte. Não revelar tradução/consultar vocabulário nesta primeira variante. |
| 0:40–1:15 | Recarregar a página. **Encomendas → Consultar carta**: conferir mesma pista. Usar **Ir à estação (Strasbourg)**; caminhar até a Hauptbahnhof e embarcar (€19,90, 80 min fictícios, viagem instantânea na UI). | Pedido não foi sorteado de novo. O painel do trem destaca a encomenda de Weber como motivo. Não há trava de CEFR. |
| 1:15–1:45 | Em Strasbourg, fechar a previsão, confirmar mudo, **Encomendas → Ir até Bouquiniste Henri · Balcão**; tocar **Ver livros no balcão do Henri**. Em B1, as duas capas têm título igual. Inspecionar ambas, **Consultar carta** (só original) e comparar a descrição *arches de pierre… Rhin* com *flèche… cathédrale*. Confirmar o exemplar da ponte, opção 1. | A inspeção é anterior à consequência, a decisão vem do francês cruzado com a carta. Sem ajuda e sem erro: +1 em leitura demonstrada em de **e** fr; escuta +0. Confirmar na ficha **Seu francês** (fechar painel, tocar ☰). Henri entrega recado e €19,90 uma vez. |
| 1:45–2:15 | **Encomendas → Ir à estação (Freiburg)**, voltar de trem. Abrir o retorno (fisicamente na estante ou pelo botão de resumo na lista). Tocar **Entregar o livro a Herr Weber**. Recarregar e tornar a abrir. | Desfecho “Entregue certo de primeira” permanece; inventário carta ×1 + crônica ×1, coleção recado ×1, sem novo XP/dinheiro/amizade. Conferir **Seu alemão** (+1 leitura; +0 escuta). |
| 2:15–3:15 | **Testar outro pedido**; trocar o parâmetro `nivel=B1` para `nivel=A1` e recarregar na mesma Freiburg. Consultar a nova carta: desta vez *Münster*, não ponte. Ir à estação; se restarem €10,10 há **passagem de prática** (sem dinheiro extra). Em Strasbourg/A1, conferir gravuras SVG e tradução visível mesmo mudo. Escolher deliberadamente a opção 1 (ponte). Ler a correção, trocar pela opção 2 (catedral), viajar de volta e concluir. | Ordem das capas não inverte: ponte em 1, catedral em 2. Aviso de engano aponta a gravura concreta e permite trocar. Reencontro muda para “Corrigido após troca no balcão”. Só exposição, nenhum novo demonstrado; recompensas de Weber não se repetem. |
| 3:15–4:20 | Na volta a Freiburg, trocar `nivel=A1` para `nivel=B1`, recarregar e escolher **Encomenda na Bäckerei Hug → Ir até Bäckerei Hug · Encomenda**. Perto da vitrine à esquerda de Hug, abrir comanda. Ler *zum Mitnehmen*; **Escolher no balcão**. Inspecionar os dois embrulhos; identificar papel dobrado e selo vermelho. Confirmar o primeiro, ler a confirmação, **Concluir a entrega com Frau Hug** e confirmar o reencontro. | Idioma alemão. Não dispara o diálogo clássico da compra. Rótulos de fora iguais, inspeção distingue detalhes sem revelar desfecho. Um acerto B1 sem ajuda incrementa leitura de em 1, não duas vezes (pista e balcão no mesmo idioma). |
| 4:20–5:00 | **Testar outro pedido** de Hug: *zum Hieressen*. Consultar o bilhete, revelar uma tradução de propósito ou errar escolhendo a primeira opção novamente. Reconhecer prato e guardanapo, trocar para a segunda e concluir. Reabrir o resumo e a ficha. | Opções continuam 1 = levar, 2 = servir. Correção cita saquinho lacrado versus prato; desfecho após troca. Só exposição. Comanda e cartão-fidelidade ×1, nenhuma recompensa repetida. **Seu alemão** e **Seu francês** mostram valores reais, separados de XP/atributos RPG. |

Se já houver progresso, usar “Ver resumo / testar outro” para chegar à variante seguinte; a posição de cada opção não depende do save. A2 é teste adicional rápido: legenda curta sem SVG, tradução só ao tocar. A ficha da main mostra o idioma da cidade atual; consultar francês enquanto em Strasbourg e alemão em Freiburg.

### Checklist visual — exclusivamente a pessoa jogando o preview

- [ ] Estante, balcão e vitrine se distinguem dos moradores e ficam alcançáveis; conferir marcador roxo no minimapa, rótulo e botão contextual sem disparar conversa errada.
- [ ] Em celular, comparar títulos/etiquetas e posições 1/2; A1 reconhecível sem áudio; A2 legenda curta; B1 descrição sem tradução inicial. Texto legível sem cortar os cartões, scroll confortável, alvos de toque de 44 px.
- [ ] A pista não revela a consequência; o engano dá informação concreta, a troca é clara e o reencontro tem reação diferente. Uma pessoa fluente ainda teria vontade de experimentar?
- [ ] Rotas/estação, reabertura, passagem de prática e ficha parecem naturais. Confirmar tempo/ritmo, conforto e arte; medir FPS no aparelho (4/8/12 NPCs quando disponíveis). Não houve medição de FPS/WebGL no servidor.
- [ ] Opcional: salvar termo tocável, reabrir a lista única de vocabulário (sem segunda fila), conferir ajuda ao consultar/revelar.

## Evidências dos quatro critérios de aceite

Os testes novos de `src/ui/encomendas-revisao.test.ts` executam o núcleo, callbacks efetivos do controlador de encomendas, projeções HTML, percurso pedestre por passos de 0,05 s, trem e o mesmo adaptador de memória usado pelo jogo (dublê de armazenamento e de elementos/botões; **sem simular layout, DOM real ou navegador**). Os testes t1/t2 foram preservados e endurecidos onde a suposição anterior era incorreta.

| Critério | Prova adversarial e resultado |
|---|---|
| 1 · posições, pista e troca | Para cada encomenda, duas variantes: inferência independente por trecho da pista/descrição (*Rheinbrücke* → arcos sobre o Reno, *Münster* → flèche da catedral; *Mitnehmen* → selo, *Hieressen* → prato). Ambas acertam **antes** do feedback; a matriz não lê `correctOptionId` para decidir. Nas duas cenas, sequência escolher sempre posição 0 gera 1 acerto + 1 engano; a correção nomeia as duas características e permite confirmar posição 1. O HTML mantém `data-option-pos="0"` e `"1"` com os mesmos IDs. O teste de callbacks faz a mesma viagem/replay, sem teleportar. |
| 2 · save e recompensa | `memoryStorage` → `captureMemory` → `saveV` → `migrate` → `newGame`, mantendo o snapshot inteiro de `OrderProgress` (variante, inspeções, consultas, assistências, engano). Freiburg → Strasbourg → Freiburg real via `travel`; salvar/reabrir no balcão e depois da conclusão. Save parcial sem ledger, contador ou opção escolhida: recompõe ledger pelo estágio, conserva variante e assistência conhecida, corrige primeira tentativa pelo erro registrado ou por estágio ausente e preserva desfecho de troca. Repetições de start/choose/return e replay não alteram herói/perfil indevidamente; itens e coleção únicos. JSON completamente ilegível cai no fallback v3 sem inventar dados; informação fisicamente ausente não pode ser recuperada. |
| 3 · pedagogia | Matriz A1 mudo (+0 demonstrado, +1 exposição para cada idioma pertinente), B1 limpo (+1 leitura, +0 escuta), B1 após glosa só na pista, só no balcão, painel, consulta assistida, A1 visualizado antes da troca para B1, palpite e erro/troca (+0 demonstrado em ambos os idiomas). Mesmo idioma Hug gera uma evidência de leitura por decisão. Repetir variante já concluída é exposição, não recuperação inédita. A escuta exige ID de clipe pertinente declarado, disponível, recibo de reprodução e modo somente-áudio sem apoio escrito; testar com MP3 real existente mas alheio à encomenda (recusado), booleano legado corrompido e fixtures **simuladas** de um adaptador somente-áudio. Sem nenhum MP3 de encomendas, não há teste positivo de reprodução real nem crédito de escuta na UI textual desta fatia. |
| 4 · entrada e entrega | Ponto caminhável, `walkTo` + `nearbyOrderPoint` + callbacks reais provam o fluxo da praça e os dois pedidos com o mesmo herói; Pista/Escolha/Retorno/Resumo, ficha em de/fr, trem, save. Roteiro acima, inventário por parte abaixo e ensaio #46 reproduzível descrito a seguir. |

## Achados e correções da t3

| Achado | Correção e regressão |
|---|---|
| Crítica pedagógica: assistência isolada de um idioma podia demonstrar o outro por uma única escolha cruzada. | `chooseOption` combina assistências para a decisão conjunta; seis situações individuais por encomenda testadas. Releitura original sem glosa continua legítima. |
| Abrir A1 no balcão e fechar antes de clicar podia “lavar” desenho/tradução ao passar a B1. | Registrar apoio na apresentação, persistir antes da escolha; teste pelo controlador A1 → fechar → B1. |
| Áudio: qualquer ID “disponível” (inclusive clipe alheio) e booleanos antigos eram aceitos; testes positivos tratavam IDs inventados como gravações reais. | Recibo vinculado a clipe declarado da pista/detalhe, revalidado no momento da resposta; texto antes ou depois do áudio invalida escuta (registro `writtenSeen` persistido). UI textual nunca pede crédito de escuta. Testes positivos rotulados como fixtures do contrato, negativos incluem MP3 que realmente existe em disco. |
| Save parcial podia zerar contadores/ledger, manter ID inexistente ou não conseguir voltar de um registro incompleto. | Normalização conservadora de estágio, contadores finitos, listas, ID da chave e assistência; recupera variante/opção pelo catálogo quando inferível, protege recompensa pelo estágio/concluídos, recompõe flags duráveis por cidade; impedir reset no meio do pedido. Desfecho pós-entrega não muda por abrir tradução retrospectiva. |
| Caminhada direta Weber → estação parava a 5,76 m do destino. Replay também podia faltar dinheiro depois de pagar a ida/volta. | Reuso exato de `walkingRoute` do PR #46 em comandos de navegação de painel (movimento normal do MVP preservado). Na segunda variante, passagem de prática declarada por dados somente na rota ativa e sem saldo, sem moeda adicional. Novo teste percorre o ciclo duas vezes no mesmo herói. |
| No balcão co-localizado de Hug, o controlador pulava a confirmação do balcão direto para o retorno; leitura retrospectiva podia oferecer caminho de volta a uma escolha concluída. | Exibir confirmação e ação explícita para reencontro; restringir avanço ao estágio ativo e cidade apropriada. |
| Móveis deslocados apenas 1,15 m no PR #46 ainda dentro do raio de conversa. | Usar mesma posição caminhável no render, rótulo, minimapa, navegação e ação; afastamento de 3,60 m (raio 2,60 m + margem de destino do motor #46). Validado no catálogo e no ensaio real. |
| Alvos de tradução/estação não tinham todos `alvo-toque`, coluna podia extrapolar largura estreita, SVG podia referenciar pintura externa via URL. | Classe de toque em todas as ações da encomenda, estação e ação contextual, mínimo de coluna respeitando 100%, whitelist de tags/atributos e cores sólidas (sem URLs); testes estáticos de HTML/SVG/escape. |
| Validador CLI não avaliava diretamente os JSONs de encomendas; teste prévio de geometria pressupunha ausência permanente dos NPCs do PR #46. | CLI passa catálogo inteiro por `validateOrderDef`, rejeita duplicata e variante sem cobertura; valida idiomas/raio. Fixtures de cidade com/sem morador explícitas; teste de pureza distingue o ID legado `hug-padaria` do ID da nova encomenda. |

Limites: a proteção é contra reentrada, migração e corrupção parcial plausível, não contra edição arbitrária de todos os dados do próprio save. Não foi introduzido novo motor de storylets, áudio, SRS ou novo morador. Pendências de julgamento humano listadas acima.

## Inventário separado por parte (medido pelo Git)

Base `3646251`; t1 `183feaa` (PR #61); t2 `96f5646` (PR #66); t3 código validado `dcef387` (esta revisão).

| Parte/categoria | Arquivos | Conteúdo/trabalho |
|---|---|---|
| t1 · motor e estado | `src/core/encomendas.ts`, `src/core/game.ts`, `src/core/pedagogia.ts`, `src/core/validar-conteudo.ts` | Motor puro 1304 linhas iniciais, máquina de estado por dados, save v3, evidências, pureza de conteúdo. |
| t1 · UI/entrada e render | `src/ui/encomendas.ts`, `src/ui/hud.ts`, `src/ui/minimapa.ts`, `src/ui/missao.ts`, `src/ui/pedagogia-bridge.ts`, `src/ui/trem.ts`, `src/main.ts`, `src/render/scene.ts`, `index.html`, `tsconfig.json` | Painel, pontos consultáveis, desenho local, léxico, trem, persistência, imports JSON. |
| t1 · dados da primeira | `src/content/encomendas/weber-alsacia.json` (+612), `src/content/encomendas/index.ts` (+12), `src/content/rpg.ts` (+3) | Carta, duas capas, 2 variantes, efeitos e registro no catálogo. |
| t1 · testes/evidência | `src/core/encomendas.test.ts` (+531), `src/ui/encomendas.test.ts` (+267), [issue-54/verificacao.txt](../issue-54/verificacao.txt) | 19 casos adicionais; baseline 180/180. |
| **t2 · dados necessários (somente)** | **`src/content/encomendas/hug-padaria.json` (+586), `src/content/encomendas/index.ts` (+3/−1), `src/content/rpg.ts` (+2)** | JSON da padaria, um import/registro em ORDERS, itens `bestellzettel-hug` e `stempelkarte-hug`. |
| **t2 · testes** | **`src/core/encomendas-hug.test.ts` (+472), `src/ui/encomendas-hug.test.ts` (+194)** | 11 + 4 testes. [issue-63/verificacao.txt](../issue-63/verificacao.txt). Baseline 195/195. |
| **t2 · código de motor/UI/render/game** | **Nenhum: 0 linhas** | Não alterou motor, UI, render, loop de jogo, trem, nem persistência. Prova: `git diff --numstat 183feaa..96f5646` lista só os 5 arquivos acima e 1 evidência. |
| t3 · motor e estado | `src/core/encomendas.ts`, `src/core/pedagogia.ts`, `src/core/game.ts`, `src/core/map.ts`, `src/core/world.ts`, `src/ui/pedagogia-bridge.ts` | Correções genéricas de assistência, áudio, save, ledger, rota pedestre e prática; sem condição especial de personagem. |
| t3 · UI/dados/gate | `src/ui/encomendas.ts`, `src/ui/hud.ts`, `src/ui/trem.ts`, `src/main.ts`, `index.html`, `src/content/encomendas/weber-alsacia.json` (+1 propriedade da rota), `scripts/validar-entrega.mjs`, `docs/vault-patch.md` | Corrigir fluxo, posição e segurança; gate de dados; pendência de reconciliação no vault. Nenhuma nova arte, alteração de motor para acomodar exclusivamente Hug ou novo NPC. |
| t3 · testes/evidência | `src/ui/encomendas-revisao.test.ts` (25 novos casos), `src/core/encomendas.test.ts`, `src/core/encomendas-hug.test.ts`, `src/ui/encomendas.test.ts`, `src/core/validar-entrega.test.ts`, este relatório e [issue-67](../issue-67/) | Regressões, CLI negativo, testes de integração. Código/testes/handoff t3: 19 arquivos, +786/−145 antes do relatório. |

## Execuções do Mission e custo comparável

Correlações disponíveis no dossiê local (não são IDs inventados de sessões de modelo):

| Chave lógica da missão | Issue / PR | IA / estado | Commit auditável | Medição separada |
|---|---|---|---|---|
| `jogo-idiomas#47:t1` | [#54](https://github.com/caiooliveirac/jogo-idiomas/issues/54) / [#61](https://github.com/caiooliveirac/jogo-idiomas/pull/61) | gemini / concluída | `183feaa` | tokens/cache não fornecidos; 19 testes adicionais |
| `jogo-idiomas#47:t2` | [#63](https://github.com/caiooliveirac/jogo-idiomas/issues/63) / [#66](https://github.com/caiooliveirac/jogo-idiomas/pull/66) | gemini / concluída | `96f5646` | tokens/cache não fornecidos; 15 testes adicionais; 0 linhas de motor |
| `jogo-idiomas#47:t3` | [#67](https://github.com/caiooliveirac/jogo-idiomas/issues/67) / PR a cargo do Mission | codex / revisão | `eef926d`, `5fcec9d`, `dcef387` | tokens/cache não fornecidos; +25 casos, 19 arquivos de revisão antes deste relatório |

Identificador de correlação recebido na entrada da t3: `sub:jogo-idiomas#47:t3@jogo-idiomas`. O Mission não expôs neste container os IDs internos de execução/sessão, telemetria de tokens faturados ou cache, nem o total conjunto. Não há acesso ao servidor/GitHub para obter esses valores. O orquestrador pode vincular a medição de cada execução por missão/parte/issue/PR acima; peso de contexto de 1066 tokens **não é** consumo do modelo. Retrabalho mensurável: t2 zero mudanças no motor; t3 correções transversais nas duas cenas, mais reconciliação exclusivamente temporária de #46.

## Ensaio de compatibilidade com PR #46

**Revisões exatas:** branch `dcef387d16dac4361dd7459ab73b5a725fbc1722`; ref local `origin/mission/21 = ddaa08ab630bbc43c71449a69b0e84d4334ba0c4` (79 arquivos diferentes da base comum `3646251`). Sem buscar refs em GitHub.

1. `git clone --shared --no-tags /work/repo /tmp/compat-pr46-issue47`, importar a ref remota disponível no **repo local**, executar `git merge --no-commit --no-ff origin/mission/21`. Primeiro ensaio sobre `96f5646`: **10 arquivos em conflito** ([lista inicial](../issue-67/conflitos-iniciais.txt)).
2. A partir de `5fcec9d` e, após o reforço de recibos de áudio, de `dcef387`, repetir merge: **12 arquivos** ([lista final](../issue-67/conflitos-finais.txt)); dois conflitos adicionais são handoff/teste CLI da revisão. Não alegamos merge automático limpo. As divergências são resolvíveis: nenhum choque semântico de ID exige trocar o catálogo.
3. Resolução **na cópia**: unir HTML, imports e callbacks/painéis; preservar quadro de escolhas, Guia/Diário, perfil, inventário com procedência, minimapa e roteamento de #46; compor `orders` com `world` + `diary`, sem aumentar SAVE_VERSION=3; usar validador de fronteiras/storylets do PR #46 e adicionar validação de encomendas ao gate. Conservar itens ricos do PR e acrescentar só os dois de Hug. Trem mantém API/testes de motivos de viagem antigos e inclui pista da encomenda/retorno/prática. Usar efeito declarativo original do morador localizado pelo NPC e flag guardiã, reaproveitando afinidade, storylet, diário e procedência **sem executar a recompensa pela segunda vez**. Não há condições especiais por personagem no adaptador.
4. Auditoria complementar em `src/core/encomendas-pr46.test.ts` (somente no ensaio, preservada no diff): (a) 1 Weber em Freiburg, 1 Henri em Strasbourg, 1 de cada ID de desafio e 1 de cada item no catálogo; (b) pedido catedral através do trem marca `weber-encomenda` e `henri-encontro` concluídos, afinidade de Weber 1→3, Henri 1, recado em coleção ×1, livro ×1 com procedência; pistas de ida/retorno resolvidas no diário; save round-trip igual em `orders/world/diary`; (c) na ordem inversa, **diálogos reais** do PR46 primeiro, cena #47 depois: guards `weber:feito`, `pista:freiburg-recado-henri`, `weber:entregue` bloqueiam pagamento duplicado. Ambos os percursos passam. Os testes de callbacks das duas cenas também passam no mundo integrado. A conversa clássica do PR46 permanece disponível nos seus estados declarados, não se cria outro NPC nem outro desafio de mesmo ID.
5. Móveis no mundo integrado: Weber (26,546; −1,454) e Henri (−10,4; 11,5), a **3,60 m** do NPC mais próximo, fora dos raios de conversa; Hug (−8,2; 13,4), **4,20 m**. Freiburg 9 registros NPC/9 desafios, Strasbourg 4/4, 20 itens de catálogo únicos. Não houve NPC duplicado nem segundo motor. Main autônoma ainda usa pontos originais, sem exigir quaisquer JSONs do PR46.
6. `npm run check && npm run build` na cópia integrada: **27 arquivos de teste, 320/320 testes PASS**, tsc 0 erros, peso 3732 B, validador PASS (2 encomendas, 4 variantes, 2 cidades, 12 quests, 13 desafios, 0 APIs pagas, 41 links sem quebra); build 330 ms: HTML 28,13 kB, JS jogo 513,99 kB (152,06 gzip), three 569,60 kB (143,06 gzip). [Log completo](../issue-67/compat-pr46-check-build.txt). O merge local descartável `1c7bc96` serviu para obter [remerge-diff de reconciliação](../issue-67/reconciliacao-pr46.diff), que contém exatamente as resoluções/adaptações + os testes adicionais. A reaplicação do diff na cópia, após normalizar apenas os rótulos dos conflitos, foi comprovada com `git apply --check` e gerou a mesma tree `719c5f4e5488971dc9becfbbbc2744ca41322ec6` do merge testado. Não aplicar cegamente sobre a main. No merge final, se as refs mudarem, reaplicar as intenções e rerodar os checks.
7. **Limpeza efetuada:** `/tmp/compat-pr46-issue47` removido integralmente e inexistente. O único merge/commit de integração ocorreu no clone descartável. Na branch de trabalho ficaram apenas correções autônomas e evidências. Sem push, PR ou deploy nesta execução.

**Reproduzir a reconciliação nas refs exatas (somente em clone descartável):** após o merge com conflitos, o remerge-diff usa rótulos de commits, enquanto o merge local usa HEAD/origin/mission/21. O teste abaixo foi feito sobre a mesma cópia, antes da remoção; o diff contém também o teste específico do mundo integrado.

```bash
# No clone descartável, após checkout dcef387 e merge --no-commit --no-ff origin/mission/21:
sed -E 's/^([- ])<<<<<<< dcef387 .*/\1<<<<<<< HEAD/; s/^([- ])>>>>>>> ddaa08a .*/\1>>>>>>> origin\/mission\/21/; /^remerge CONFLICT/d' \
  /work/repo/docs/evidencias/issue-67/reconciliacao-pr46.diff > .git/reconcile-final.patch
git apply --check .git/reconcile-final.patch
git apply .git/reconcile-final.patch
git add docs/vault-patch.md index.html src
git diff --name-only --diff-filter=U  # vazio
git write-tree                       # 719c5f4e5488971dc9becfbbbc2744ca41322ec6
```

### IDs e efeitos reaproveitados

| Etapa | ID/flag PR46 | Efeito compartilhado |
|---|---|---|
| Carta | `freiburg-weber-livro`, `weber:feito`, `pista:strasbourg-livro` | XP 25, `carta-weber`, amigo Herr Weber; no ensaio, procedência e afinidade do storylet `weber-encomenda`, viagem no diário |
| Balcão | `strasbourg-henri-livro`, `henri`, `pista:freiburg-recado-henri` | XP 15, `recado-henri` (coleção), amigo Henri, cultura 2, €19,90; no ensaio, `henri-encontro`, afinidade e pista de retorno |
| Retorno | `weber:entregue`, `pista:weber-entregue` | XP 30, `livro-alsacia`, amigo Herr Weber; no ensaio, afinidade +2, procedência, pistas resolvidas |
| Hug (isolada) | `freiburg-hug-encomenda`, `hug-encomenda:pista/entregue/concluida` | XP 10/15/25, `bestellzettel-hug`, cultura 1, `stempelkarte-hug`, amigo Frau Hug; não modifica a compra antiga (`padaria`) |

## Regras aplicadas, medidas e gates

A [direção](../../direcao.md) remete à [constituição](../../constituicao.md); os princípios estão nos contratos temáticos.

| Regra | Evidência objetiva | Limite |
|---|---|---|
| 2 · [motor determinístico por dados](../../contratos/narrativa-estado.md) | t2 exigiu 0 linhas de motor. `git grep` dos IDs Weber/Henri/Hug, capas, variantes e itens nos módulos do motor/UI/render/loop/trem retorna **0 ocorrências** na branch. [Log estático](../issue-67/auditoria-estatica.txt). Os 2 JSONs passam no gate e mutation test rejeita cobertura inválida. | MVP da main ainda tem as dívidas históricas do barco/padaria assinaladas na constituição; #46 tem ID legado `hug-padaria`, diferente semanticamente da nova interação. Não introduzimos hardcode para encomendas. |
| 3 · [evidência honesta](../../pedagogia.md) | Matriz acima: A1 e B1, ajuda em qualquer idioma, save parcial, recarga e reprodução somente-áudio negada sem evidência. Ficha lê `Game.state.profile`; conclusão/XP não são proficiência. | Nenhum áudio próprio das encomendas; não medir habilidade de fala/escuta a partir de texto. |
| 4 · [viagem por pista](../../contratos/agenda-recompensas.md) | Pista de ida/volta no trem, caminho real por passos de estado, retorno e replay com saldo baixo; flags/efeitos idempotentes. | A proposta de passagem prática é pendência de sensação econômica (P-35), não dá saldo e não desbloqueia outras viagens. |
| 9 · [cidade portátil e orçamento 3D](../../contratos/mundo-cidade.md) | 2 cidades, 3 móveis (2 Freiburg, 1 Strasbourg); render genérico: estante 4 caixas + letreiro, balcão 4 + letreiro, vitrine 2 + letreiro; sem NPC ou animação nova; não se alega densidade final. Rota da carta à estação (simulação 13,5 s, distância final <0,2 m). CSS toque ≥44 px no breakpoint mobile. | FPS, arte e ergonomia só em aparelho real/preview; por regra da tarefa não abrir Chromium/WebGL. |
| 10 · [zero API paga](../../contratos/pipeline-conteudo.md) | Gate: 0 referências a APIs pagas em 51 arquivos src da branch, 68 no integrado; 1 MP3 existente no acervo, nenhum novo; todos fluxos textuais. SVG inline local, sem tags/eventos/URLs externos. | Não consultar legado remoto/áudio pago sem autorização; vault real não sincronizado. |

**Branch autônoma:** [log de check/build](../issue-67/check-build.txt) — **17 arquivos, 220/220 testes verdes** (161 da main preservados, 19 t1, 15 t2, 25 novos t3), tsc zero erros; peso fixo 3732 B ≈ 1066 tokens (sem aumentar teto); validador PASS, 2 encomendas / 4 variantes, 46 links / 0 quebrados; build 284 ms, HTML 19,68 kB / 4,93 gzip; JS 800,44 kB / 216,08 gzip (+5,05 kB JS e +1,66 gzip frente a t2). Sem erros de console na execução automatizada; aviso preexistente do Vite sobre `__dirname` é aviso, não falha. Console real do navegador não foi auditado, por restrição expressa.

Repositório não foi publicado nem integrado a main. Prova visual e anexação do URL do preview ficam com o dono/orquestrador.
