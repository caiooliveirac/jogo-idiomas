# Evidências numéricas — Issue #98 (Kit 3D reutilizável de interiores, câmera interna e carregamento sob demanda)

Medições executadas sem navegador em Node 24 + Vitest + Three.js (`src/render/interior.test.ts`, `scripts/escala.mjs`, `npm run check`, `npm run build`). Zero uso de Chromium/Playwright, zero novos assets pagos e zero chamadas a APIs pagas.

## 1. Carregamento sob demanda e isolamento rua ↔ interior

| Etapa simulada (`createSpaceBridge`) | `streetRoot.visible` | `loadedIds()` | Loaders chamados (`model` / `actor`) | Fundo/neblina |
|---|---:|---|---|---|
| Boot da praça | `true` | `[]` (0 interiores) | `0` / `0` | Céu/neblina da rua |
| Entrar em `padaria-hug` | `false` | `['padaria-hug']` | `hug_brezel`, `baker_basket` / `frau_hug` | Clima quente da padaria |
| Sair para a praça | `true` | `['padaria-hug']` (cache oculto) | sem novas chamadas | Céu/neblina da rua restaurados |
| Reentrar em `padaria-hug` | `false` | `['padaria-hug']` (mesma instância) | sem novas chamadas (0 duplicações) | Clima quente da padaria |
| Entrar em `antiquario-weber` | `false` | `['padaria-hug', 'antiquario-weber']` | sem chamadas extras (`person()` para Herr Weber) | Clima amadeirado do antiquário |
| `dispose()` | — | `[]` (`0` malhas retidas) | cargas tardias ignoradas | — |

## 2. Orçamento de render e escala física (`escala.limites`)

| Interior | Dimensões (L × P × A) | Malhas | Geometrias | Materiais | Luzes c/ sombra | Porta (L × A) | Maçaneta | Balcão |
|---|---|---:|---:|---:|---:|---|---|---|
| `padaria-hug` | 7,6 × 6,0 × 3,25 m | 92 | 9 | 27 | 0 | 1,04 × 2,12 m | 1,03 m | 0,95 m |
| `antiquario-weber` | 6,4 × 5,6 × 3,15 m | 96 | 8 | 26 | 0 | 1,04 × 2,12 m | 1,03 m | 0,95 m |
| **Faixa `escala.limites`** | — | ≤ 110 | ≤ 16 | ≤ 32 | 0 | `[0,90..1,20] × [2,00..2,30]` | `[0,85..1,15]` | `[0,85..1,10]` |

## 3. Circuito simulado a 30 Hz (entrada → balcão → vitrine/estante → saída)

| Interior | Viewport | Quadros | Saiu da parede/teto | Bloqueio | `invisivelS` (`≤ 0,30`) | `passoCameraM` (`≤ 0,68`) | `giroCameraRad` (`≤ 0,26`) | `maxCamY` vs `ceilingY` |
|---|---|---:|---:|---:|---:|---:|---:|---|
| `padaria-hug` | `1280×720` | 155 | não | não | `0,0000 s` | `0,2628 m` | `0,1201 rad` | `2,009 m < 3,25 m` |
| `padaria-hug` | `390×844` | 155 | não | não | `0,0000 s` | `0,2981 m` | `0,1205 rad` | `2,071 m < 3,25 m` |
| `antiquario-weber` | `1280×720` | 107 | não | não | `0,0000 s` | `0,2450 m` | `0,1200 rad` | `1,988 m < 3,15 m` |
| `antiquario-weber` | `390×844` | 107 | não | não | `0,0000 s` | `0,2800 m` | `0,1200 rad` | `2,050 m < 3,15 m` |

Órbita manual de 360° com inclinação máxima para cima (`pitch = inclinacaoMax`): câmera contida estritamente dentro de `[minX, maxX]`, `[minZ, maxZ]` e `(0,15, ceilingY)` em ambos os cômodos.

## 4. Verificação completa (`npm run check && npm run build`)

- `tsc -p .`: **PASS** (0 erros).
- `vitest run`: **30 arquivos / 344 testes aprovados** (incluindo `interior.test.ts` 10/10, `elenco.test.ts` 6/6, `casario.test.ts` 3/3, `marcos.test.ts` 2/2, `scene.test.ts` 1/1 e `encomendas-hug.test.ts` 11/11).
- `node scripts/peso.mjs`: **PASS** (peso fixo por sessão: 3578 B ≈ 1022 tokens).
- `node scripts/validar-entrega.mjs`: **PASS** (0 referências a APIs pagas, 0 links quebrados).
- `node scripts/escala.mjs`: **PASS** (todas as métricas de rua, fachada, porta, órbita e circuito 1280×720 / 390×844 em verde).
- `npm run build`: **PASS** (`vite build` + `dist/escala.json`, 65 módulos em 792 ms).
