# Revisão adversarial independente — #94 r2t2 / issue #133

**Data:** 06/12/2026. **Veredito:** **apto tecnicamente para publicação da missão**, sobre a referência da main abaixo, sem publicação executada. Esta é a aprovação técnica que faltou na #116. A prova de composição visual, ergonomia e FPS em aparelho continua com o dono; não foi substituída por uma inspeção de imagem. Se a main avançar antes do PR final, repetir a reconciliação e os gates.

## 1. Git: ancestralidade real, não aparência de merge

- Branch de trabalho: `agente/133-revisar-merge-com-main-interiores-de-fre`, a partir de `c0a62042f161f46f0fa3192511d422d9ee07c451` (squash #132).
- Primeiro `git fetch origin`: main `16dc6cf33eecdb37ac1463be6b7d8b66ebc3b8a9`; `git rev-list --count HEAD..origin/main` = **6**, `git merge-base --is-ancestor origin/main HEAD` = **1**. O merge anterior não era ancestral, apesar de ter trazido parte dos arquivos. Os seis commits incluem #123, #124, #125, #127, #129 e #131.
- `git merge --no-ff origin/main`: dez arquivos em conflito, incluindo GLBs concorrentes. Para os arquivos sem alterações próprias da missão, mantida a versão canônica mais recente da main: elenco e cidade, créditos, referências de clipes, testes do elenco, Mia e Yilmaz compactados e idles femininos. Retirados sete GLBs provisórios que o squash havia ressuscitado. No mapa, mantidos todos os dados ×1,5 mais `interiors`. Na cena, mantidos `streetRoot`, bridge e lookup pelo ID com seleção do modelo do papel da main. Merge **`8cd018bcbb91032ef47a2fb0d4ed4e1eabcefee2`**, com os dois pais reais; contador 0, ancestralidade 0.
- Segundo fetch, durante a revisão: avançou **1 commit**, #137 (ações do herói), para **`f64b5150cedc4564155c4664994ddbbd827fd555`**. Novo `git merge --no-ff origin/main`: conflitos em `game.ts` (ritmo) e `main.ts` (Espaço/E). Mantidos gatilhos, ações e animações da praça, com guardas de isolamento interno; integração testada no mesmo merge **`a7689c5a35f74a2ce8b90317d428710b9affc7aa`**.
- Último fetch pós-gates: **origin/main = `f64b5150cedc4564155c4664994ddbbd827fd555`**, ancestralidade **exit 0**, contador **0**, sem conflitos. O candidato de código testado foi `a7689c5a35f74a2ce8b90317d428710b9affc7aa`; commits documentais posteriores não alteram o código testado.
- **#93/#119 ainda ausente:** sem commit correspondente no histórico da main e sem módulos `discover*`/`descobert*` na árvore. A ref separada `origin/mission/93` avançou durante a tarefa, mas não é a main. Não importei código concorrente dessa missão nem alego testar `discoveries`, `nearbyDiscoveryPoint` ou `nearbyDiscoveryArrival` inexistentes nesta base. Se #93 entrar antes do PR final, exigir merge real e guardas específicos de descobertas/save v3 (além de repetir todos os gates).
- Paridade de assets, créditos, elenco, dados de moradores, referências de clipes e testes originais de proporção, ronda, elenco, ações e bicicleta: `git diff --exit-code origin/main HEAD -- <arquivos>` **0**. Nenhum limite de escala ou teste da main foi afrouxado. A diferença no mapa de Freiburg é apenas cadastro/import dos interiores. `git diff --check origin/main HEAD` aponta duas quebras Markdown com espaços ao fim de linha no relatório histórico da #99, não conflito/código desta revisão.

Saídas integrais: [Git](../issue-133/git.txt), [paridade e SHA256](../issue-133/paridade-main.txt). Sem rebase, force-push, push, PR, merge na main ou deploy.

## 2. Achados e correções

Contratos: Constituição princípios #3 (pedagogia), #4/#7 (ação e bens funcionais), #9 (mundo como pacote, escala e segregação); `docs/contratos/mundo-cidade.md`, `docs/contratos/agenda-recompensas.md`, `docs/pedagogia.md`, `docs/oficina-visual.md` e skill local `jogo-movimento` da nova main. O núcleo não usa DOM/Three, conteúdo segue dados, não reescrevemos diálogos/quests ou regras de proficiência.

| Severidade | Achado independente | Correção e evidência |
|---|---|---|
| Alta | Squash #132 perdeu ancestralidade e trouxe modelos provisórios, com divergência em texturas/clipes e créditos; a main já continha #129. | Merge real, modelos definitivos e assets bit-a-bit da main; `elenco.test.ts`, `ronda.test.ts`, `proporcao.test.ts` originais + teste de cena real; paridade exit 0. |
| Alta | PR #137 entrou entre os fetches: rolagem usava `g.map` (rua) diretamente, bicicleta entrava na scene compartilhada e Espaço concorria com portais/fixtures. | Merge real #137, core mantém passo interno 1,45 m/s; ações de locomoção/gestos extras ficam na praça, transição cancela estado transitório e a bicicleta pertence a `streetRoot`. Teclas/toque e mesmo ações residuais inofensivos dentro; Espaço na rua conserva pegar barco → portal → encomenda → pular. Testes `acoes-heroi.test.ts`, `scene-interiores.test.ts`, `acao.test.ts` e `bicicleta.test.ts`. |
| Média | Entrada aninhada permitida; ação guardada no HUD podia sobreviver à saída/movimento/diálogo; teclas repetidas e estação antiga podiam agir com estado obsoleto. | `enterInterior` recusa nova entrada estando dentro; `executeInteriorAction` revalida alvo atual e fase; HUD confere contexto, atalhos não disparam repetidamente e estação guarda estado/space. Testes de rejeição de ação velha, stationPanel e HUD reais com DOM mínimo. |
| Média | Toque sobre o centro de móvel/porta mantinha destino sólido, e o minimapa podia usar transformação de rua por até dois frames da troca. | `setTarget` interno usa rota do mapa ativo e aproximação declarada da fixture/saída; minimapa ignora toque até desenho do espaço correto e respeita overlay. Teste anda realmente até todas as fixtures com aproximação, sem colisão, e chega à porta; mapa desenha só pinos internos. |
| Média | Save de preview anterior à escala ×1,5 podia restaurar retorno caminhável porém longe da fachada. | `restoreInteriorSession` valida proximidade ao retorno atual; preserva sala/posição/histórico e corrige retorno/heading antigo. Testes de saves antigos/corrompidos e retorno com `closedNear`. |
| Média | Durante perseguição pausada na rua, inspeção/vocabulário interno herdava `activeChallenge` do barco; glosa do painel não tinha hook de registro; fechamento de diálogo interno podia marcar `done` de NPC externo homônimo. | Só desafio do nó interno quando dentro; glosa com `useGloss`, assistência/exposição sem demonstrado, vocabulário único; `choose` separa NPC do espaço. B1 teste de consulta/revelação idempotente sem contaminar a missão da rua, mantendo diálogos/recompensas normais. |
| Média | Vínculo declarativo de fixture/NPC para encomenda inexistente ou de outra cidade não falhava no gate, e host poderia abrir ponto de outra cidade. | Validador recebe catálogo por interface e rejeita vínculos inválidos; host exige ponto na cidade. Provas negativas e percurso real das duas encomendas. |
| Baixa | Preset de render dependia de substring do ID do antiquário; na falha de um GLTF, o modelo que chegou sobrepunha seu provisório. | Preset baseado no tema/piso, estoque declarado; substituição/fallback por tipo de pão e apenas carga necessária. Teste renomeia interiores e simula falha parcial. |
| Média | Descarte do interior escondia grupo, mas mantinha referências e não liberava textura óssea dos atores clonados; bridge descartada podia deixar rua invisível. | `dispose` idempotente, libera esqueletos próprios (também carga tardia), referências e instâncias sem destruir geometria/material do cache; bridge restaura rua/céu/neblina. Testes de descarte antes/depois de carga. |
| Lacuna de prova | O isolamento do elenco baseava-se principalmente em leitura de fonte; os circuitos internos usavam distâncias fixadas no teste, não as dos temas reais. | `scene-interiores.test.ts` executa `createView` real: loaders e backend substituídos apenas nas fronteiras; Joris conclui carga já dentro da sala, continua sob streetRoot e não recebe ticks; reentrada reutiliza cache. Circuitos usam distâncias reais, e teste compara planta núcleo/render em grade de 5 cm + centro e quatro cantos do near plane em órbita. |

Não reimplementei #137 na rua nem o sistema concorrente de descobertas. A lógica de velocidade de rua herdada de #137 (`Math.max(base, ritmo)`) mantém o piso de caminhada mesmo para estilos com ritmo < 1; é uma limitação preexistente de estilo de andar, separada dos interiores, não relaxada nem corrigida aqui. No kit interno o passo é calibrado e independente da seleção. A decisão sentida pelo jogador — caminhada interna sem ações de acrobacia/bicicleta — deve ser confirmada no preview, não implica alterar o motor da rua.

## 3. Provas funcionais do candidato

- **Rua ×1,5:** escala 1,5; fachada Hug norte `z=22.5`, vestíbulo até 24,35; portal `(-6,23.1)`, retorno `(-6,21.8)`, com `closedNear='hug'` antes de concluir a padaria e sem reabrir conversa nos ticks seguintes. Entrada e saída pelos dois portais a partir da âncora da praça executadas pelo núcleo. Edifício leste `x=52.5,z=-6` tem fachada oeste `x=48`; portal Weber `(47.2,-6)` a 11,2 m de `weber-alsacia` `(36,-6)`. Casario, diorama, fachada e pontos existentes preservados. Cômodos 8,0×6,4×3,4 m e 6,4×5,6×3,2 m, porta 1,04×2,12 m, balcão 0,95 m; limites originais.
- **Moradores e ronda:** Mia, Hoffmann, Yilmaz, Meier, Joris com modelos definitivos; `n.id` seleciona papel tanto na rua quanto no interior. Nenhum elemento exclusivo da praça é anexado à cena compartilhada, inclusive cargas tardias e bicicleta; herói/anel compartilhados. Estado interno desliga estação, Bächle, barcos, Lena externa, encomendas de rua, objetivo/rótulos externos e pinos. Saída restaura os rótulos e a ronda.
- **Frau Hug:** posição núcleo/render comparada durante 600 amostras do ciclo; estante → arrumar, balcão → cobrar/ocioso/cintura, gesto de diálogo, fallback após a flag de conclusão sem duplicar item. `elenco.test.ts` testa GLBs/clipes reais, inclusive `anim/hug.glb`. **Antiquário:** mesmo construtor com livros, escrivaninha, gravuras e Weber; registro reage a pista e entrega da encomenda reais, não só flags artificiais.
- **Save:** `SAVE_VERSION=3`. Roundtrip com v1/v2/v3, herói/perfil/vocab/diário, ambas encomendas reais e inspeções; viagem para Strasbourg e retorno no antiquário, recompensa não duplica. `resetCityVisit` apaga só sessão ativa e progresso reiniciável daquela cidade conforme contrato, preserva visitados/inspeções, encomendas, recompensas e outras cidades. Não introduz SRS ou evidência paralelos.
- **Painel/UI:** A1/A2/B1, escape HTML, vocabulário tocável e glosa, contexto narrativo por flags, sem IDs de interiores ou encomendas hardcoded em `core/interiores.ts`, `ui/hud.ts`, `ui/interior.ts`, `main.ts`. A glosa de inspeção não credita domínio nem auxílio indevido à perseguição de barco.
- **Sob demanda:** no boot 0 grupos interiores / 0 chamadas do construtor de ambientes ou loaders próprios dos interiores; assets compartilhados com a rua (ex.: Hug/Brezel) podem estar no cache por seu uso legítimo na praça. Ao entrar na padaria aparecem somente o grupo e as cargas de pão/cesta/ator daquela sala. Weber não solicita GLTF interno. Oito ciclos de reentrada no teste de cena real conservam os dois grupos/contagens, sem novos loaders. `dispose` solta buffers próprios e não anexa cargas tardias.
- **Câmera:** medição 30 Hz com temas reais e volumes de colisão, sem WebGL. Todos os quatro circuitos: `blocked=false`, `outOfBounds=false`, `hitCeiling=false`, `maxHidden=0`. Limites originais passo ≤ 0,68 m/quadro, giro ≤ 0,26 rad/quadro, invisibilidade ≤ 0,30 s. Órbita nos dois extremos de pitch testa os cantos do near plane contra sólidos e o teto em duas proporções.

| Circuito | Quadros | Passo máximo (m) | Giro máximo (rad) | Invisível (s) |
|---|---:|---:|---:|---:|
| Padaria 1280×720 | 359 | 0,3160 | 0,1217 | 0 |
| Padaria 390×844 | 359 | 0,3567 | 0,1204 | 0 |
| Antiquário 1280×720 | 205 | 0,2778 | 0,1200 | 0 |
| Antiquário 390×844 | 205 | 0,3182 | 0,1200 | 0 |

300 ticks do núcleo: 5,639 ms no ensaio dirigido (não é medição de FPS). O orçamento de geometria/materiais/malhas dos testes segue intacto. Não há FPS real, GPU, WebGL software ou hardware medidos nesta revisão — a prova de desempenho real continua em aparelho físico.

## 4. Gates e comandos (resultados completos nos logs)

| Comando | Resultado |
|---|---|
| `git fetch origin` final | exit 0; main `f64b5150cedc4564155c4664994ddbbd827fd555` |
| `git rev-list --count HEAD..origin/main` | 0 |
| `git merge-base --is-ancestor origin/main HEAD` | exit 0 |
| `npm run check` | **exit 0**: tsc 0 erros; Vitest **40 arquivos / 426 testes / 0 falhas**; peso 5894 B ≈ 1684 tokens; validador PASS (2 cidades, 2 encomendas, 4 variantes, 0 referências a APIs pagas em 103 arquivos, 47 links sem quebra); todas as métricas de escala originais OK |
| `npm run build` | **exit 0**: 72 módulos, 506 ms, `dist/escala.json`; bundle input 897,92 kB / 243,40 kB gzip |
| `npm run turista` | **exit 0**: 21 execuções, 15 ok, 6 observacao-editorial, **0 regressao** |
| `npx vitest run --reporter=verbose --silent=false src/core/interiores.test.ts src/ui/interior.test.ts src/render/interior.test.ts src/render/scene-interiores.test.ts src/ui/acoes-heroi.test.ts src/core/ronda.test.ts src/render/proporcao.test.ts` | **exit 0**: 7 arquivos, 59/59, métricas acima. |

Logs integrais, sem depender de memória de agentes: [check](../issue-133/check.txt), [build](../issue-133/build.txt), [turista](../issue-133/turista.txt), [testes focais e métricas](../issue-133/testes-focais.txt), [baseline dirigida de 60 testes antes das correções](../issue-133/baseline-focal.txt). A build apenas gerou dist local; nada foi publicado. O aviso de Vite sobre `__dirname` é não bloqueante e já vem da configuração da main.

## 5. O que só o dono deve julgar no preview

[Preview da missão](https://idiomas.mnrs.com.br/jogo-preview/mission-94/) (publicado pelo orquestrador, não acessado nesta revisão).

1. Caminhar até o vestíbulo da Hug sobre o mosaico e à placa Weber junto à fachada oeste do prédio leste; entrada e retorno, sem diálogo disparado ao sair. A primeira aproximação da Frau Hug na rua conserva o diálogo legado.
2. Diorama do herói e casario intactos; balcão/estante/pães e movimento de trabalho de Hug; Weber, livros, registro e gravuras com identidade própria.
3. Ergonomia desktop/celular: toque de móveis/minimapa, E/Espaço, banner de saída, glosa/vocabulário e painel por cima do ambiente; conteúdo alemão/português natural para A1/A2/B1.
4. Girar câmera, aproximação das paredes/teto e fluidez em aparelho real (contrato 30–60 FPS); entrar enquanto está de bicicleta/correndo/rolando, conferir caminhada normal e retorno dos controles à praça.
5. Inspecionar, salvar/recarregar dentro, visitar outra cidade pela encomenda, voltar e usar Nova visita; conferir que não perde encomendas, recompensas ou memória de inspeções.

## 6. Handoff do vault (pronto, não sincronizado)

Faltaram a montagem `~/Idiomas/Idiomas`, CLI `gh` e autorização/acesso de escrita ao repo privado `caiooliveirac/jogo-idiomas-vault`. Os comandos `gh pr list` e leitura do roteador `inicio.md` não executaram (`gh: command not found`). O fetch no repositório de jogo configurado funcionou, mas não fornece acesso ao vault. Nenhuma tentativa de obter credenciais ou escrever remotamente. Usei o dossiê fornecido e os contratos versionados; a leitura das specs/decisões/handoff remotos permanece pendente por esse acesso. Conforme AGENTS §4.3, registrar o texto abaixo em `handoffs/2026-12-06-codex-interiores-freiburg.md` no vault, idêntico ao [arquivo pronto](../issue-133/handoff-vault.md). São cinco linhas e menos de 1 KB.

```text
Estado: #94 r2t2 (#133) aprovada tecnicamente sobre main f64b515; aguarda PR final.
Mudou: merges reais, elenco definitivo, portais ×1,5, navegação/isolamento, save v3, glosa, cargas e descarte.
Verificado: check 426/426, build 0, turista 21 cenários/0 regressões; 4 circuitos internos a 30 Hz, sem navegador.
Próximo: jogar https://idiomas.mnrs.com.br/jogo-preview/mission-94/ e repetir fetch/check se a main avançar (a #93/#119 ainda não entrou).
Pendências: arte/ergonomia/FPS no aparelho; aprovar caminhada interna sem bicicleta, pulo ou rolagem; registrar no vault (sem acesso de escrita).
```
