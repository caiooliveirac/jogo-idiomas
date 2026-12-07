#!/usr/bin/env bash
# Publicação contínua do RPG de idiomas, rodando NO magalu (timer jogo-idiomas-deploy, a cada 2 min).
# Todo commit novo na origin/main vai para idiomas.mnrs.com.br/jogo/ se `npm run check` e o build
# passarem. Sem aprovação manual (decisão do Caio, 06/12/2026). Um build por vez (flock + nice).
# Falhou → a versão no ar continua e o SHA vai para .falhou (não tenta de novo o mesmo commit).
set -euo pipefail
ESTADO=/var/www/jogo/.auto
mkdir -p "$ESTADO"
exec 9>"$ESTADO/lock"; flock -n 9 || exit 0

REPO=https://github.com/caiooliveirac/jogo-idiomas.git
SHA="$(git ls-remote "$REPO" refs/heads/main | cut -f1)"
[ -n "$SHA" ] || { echo "sem acesso à main"; exit 1; }
[ "$(cat /var/www/jogo/current/healthz 2>/dev/null)" = "$SHA" ] && exit 0
[ "$(cat "$ESTADO/falhou" 2>/dev/null)" = "$SHA" ] && exit 0

log() { printf '[auto-publicar %s] %s\n' "${SHA:0:7}" "$*"; }
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
log "build"
if ! (git clone -q --filter=blob:none "$REPO" "$TMP/src" && cd "$TMP/src" && git checkout -q "$SHA" \
  && npm ci --silent --no-audit --no-fund && npm run check --silent && npm run build --silent) > "$ESTADO/ultimo.log" 2>&1; then
  echo "$SHA" > "$ESTADO/falhou"; log "FALHOU (ver $ESTADO/ultimo.log); no ar continua $(cat /var/www/jogo/current/healthz)"; exit 1
fi
printf '%s' "$SHA" > "$TMP/src/dist/healthz"
tar -czf /var/www/jogo/releases/incoming.tgz -C "$TMP/src/dist" .
cp "$TMP/src/deploy/activate.sh" "$TMP/src/deploy/rollback.sh" "$TMP/src/deploy/conversa-ativar.sh" /var/www/jogo/
bash /var/www/jogo/activate.sh "$SHA"
log "no ar"
# Servidor da conversa livre (07/12): falhar aqui não derruba o site; o jogo cai no motor local.
bash /var/www/jogo/conversa-ativar.sh "$SHA" "$TMP/src/dist-server" || log "conversa: falhou (site no ar)"
# O próprio publicador se atualiza por último (mv = inode novo; o bash em execução não é afetado).
cp "$TMP/src/deploy/auto-publicar.sh" /var/www/jogo/auto-publicar.sh.novo && chmod +x /var/www/jogo/auto-publicar.sh.novo \
  && mv -f /var/www/jogo/auto-publicar.sh.novo /var/www/jogo/auto-publicar.sh
