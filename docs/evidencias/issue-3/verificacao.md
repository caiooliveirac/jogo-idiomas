# Evidências de verificação — Issue #3 (t2)

Data: 2026-12-05
Branch: `agente/3-mostrar-previsao-evidencia-perfil-por-id`
Regra seguida: zero screenshots e zero análise de imagem; verificação por código, testes Vitest sem navegador e `npm run smoke` headless em texto.

## 1. `npm run check` (tsc estrito + vitest + orçamento de contexto)

```text
> tsc -p . && vitest run && node scripts/peso.mjs

 ✓ src/core/game.test.ts (22 tests) 245ms
 ✓ src/core/rpg.test.ts (6 tests) 31ms
 ✓ src/core/world.test.ts (7 tests) 13ms
 ✓ src/ui/hud.test.ts (6 tests) 13ms
 ✓ src/ui/vocab.test.ts (8 tests) 11ms
 ✓ src/ui/missao.test.ts (5 tests) 9ms
 ✓ src/ui/ficha.test.ts (4 tests) 8ms

 Test Files  7 passed (7)
      Tests  58 passed (58)
   Duration  1.39s

peso fixo por sessão (CLAUDE.md + descrições das skills + skill jogo-sessao + decisões + pendentes + último handoff): 3.0 KB ≈ 868 tokens
```

Cobertura dos 23 novos testes de UI sem navegador (`src/ui/*.test.ts`):
- `src/ui/vocab.test.ts` (8 testes): alvos tocáveis (`.vocab-alvo.alvo-toque`, `aria-label`), flexão/expressões em alemão e francês, escape XSS, regra `gloss` em A1 vs B1 (toque extra contando como assistência), ausência total do botão de áudio quando não há mp3, deduplicação visível (`Já está na sua lista`), reconhecimento assistido separado de recuperação genuína.
- `src/ui/missao.test.ts` (5 testes): formatação da previsão em bolinhas (`Escuta ●●● · Fala ●●○ · Vocabulário ●●○ · Leitura ●○○`), cartão antes da missão com motivos (interesse × habilidade) e palavras tocáveis sem trancar nenhuma missão, resumo de evidências (sem ajuda × com ajuda × palavras salvas), recompensa pedagógica recusando promover conclusão só com ajuda a evidência autônoma, separação explícita entre XP do personagem e evidência do idioma.
- `src/ui/ficha.test.ts` (4 testes): seção "Seu alemão" (Freiburg) e "Seu francês" (Strasbourg) com as 6 habilidades (`demonstrado × exposição`), seção "Priorizar" destacando missões sem trancar nenhuma, atributos RPG preservados com rótulo de personagem, escape HTML.
- `src/ui/hud.test.ts` (6 testes): `renderDialogHtml` em A1 e B1, escape HTML, migração retrocompatível de save antigo (`freiburg-memoria-v1` preservando `visitas`, `lenaAmiga`, `lex` e `hero`) e persistência versionada (`v: 1`) de perfil e vocabulário.

## 2. `npm run build`

```text
vite v8.4.1 building client environment for production...
✓ 30 modules transformed.
dist/index.html                 15.23 kB │ gzip:   4.13 kB
dist/assets/index-BZLdRNSf.js  679.79 kB │ gzip: 181.39 kB
✓ built in 239ms
```

## 3. `npm run smoke` (Chromium headless, sem GPU — WebGL por software)

Nota de ambiente: container Linux sem GPU (WebGL por software ~2,3–2,9 FPS) com `/opt/pw-browsers/chromium_headless_shell-1255` (fallback automático em `scripts/smoke.mjs` quando a revisão padrão 1248 do Playwright 1.64.1 não está instalada).

```text
ok   desktop-A1 105s fase=fim flags=falou_lena,ajudando,pego,devolvido,amiga_nova,lenda,item:Brezel,padaria,reencontro,rennen_aberto,venceu quadros=264 cores=30 vocab=1
ok   desktop-A2 90s fase=fim flags=falou_lena,ajudando,pego,devolvido,amiga_nova,lenda,item:Brezel,tuete:ja,padaria,reencontro,rennen_aberto,venceu quadros=230 cores=30
ok   desktop-B1 124s fase=fim flags=falou_lena,ajudando,pego,devolvido,amiga_nova,lenda,item:Laugenstange,tuete:ja,padaria,reencontro,rennen_aberto,venceu quadros=320 cores=32 vocab=1
ok   celular-B1 140s fase=fim flags=falou_lena,ajudando,pego,devolvido,amiga_nova,lenda,item:Laugenstange,tuete:ja,padaria,reencontro,rennen_aberto,venceu quadros=318 cores=28 vocab=1
ok   strasbourg-A2 17s fase=fim flags=roux quadros=49 cores=28
```

Verificações comprovadas no smoke (zero erro de console e zero pageerror em todos os 5 runs):
- `desktop-A1`: abriu painel de vocabulário na fala da Lena, tradução direta visível, salvou 1 palavra, segundo clique deduplicou (`Já está na sua lista`), fechou painel e terminou em `fase=fim`.
- `desktop-B1`: abriu painel na fala da Lena, exigiu toque extra (`[data-vocab-action="reveal"]`) para mostrar tradução, salvou, deduplicou e terminou em `fase=fim`.
- `celular-B1` (iPhone 13, 390×664): confirmou alvo tocável ≥44×44 px, abriu painel, exigiu toque extra B1, salvou, deduplicou e terminou em `fase=fim`.
- `desktop-A2` e `strasbourg-A2`: sem regressão, `fase=fim`.
