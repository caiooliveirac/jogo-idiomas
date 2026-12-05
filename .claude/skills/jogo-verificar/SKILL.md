---
name: jogo-verificar
description: Provar que o jogo funciona sem abrir navegador nem tirar screenshot. Use depois de qualquer mudança de código ou conteúdo, antes de dizer que terminou.
---
# Verificar (sem screenshot)

```bash
npm run check     # tsc estrito + vitest (robô joga A1/A2/B1 e vários caminhos) + peso do contexto
npm run build
npm run smoke     # Chromium headless, desktop A1/A2/B1 + celular B1, robô até o fim
```
- Cada linha do smoke diz `ok`/`FALHA`, fase final, flags e cores do quadro. Falhou: ler a linha e o teste, corrigir, repetir. Não abrir navegador para "dar uma olhada".
- Mudou regra do jogo ou pedagogia? Primeiro o teste em `src/core/game.test.ts` (robô em `src/core/bot.ts`) ou nos testes pedagógicos (`src/core/pedagogia.test.ts`, `src/core/vocab.test.ts` — modalidades, assistência, deduplicação e persistência), depois o código. UI: `src/ui/hud.test.ts`, `src/ui/missao.test.ts`, `src/ui/vocab.test.ts` e `src/ui/ficha.test.ts` devem ler estado do núcleo, sem motor paralelo.
- Screenshot ou vídeo só ao fechar marco ou quando o pedido é visual: `npm run video` grava `videos/desktop.webm` e `videos/celular.webm`.
