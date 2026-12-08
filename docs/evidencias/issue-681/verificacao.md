# Verificação e Evidências — Issue #681 (Missão #674 · parte t2)

Data: 07/12/2026 · Branch: `agente/681-construir-kit-modular-georgiano-estacao`

## 1. Comandos executados e resultados

- `npm run check` → **PASS** (código de saída `0`):
  - `node scripts/vozes.mjs --juntar`: 6425 clipes de 5 cidades → `public/voz/manifest.json`
  - `tsc -p .`: 0 erros
  - `vitest run`: **219 arquivos de teste passaram (219/219), 3.554 testes passaram (3.554/3.554)**
    - `src/core/dublin-mapa.test.ts`: 8/8 passaram
    - `src/render/dublin-visual.test.ts`: 12/12 passaram
    - Testes sensíveis preservados: `scene-portatil.test.ts` (4/4), `estacoes.test.ts` (15/15), `core/estacoes.test.ts` (34/34), `ambiente.test.ts` (30/30)
  - `node scripts/peso.mjs`: PASS
  - `node scripts/curriculo.mjs --checar`: PASS
  - `node scripts/lista-alvo.mjs de --checar` / `--nivel A2 --checar`: PASS
  - `node scripts/validar-entrega.mjs`: `=== VALIDAÇÃO DE ENTREGA: PASS ===` (`0 referências a APIs pagas em src/ (487 arquivos)`)
  - `node scripts/escala.mjs`: todos os indicadores `OK`
- `npm run build` → **PASS** (código de saída `0`):
  - Client Vite build: `2.88 s`
  - Server SSR build: `364 ms`

## 2. Coordenação com #653/#654 e fronteiras de integração

- Arquivos proibidos **intocados**: `src/main.ts`, `index.html`, `package.json`, `vite.config.ts`, `src/render/ambiente.ts`, `src/render/modelo.ts`, `src/render/gpu.ts`, `src/render/multidao.ts`, `src/content/world.ts`, `zonas.json`, `src/core/estacoes.ts`.
- `src/render/estacao.ts`: adicionados apenas `cascaDublin` e `'frontao-vitoriano'` em `CASCAS` (seção de cascas, linhas 318–375); `montarEstacoes` não foi tocada.
- `src/render/scene.ts`: apenas o import de `./irlanda.ts` e o despacho dos 6 novos `Box['kind']` na seção de desenho de `map.boxes` (+13/-0 linhas, fora das linhas alteradas por `#653`).

## 3. Medições geométricas e de ativos

Ver números completos em `docs/evidencias/issue-681/metricas-dublin.json` e auditoria de licenças/custos em `docs/evidencias/issue-674/arte-licencas-custos.md`.

- **Triângulos por marco (teto: 10.000):**
  - Ha'penny Bridge (`ponte-dublin`): `3.062`
  - The Liffey Lantern (`pub-dublin`): `2.678`
  - Trinity College · Campanile (`portico-dublin`): `1.586`
  - George's Street Arcade (`galeria-dublin`): `866`
  - Christ Church Cathedral (`torre-dublin`): `660`
  - Dublin Castle · Record Tower (`torre-dublin`): `604`
  - Casas georgianas (`georgiana`, 14 prédios): `2.178–3.222`
  - Connolly Station (`cascaDublin` + kit modular): `2.038` (`49` malhas, `9,3 × 8,2 × 5,4 m`, distinta das 5 estações existentes em cobertura, entrada, paleta, kit, contorno e malhas)
  - Total rua + Connolly Station: `50.538` triângulos (com `THREE.LOD` em todos os 6 construtores de `irlanda.ts`)
- **Interiores (`buildInteriorScene`):**
  - `dublin-pub-temple-bar`: `3.974` triângulos (NPC `aoife`)
  - `dublin-arcade-antiquario`: `3.974` triângulos (NPC `orla`)
  - `dublin-merrion-livraria`: `5.918` triângulos (NPC `seamus`)
- **Textura de chão (`public/texturas/chao_dublin.jpg`):**
  - Poly Haven `granite_tile_04` (Amal Kumar, CC0 1.0), `1024×1024 px`, `223.664 B` (`218 KB`), sha256 `3a3d539b8de12ebdefc91ac844ff8b4a3ef09f547e207e593e707278fde5f592`.
- **Tripo3D:** `0` gerações, `0` créditos gastos (Tripo indisponível neste ambiente).
