#!/usr/bin/env bash
# Ativa o servidor da conversa livre (bundle único dist-server/conversa.mjs) no magalu.
# Uso: conversa-ativar.sh <sha> <dir com conversa.mjs>. Chamado pelo auto-publicar depois do site.
# Troca o symlink /var/www/jogo/conversa/atual, reinicia o jogo-conversa e confere /jogo/api/saude;
# se não responder, volta o bundle anterior. O site estático não depende disto (o jogo cai no motor local).
set -euo pipefail
SHA="${1:?sha}"; SRC="${2:?dir}"
ROOT=/var/www/jogo/conversa
log() { printf '[conversa %s] %s\n' "${SHA:0:7}" "$*"; }
systemctl cat jogo-conversa >/dev/null 2>&1 || { log "serviço jogo-conversa não instalado; pulando"; exit 0; }
mkdir -p "$ROOT/releases" /var/www/jogo/dados
ANTES="$(readlink -f "$ROOT/atual" 2>/dev/null || true)"
rm -rf "$ROOT/releases/$SHA"; mkdir -p "$ROOT/releases/$SHA"
cp "$SRC/conversa.mjs" "$ROOT/releases/$SHA/"
ln -sfn "$ROOT/releases/$SHA" "$ROOT/atual.tmp" && mv -T "$ROOT/atual.tmp" "$ROOT/atual"
sudo systemctl restart jogo-conversa
for _ in $(seq 1 20); do
  curl -sf --max-time 2 http://127.0.0.1:4181/jogo/api/saude >/dev/null && { log "no ar"; break; }
  sleep 0.5
done
if ! curl -sf --max-time 2 http://127.0.0.1:4181/jogo/api/saude >/dev/null; then
  log "ERRO: /saude não respondeu"
  if [ -n "$ANTES" ]; then ln -sfn "$ANTES" "$ROOT/atual.tmp" && mv -T "$ROOT/atual.tmp" "$ROOT/atual"; sudo systemctl restart jogo-conversa; log "voltou para $(basename "$ANTES")"; fi
  exit 1
fi
cd "$ROOT/releases" && ls -1t | tail -n +6 | while read -r old; do [ "$ROOT/releases/$old" = "$(readlink -f "$ROOT/atual")" ] || rm -rf -- "$old"; done
