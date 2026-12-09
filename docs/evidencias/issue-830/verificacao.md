# #830 — integração da main na branch da missão #737

Merge verdadeiro: commit `524109a4`, pais `58d816e6` (missão) e `7924954d` (origin/main). Sem rebase, sem squash e sem `--ours`/`--theirs` em bloco.

## Arquivos com conflito resolvidos à mão
`index.html`, `src/main.ts`, `src/core/conversa/gatilho.ts`, `src/core/conversa/turno.ts`,
`src/ui/conversa-livre.ts`, `src/ui/conversa-livre.css`, `src/ui/conversa-livre.test.ts`,
`src/ui/dados-locais.ts`, `src/ui/dados-locais.test.ts`, `src/ui/hud.ts` e `src/ui/hud.test.ts`.

## Como cada intenção foi preservada
| Intenção | Onde fica no código mesclado |
|---|---|
| Nada abre sozinho; sem foco automático | `conversa-livre.ts`: turno de abertura e `enviar()` sem `input.focus()`; foco só no 🌐 tocado e no Escape |
| Barra única com 💡 e subpainel exclusivo | `renderClFormHtml` (💡, input, 🌐, 🎤, ➤); `definirSubpainel` sincroniza `ajudas.alternarPainel/fecharPainel/fecharTradutor` |
| Chip A1 com 1 toque conta como apoio | `enviar(t, {sugestaoTocada})` → `porSugestao`; voz contínua usa `ultimoPorSugestaoVoz`; `turno.ts` repassa `porSugestao` às evidências |
| Sugestões das seis ajudas (#744) contam como mostradas | `pedido()` usa `unirSugestoes(mostradas, sugestoesExpostas(ajudasDoTurno))` |
| Voz contínua e ⏱️ Teste (#769) | `.cl-voz-slot` e `.cl-teste` no corpo; o botão ⏱️ ganhou `.alvo-toque` |
| Conta em qualquer aparelho (#765) | `main.ts`: `aoFechar` chama `aplicarPendenteDaConta()` |
| Atividade da Lena no gatilho | `gatilho.ts`: regra da main dentro de `conversaLivreAutoral` / `moradorParaConversaLivre` |
| Pisos de 14/16 px e alvos de 44 px | CSS novo da main (ajudas, tradutor, voz, teste) levado a `var(--fs-leitura)` e `min-height: 44px` |
| Letra em 3 passos e dados locais | `dados-locais.ts`: chaves `…conta, tamanhoLetra, ajudas, fila-ajudas, voz-teste` |

## Provas
- `check-build.txt`: `npm run check` com 274 arquivos e 4428 testes verdes (1 falha esperada, 1 pulado) e `npm run build` verde, ambos com EXIT=0, sem marcadores de conflito.
- `testes-alvo.txt`: suítes afetadas (conversa livre, ajudas, régua de UX, hud, core/conversa e dados locais) com 26 arquivos e 560 testes verdes.
