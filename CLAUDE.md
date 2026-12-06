# jogo-idiomas — RPG de idiomas (1ª cidade: Freiburg)

Toda tarefa começa por `jogo-sessao` e valida com `jogo-verificar` (`npm run check`). PRs respeitam `sem-merge`; `jogo-publicar` **só** roda após aprovação deliberada. Cidade/cena: `jogo-cena`. Vozes: `jogo-vozes`.
Constituição raiz: `docs/constituicao.md` (carregar só o contrato pertinente em `docs/pedagogia.md` ou `docs/contratos/*.md`).
Vault privado: https://github.com/caiooliveirac/jogo-idiomas-vault. Ler só a nota da tarefa. Encerrar enviando o handoff à main do vault e confirmando o commit remoto conforme jogo-sessao. Provar regra aplicada + evidência no PR.
Decisão sentida pelo jogador não se trava: vira linha em `01-pendentes.md`. `docs/missoes/` e `docs/evidencias/`: não ler na sessão.
`src/core/` sem DOM · `src/render/` three.js · `src/ui/` HTML · `src/content/` só dados · zero API paga em runtime.
