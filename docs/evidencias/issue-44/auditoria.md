# Resumo — issue #44 (t6, revisão independente da missão #21)

**Refs #21, #1, #4, #7, #8, #14; coordenação #18 e #19.** Regras de produto auditadas: 1–5, 7, 9–12 de `docs/direcao.md` (escolha livre, storylets, evidência, ações/viagem, conhecimento, procedência, cidade portável, custo zero, entrega testada e anti-travamento). Regra 6 (agenda viva) continua pendente. Revisão na branch `agente/44-revisar-mundo-nao-linear-corrigir-regres`, sem push, PR, merge ou publicação.

## 1. Achados e correções efetuados

### Mundo aberto, coordenação #18 e persistência

- **Regressão real de save parcial da Lena:** o motor restaurava flags de conversa/ajuda/captura, mas nascia sempre com o encontro em `antes` se ainda não houvesse devolução; isso podia disparar novamente a fuga ou tornar a conversa inacessível. Agora o save distingue encontro aberto (barco aguardando na grade, sem fuga automática), captura (jogador ainda carrega o barco, sem ganhar o prêmio outra vez) e devolução (sem barcos). Corrida interrompida volta a oferecer convite, sem repetir prêmio. Saves v1/v2 com `lenaAmiga` são reconciliados mesmo se o herói já tiver viajado.
- **Foco indevido:** a exploração humana abre quadro livre, sem objetivo padrão na Lena, sem fuga causada só por terminar a padaria e sem diálogo dela interceptar caminhada dirigida a outro NPC. O jogador pode deixar conversa, selecionar outro morador, voltar depois ou retomar a busca pelo quadro; os caminhos do bot legado continuam válidos.
- **Botões “Ir até” não garantiam chegada:** caminhada retilínea deslizava até ficar presa na catedral e em obstáculos. `walkingRoute` calcula rota pedestre pura com a própria colisão do mapa; o foco explícito respeita o destino, inclusive ao atravessar a praça. Corrigida a posição da Frau Hug (antes `(-4, 14.7)`, bloqueada pela margem de 0,4 m; agora `(-4, 13.6)`). Todos os NPCs, âncoras relevantes e estações estão caminháveis.
- **Prova ponta a ponta sem navegador:** `mundo-integrado.test.ts` faz a seleção e a caminhada reais por `setNpcFocus → step → choose`, não teleporta o jogador; cada um dos 8 moradores pode ser o primeiro, testados os 168 pares ordenados (56 por nível), ordens direta/inversa, recargas sucessivas da Lena pelo fluxo real `captureMemory → serializeSavedMemory → loadSavedMemory → newGame`, além de `runBot` até fim em Freiburg e Strasbourg nos três níveis, sem erros.

### Integridade de dados, portabilidade e economia

- **Pacotes divergentes:** havia dois carregadores; o de Strasbourg reconstruía apenas campos conhecidos, descartando novos metadados declarativos, e os pacotes Freiburg duplicavam definições de Jonas/Hanna. Consolidado carregamento puro no núcleo (`loadCityPack` para pacote completo, `loadStoryletPack` para extensão) sem duplicar conteúdo; teste compara cada objeto bruto com o efetivamente executado.
- **Strasbourg encerrava moradores definitivamente ao marcar `done`:** quatro reencontros em JSON, com storylets/condições e memória de afinidade; Henri lembra cortesia e Théo lembra estilo musical. Não é uma engine nova. Mantidas as cenas e os diálogos nos três níveis.
- **Catálogo incompleto:** registrados os 13 desafios reais em 12 quests, sem duplicata do desafio de Madame Roux; incluído `recado-henri` no catálogo RPG (era referência a coleção inexistente), procedência também nas coleções e histórico de embarque. O texto da ficha não promete reparo do Schiffle que ainda não existe como ação.
- **Desconto cumulativo por recarga/diálogo + profissão**, rebate da padaria creditado antecipadamente em dinheiro, preço cheio incompatível com desconto já obtido e caminhos de reconciliação dependentes de afinidade incidental: ajustes passam a preservar o melhor desconto, remover flags contraditórias e não somar dinheiro fictício; Hanna/Lukas/Jonas continuam reparáveis. Compra sem saldo não concede item nem deixa saldo negativo; é possível desistir e falar com outro morador.
- **Profissões podiam confirmar investigação sem pista prévia e não restringiam execução à cidade correta:** ações opcionais agora verificam a evidência contextual real e cidade, com alternativa normal em diálogo. Permanecem 7 ações reais de avaliação, negociação, investigação e fabricação; cobrança/consumo/procedência/diário verificados.
- **Viagem sem volta com o saldo inicial:** com 30,00 €, dois bilhetes de 19,90 € não cabiam e Strasbourg não oferecia receita de retorno. Henri agora reembolsa uma vez o preço do bilhete pelo recado, com fala em francês (proposta P-35); teste atravessa as cidades **com o saldo inicial real**, visita os quatro NPCs e volta a Weber nos três níveis. Recusa por falta de saldo preservada; embarque não pode ser cobrado duas vezes durante a transição. Viagens repetidas e alternativas econômicas posteriores ainda precisam de balanceamento, não foram mascaradas alterando preços.
- **Pistas não conectadas ou persistidas com IDs de origem no destino:** `travelLeads` agora participa da motivação da viagem (inclusive pista própria da Hanna), aliases e destinos são declarativos, recado de Henri aponta para Weber e a carta de Weber aponta para Henri. A entrega final resolve as pistas literárias no Diário e não oferece novamente a recompensa/livro; fatos do Guia ficam históricos e não reabrem a encomenda.

### Rede canônica, pedagogia e integração UI (#7)

- O Guia e o NPC compartilhavam o fato, mas perguntas factuais sem pista não geravam Diário; o Guia não ativava imediatamente as flags, e encaminhamentos para Passante ou moradores já concluídos não tinham conversa acessível. Agora fatos, pistas e encaminhamentos são persistidos; consultas fora de missão abrem também depois da conclusão, inclusive com o Passante (conhecimento sem quest). Navegação única resolve NPC/local/estação real, em vez de ir a ID da cidade errada. Removida a montagem paralela de NPCs do controlador do Guia que não era usada pela UI real.
- Corrigidos fatos divergentes: Hanna vende mel e maçãs (não legumes/flores), versão do Jonas distingue vento/suspeita, preço normal vs cortesia, localização real dos encaminhamentos, referências de cidade na base e vocabulário destacado (não promessa de tocar qualquer texto). A resposta segue a mesma intenção e a mesma frase canônica com tom do NPC, e quando não sabe admite isso e indica quem sabe. Consultas desconhecidas continuam sem inventar fatos.
- O efeito `fechar` de vários finais JSON descartava inclusive produção própria válida; agora diferencia despedida vazia de encerramento substantivo, sem XP gratuito só por despedir-se. Tentativas e assistências sobrevivem ao save; não é possível recarregar depois de erro/glosa e obter falsa primeira tentativa autônoma. Perguntar ao Guia/NPC durante desafio conta como assistência. XP de RPG continua separado do idioma e leitura não vira escuta.
- Corrigidas interações entre quadro, ficha, Guia, conversa e minimapa: saída voluntária, troca de NPC durante diálogo, filtros por habilidade registram o motivo de escolha, fechamento de overlay não encerra a conversa por acidente, navegação do Diário “Todas” conserva cidade do destino. Painéis não ficam manipulando caminhada por trás de outro overlay.
- **Escape HTML confirmado** por renderizações puras dos cinco painéis solicitados (`guia.ts`, `trem.ts`, `missao.ts`, `ficha.ts`, `hud.ts`), inclusive atributos, falas, respostas livres, procedência e dados de save. A ficha tinha interpolação de números recebidos sem normalização suficiente: validação defensiva dos campos do herói, escape explícito e teste de save malformado com texto inerte. Nada foi executado em navegador.

### Gate de conteúdo #14, pureza, custos e peso

- `mundo-integridade.test.ts` varre **todos** os 4 JSONs de `src/content/data/` e todas as cidades/níveis/quests, mais o manifesto. `validar-storylets.ts` verifica grafo de saída por ponto fixo (ciclo fechado/skill obrigatória não passam), nós iguais, todo `next` existente, `reply` não vazio, flags declarativas com **produtor potencialmente alcançável** por nível/cidade (incluindo profissões e pistas intermunicipais), IDs de NPC/itens/locais, CEFR, modalidade honesta e MP3 real. Fixtures negativas provam que cada falha é rejeitada. Não há allowlist de flags inventadas para tornar o teste verde.
- `validar-fronteiras.ts` inspeciona imports e fronteiras de produção recursivamente; 57 arquivos em `src/` varridos, incluindo JSONs e testes para custos, **zero referências a APIs pagas, zero violação de pureza core/content**. Legado `idiomas` inacessível e não migrado: nenhum asset novo de áudio, MP3 original preservado byte a byte. Manifesto offline atualizado para as duas cidades (457 falas, só 1 MP3 real); nenhum pedido pago, nenhuma credencial consultada. O gerador externo existente passa a recusar vozes não configuradas antes de qualquer chamada e respeitar idioma do clipe; não foi executado.
- **Incompatibilidade de integração constatada na #14:** na branch de trabalho não existiam `docs/constituicao.md`, `validar-conteudo.ts` e CLI; eles estão na ref local `origin/mission/14` (`df6ab59`). O validador antigo não conhece consequências/entradas/flags de viagem/JSON e, mesmo sobre o mundo corrigido, acusa 75 falsos órfãos e rejeita 8 imports puros. Não dupliquei nem fiz merge dos arquivos da outra missão. Entreguei patch de reconciliação testado e aplicável: ele usa nossos validadores puros, mantém as provas negativas e atualiza a matriz da constituição/contratos/vault. Em cópia isolada do conjunto **#14 + #21/#44 + patch**, o **check completo (220/220), CLI PASS, 41 links íntegros e build sem avisos** passaram. Ao integrar #14, o orquestrador deve conservar a base documental daquela missão e aplicar o patch conforme [reconciliação](docs/evidencias/issue-44/reconciliacao-14.md); não declarar que o validador antigo sem patch já seria compatível.
- **Build:** removido aviso de `__dirname` da configuração Vite; o bundle único chegou a 981,94 kB, maior que o teto existente de 900 kB. Separada a biblioteca 3D em chunk próprio, com app de 412,11 kB (gzip 123,87 kB) e Three de 569,60 kB (gzip 143,06 kB), sem aumentar limite. Isso não é benchmark de FPS.

## 2. Verificação e métricas finais

Comandos na branch de entrega, todos verdes:

- `npm run check` = `tsc -p . && vitest run && node scripts/peso.mjs` — **18 arquivos, 200/200 testes**.
- `npm run build` — **42 módulos, sucesso, zero avisos**, 2 chunks abaixo do limite.
- Validação isolada da reconciliação #14: `npm run check && npm run build` na cópia combinada — **20 arquivos, 220/220 testes**, CLI PASS e pesos verdes; sem merge.
- Sem Playwright, Chromium, browser, vídeo ou screenshot; apenas código, testes headless, peso, build e metadados offline.

| Métrica final | Freiburg | Strasbourg |
|---|---:|---:|
| NPCs totais | 10 | 4 |
| NPCs úteis (missão ou conhecimento) | **9** | **4** |
| Opções iniciais de missão em A1/A2/B1 | **8/8/8** | **4/4/4** |
| Figurantes somente ambientais | 1 | 0 |
| Locais nomeados | 12 | 6 |
| Storylets declarativos | 15 | 8 |
| Nós por nível | 27 | 12 |
| Quests / desafios | 8 / 9 | 4 / 4 |
| Intenções canônicas / perfis | 14 / 9 | 8 / 4 |
| Clipes planejados / MP3 reais | 347 / 1 | 110 / 0 |

O Passante passou a ser útil fora de missão, por isso são **9 úteis, mas 8 opções de missão** em Freiburg. Totais: **22 intenções, 13 perfis, 948 comparações Guia↔NPC** (cada intenção, dois idiomas das perguntas e três níveis, para todos os NPCs da cidade); 7 ações de profissão, 18 itens RPG, 4 JSONs de conteúdo, 0 flags órfãs, 0 bloqueios CEFR, 0 desafios de escuta sem MP3, 0 NPCs bloqueados, 0 IDs NPC quebrados na base, 0 APIs pagas. Áudio: 1/457 clipes em disco (456 planejados faltantes; 26.940 caracteres, nenhuma geração paga).

**Orçamento de contexto** (`peso.mjs`, tetos existentes mantidos): `CLAUDE.md` 734/1.024 B; `docs/direcao.md` 3.171/3.584 B; `docs/pedagogia.md` 4.086/4.096 B; `docs/vault-patch.md` 3.877/4.096 B; peso fixo **3,5 KB ≈ 1.014 tokens**. Na composição #14, constituição 5.527/6.144 B, contratos e blocos do vault dentro dos tetos próprios daquela missão. Vault real ausente: patch/handoff preparados, não sincronizados.

## 3. Consolidação das issues do Castro

**Restrição de acesso:** não há executável `gh` neste container e o ambiente explicitamente não autoriza acesso ao GitHub/produção. Usei o levantamento e comentários condensados fornecidos no dossiê t1 (#25), a árvore atual, a referência local #14 e os testes; não pude reconferir estados/comentários atuais, listar eventuais novas issues abertas ou comentar/fechar remotamente. Os estados históricos abaixo são do dossiê, não uma consulta ao GitHub em tempo real.

| Issue | Resumo em uma frase e situação real | Recomendação ao aprovar o merge |
|---|---|---|
| #1 (já fechada no dossiê) | **Parcial:** escolha por interesse/habilidade, XP distinto de proficiência e 8 opções livres em Freiburg estão provados; vocabulário em qualquer texto/FSRS e ampliação de Strasbourg além de 4 opções continuam pendentes. | Preservar fechamento histórico; comentar evolução e backlog, sem reabrir automaticamente. |
| #4 (já fechada no dossiê) | **Parcial:** storylets/afinidade/procedência, ações reais e viagem por pista funcionam, mas agenda viva de 30 dias/arco semanal, uso integral de itens, troca/transporte e dívida do barco/corrida legados faltam. | Referenciar #44; próxima fatia para regra 6 e dívida declarativa, não declarar cobertura total. |
| #7 (aberta no dossiê) | **Atendida:** base canônica determinística de 22 intenções, Guia/FAQ, 13 NPCs úteis inclusive fora de missão, encaminhamentos reais e Diário persistente foram integrados e testados sem IA paga. | Pode fechar **após aprovação do preview e merge final**; comentar evidência. |
| #8 (aberta no dossiê) | **Parcial:** o mesmo motor percorre Freiburg ↔ Strasbourg em A1/A2/B1 com memória e pista, mas a densidade 12–16 úteis e benchmark 4/8/12 NPCs animados ≥30 FPS em aparelho real não foram atingidos/medidos. | Manter aberta; comentar prova de portabilidade e próximos passos antes de Japão/China. |
| #14 (em revisão no dossiê) | **Parcial na integração:** constituição/contratos da missão separada e validador adaptado ao mundo novo passam 220 testes na composição isolada, porém o patch ainda precisa entrar no merge final dela e o inventário do legado é #19. | Não fechar só pela #44; aprovar a #14 com reconciliação comprovada e referenciar esta evidência. |

Coordenação adicional, sem presumir status remoto: **#18 — Atendida no percurso desta missão** (save aberto/ajuda/captura/devolução, recarga sem fuga ou foco forçado, bots verdes; referenciar a correção na missão própria); **#19 — Não se aplica à execução da #44** (inventário do legado expressamente reservado à #19; nenhum conteúdo legado migrado; manter pendência do inventário Mac/magalu antes de qualquer reuso). Nenhuma issue parcialmente atendida foi fechada.

## 4. Preview e julgamento do Caio

**Link de referência do jogo/preview após publicação:** https://idiomas.mnrs.com.br/jogo/ — é a URL conhecida do README/dossiê, **não** uma afirmação de que a branch #44 já esteja publicada. O link específico do preview integrado será fornecido pelo orquestrador; não há autorização para publicar ou verificar produção aqui. Atalho para o segundo recorte após publicação: https://idiomas.mnrs.com.br/jogo/?cidade=strasbourg&nivel=A2 .

Checklist curto para testar no celular e no desktop:

1. Abrir partida nova, escolher Opa, Lukas, Klara, Hanna ou Jonas antes da Lena; conferir as 8 opções, filtros de interesse/habilidade, nomes/mapa e caminho em torno da catedral sem desvio compulsório.
2. Abrir o encontro da Lena, aceitar ajuda, recarregar antes da captura e após devolver; conferir retomada opcional, ausência de fuga repetida e possibilidade de trocar de morador. Reabrir ficha e quadro para ver memória.
3. Perguntar ao Passante e a um morador já visitado, comparar com Guia/FAQ, seguir um encaminhamento e conferir entrada persistida no Diário; avaliar alvos de toque, fechamento/rolagem e ergonomia.
4. Testar desconto da Hanna/Lukas com/sem profissão, avaliar/fabricar no diálogo e verificar cobrança/procedência na Ficha, sem somar descontos ao reabrir.
5. Ir a Strasbourg com o recado de Weber ou a pista da Hanna; conferir preço/80 min, as quatro opções francesas, reencontro, reembolso de Henri e retorno a Weber; conferir que o recado se resolve no Diário e o livro não é entregue novamente.
6. Julgar diversão (um fluente jogaria?), legibilidade e ritmos no preview; medir 4/8/12 NPCs animados em **aparelho real** antes de travar densidade. **Nenhum FPS medido ou inferido aqui**; servidor sem GPU (WebGL por software se usado), e navegador proibido.

## 5. Evidências e limitações remanescentes

- [check/build da branch](docs/evidencias/issue-44/check-e-build.txt)
- [métricas finais extraídas do código](docs/evidencias/issue-44/metricas-finais.json)
- [diagnóstico do validador #14 sem adaptação](docs/evidencias/issue-44/diagnostico-validador-14-original.json)
- [reconciliação e instrução ao orquestrador](docs/evidencias/issue-44/reconciliacao-14.md) · [patch aplicável à ref #14](docs/evidencias/issue-44/reconciliar-14.patch)
- [prova direcionada #14 / git apply --check](docs/evidencias/issue-44/check-compatibilidade-14.txt) · [check/build completo da composição #14](docs/evidencias/issue-44/check-integrado-14.txt)
- Novas provas: `src/core/mundo-integrado.test.ts`, `src/core/mundo-integridade.test.ts`, `src/ui/seguranca-paineis.test.ts`. Commitadas junto com as correções; nenhum TODO solto nos módulos de produção.

**O que fica de fora (não escondido por check verde):** regra 6 (cadência diária/arco semanal, 30 dias determinísticos sem repetição indevida ou punição); densidade/LOD/render/FPS e julgamento criativo/visual pelo dono; inventário legado #19 (FSRS, gramática, áudios e narrativas) antes de novo gasto; migração completa do MVP físico do barco/corrida para um contrato genérico; utilidade integral de ferramentas (reparo do Schiffle), novas ações específicas de troca/transporte e equilíbrio de viagens subsequentes. Os saves conservam progresso, tentativas/ajudas e diário; cenas não-Lena interrompidas podem reabrir pelo nó de entrada, não são snapshots exatos de uma conversa/posição. O cloze de Lukas oferece lacuna guiada, não teste isolado de gramática; seleção em qualquer texto e áudio de novas falas continuam parciais. Sem acesso ao vault real ou ao GitHub, nenhuma sincronização/comentário/publicação foi simulada. Os testes não substituem julgamento visual/humano.

A integração técnica da #21 está revisada e verde nesta branch; fechamento das issues e publicação são do orquestrador após aprovação humana e reconciliação da #14.
