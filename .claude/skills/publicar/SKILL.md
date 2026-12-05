---
name: publicar
description: Levar o jogo ao ar em jogo.mnrs.com.br (magalu) e voltar atrás se preciso. Use ao fim de toda tarefa que muda o jogo.
---
# Publicar

1. Skill `verificar` verde; commit; `git push` na main.
2. `deploy/publish.sh` — clone limpo do origin/main, `npm ci`, check, build, envia, troca o symlink de `/var/www/jogo/current` e confere `/healthz` == SHA (volta sozinho se falhar).
3. `npm run smoke -- --url https://jogo.mnrs.com.br/` contra o LIVE.
4. Rollback: `ssh magalu bash /var/www/jogo/rollback.sh [sha]`.
Nginx: `deploy/nginx.conf` (instalado em `/etc/nginx/sites-available/jogo.mnrs.com.br.conf`).
