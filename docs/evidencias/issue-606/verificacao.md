# Verificação — Issue #606 (t3 da missão #595)

## Comandos executados

```bash
npm run check && npm run build
npm run zonas -- --base mission/595 --zona motor
```

## Resultados observáveis

- **TypeScript (`tsc -p .`)**: 0 erros.
- **Vitest (`vitest run`)**: **186 arquivos / 3210 testes aprovados** (incluindo os **14 testes novos** em `src/render/preparo-cena.test.ts` e todos os testes existentes de `src/render/`, sem precisar alterar `scene-egito.test.ts`, `scene-interiores.test.ts`, `strasbourg-ruas.test.ts`, `kyoto-ruas.test.ts` nem `xian-ruas.test.ts`).
- **Validação de entrega (`npm run validar`)**: `=== VALIDAÇÃO DE ENTREGA: PASS ===`.
- **Orçamento / peso (`npm run peso`)**: `peso fixo por sessão: 7253 B ≈ 2072 tokens`.
- **Build (`npm run build`)**:
  - Cliente Vite: `✓ built in 892ms` (`dist/assets/main-B9Xqng5A.js`, `dist/assets/three-zOK7ew-1.js`).
  - Servidor Vite SSR: `✓ built in 174ms` (`dist-server/conversa.mjs`).
- **Zonas (`npm run zonas -- --base mission/595 --zona motor`)**: `dentro da zona motor (13 arquivos)` (mais esta evidência em `livre`).

## Cobertura de `src/render/preparo-cena.test.ts` (14 testes)

1. `view.ready` aguarda texturas + `image.decode()`, marcos, estação cultural, casario, enfeites, fonte com modelo, personagens/pacotes de animação e `compileAsync`; greyboxes e `estacao-casca` ocultados antes da resolução; progresso monotônico `0 → 1` por etapas (`mapa → texturas → geometria → personagens → gpu → pronto`); `prepararPrimeiroQuadro()` renderiza o 1º quadro jogável; `metricasMemoria()` lê `renderer.info.memory` + `estatisticasCache()`.
2. Carregamento quente (`warm === true`) sob fake timers: 0 novos pedidos de rede (`GLTFLoader` / `TextureLoader`), 0 `setTimeout` artificiais e resolução imediata.
3. Falha de rede em modelo crítico (`muenster`): rejeita `view.ready`, remove entrada falha do cache (`emCache('muenster') === false`) e permite retry bem-sucedido.
4. Falha de rede na textura do chão (`chao_cairo.jpg`): rejeita `view.ready`, limpa cache de texturas e recupera no retry.
5. Cancelamento via `AbortSignal`: rejeita com `AbortError` sem acoplar modelos tardios.
6. Diferença entre `carregar()` (fallback suave `null` sem envenenar cache) e `carregarCritico()` (propaga falha).
7. Freiburg com Lena: `view.ready` não resolve antes de `lena` e seus clipes terminarem.
8. Modo `aguardarCriticos: false`: tolera falha com fallback suave sem rejeitar `view.ready`.
9. `modelosCriticosDaCidade()` validado nas 5 cidades reais (`freiburg`, `strasbourg`, `kyoto`, `xian`, `cairo`) sem misturar exclusivos.
10. `view.dispose()` libera `EffectComposer`, passes (`N8AOPass` + alvos internos, `UnrealBloomPass`, `OutputPass`, `SMAAPass`), `PMREMGenerator` + `envAtual`, `Sky`/`ceu2`, nuvens, poeira, `sun.shadow.map`, `horizonte`, `estacoes`, `bridge`, ouvinte `webglcontextlost`, preservando `WebGLRenderer` injetado (e descartando-o quando criado internamente).
11. Troca Cidade A → Cidade B no mesmo `WebGLRenderer`: evicta GLBs exclusivos e `clipesProntos` da Cidade A, chama `geometry/material/texture.dispose()` nos evictados, mantém herói e animações compartilhadas quentes e garante que nunca há duas cidades completas simultâneas em cache.
12. `multidao.dispose()`: cancela cadeia de `setTimeout(350 ms)`, descarta materiais clonados de `tingir()` sem corromper texturas do cache GLTF e libera geometrias/materiais de pombos e bicicletas.
13. `horizonte.dispose()` e `montarAmbiente().dispose()` verificados isoladamente (`CanvasTexture` do atlas, geometrias mescladas, poeira, shadow map).
14. Compatibilidade de `usarPreparoGpu`, `usarRecorte`, `descartarModelosExceto` e `limparCacheModelos`.

## Limite de verificação deste container

- Nenhum navegador (Playwright/Chromium) foi aberto neste container (regra da tarefa). Medições reais de FPS e memória em perfil mobile com WebGL ficam integradas na parte `t4`/`t5`.
