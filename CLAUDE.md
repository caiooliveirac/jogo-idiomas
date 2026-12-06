# jogo-idiomas — RPG de idiomas (1ª cidade: Freiburg)

Toda tarefa começa por `jogo-sessao` e valida com `jogo-verificar` (`npm run check`). PRs respeitam `sem-merge`; `jogo-publicar` **só** roda após aprovação deliberada. Cidade/cena: `jogo-cena`. Vozes: `jogo-vozes`.
Para arte ou movimento, retomar `docs/oficina-visual.md`.
Constituição raiz: `docs/constituicao.md` (carregar só o contrato pertinente em `docs/pedagogia.md` ou `docs/contratos/*.md`).
Wiki única: vault `~/Idiomas/Idiomas` (fora do Mac: `docs/vault-patch.md`, sem alegar sincronizado). Repo em `~/jogo-idiomas`, fora de `~/Projetos`.
Registrar decisões no Obsidian/Claude Mem (memória informal não é fonte de verdade) e provar no PR: **regra aplicada + evidência observável**.
Decisão sentida pelo jogador não se trava: vira linha em `01-pendentes.md`. `docs/missoes/` e `docs/evidencias/`: não ler na sessão.
`src/core/` sem DOM · `src/render/` three.js · `src/ui/` HTML · `src/content/` só dados · zero API paga em runtime.
