# Verificação e Evidências — Issue #806 (Missão #802 · parte t2)

Data: 08/12/2026 · Branch: `agente/806-integrar-glbs-dos-8-marcos-em-dublin-e-o` (base `mission/802` @ `b470c696`).

## 1. Status honesto da dependência com `t1` (#805)

- **Bloqueio artístico registrado (zero falsos positivos):** nesta rodada, `t1` (#805 — auditoria Tripo/produção, direção artística e geração/curadoria dos GLBs de Dublin) rodou em paralelo em outra branch e ainda não estava mesclada em `mission/802`.
- **`docs/evidencias/issue-802/dossie-visual-dublin.md`:** ausente nesta base.
- **`public/modelos/dublin-*.glb`:** `0` arquivos presentes em disco.
- Conforme regra da missão #802, **nenhum campo `modelo` fantasma** foi declarado em `src/content/dublin-mapa.ts` nem em `ESTACAO_VISUAL_DUBLIN`, **nenhum placeholder disfarçado** foi fabricado e o status efetivo em `MARCOS_DUBLIN` e em `docs/evidencias/issue-802/metricas-mobile-dublin.json` marca explicitamente `statusArtistico: "bloqueado-pendente-glbs-t1"` (`0 / 8` GLBs integrados).

## 2. O que foi implementado e provado em código

1. **Integração espacial coerente dos 2 marcos restantes nos mesmos `120 × 125 m = 15.000 m²`** (`src/content/dublin-mapa.ts`):
   - **Guinness Storehouse** (`x: -48, z: 59, w: 16, d: 9, h: 13.5, frente: '+x'`, âncora `guinnessStorehouse: { x: -36, z: 59 }`): eixo sudoeste / The Liberties, 4,0 m ao sul da Christ Church Cathedral, voltado para o largo aberto a leste sem sobreposição, sem fachada vazia e sem inflar `bounds`.
   - **Samuel Beckett Bridge** (`x: 46.5, z: 0, w: 6.0, d: 13.0, h: 3.8`, âncora `samuelBeckettBridge: { x: 46.5, z: 0 }`): trecho leste sobre o Rio Liffey rumo às Docklands, 100% transitável a pé (`y = 0`) com guarda-corpos laterais em `core/entrada.ts`. Os `canais` do Liffey foram particionados em 3 trechos (`x ∈ [-60, -3]`, `[3, 43.5]` e `[49.5, 60]`), todos mantendo `w > d` para orientação L-O coerente das muretas.
   - **Catálogo `MARCOS_DUBLIN`:** registro puro dos 8 marcos aprovados com coordenadas, pegada, frente, slug esperado (`dublin-*.glb`) e `modeloAtivo`/`status` derivados diretamente do mapa e de `ESTACAO_VISUAL_DUBLIN`.
2. **Suporte ao kit georgiano no casario** (`src/core/casario.ts`):
   - `'georgiana'` incluído em `COMUNS`. Sem `kitCasas`, `casario(dublinMapa)` devolve `[]` mantendo `casaGeorgiana` como fallback sem 404; quando `dublin-casa*.glb` for entregue por `t1` e listado em `kitCasas`, as 5 caixas georgianas comuns viram fileiras sem vizinhos repetidos.
3. **Procedural estritamente como apoio/colisão/fallback explícito** (`src/render/irlanda.ts`, `src/render/scene.ts`, `src/render/estacao.ts`):
   - Elementos de apoio que precisam sobreviver à troca por GLB (`agua-sob-ponte` sob as pontes do Liffey e `lanterna-dublin` / `entrance-lantern` para o relógio noturno) marcados com `userData.preservarComModelo = true`.
   - `esconderDesenho` em `src/render/scene.ts` oculta 100% das malhas, instâncias e `THREE.LOD` da casca procedural (inclusive no casario) preservando nós marcados com `preservarComModelo: true`.
   - Grupos de casca e modelos montados passam a carregar nomes auditáveis (`casca:<nome>`, `marco-modelo:<slug>`, `casario-modelo:<slug>`, `estacao-modelo:<id>`).
   - Fallbacks procedurais explícitos e reconhecíveis adicionados para Guinness Storehouse (`1.658` tris, Gravity Bar + letreiro + 2 lanternas + LOD) e Samuel Beckett Bridge (`1.058` tris, harpa estaiada + cabos + água sob ponte + 2 lanternas + LOD), ambos abaixo de `10.000` triângulos.
4. **Otimização mobile e inspeção real de GLBs** (`scripts/assets-mobile.mjs`, `src/render/dublin-visual.test.ts`, `src/core/dublin-mapa.test.ts`):
   - Adicionadas `inspecionarGeometriaGlbArquivo` e `inspecionarGeometriaGlbBuffer` em `scripts/assets-mobile.mjs` para medir triângulos reais, draw calls (primitivas glTF), tamanho em bytes e dimensões máximas de texturas embutidas diretamente do cabeçalho/JSON glTF 2.0 (inclusive com `EXT_meshopt_compression`).
   - `src/render/dublin-visual.test.ts` verifica sem navegador: (a) existência, crédito e SHA-256 em `public/modelos/CREDITOS.md`; (b) presença no manifesto `public/perfis-assets.json` com texturas mobile `≤ 1024 px`; (c) orçamento `≤ 10.000` triângulos para qualquer GLB arquitetônico de Dublin; (d) montagem real no grafo 3D via `createView`/`montarEstacoes` ocultando 100% das cascas procedurais dos 8 marcos + casario georgiano enquanto preserva água sob as pontes, lanternas noturnas, `estacao-kit` e fallback explícito em caso de falha; (e) `dispose()` limpo.

## 3. Comandos executados e resultados

- `npm run assets:mobile` → **PASS** (`147 ativos`, `115 variantes` mobile ≤ 1024 px, `desktop 138.33 MB → mobile 53.84 MB (-61.1%)`).
- `node scripts/assets-mobile.mjs --checar` → **PASS** (`assets mobile OK: 147 ativos verificados (115 variantes em disco, teto ≤ 1024 px)`).
- `npm run check` → **PASS**:
  - `tsc -p .`: 0 erros.
  - `vitest run`: **271 arquivos passaram (271/271), 4.377 testes passaram** (`dublin-mapa.test.ts` 11/11, `dublin-visual.test.ts` 13/13, `dublin-conteudo.test.ts` 13/13, `dublin-conhecimento.test.ts` 36/36, `casario.test.ts` 29/29, `scene-portatil.test.ts` 4/4, `estacoes.test.ts` 15/15, `preparo-cena.test.ts` 20/20).
  - `scripts/peso.mjs`, `scripts/curriculo.mjs --checar`, `scripts/lista-alvo.mjs`: PASS.
  - `scripts/validar-entrega.mjs`: `=== VALIDAÇÃO DE ENTREGA: PASS ===` (`dublin (en)` PASS).
  - `scripts/escala.mjs`: PASS.
- `npm run build` → **PASS** (Vite client `1.62 s`, SSR server `593 ms`, `dist/escala.json` e `dist/metas.json` gerados).

## 4. Medições consolidadas

Ver arquivo completo: [`docs/evidencias/issue-802/metricas-mobile-dublin.json`](../issue-802/metricas-mobile-dublin.json).

- **Recorte:** `120 × 125 m = 15.000 m²`, `26` caixas, `3` canais do Liffey, `2` pontes transitáveis, `5` ruas nomeadas, `3` interiores, `14` NPCs, `3` figurantes.
- **Triângulos dos fallbacks procedurais (teto 10.000/marco):** Ha'penny Bridge `3.062`, The Liffey Lantern `2.678`, Connolly Station `2.038`, Guinness Storehouse `1.658`, Trinity College `1.586`, Samuel Beckett Bridge `1.058`, Christ Church Cathedral `660`, Record Tower `604`; total rua + estação `53.254` tris / `340` draw calls.
- **GLBs atualmente referenciados por Dublin (elenco/multidão/animações, 17 arquivos):** `14,27 MB` desktop → `11,39 MB` mobile (todas texturas ≤ `1024 px`).
- **Chão de Dublin (`chao_dublin.jpg`):** `1024×1024 px`, `223.664 B`, sem duplicação em `mobile/`.
- **Ondas de preload (`planejarOndasCidade`):** `estacao:dublin` e `npc:ciaran` na onda `'inicial'` (junto do casario frontal `casario:24,-24` quando houver `kitCasas`), mantendo o boot inicial enxuto e carregando os 7 marcos distantes sob demanda nas ondas incrementais.
