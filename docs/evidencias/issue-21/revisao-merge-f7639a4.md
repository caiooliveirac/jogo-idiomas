# #115 — revisão adversarial da reconciliação final de #21

**Estado:** candidato local aprovado pelos gates. Base pedida: `f7639a4`; base real de main após fetch: `0a94c9d`; mundo não linear pré-t1: `67e6a2f`; entrega t1 recebida: `16acc72` (#114). Revisão de código verificada em `a1f3d65`. A entrega remota fica com o orquestrador.

**Contratos:** narrativa/estado (#1, #2, #12), pedagogia (#3), profissões/inventário/viagem (#4, #7), conhecimento (#5), cidade e escala (#9), arte e pipeline (#10, #11). Consultei o dossiê, o relatório r2t8 e os contratos locais; não tive acesso ao vault privado nem a PRs externos para leitura de comentários/publicação.

## 1. Git e integridade dos dois lados

`git fetch origin && git merge-base --is-ancestor origin/main HEAD` inicialmente dava **1**: o PR #114 havia sido aplicado como squash (um pai, `67e6a2f`), embora o handoff alegasse merge real. Além disso, a main avançara seis commits após `f7639a4` (#100, #42, #102, #104, #105, #108). Parte dos três últimos estava ausente do resultado ou revertida.

- Confrontei a árvore com `git diff origin/main..HEAD` e `git diff 67e6a2f..HEAD`, incluindo as alterações da main entre `f7639a4` e `0a94c9d`. #100/#42/#102 já presentes; #104/#105/#108 restaurados no commit `5dbfbea` sem descartar os storylets, rótulos, guia, diário ou métricas. A largura antiga limitada da Gasse, medida pelo teste restaurado, era **4,92 m** contra mínimo 6,5 m.
- Só após reconciliar o conteúdo registrei `573dc1d`, merge local de dois pais (`5dbfbea`, `0a94c9d`, estratégia ours para registrar a árvore já reconciliada, não ignorar revisões da main). Ambas as bases `origin/main` e `67e6a2f` são ancestrais: **exit 0**. `f7639a4` também é ancestral (exit 0).
- **Zero caminhos removidos** em relação a cada base. `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `GROK.md`, `deploy/`, `.claude/skills/`, `docs/oficina-visual.md`, 47 GLBs e 6 texturas de mosaico, `scripts/{anim-pacote,elenco,frente,postura}.mjs`, `referencia-clipes.json`, `src/audio*.ts` de produção, `src/content/elenco.ts`, `src/core/{ambiente,casario,comportamento,trabalho}.ts` e `src/render/{animador,clipe,modelo}.ts` iguais à main. Nos arquivos críticos solicitados, as únicas diferenças são a linha adicionada ao crédito da Lena e a integração de stats/melhoria trivial de materiais/geometria compartilhada em `scene.ts`. O mapa de Freiburg mantém a geometria mais recente da main e os quatro rótulos adicionais de #21. Não houve alteração de binário, animação, limiar ou script de escala nesta revisão além de restaurar a versão canônica.
- Os testes `casario` do core, `comportamento`, `elenco`, `marcos`, `postura` (com a coluna inteira de Lena e os limites de 1,65 m), áudio-motivos e inventário legado são idênticos à main. `render/casario.test.ts`, `trabalho.test.ts`, `scene.test.ts` foram ampliados. A adaptação estrutural dos testes do bis para a coexistência com quatro NPCs é legítima; acrescentei percursos reais com igualdade de herói/memória/diário em vez de confiar apenas em presença de flags.
- Os testes de #21 anteriores continuam presentes e verdes; diferenças de contagem dos nós/desafios/pacotes e de condições `FlagCond` refletem a composição com #48. A rota, Guia/FAQ, profissões, produção livre, evidência, pedidos, viagem de ida/volta e world por NPC continuam exercitados. Log de diff e lista de testes: [git.txt](../issue-115/git.txt).

## 2. Achados e correções

| Área | Achado adversarial | Correção e prova |
|---|---|---|
| Git | Squash rompeu ancestralidade; #108 não entrou. | Restauração da skill e protocolo, merge local real; ancestry 0 para as três bases. |
| 3D/escala | t1 voltou Lena de 1,65 m para 1,30 m, perdeu o retarget canônico da cadeia da coluna e retirou teste dessa cadeia; escolhia corrida cedo demais. | `elenco.ts`, `clipe.ts`, `elenco.test.ts` e `comportamento.test.ts` exatamente como main; **48 referências de animação** (18/15/15) e todos os testes de passo, altura, postura e gestos verdes. |
| Ruas/casario | Reversão de limites, ruas norte/Gasse/Fischerau estreitas, casas 10% menores, Bächle e canal sem mureta/gradil novos; teste de largura apagado. | Restaurei mapa/modelo/render da main, preservando rótulos #21 e stats. Testes originais de largura e caminho do arco verdes; kit com todos os 18 IDs exatos. |
| Procedência | GLB de Lena herdado da #87 não tinha entrada própria em CREDITOS. | Registrei a procedência verificável no commit 27c1e80 e SHA256, sem inventar ID de geração; teste para os 47 GLBs. |
| Théo/NPC ↔ estojo | Estreia pelo estojo marcava as flags globais, mas não concluía o storylet, não lembrava afinidade nem produzia a pista/diário de #21; NPC tinha contadores/XP genéricos por resposta que podiam ser repetidos abandonando a estreia. | Consequências declarativas do mesmo `theo-encontro` no estojo (alvo `theo`, não um segundo morador); mesma pista musical nas duas entradas; `rewardOnly` nos nós musicais mantém recompensas declaradas (NPC 15 XP / estojo 10 XP, como antes), sem prêmio genérico por clique. `rewardOnce` guarda também consequências. |
| Théo/bis interrompido | Ao sair do bis antes da dedicatória e trocar repetir/surpresa, as flags de ambos os motivos permaneciam ativas na mesma sessão. | `unsetFlags` declarativo nas escolhas dos três níveis para modos/estilos mutuamente exclusivos; teste com interrupção real, retorno ao NPC e nova caminhada ao estojo. |
| Save v3 | `migrate` incorporava world em progresso, mas `saveV` não. Faltavam guardas em saves legados/repartidos com pagamento/conclusão num mapa e estilo/dedicatória no outro. Reset guardava apenas evidência do bis, perdendo tentativas/apoios do encontro compartilhado. | Serialização simétrica, reconciliação das guardas já concluídas, sem conceder XP/amigos/evidência por migração. Reset preserva tentativas, apoios, evidência e memória dos dois desafios do Théo, pistas, diário e encomendas. Testes com dados repartidos verificam inclusive o JSON antes de migrar. |
| Testes #48 | Helpers anteriores de reload não passavam `world`/diário como `main.start` e podiam mascarar perda de estado, compensada por merge tardio na captura. | Helpers passam memória completa; novo teste 3 níveis × 2 estilos × 2 entradas (**12 percursos**) com caminhada real, profissão de Opa, duas encomendas, viagem e nova visita. |
| Áudio/UI | Guia/Diário não interrompia motivo; pergunta/ação de profissão/navegação também deixavam motivo tocando; callback desligado do DOM podia responder turno re-renderizado. | `onOpen` central do controlador Guia (todos os caminhos, inclusive toggle); `stopAudio` antes das ações; geração do render invalida handlers antigos. Tests com áudio/DOM mínimos de Node, timers, form livre e form de pergunta distintos. |
| UX não linear | Exploração livre desligava a seta automática e o quadro #21 não oferecia o bis de #48 (só via passeio/minimapa). | Card separado de ponto de exploração `estojo-ill` (sem segundo Théo), com previsão, filtro por interesse/habilidade/morador e rota. Teste do card e chegada pelo foco. |
| Ficha | Procedência de outro município usava nomes só da cidade atual (por exemplo Opa aparecia como ID bruto em Strasbourg). | Resolver nome na cidade de origem; teste da dedicatória e coleção cada qual com `.item-provenance`, e vela real fabricada, salva, carregada em Strasbourg com origem do Opa. |
| Robô | Matriz anterior omitira `perguntar` e combinações. **32** timeouts A2/B1 ao combinar barcos errados + braço errado, porque o robô mirava através da padaria no barco parado. | Usar `walkingRoute`/`walkTo` para o alvo estacionário sem recalcular em cada tick; matriz cartesiana completa de 384 percursos (64 por cidade/nível), sem timeout, desvio efetivamente observado. Não alterei o motor físico, velocidade, gabarito ou turista. |
| Stats/caminhabilidade | Contagem antiga não distinguia fallback de GLBs carregados nem enumerava instâncias dos marcos/casario/enfeites; ensaio de rotas não incluía spot nem posição efetiva Hug. | `meshScope` e modelos ambientais previstos separados da contagem real `traverseVisible`; corrigida contagem do Bächle/canais alargados, provas com grupo oculto/InstancedMesh; rotas para todos os pontos e Hug na âncora correta. |

### Prova específica #21 + #47 + #48

A matriz nova em `src/core/theo-bis.test.ts` começa em Freiburg com resgate concluído, fabrica a vela via profissão e inicia Weber/Hug, salva e viaja. Cada percurso visita primeiro NPC ou estojo, nos três níveis e em ambos estilos; abre `theo_bis_retorno` sem repetir a estreia e/ou `theo_retorno` no NPC, confirma a mesma preferência, uma memória canônica `theo`, uma canção no acervo, uma concessão de estreia e pista musical única. Interrompe e escolhe surpresa; exatamente um motivo e uma dedicatória, incremento de 15 XP do bis (inclusive passagem de nível), dois incrementos de amizade ao todo, nenhuma recompra. Round-trip exato de `world`, `progresso`, `diary`, `orders`, procedência; reset conserva Théo/pistas/encomendas/diário; releitura não altera herói. Volta à Freiburg e não repete o barco. Testes existentes exercitam igualmente o avanço/entrega/retorno da encomenda, variantes e prevenção de pagamento duplicado após reload. No cruzamento completo: `fr.escuta.demonstrado = 0`, `fr.escuta.exposicao = 0` e nenhuma evidência de escuta inventada.

**#18:** recarga/viagem conserva `devolvido`, inclusive v1/v2 e world repartido. A ação expressa "nova visita" de Freiburg mantém a semântica original de replay voluntário (não confundir com reload automático). O bis irrepetível conserva seus recibos mesmo nessa ação.

**UI e audio:** motivo, resposta livre e consulta fora de missão coexistem no bis; hoje o catálogo de profissões não oferece ação própria para Théo, então o teste de composição dos três blocos usa uma fixture de nó com motivo e ação real do Opa, sem inventar profissão em conteúdo. Testes de callbacks exercitam clique, texto, microfone, saída, perguntas, profissão e abertura de guia/encomenda. `Escape` para áudio antes de fechar; `stopAudio` notifica `stopMotif`. Mudo silencia os osciladores imediatamente, mantendo pista visual temporizada conforme contrato #48; nenhum timbre é tratado como fala francesa. Não houve alteração de `audio.ts` ou `audio-motivos.ts`.

## 3. Medições geométricas e bot

Dados de [metricas.json](../issue-115/metricas.json) (simulação a 30 Hz, não render de navegador):

| Cidade | Encontros NPC + figurantes | Spots | Móveis | Rotas desde spawn | Amostras (≤ 0,05 m) | Bloqueadas |
|---|---:|---:|---:|---:|---:|---:|
| Freiburg | 8 + 2 = 10 | 0 | 2 | 14 (inclui Lena inicial/espera e âncora da padaria) | 8.433 | 0 |
| Strasbourg | 4 + 0 = 4 | 1 | 1 | 6 | 2.916 | 0 |

Frau Hug: `{ x: -4.6, z: 14.0 }`, `modelo: 'frau_hug'`; duas `shopShelves` entram explicitamente em `furnishings`. Prova da rotina em 30 s/0,05 s, zero interseções com todos os sólidos no corpo de raio 0,3 m. 20 destinos alcançados e **11.349** amostras livres. A métrica de densidade do validador classifica o passante de Freiburg como útil devido ao conhecimento (9 úteis/1 figurante, não 9 desafios de NPC).

`estimateSceneStats`: Freiburg **527** meshes provisórios, 10 personagens, 12 marcos (inclui mercado/Schwabentor), 58 vagas de casas do kit, 7 enfeites e 6 mosaicos. Strasbourg **172** meshes provisórios, 4 personagens, um único estojo. `view.stats()` conta meshes efetivamente visíveis e reporta separadamente plano de modelos. Não confundir instâncias/meshes com draw calls, GLBs carregados ou FPS. O caso de caixa/mobília/Ill continua testado pelo volume numérico do estojo.

| Bot (64 combinações em cada linha) | Mín. s simulado | Máx. s simulado | Timeouts |
|---|---:|---:|---:|
| Freiburg A1 | 64,100 | 117,533 | 0 |
| Freiburg A2 | 70,433 | 147,433 | 0 |
| Freiburg B1 | 87,100 | 143,433 | 0 |
| Strasbourg A1 | 19,000 | 19,067 | 0 |
| Strasbourg A2 | 19,000 | 19,067 | 0 |
| Strasbourg B1 | 19,000 | 19,067 | 0 |

`runBot` termina o MVP original (barco/padaria/regata ou Roux); as interações livres adicionais são auditadas pelas provas de mundo, turista e bis, não por alegar que o robô visitou todos os moradores. A matriz usa os cinco booleanos e 0/1 erro: `ignorar`, `padariaPrimeiro`, `textoLivre`, `bracoErrado`, `perguntar`, `erros`.

## 4. Gates finais

| Comando | Resultado | Evidência |
|---|---|---|
| `npm run check` | **exit 0** — TSC, 43 arquivos/868 testes, peso, validar, 60 critérios de escala | [check.txt](../issue-115/check.txt) |
| `npm run build` | **exit 0** — 73 módulos, 450 ms, dist/escala.json gerado (12.719 B, ok true) | [build.txt](../issue-115/build.txt), [escala.json](../issue-115/escala.json) |
| `npm run turista` | **exit 0** — 48 execuções: 15 ok, 33 observações editoriais, 0 regressões | [turista.txt](../issue-115/turista.txt) |
| `npm run validar` | **PASS**, 2 cidades, 13 quests, 14 desafios, 2 encomendas/4 variantes, 104 arquivos sem referência de API paga, 42 links/0 quebrados | [validar.txt](../issue-115/validar.txt) |
| `npm run peso` | **PASS**: CLAUDE 838/1.024 B, constituição 5.614/6.144 B, patch 3.730/4.096 B, handoff 643/1.024 B, sessão 3.848 B | [peso.txt](../issue-115/peso.txt) |

Escala sem alterar `scripts/escala.mjs`: porta 1,04 × 2,12 m, vão livre 0,32 m, adulto 1,74 m, caminhada 1,45 m/s, circuito 24,79 m em 17,10 s, pé apoiado 0,0291 m, zero segundos invisível (1280×720 e 390×844); frações de tela 0,3797–0,4347 e 0,3464–0,3928. Asserções de compra/encomenda, API e de importação continuam ativas: `elenco.ts` usa tipos, `strasbourg.ts` loaders de dados puros, `validar-fronteiras.ts` permite estritamente os loaders e tipos legítimos. O turista (motor, testes, CLI e prova JSON) é byte a byte o mesmo da entrega #114; sem alterar isolamento `VisaoJogador`, critérios de evidência, gabarito ou ampliar timeout nesta revisão. As 33 observações editoriais são conclusão por primeiro clique sem demonstração — não domínio.

## 5. Pendências humanas / próximos passos do orquestrador

Não abri navegador, não capturei/analisei imagens, não medi FPS, não fiz WebGL por software, não gerei ativos novos nem usei serviço pago. Gate estático não substitui composição, contraste, ergonomia, idioma natural ou fluidez. Áudio gravado segue 1/553 (347 alemão, 206 francês; 1 MP3 real); densidade 12–16 úteis e 2–3 figurantes é meta futura. O ID de tarefa Meshy de Lena não estava no repo. Vault privado sem acesso de escrita; handoff de cinco linhas em `docs/vault-patch.md`, não sincronizado.

**Preview:** candidato do [PR #46](https://github.com/caiooliveirac/jogo-idiomas/pull/46), a ser publicado pelo orquestrador. Referência de [produção](https://idiomas.mnrs.com.br/jogo/) e [Strasbourg A2](https://idiomas.mnrs.com.br/jogo/?cidade=strasbourg&nivel=A2) (não atesto que o candidato já esteja lá).

Checklist para Caio jogar:

- Avatar herói (rosto, pernas, giro/passo/câmera), Frau Hug e Brezeln/padaria; Lena Meshy (1,65 m, coluna e transições); nenhuma passagem pela estante.
- 18 casas do kit, marcos, mosaicos, Münstermarkt, rua norte larga e Fischerau passando pelo arco, Bächle/gradil; caminhar a todos os 8 NPCs + 2 moradores ambientais de Freiburg.
- Strasbourg: quatro NPCs + estojo, quadro com uma entrada Théo e ponto de exploração separado; estrear pelos dois caminhos, mudar modo, mudo com pista visual, parar ao responder/Guia/Escape e reler dedicatória depois de fechar.
- Guia/FAQ, encaminhamento, Diário, profissão/itens com procedência, encomendas Weber ↔ Henri e Hug; recarregar no meio e após pagamento; barco devolvido não foge de novo.
- Celular/desktop: conforto, diversão para fluente, benchmark 4/8/12 animados (30–60 FPS em aparelho real).

Orquestrador: preservar o merge de ancestralidade no candidato final (se aplicar squash em mission/21, voltar a verificar e restaurar ancestralidade de forma real; não reintroduzir #105/#104 revertidos). Nenhum push, criação de PR, merge em main nem deploy foi feito por esta parte.
