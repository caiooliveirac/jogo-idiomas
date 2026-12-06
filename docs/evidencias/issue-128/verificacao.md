# Evidência — Issue #128 (Reconciliação de `mission/94` com `origin/main`)

Relatório principal consolidado em [reconciliacao-main.md](../issue-94/reconciliacao-main.md).

- **`origin/main` mesclada via `--no-ff`:** `9346802c941d8110405203f12e1b007d2819e7e4` (PRs `#123`, `#124`, `#125`, `#127`; missão `#93` / PR `#119` ainda não estava na `origin/main` no momento do fetch).
- **Ancestralidade real:** `git merge-base --is-ancestor origin/main HEAD` → exit `0`.
- **Gates finais:** `npm run check` (**PASS** — `tsc -p .`, 36 arquivos / 404 testes, `peso.mjs`, `validar-entrega.mjs`, `escala.mjs`), `npm run build` (**PASS** — 69 módulos + `dist/escala.json`), `npm run turista` (**PASS** — 21 execuções, 0 regressões).
- **Fronteiras respeitadas:** zero navegador/Playwright/screenshots, zero novos assets pagos, zero APIs pagas em runtime, sem rebase/force-push.
