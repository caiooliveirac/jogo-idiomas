# Evidências — Issue #999 (zona `cliente2d` e build isolada `/jogo/2d/`)

Data: 2026-12-09
Branch: `agente/999-criar-zona-cliente2d-e-build-isolada-par`

## 1. Validação de zonas (`npm run zonas -- --checar`)

- Código de saída: `0` (sem sobreposições entre zonas de cidade)
- Zona `cliente2d` registrada antes de `motor` e `comum`, com `"paralelo": true` e padrões `["src/cliente2d/**", "2d/**", "public/2d/**"]`.
- Contagem após inclusão dos arquivos da entrega:
  - `cliente2d`: 3 arquivos (`2d/index.html`, `src/cliente2d/main.ts`, `src/cliente2d/bundle.test.ts`)
  - `motor`: `vite.config.ts`, `src/core/zonas.test.ts` (alterações mínimas)
  - `comum`: `zonas.json` (registro da nova zona)
  - `livre`: `docs/evidencias/issue-999/verificacao.md`
  - Nenhuma alteração em `src/content/dublin*`, `src/render/` ou `index.html`.

## 2. Build multi-page e isolamento do bundle 2D (`npm run build`)

Entradas configuradas em `vite.config.ts` (`build.rolldownOptions.input`):
- `main`: `index.html` → `dist/index.html` (`/jogo/`)
- `cliente2d`: `2d/index.html` → `dist/2d/index.html` (`/jogo/2d/`)

Referências geradas em `dist/2d/index.html`:
- `<script type="module" crossorigin src="/jogo/assets/cliente2d-C8lP5pRl.js"></script>` (1.370 bytes)
- `<link rel="modulepreload" crossorigin href="/jogo/assets/modulepreload-polyfill-P2Xu9kJm.js">` (670 bytes)
- `dist/2d/index.html`: 2.275 bytes
- Total do cliente 2D no boot (HTML + scripts referenciados): **4.315 bytes** (sem gzip)
- Chunk `three` (`dist/assets/three-Pv4ajw7Y.js`, 794.934 bytes / 224,93 kB gzip): **0 referências** (nem diretas nem transitivas) a partir de `dist/2d/index.html`; preservado exclusivamente para o cliente 3D em `dist/index.html`.

## 3. Verificação de rotas locais (sem navegador)

- `vite dev` (`GET /jogo/2d/`): `HTTP/1.1 200 OK`, serve `2d/index.html` com `#canvas-2d`; `GET /jogo/src/cliente2d/main.ts` retorna `200 OK`.
- `vite preview` (`GET /jogo/2d/` e `GET /jogo/`): ambos `HTTP/1.1 200 OK`, cada um com seu próprio script de entrada (`/jogo/assets/cliente2d-*.js` vs `/jogo/assets/main-*.js`).

## 4. Testes e verificação completa

- `npm run typecheck` (`tsc -p .`): passou (0 erros).
- `npx vitest run src/core/zonas.test.ts src/cliente2d/bundle.test.ts`:
  - `src/core/zonas.test.ts`: 8/8 passaram.
  - `src/cliente2d/bundle.test.ts`: 4/4 passaram (auditoria estática de imports em `src/cliente2d/`, contrato de `2d/index.html`, desenho de boot em Canvas 2D e auditoria pós-build de `dist/2d/index.html` e chunks transitivos).
- `npm run check && npm run build`: passou 100% verde (código 0):
  - `Test Files`: 316 passed (316)
  - `Tests`: 5603 passed | 1 expected fail | 1 skipped (5605)
  - `VALIDAÇÃO DE ENTREGA: PASS`
  - Build web: `4.32s` · Build servidor: `2.11s`
