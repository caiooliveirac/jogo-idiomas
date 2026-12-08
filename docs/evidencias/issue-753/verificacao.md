# Evidências — Issue #753 (Conversa livre em folha de baixo, barra única, 1 toque e palavras tocáveis)

## Verificações executadas (sem navegador)

### 1. Verificação estática de foco automático
- Comando: `rg -n "\.focus\(" src/ui/conversa-livre.ts`
- Resultado: **0 ocorrências** (nenhum `input.focus()` automático na abertura, após envio ou ao tocar em sugestão).

### 2. Testes unitários e de integração focados
- Comando: `npx vitest run src/ui/conversa-livre.test.ts src/core/conversa/aprendizado.test.ts`
- Resultado: **2 arquivos, 33 testes passando** (17 em `src/ui/conversa-livre.test.ts`, 16 em `src/core/conversa/aprendizado.test.ts`), duração ~3,1 s.
- Cobertura adicionada:
  - Barra única (`renderClFormHtml`) com `💡`, campo, `🎤` e `➤` todos com `.alvo-toque`, incluindo suporte a inglês (`en`).
  - CSS de folha de baixo em `@media (max-width: 640px)` (`height: min(60dvh, var(--cl-altura, 60dvh))`, `border-radius: 18px 18px 0 0`, `.cl.cl-expandida` em tela cheia, `.cl [hidden] { display: none !important }`, `body:has(#conversaLivre) #vocab-painel { z-index: 70 }`).
  - Ausência total de `input.focus()` na abertura (`abrir`), no submit do formulário e no toque em sugestão.
  - Alternância de `.cl-expandir.alvo-toque` (`aria-expanded` e classe `.cl-expandida`) e acompanhamento de `visualViewport` (`--cl-altura`, `--cl-fundo`, `scrollIntoView` e remoção dos listeners ao fechar).
  - Controlador de sub-painel exclusivo (`'nenhum' | 'ajuda' | 'cidade' | 'caderno'`, slot `[data-slot="ajuda-718"]` pronto para acoplar #718): no máximo 1 sub-painel aberto, nunca 2 campos de texto nem 2 `🎤` visíveis simultaneamente; `Escape` fecha o sub-painel aberto antes de fechar a conversa.
  - Resposta com 1 toque em A1 (2–3 chips visíveis acima da barra) e ≤ 2 toques em A2+ (`💡` → sugestão, online e offline), sem teclado, registrada no Caderno como apoio (`modo: 'assistida'`, `nivel: 'entendido'`, `apoios: ['sugestao']`, `0 ditos sozinho`).
  - Blindagem em `src/core/conversa/turno.ts` (`entradaDeSugestao`, `observarTurno`, `evidenciasDeOportunidade`, `evidenciasJulgadas`, `conferirAcertos`) e `src/core/conversa/cena.ts` (`assistida: true` → `producaoPropria: false`, `modalidade: 'escolha-dialogo'`), preservando recuperação autônoma quando o jogador escreve expressão própria em A1 mesmo com chips curtos visíveis.
  - Palavras tocáveis em `renderFala` e `.cl-falas` nos 6 idiomas (`de`, `fr`, `en`, `ja`, `zh`, `arz` com `dir="rtl"` preservado), integração `onOpenVocab`/`onCloseVocab` e verificação da ligação em `src/main.ts`.

### 3. Verificação completa do repositório e build
- Comando: `npm run check && npm run build`
- Resultado: **exit code 0**
  - `tsc -p .`: 0 erros.
  - `vitest run`: **246 arquivos passando, 3908 testes passando** (1 skipped).
  - `scripts/peso.mjs`, `scripts/curriculo.mjs --checar`, `scripts/lista-alvo.mjs de --checar`, `scripts/lista-alvo.mjs de --nivel A2 --checar`, `scripts/validar-entrega.mjs`, `scripts/escala.mjs`: todos verdes.
  - `vite build`: concluído em 1,31 s.
  - `vite build -c server/vite.config.ts`: concluído em 356 ms.
