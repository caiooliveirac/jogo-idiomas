---
name: jogo-publicar
description: Conferir a publicação do jogo de idiomas (automática a cada merge na main) e fazer rollback. Use para ver o que está no ar, investigar um build que não subiu ou voltar versão.
---
# Publicar (automático desde 06/12/2026)

Decisão do Caio: tudo que passa no `npm run check` e entra na `main` vai para produção sem aprovação manual. Ver `AGENTS.md` §3.

- **Como sobe:** timer `jogo-idiomas-deploy` (magalu, a cada 2 min) roda `deploy/auto-publicar.sh`: clone limpo da `main`, `npm ci`, check, build, `activate.sh` (troca atômica do symlink e confere `/healthz` == SHA; rollback se não bater).
- **Conferir:** `curl -s https://idiomas.mnrs.com.br/jogo/healthz` == `git rev-parse origin/main`. Build que falhou: SHA em `/var/www/jogo/.auto/falhou`, log em `/var/www/jogo/.auto/ultimo.log`; o site segue na versão anterior. Corrija com novo commit na `main`.
- **Rollback:** `bash /var/www/jogo/rollback.sh [sha]` no magalu (o timer não sobrescreve enquanto a `main` não mudar).
- **Instalar o timer** (uma vez): `sudo cp deploy/jogo-idiomas-deploy.{service,timer} /etc/systemd/system/ && cp deploy/auto-publicar.sh /var/www/jogo/ && sudo systemctl enable --now jogo-idiomas-deploy.timer`.
- `deploy/publish.sh` (Mac → magalu por ssh) continua como caminho manual.
