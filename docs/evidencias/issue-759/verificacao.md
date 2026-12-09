# Evidências — Issue #759 (t4 / missão #737)

Data: 2026-12-08
Branch: `agente/759-aplicar-tamanhos-de-celular-zoom-letra-e`
Política de auditoria: verificação estática, testes sem navegador e régua numérica objetiva (zero capturas de tela e zero análise de imagem por IA — regra do Caio, 05/12/2026).

## 1. Métricas tipográficas e de alvos de toque aplicadas

| Item | Antes | Depois (`padrao` / `grande` / `maior`) |
| --- | --- | --- |
| Zoom (`index.html` meta `viewport`) | `user-scalable=no` | Removido (`width=device-width, initial-scale=1, viewport-fit=cover`) |
| Piso texto de leitura na conversa (`--fs-leitura`) | `11px` (`.cl-medida`, `.ev-tag`), `12px` (`.cl-status`, `.rotulo`, `.glosa`, `.cl-camadas button`), `13px` (`.cl-rom`, `.cl-pt`, `.fala .pt`, `.escolha small`, `.ajuda`, `.cl-sugestao .cl-rom/.cl-pt`) | `14px` / `15.68px` / `17.5px` |
| Texto base da conversa (`--fs-base`) | `15px` fixo | `15px` / `16.8px` / `18.75px` |
| Fala do morador na cena (`.fala .de`, `--fs-fala`) | `17px` fixo | `17px` / `19.04px` / `21.25px` (`>= 16px`) |
| Fala do morador na conversa livre (`.cl-orig`, `--fs-cl-fala`) | `18px` fixo | `18px` / `20.16px` / `22.5px` (`>= 16px`) |
| Campo de resposta (`.livre input`, `.cl-form input`, `--fs-input`) | `16px` fixo | `16px` / `17.92px` / `20px` (`min-height: 44px`) |
| Alvos interativos em `#dialogo` e `.cl` (incl. `🔁`, `🐢`, `✕`, `🔊`, `📒`, `🎧`, camadas, expandir, ajuda, sugestões, `🎤`, enviar, `.vocab-alvo`, `.glosa`, `.letra-btn`) | 24–40 px; `.alvo-toque` só em `@media (max-width: 768px), (pointer: coarse)` | `min-width: 44px; min-height: 44px` em qualquer viewport (`.alvo-toque` global + guardas explícitas em `#dialogo` e `.cl`) |
| Teclado virtual (`--vv-altura`) | `#dialogo` sem `--vv-altura`; `.cl` só `--cl-altura` | `#dialogo` e `.cl` (base, mobile e `.cl-expandida`) respeitam `var(--vv-altura, 100dvh)` |
| Preferência de letra | Inexistente | Chave oficial `'jogo-idiomas:tamanhoLetra'` (`'padrao' \| 'grande' \| 'maior'`), `data-letra` em `<html>`, controle `#letraControle` (`A- / A / A+`, `aria-pressed`, `>= 44×44 px`) no menu do painel |

## 2. Verificação executada

### Testes direcionados da entrega (pós-merge com `mission/737` / `#752`)
Comando:
```bash
npx vitest run src/ui/conversa-ux-regua.test.ts src/ui/dados-locais.test.ts src/ui/cairo-rtl.test.ts src/ui/guia-integracao.test.ts src/ui/hud.test.ts src/ui/painel-ui.test.ts src/ui/vocab.test.ts scripts/medir-conversa-mobile.test.ts
```
Resultado:
- `Test Files  8 passed (8)`
- `Tests       139 passed (139)`

### Verificação completa do repositório (`npm run check && npm run build`)
Comando:
```bash
npm run check && npm run build
```
Resultado (saída 0):
- `node scripts/vozes.mjs --juntar`: `6808 clipes de 6 cidades → public/voz/manifest.json`
- `node scripts/assets-mobile.mjs --indice`: `147 ativos (115 modelos + 0 texturas mobile)`
- `tsc -p .`: 0 erros
- `vitest run`: `Test Files  248 passed (248)` · `Tests  3934 passed | 1 skipped (3935)`
- `scripts/peso.mjs`, `scripts/curriculo.mjs --checar`, `scripts/lista-alvo.mjs de --checar` (A1/A2), `scripts/validar-entrega.mjs`, `scripts/escala.mjs`: todos verdes
- `vite build` (cliente): `✓ built in 1.53s` (`dist/index.html 56.10 kB`, `dist/assets/main-*.css 43.28 kB`)
- `vite build -c server/vite.config.ts` (servidor): `✓ built in 450ms`

## 3. Script numérico de auditoria em 390×844 e 1440×900
- Script criado em `scripts/medir-conversa-mobile.mjs` (atalho `npm run medir:conversa`) com 5 testes unitários das funções puras em `scripts/medir-conversa-mobile.test.ts` (incluindo guarda de zero chamadas `.screenshot(`).
- Não foi aberto Chromium/Playwright durante esta execução autônoma em respeito à restrição de memória do servidor e à política de verificação sem navegador; o script está pronto para ser executado na revisão (`t5`) ou em máquina local contra `dist/` via `npm run medir:conversa`.
