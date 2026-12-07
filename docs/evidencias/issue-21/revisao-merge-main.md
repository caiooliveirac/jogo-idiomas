# Issue #83 — revisão adversarial do merge de t7

## Base e ancestralidade

- Base pré-merge: `ddaa08a`; entrega t7: `865af34` (squash, não um commit de merge com dois pais).
- `git fetch origin`: topo real `c59713a` (PR #71). O ancestral comum antes da revisão era `3646251`. Os quatro commits de main desde esse ancestral (#60, câmera, calibração, #71) já estavam incorporados no conteúdo de t7, mas não na ancestralidade Git.
- Comparei `git diff ddaa08a..865af34` e `git diff origin/main..865af34`, em especial core, render, UI, dados e testes. `git merge-tree --write-tree HEAD origin/main` mostrava conflitos de reaplicação do squash. Registrei merge local de ancestralidade `ad8ad16`, mantendo a árvore reconciliada (estratégia ours, não descarte de commits novos). O PR #71 já estava presente: dois JSONs de encomendas, motor, UI, móveis, validação e testes. Nenhum novo commit de main faltava em conteúdo; sem push/PR/publicação.
- `git fetch origin && git merge-base --is-ancestor origin/main HEAD`: exit 0 após a reconciliação.

## Auditoria e achados

| Contrato / área | Achado adversarial | Correção e prova |
|---|---|---|
| Git | Squash perdeu ancestralidade de main. | Merge local mantendo reconciliação t7; gate de ancestralidade confirmado. |
| Robô / texto livre | A1 com `textoLivre` isolado podia errar uma fala por depender do fuzzy match. | Robô prefere variante válida, senão frase exata; `sayFree` reconhece opção exata antes do fuzzy. A cópia continua sem evidência de produção. Matriz `revisao-merge.test.ts`: 36 percursos (2 cidades × 3 níveis × 6 opções); erro intencional do braço errado contabilizado, sem timeout. |
| Save #48 / Théo | Mudar estilo após recarregar no meio do encontro podia manter duas flags e tocar duas músicas. | Consequência declarativa `unsetFlags` nas 6 alternativas dos 3 níveis; teste de captura, reload e segunda escolha. |
| Save #48 / formatos repartidos | Sanitização separada descartava a dedicatória do bis quando a conclusão estava no outro mapa; chaves de cidade com espaços/caixa divergiam. | Reconciliação antes de descartar flags em saveV/migrate, chave world normalizada. Fixture repartida preserva a conclusão, estilo e dedicatória sem gerar evidência. |
| Save #47 / orders | Save apenas com orders dependia da restauração tardia em main; pistas não eram propagadas ao construir outras cidades. | `loadSavedMemory` restaura guardas de etapas pagas em progresso antes de `newGame`; teste de orders sem progresso, duas cidades, XP intacto e evidência vazia, round-trip. |
| Minimapa | Figurante sem perfil/skill ficava sem marcador. | Mostra todos os moradores, preserva Lena dinâmica, móveis, forward dinâmico, clique e overlay; teste de canvas simulado. |
| Stats | Estimativa contava janelas instanciadas como meshes separados, subestimava humano articulado e ignorava móveis; stats em runtime contava filhos de grupos ocultos. | Conta InstancedMesh como um, 22 meshes base por pessoa e adicionais; móveis opcionais; traverseVisible. Teste computacional com grupos Three, fachada com floors/h e person. |

## Checklist explícito dos dois lados

- **game/bot:** `travelSpeed(g)` mantém 1,45 m/s normal e 4,5 m/s em perseguição/regata; `walkTo`/route e limpeza por nudge preservados (novo teste); storylets, memória, profissão, conhecimento e diário continuam no núcleo. Testes existentes de `game.test.ts`, `mundo-integrado.test.ts`, `save-v3-compat.test.ts` cobrem retorno, reencontro e #18, produção e provas de captura/viagem sem reiniciar barco devolvido.
- **Render e entrada:** `index.html` importa `./src/entry.ts`; `src/entry.ts`, `calibracao-ui.ts`, camera, facade, person e input são idênticos a main. `streetCamera`, `updatePlayer`, `bindStreetPointer`, `view.stats()` e `?calibracao=1` permanecem. HUD mantém rótulos e ações de encomenda, Guia/FAQ, Diário, quadro não linear e profissão; testes de HUD, guia, ficha, missão, encomendas e segurança de painéis passaram.
- **Turista:** diff contra main não altera o isolamento `VisaoJogador`, lista de propriedades vedadas nem regras de evidência. Somente ampliação do universo (36 encontros em vez de 9), persistência world e prazo de 90 para 120 s de caminhada já introduzido em t7. `turista-prova.json` idêntico a main. Testes de mutação do gabarito, snapshots, prova guiada, crédito zero do primeiro botão e classificação permanecem. CLI: 48 execuções, 15 ok, 33 observações editoriais, 0 regressão; as observações são conclusão por clique sem demonstração (não equivalem a domínio).
- **Save:** v3, v1/v2, world/progresso, perfil/vocab, diary, ItemProvenance, orders, flags Weber/Henri/Hug e estilos Théo auditados. Testes preexistentes de compatibilidade e de encomendas PR46 preservados. #48 aqui significa retrocompatibilidade de memória salva, não implementação do conteúdo futuro da missão. Nenhuma evidência nova é inferida por sincronização de flags.
- **Geometria:** 10 entidades de Freiburg (8 encontros de desafio + 2 moradores ambientais, um destes com conhecimento funcional) e 4 Strasbourg; a métrica do validador inclui o passante como útil (9 úteis/1 figurante). Teste usa `isBlocked` (walkBarriers), verifica rota desde spawn para cada NPC, as duas âncoras de Lena, aproximação de Hug e todos os pontos de móveis projetados por `cityOrderProps`, amostrando os trechos a cada ≤ 5 cm. Nenhuma mudança de coordenadas ou afrouxamento de colisão; móveis são consultáveis na aproximação definida pelo catálogo, sem alegar simulação de colisão nova.
- **Escala:** sem mudança nos limiares. Adulto 1,74 m, caminhada 1,45 m/s; fração da altura em movimento paisagem 0,3797–0,4347, retrato 0,3464–0,3928; invisível 0 s nos dois ensaios. Vãos, apoio, órbita, caminhada e circuito passam.

## Comandos finais

| Comando | Resultado | Evidência |
|---|---|---|
| npm run check | exit 0 — 32 arquivos, 390 testes | [check.txt](../issue-83/check.txt) |
| npm run build | exit 0 — 61 módulos, escala.json gerado | [build.txt](../issue-83/build.txt) |
| npm run turista | exit 0 — 48 execuções, zero regressão | [turista.txt](../issue-83/turista.txt) |
| npm run escala | exit 0 | [escala.txt](../issue-83/escala.txt) |
| npm run peso | exit 0 após atualização do handoff | [peso.txt](../issue-83/peso.txt) |
| npm run validar | exit 0 — 2 cidades, 12 quests, 13 desafios, 2 encomendas/4 variantes, 0 referências API paga | [validar.txt](../issue-83/validar.txt) |

## Limites e prova humana

Contrato #1/#2/#12 (liberdade, memória e anti-travamento) e #3 (evidência honesta) sustentados pelos testes; escala e portabilidade #9 pelo ensaio e rotas. Nenhum teste existente removido ou reduzido. Densidade alvo 12–16 úteis e áudio 1/457 continuam dívida existente. Não medi FPS real, não abri navegador, não produzi imagens, não usei WebGL por software nem APIs pagas. Vault real indisponível; atualizado apenas patch.

Conferir no link de preview que o orquestrador publicar no [PR #46](https://github.com/caiooliveirac/jogo-idiomas/pull/46) (URL do preview ainda não gerada/acessível nesta sessão):
1. Câmera no ombro, giro por arraste, passagem pelos vãos e passada humana em desktop e celular; visitar calibração com `?calibracao=1`.
2. Quadro e minimapa em ordem livre; NPCs e móveis visíveis, rótulos legíveis sem sobreposição; tocar destino e cancelar por teclado.
3. Guia/FAQ, Diário, encaminhamento e ação de profissão; ajudar Lena, recarregar e confirmar que barco não foge de novo.
4. Weber → Henri → Weber e encomenda Hug; recarregar no meio e após conclusão sem pagar duas vezes; Théo alternando estilo antes de terminar.
5. Fluência, ritmo, diversão e 30–60 FPS no aparelho real (4/8/12 NPCs animados); não inferir FPS a partir de meshes.
