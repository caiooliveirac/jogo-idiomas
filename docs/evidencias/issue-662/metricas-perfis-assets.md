# Evidências — Issue #662 (Pipeline reprodutível de variantes mobile ≤ 1024 px e manifesto de perfis)

Medições obtidas na branch `agente/662-criar-pipeline-reprodutivel-de-variantes` sobre o acervo real (`public/modelos/` + `public/texturas/`) em container Ubuntu 24.04 (Node 24.23.0, ImageMagick 6.9.12-98 `convert`, 8 vCPUs compartilhados, concorrência 6).

## 1. Resumo de bytes (`dist/perfis-assets.json`)

| Métrica | Valor |
|---|---|
| Versão do pipeline | `1` |
| Limite mobile (`limiteTexturaMobilePx`) | `1024 px` |
| Total de ativos auditados | `146` (`132` GLBs + `14` texturas soltas) |
| Variantes mobile geradas (`> 1024 px`) | `115` modelos + `0` texturas soltas |
| Ativos compartilhados (`≤ 1024 px` ou sem imagem) | `31` (`9` modelos WebP 1024 + `8` pacotes `anim/*.glb` + `14` texturas) |
| Total perfil `desktop` | `144.822.431 B` (`138,11 MiB` / `144,82 MB`) |
| Total perfil `mobile` | `56.231.059 B` (`53,63 MiB` / `56,23 MB`) |
| Economia líquida (`desktop → mobile`) | **`88.591.372 B` (`84,49 MiB` / `88,59 MB`, `-61,17%`)** |
| Partição Apple: `compartilhados` | `31` arquivos · `13.503.935 B` (`12,88 MiB`) |
| Partição Apple: `exclusivosDesktop` (excluíveis do pacote mobile) | `115` arquivos · `131.318.496 B` (`125,24 MiB`) |
| Partição Apple: `exclusivosMobile` | `115` arquivos · `42.727.124 B` (`40,75 MiB`) |
| Índice mínimo injetado no bundle (`__PERFIS_ASSETS__`) | `1.821 B` (`1,78 KiB`) |
| Arquivos mobile com textura `> 1024 px` | `0` |
| Arquivos `≤ 1024 px` ampliados ou duplicados em `mobile/` | `0` |
| Arquivos ausentes em `dist/` (desktop ou mobile) | `0` |

## 2. Maiores reduções por ativo

| Ativo | Desktop (B) | Mobile (B) | Economia (B) | Redução |
|---|---:|---:|---:|---:|
| `frau_hug` | 3.580.712 | 446.240 | 3.134.472 | -87,5% |
| `baker_basket` | 2.590.192 | 238.356 | 2.351.836 | -90,8% |
| `hug_brezel` | 2.291.440 | 177.008 | 2.114.432 | -92,3% |
| `strasbourg-cathedrale` | 2.314.628 | 752.172 | 1.562.456 | -67,5% |
| `strasbourg-kammerzell` | 2.127.652 | 585.732 | 1.541.920 | -72,5% |
| `xian-gulou` | 2.218.864 | 783.720 | 1.435.144 | -64,7% |
| `xian-mesquita` | 2.084.984 | 700.048 | 1.384.936 | -66,4% |
| `kyoto-oficina-haruto` | 1.867.832 | 528.644 | 1.339.188 | -71,7% |
| `kyoto-yasaka-no-to` | 2.089.744 | 768.352 | 1.321.392 | -63,2% |
| `kyoto-chaya-tanaka` | 1.870.160 | 550.204 | 1.319.956 | -70,6% |
| `casa1` (amostra de teste) | 945.584 | 296.628 | 648.956 | -68,6% |

## 3. Desempenho do pipeline e cache incremental

| Execução | Comando | Tempo | Resultado |
|---|---|---:|---|
| Scan de cabeçalhos (frio) | `node scripts/assets-mobile.mjs --indice` | `44–59 ms` | `146` ativos indexados, `0` binários recodificados |
| Geração fria (1ª corrida) | `npm run assets:mobile` | `14.761 ms` | `115` variantes geradas (`encoder=convert`), `0` em cache |
| Geração incremental (2ª corrida) | `npm run assets:mobile` | `358–447 ms` | `0` geradas, `115` reaproveitadas por `sha256` |
| Checagem de integridade | `node scripts/assets-mobile.mjs --checar` | `< 1 s` | `146` ativos + `115` variantes OK (teto ≤ 1024 px e preservação byte a byte de payloads não-imagem) |

## 4. Integridade binária, `GLTFLoader` + `MeshoptDecoder` e `postura()`

- **115/115 GLBs mobile** carregados com `GLTFLoader` + `MeshoptDecoder` com contagem idêntica de malhas, vértices, `SkinnedMesh`, ossos e clipes de animação em relação aos originais desktop, e preservação byte a byte de todas as fatias não-imagem do `buffer 0` (incluindo `EXT_meshopt_compression`).
- **`scripts/postura.mjs`** em `frau_hug.glb` (desktop vs mobile) produziu números idênticos até a última casa decimal:
  - `Idle`: `rostoGraus=21.8`, `pesGraus=48.1`, `separacaoPernas=0.228`, `peMaisBaixoM=[-0.005, -0.005]`
  - `Walk`: `rostoGraus=22.7`, `pesGraus=26.5`, `separacaoPernas=0.172`, `peMaisBaixoM=[0, 0.006]`
  - `Run`: `rostoGraus=20.5`, `pesGraus=35.4`, `separacaoPernas=0.162`, `peMaisBaixoM=[-0.002, 0.084]`

## 5. Verificação completa

- `npm run check`: **PASS** (`tsc -p .` 0 erros · Vitest `213` arquivos / `3.479` testes passando · `peso`, `curriculo`, `lista-alvo`, `validar-entrega`, `escala` verdes).
- `npm run build`: **PASS** (`dist/perfis-assets.json` e `115` arquivos em `dist/mobile/modelos/` presentes na saída).
- `npm run zonas -- --checar`: **PASS** (`0` sobreposições; `public/mobile/` e `public/perfis-assets.json` fora do git).
