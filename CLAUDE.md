# jogo-idiomas — RPG de idiomas (1ª cidade: Freiburg)

A wiki é o vault Obsidian `~/Idiomas/Idiomas` (T-08). Antes de mexer: `00 Decisões travadas.md`, `01 Pendentes do Caio.md` e o último arquivo em `handoffs/`. Decisão que o jogador sente não se trava sozinho: anota em Pendentes.

- Repo próprio (`caiooliveirac/jogo-idiomas`), LIVE em idiomas.mnrs.com.br/jogo/ por `deploy/publish.sh`.
- Comandos: `npm run check` (tsc estrito + vitest), `npm run build`, `npm run smoke`, `npm run video`.
- `src/core/` sem DOM; `src/render/` three.js isométrico; `src/ui/` HTML; `src/content/<cidade>*.ts` só dados.
- Verificar com teste + smoke; screenshot/vídeo só ao fechar marco (T-04).
- Vozes: `node scripts/vozes.mjs` (manifesto) e `node scripts/gerar-vozes.mjs` onde está a chave. A página nunca chama a API.

## Skills do repo (`.claude/skills/`)
`sessao` (abrir/fechar com handoff) · `verificar` · `nova-cena` · `vozes` · `publicar`. Processo que deu certo 3 vezes vira skill aqui e linha em `processos/` no vault.
