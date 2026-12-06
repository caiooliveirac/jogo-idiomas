# RPG de idiomas

RPG single-player de exploração e aprendizado de idiomas. Primeira cidade: Freiburg (Münsterplatz, padaria da Frau Hug, Bächle).

- **Jogar:** https://idiomas.mnrs.com.br/jogo/ (celular e desktop)
- **Wiki/decisões:** vault Obsidian `~/Idiomas/Idiomas` (no Mac do Caio) — `00 Decisões travadas`, `01 Pendentes do Caio`, `handoffs/`.
- **Constituição raiz:** [`docs/constituicao.md`](docs/constituicao.md) — direção do produto, 12 princípios roteados para 6 contratos curtos (`docs/pedagogia.md` + `docs/contratos/*.md`), matriz `#1/#4/#7/#8/#12` e ordem das próximas entregas.
- **Pedagogia:** [`docs/pedagogia.md`](docs/pedagogia.md) — contrato de desafios, previsão/evidência, honestidade de modalidade e vocabulário único.
- **Vault fora do Mac:** [`docs/vault-patch.md`](docs/vault-patch.md) — patch pronto para copiar no Obsidian (não sincronizado automaticamente).
- `docs/missoes/` e `docs/evidencias/`: relatórios e logs dos agentes por issue (histórico, não regra).

```bash
npm install
npm run check     # tsc estrito + vitest + peso de contexto + validador de entrega
npm run validar   # valida quests, cidades, modalidades, áudio/custos, links e checklist
npm run build
npm run smoke     # Chromium headless, desktop + celular, robô até o fim
npm run video     # grava videos/desktop.webm e videos/celular.webm (só marcos visuais)
deploy/publish.sh # publica origin/main em idiomas.mnrs.com.br/jogo/ (só após aprovação)
```

Estrutura: `src/core` (lógica pura), `src/render` (Three.js em terceira pessoa), `src/ui` (HTML), `src/content/<cidade>*.ts` (só dados), `public/voz` (mp3 pré-gravados + manifesto).
