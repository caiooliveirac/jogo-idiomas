# Verificação — #1170 (`cor2xx` da #1070, rodada 2 de 2)

Correção final em `jogo-idiomas` sobre os achados da revisão integrada:

1. **Recibo criptográfico desatualizado (`docs/evidencias/issue-1070/integridade.json`):** reemitido com `npm run integridade -- --saida docs/evidencias/issue-1070` sobre o commit final de código/docs `a8abac18` (`impressao: sha256:47e5df715635b49b34d13ea511114bff27c067d22b2dffe457f0b602171c1587`, `1499` arquivos), passando `lexico` (0), `check` (0, 345 arquivos, 6073 testes, 0 falhas) e `build` (0, 2 builds). `npm run integridade -- --conferir docs/evidencias/issue-1070/integridade.json` sai `0` no `HEAD` final e continua válido após squash merge.
2. **Endurecimento do runtime puro (`src/core/prototipo-pedagogia.ts`) e teste 26 (`src/core/prototipo-pedagogia.test.ts`):**
   - `destinoVigente` agora ignora caminhos inseguros (`..`, caminhos absolutos, barra invertida, espaços) e cópias (`copia: true`, que preservam a origem).
   - `compararEscopoAceite` compara `alvos_runtime`, `ativos_esperados` e `requisitos[].evidencias_esperadas` por ID (independente da ordem dos requisitos), detectando invalidação isolada de cada campo e confirmando idempotência na repetição.
   - Documentação da missão (`docs/missoes/issue-1070/crivo-e-finalistas.md` e `vault-ideias-pendentes.md`) sincronizada para os 26 testes (handoff em `901 B <= 1024 B`, 49/49 links relativos íntegros, 0 ocorrências de referência antiga).
3. **Invariância da UI medida (`REQ-5`, sem abrir navegador):**
   - `src/ui/conta-palavra.ts` (blob `ea739e273282fd2f31f5c1c3f6f09146e3e6251c`, sha256 `ba9bff83cc7a324f0c5b04ed47f90581b544e220052a28bf8150fc8b7cced050`) e `src/ui/painel.css` (blob `706f31ba32baef1376711d22dd2f426c6580397c`) permanecem byte a byte idênticos à medição `390×844` e `1280×800` em `docs/evidencias/issue-1070/metricas-ui.json`.
4. **Limites externos (`REQ-A2` e `REQ-A4`):**
   - Paridade completa de árvore com `origin/main` (`fd9d0946`) confirmada: `git merge-tree --write-tree origin/main HEAD` coincide com `HEAD^{tree}` (`39231399cdc3035f8b42dbe503de3a50f9ff3518`), com `src/core/metas.ts` e `docs/vault-patch.md` intocados (ver [`ancestralidade.txt`](ancestralidade.txt)). A ancestralidade literal por SHA (`is-ancestor == 0`) em `mission/1070` e a conferência do SHA unificado no PR #1131 dependem do orquestrador (squash merges removem o segundo pai).
   - O repositório `mission-control` não existe neste container (suas revisões `rcor2xxxxxxx` #896 e `rcor2xxxxxxxx` #897 já constam como `ok` no plano).

## Evidências desta rodada

- Log dos 26 testes dedicados: [`alvo-26-testes.log`](alvo-26-testes.log) (e cópia consolidada em [`../issue-1070/alvo-testes.log`](../issue-1070/alvo-testes.log))
- Paridade de árvore e invariância de UI: [`ancestralidade.txt`](ancestralidade.txt)
- Recibo criptográfico atualizado e válido no HEAD: [`../issue-1070/integridade.json`](../issue-1070/integridade.json) e [`../issue-1070/verificacao.md`](../issue-1070/verificacao.md)
