---
name: jogo-publicar
description: Publicar o jogo de idiomas em idiomas.mnrs.com.br/jogo/ (magalu) e fazer rollback. SOMENTE após aprovação deliberada do dono — nunca automaticamente em PR sem-merge.
---
# Publicar (somente após aprovação deliberada)

> **Regra obrigatória:** nunca executar esta skill automaticamente ao fim de uma tarefa nem em PR marcado com `sem-merge`. Só rodar quando o dono aprovar explicitamente o merge na `main` e a publicação.

Carregar apenas `docs/contratos/pipeline-conteudo.md` via jogo-sessao. Registrar regra aplicada + evidência observável e decisão no handoff remoto via jogo-sessao.

1. Aprovação deliberada confirmada + `jogo-verificar` (`npm run check && npm run build`) verde + `git push` na `main`.
2. `deploy/publish.sh` — clone limpo de `origin/main`, `npm ci`, check, build, envio, troca de symlink em `/var/www/jogo/current` e conferência `/healthz` == SHA (rollback automático se falhar).
3. `npm run smoke -- --url https://idiomas.mnrs.com.br/jogo/` contra o LIVE.
4. Rollback manual: `ssh magalu bash /var/www/jogo/rollback.sh [sha]`.

Nginx: `deploy/nginx.conf` é snippet em `/etc/nginx/snippets/jogo-idiomas.conf`, incluído no server de `idiomas.mnrs.com.br` (app legado segue na raiz).
