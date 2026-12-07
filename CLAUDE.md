# jogo-idiomas — RPG de idiomas (1ª cidade: Freiburg)

**Protocolo comum de todos os agentes: [`AGENTS.md`](AGENTS.md)** (vault como fonte de verdade, um branch por agente, check verde → merge na `main` → publicação automática, handoff no vault).
Skills: `jogo-sessao` (abrir/fechar), `jogo-verificar` (`npm run check`), `jogo-cena`, `jogo-vozes`, `jogo-publicar` (só conferir/rollback), `jogo-premissa`, `jogo-ideias`, `jogo-semana`, `jogo-morador`, `jogo-playtest`, `jogo-decidir`, `jogo-movimento`, `jogo-movimento-criar`, `jogo-curso` (currículo por idioma, `npm run curriculo`). Contexto barato: `npm run fatia -- <npc>`, `consequencias`, `lexico`; missão nova: `novo`. Arte ou movimento: `docs/oficina-visual.md`.
Constituição raiz: `docs/constituicao.md` (carregar só o contrato pertinente).
Decisão sentida pelo jogador não se trava: vira linha em `01-pendentes.md` do vault. `docs/missoes/` e `docs/evidencias/`: não ler na sessão.
`src/core/` sem DOM · `src/render/` three.js · `src/ui/` HTML · `src/content/` só dados · zero API paga em runtime.
