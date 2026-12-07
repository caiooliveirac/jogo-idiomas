---
name: jogo-vozes
description: Gerar as vozes pré-gravadas (ElevenLabs) de uma cena, uma vez só, com custo concentrado. Use quando o texto de uma cena estiver aprovado.
---
# Vozes (T-07)

1. `node scripts/vozes.mjs` → recria o manifesto do conteúdo, guardado por cidade em `public/voz/manifest/<cidade>.json` (+ `_base.json` com as vozes); o `public/voz/manifest.json` é gerado e fica fora do git (zonas, 07/12/2026) (nome do mp3 = hash de quem fala + texto; mesma frase em dois níveis = um arquivo) e imprime os caracteres que faltam.
2. Vozes por personagem ficam em `voices` de `public/voz/manifest/_base.json` (ids só de `creative_list_voices` ou do Caio).
3. Antes de gerar, reaproveitar: `acervo/legado-idiomas/manifesto.json` tem 104 mp3 já pagos (`tipo: audio`, `texto` exato, voice_id); fala igual = copiar o mp3, custo zero.
4. Gerar onde está a chave (`.env` do app idiomas no magalu), só o que falta:
   ```bash
   ssh magalu mkdir -p /tmp/voz && scp scripts/gerar-vozes.mjs public/voz/manifest.json magalu:/tmp/voz/
   ssh magalu "cd /tmp/voz && node gerar-vozes.mjs /tmp/voz --env ~/idiomas/.env --dry"   # confere o total
   ssh magalu "cd /tmp/voz && node gerar-vozes.mjs /tmp/voz --env ~/idiomas/.env"
   scp 'magalu:/tmp/voz/*.mp3' magalu:/tmp/voz/manifest.json public/voz/
   node scripts/vozes.mjs --separar   # leva bytes/sha256 de volta para public/voz/manifest/<cidade>.json (é isso que vai para o git)
   ```
5. `quota_exceeded` = conta sem crédito: parar e avisar o Caio. Nunca repetir geração.
6. mp3 vão para o git. A página nunca chama a API.
