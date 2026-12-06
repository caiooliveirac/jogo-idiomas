---
name: jogo-pronto
description: Procurar modelo 3D ou animação pronta (grátis, licença livre) ANTES de gerar no Tripo/Meshy. Use para qualquer pedido de personagem, prop, prédio ou animação nova no jogo de idiomas.
---
# Procurar pronto antes de gerar

Regra do Caio (06/12/2026): pronto da comunidade primeiro; gerar (pago) só o exclusivo. Detalhe e fontes: vault `specs/procurar-pronto.md`.

1. **Acervo próprio (0 crédito):** `acervo/legado-idiomas/` (procurar no `manifesto.json`: kit glb, conceitos, prompts Meshy), `/dados/world/hd/{people,props,buildings}` (Meshy do jogo antigo, rig Mixamo) e `public/modelos/`.
2. **Livres e compatíveis:** Quaternius (CC0; Universal Animation Library e Base Characters, glTF), Kenney (CC0, props), Poly Pizza (CC0/CC-BY, filtrar), Sketchfab "Downloadable" + CC0/CC-BY. Animação: Mixamo (grátis com login Adobe do Caio, uso em jogo permitido, não redistribuir solto).
3. **Comunidade das IAs:** Meshy publica a comunidade em CC0 (baixar pelo site logado; a busca por API é só Enterprise). Tripo: o MCP só vê a conta do Caio; galeria pública sem licença clara → não usar sem confirmar na página do modelo.
4. **Encaixar no estilo:** se destoar do diorama pintado, retexturizar (Meshy/Tripo `texture_model`, ~10 cr) é mais barato que gerar.
5. **Provar:** `node scripts/frente.mjs` (frente), `node scripts/postura.mjs <id> [clipsDe]` (rig/animação), testes de proporção. Animação de outro esqueleto passa por `src/render/clipe.ts` (nomes Mixamo; outro padrão precisa de mapa de ossos).
6. **Registrar** em `public/modelos/CREDITOS.md`: arquivo, autor, URL, licença, sha256. CC-BY exige crédito visível nos créditos do jogo.
7. Não achou nada bom → conceito grátis (codex) → sim do Caio → Tripo, dizendo o custo antes.
