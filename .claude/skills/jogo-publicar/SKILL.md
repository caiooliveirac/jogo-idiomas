---
name: jogo-publicar
description: Publicar o jogo de idiomas (repo ~/jogo-idiomas) — levar o jogo ao ar em idiomas.mnrs.com.br/jogo/ (magalu) e voltar atrás se preciso. Use ao fim de toda tarefa que muda o jogo.
---
# Publicar

1. Skill `jogo-verificar` verde; commit; `git push` na main.
2. `deploy/publish.sh` — clone limpo do origin/main, `npm ci`, check, build, envia, troca o symlink de `/var/www/jogo/current` e confere `/healthz` == SHA (volta sozinho se falhar).
3. `npm run smoke -- --url https://idiomas.mnrs.com.br/jogo/` contra o LIVE.
4. Rollback: `ssh magalu bash /var/www/jogo/rollback.sh [sha]`.
Nginx: `deploy/nginx.conf` é um snippet em `/etc/nginx/snippets/jogo-idiomas.conf`, incluído no server do idiomas.mnrs.com.br (o app antigo segue na raiz).
