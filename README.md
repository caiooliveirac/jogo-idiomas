# RPG de idiomas

RPG single-player de exploração e aprendizado de idiomas. Primeira cidade: Freiburg (Münsterplatz, padaria da Frau Hug, Bächle).

- **Jogar:** https://idiomas.mnrs.com.br/jogo/ (celular e desktop)
- **Wiki/decisões:** vault Obsidian `~/Idiomas/Idiomas` (no Mac do Caio) — `00 Decisões travadas`, `01 Pendentes do Caio`, `handoffs/`.
- **Direção do jogo:** [`docs/direcao.md`](docs/direcao.md) — as 12 regras de produto, status e ordem das próximas entregas.
- **Pedagogia:** [`docs/pedagogia.md`](docs/pedagogia.md) — constituição pedagógica, contrato de desafios, vocabulário único e inventário.
- **Vault fora do Mac:** [`docs/vault-patch.md`](docs/vault-patch.md) — o que falta copiar para o Obsidian (decisões e pendências do Caio).
- `docs/missoes/` e `docs/evidencias/`: relatórios e logs dos agentes por issue (histórico, não regra).

```bash
npm install
npm run check     # tsc estrito + vitest (robô joga a aventura nos 3 níveis)
npm run build
npm run smoke     # Chromium headless, desktop + celular, robô até o fim
npm run video     # grava videos/desktop.webm e videos/celular.webm
deploy/publish.sh # publica origin/main em idiomas.mnrs.com.br/jogo/
```

Estrutura: `src/core` (lógica pura), `src/render` (three.js isométrico), `src/ui` (HTML), `src/content/<cidade>*.ts` (só dados), `public/voz` (mp3 pré-gravados + manifesto).
