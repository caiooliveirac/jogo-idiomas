# Issue #955 — revisão final adversarial da #844

Execução sem navegador, sem modelo pago e sem publicação. Referência de revisão: `7a85c7dc` (última parte de implementação na branch de integração). Correções nos commits `683494db`, `3dea6961`, `30616e53` e `60568a22`.

## Ordem obrigatória da #819

```text
git fetch origin                       → sucesso
origin/main                            → a40929bd8abd0da09529d357b551c9f2c377994d
origin/mission/819                     → 40c4fe7c04e29b4caf88f342e60ccfe19241eb2b
git merge-base --is-ancestor origin/mission/819 origin/main → 1
REGRAS_VERSAO da #819                  → conversa-2026.12.16
REGRAS_VERSAO desta branch             → conversa-2026.12.18
```

A #819 ainda não está na main: não se realizou rebase prematuro nem se integrou a branch concorrente. O merge final #844 → main está condicionado à entrada da #819, ao rebase sobre a main atualizada e a novos check/build verdes. A comparação dos arquivos compartilhados mostrou alterações substanciais no prompt, turno, fallback, UI e servidor: conservar as regras completas dos dois canais da #819, incluindo resposta concreta no Canal 1 e ensino como parte central no Canal 2, além da postura por nível e dos blocos de tarefa desta missão. Não resolver conflito escolhendo um lado inteiro. Verificar novamente `REGRAS_VERSAO` após rebase, estritamente maior que a versão que entrar pela #819.

Contratos comparados por `git diff --stat origin/main..origin/mission/819 -- src/core/conversa/{prompt,tipos,local,turno,resposta}.ts src/ui/conversa-livre.ts server/app.ts` e `git show origin/mission/819:src/core/conversa/{tipos,prompt,resposta}.ts` (um arquivo por vez). As duas versões têm `Ficha.jeitoDeEnsinar?`, `Pauta {funcao,palavras?,gramatica?,variacoes?}`, `Contexto.pauta?` e `fase?`, `RespostaNpc.ensino: (Fala & {nota:string})[]`; parser comum limita a 4 balões e 3 itens de ensino, nota até 1.200 caracteres (sem teto de palavras). Encaixe opcional testado com/sem aparte, nota longa, pauta/fase e respostas locais/online simuladas. Isso comprova compatibilidade de contrato, não integração do código futuro.

## Provas de pipeline (sem simular regra de jogo)

`src/core/conversa/tarefa-pipeline-test-utils.ts` conecta o catálogo real da cidade, pedido compacto usado pela UI, `prepararPedidoTarefa`, `processarTurno` (modelo retorna null), resultado do motor único, estado persistível, ponte de prêmio/evidência e `vocab.ts`. Testes de cidade e UI usam os dados e o validador reais.

| Cidade | Rota | Notou troco | Qualidade | Troco (centavos) | Item de cortesia | Evidência demonstrada |
|---|---|---|---|---:|---|---:|
| Freiburg | completa | sim | sozinho | 60 | keks-hug | 1 |
| Freiburg | curta | sim | comAjuda | 60 | — | 0 |
| Freiburg | mínima (apontar) | sim | comAjuda | 60 | — | 0 |
| Freiburg | mínima (apontar) | não | semNotar | 20 | — | 0 |
| Strasbourg | completa | sim | sozinho | 110 | bredele-roux | 1 |
| Strasbourg | curta | sim | comAjuda | 110 | — | 0 |
| Strasbourg | mínima (apontar) | sim | comAjuda | 110 | — | 0 |
| Strasbourg | mínima (apontar) | não | semNotar | 60 | — | 0 |

As 8 execuções verificam a origem local, etapa de compra antes do troco, conclusão/prêmios ordenados, recuperação plena (1) versus reconhecimento assistido (0), as três formas de fechamento e fila de vocabulário. Em cada uma: 3 reencontros autorais com moradores diferentes do obstáculo (24 reencontros exercitados), hesitação não consome; depois de resposta, fase final concluída. Em save/mescla: 3 missões comuns ou comunicativas avançam a janela 3 → 2 → 1 → 0, repetir a mesma missão não desconta novamente, save antigo não revive o reencontro vencido. A UI simulada (DOM de teste, não navegador) também percorre completa/curta/mínima nas duas cidades e o retorno à Sommer juntamente com o reencontro.

T-20: instância neutra só de dados, com e sem obstáculo de troco, variação após pedido ou troco, pós-problema com 1 ou 2 turnos, expressoes esperadas, saída voluntária, ajuda na variação sem falsa autonomia, item de ensino com nota longa. Modelo simulado não pode vender/encerrar ou resolver o objetivo com um texto sem intenção válida, inclusive na reabertura. As duas instâncias reais atuais não declaram extensões T-20 — elas são opcionais; a prova é da reutilização do motor, não de novos diálogos nas cidades.

Gate: `scripts/validar-entrega.mjs` usa o validador da tarefa, agora apoiado na validação canônica do motor. Casos negativos cobrem falta de rota/apontar, 6–10 expressões, ausência/duplicação de moradores do reencontro, lista-alvo, currículo/NPC/item/prêmio inválido, variação/pós-problema/aparte malformados e fala do NPC com "errado". Testes de fronteira verificam core puro e os arquivos de dados; nenhuma terceira cidade precisou de código de motor próprio.

## Áudio do mentor

Gerador do manifesto e auditoria de integridade agora incluem as expressões dos mentores (`npm run vozes -- --tarefas`), sem síntese. Antes: 7.797 clipes no catálogo, nenhum das 19 expressões. Depois: 7.816, +19, somente nos dois manifestos da cidade.

| Cidade | Expressões cadastradas | Caracteres | MP3 presentes / com bytes+sha256 |
|---|---:|---:|---:|
| Freiburg (Nico) | 10 | 228 | 0/10 |
| Strasbourg (Lucie) | 9 | 235 | 0/9 |

A geração real precisa de autorização de gasto/acesso; fallback textual testado. A contagem é por manifesto + existência do arquivo, sem abrir áudio/imagem.

## Testes direcionados

- `npx vitest run src/core/conversa/tarefa.test.ts src/ui/conversa-tarefa.test.ts src/core/freiburg-tarefas.test.ts src/core/strasbourg-tarefas.test.ts src/core/mundo-integridade.test.ts`: 5 arquivos, 56/56 testes, 98,10 s (inclui auditoria de manifesto/arquivos), antes do caso final de retorno à Sommer.
- `npx vitest run src/ui/conversa-tarefa.test.ts src/core/conversa/tarefa.test.ts`: 2 arquivos, 35/35 testes, 4,26 s após o caso final e proteção da resposta online.
- `npm run typecheck`: código 0.
- `npm run lexico`: código 0, nós novos dentro da régua (cenas A1 Freiburg 99,3%, Strasbourg 99,5% na faixa; não é medida das 19 falas isoladas).

## Gate completo e build

<!-- RESULTADO_FINAL -->
