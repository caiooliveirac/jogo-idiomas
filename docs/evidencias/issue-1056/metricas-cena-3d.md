# Evidências numéricas — Issue #1056 (Cena 3D de Dublin estilo diorama chibi)

Geradas em ambiente headless (Node 24 + Vitest, sem navegador/GPU, conforme regra de verificação sem Playwright) a partir dos módulos reais em `src/cliente3d/`. Os dados brutos estruturados estão em [`metricas-cena-3d.json`](metricas-cena-3d.json).

## 1. Orçamento 60fps por mapa (via `criarRender3D` completo com jogador e indicadores)

| Mapa | Triângulos reais (com instâncias) | Teto | Objetos renderizáveis (`Mesh`/`InstancedMesh`) | Teto | `InstancedMesh` | Materiais únicos | Geometrias únicas | `pixelRatio` (DPR 3.0) | `shadowMap` | FOV | Pitch |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `exterior` (24×18) | **27.687** | ≤ 35.000 | **129** | ≤ 220 | **24** | 79 | 107 | **2** (≤ 2) | **1024** (≤ 1024) | 38° | 50,0° |
| `interior-connolly` (14×11) | **3.685** | ≤ 35.000 | **65** | ≤ 220 | **3** | 47 | 55 | **2** (≤ 2) | **1024** (≤ 1024) | 38° | 50,0° |
| `interior-lantern` (14×11) | **5.802** | ≤ 35.000 | **67** | ≤ 220 | **9** | 44 | 56 | **2** (≤ 2) | **1024** (≤ 1024) | 38° | 50,0° |

- **Pitch em diálogo (`emDialogo = true`)**: `47,0°` (dentro de `46°–54°` e `45°–55°`).
- **Tipo de sombra**: `THREE.PCFSoftShadowMap` (`castShadow = true`, `shadow.bias = -0.0006`, `shadow.normalBias = 0.025`).

## 2. Proporção chibi e peso geométrico dos 7 personagens

| Personagem | Altura total (u) | Altura da cabeça (u) | Razão cabeça/altura | Triângulos | Meshes |
| --- | ---: | ---: | ---: | ---: | ---: |
| `jogador` | 1,300 | 0,608 | **46,7%** | 1.474 | 15 |
| `ciaran` | 1,300 | 0,608 | **46,7%** | 1.203 | 14 |
| `aoife` | 1,300 | 0,608 | **46,7%** | 1.267 | 13 |
| `niamh` | 1,300 | 0,608 | **46,7%** | 1.295 | 15 |
| `maeve` | 1,300 | 0,608 | **46,7%** | 1.483 | 14 |
| `eoin` | 1,302 | 0,609 | **46,8%** | 1.171 | 14 |
| `seamus` | 1,300 | 0,610 | **46,9%** | 1.299 | 14 |

Todas as proporções ficam na faixa-alvo de 42%–48% (muito acima do piso de 35% nos testes) com paletas primárias distintas entre si.

## 3. Peso de código e ativos procedurais

| Módulo (`src/cliente3d/`) | Código-fonte (B) | Gzip aproximado (B) | Ativos externos / pagos |
| --- | ---: | ---: | --- |
| `materiais.ts` | 27.955 | 6.981 | 0 |
| `personagens.ts` | 23.614 | 6.811 | 0 |
| `cenarios.ts` | 58.424 | 12.896 | 0 |
| `render3d.ts` | 21.179 | 6.177 | 0 |
| **Total 3D procedural** | **131.172** | **32.865** | **0 (100% CC0-1.0)** |

O chunk compartilhado `three` já isolado no build (`vite.config.ts`) mede `794,93 kB` (`224,93 kB` gzip).

## 4. Verificação executada

- `npm run typecheck`: **PASS** (`tsc -p .`, 0 erros).
- `npx vitest run src/cliente3d/render3d.test.ts`: **PASS** (`6 passed`, 0 `console.error`, 0 `console.warn`).
- `npm run check`: **PASS** (`332` arquivos de teste, `5910 passed | 1 expected fail | 3 skipped`, `VALIDAÇÃO DE ENTREGA: PASS`).
- `npm run build`: **PASS** (build cliente em `1,49 s`, build servidor em `470 ms`).
