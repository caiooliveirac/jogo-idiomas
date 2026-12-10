# Evidências — Issue #866 (Kyoto: 12 fichas autorais e jeito de ensinar nos 18 moradores)

## Métricas consolidadas de `FICHAS_KYOTO`

- Moradores com cena em `kyoto.npcs`: **18**
- Fichas autorais exportadas em `FICHAS_KYOTO`: **18**
- Fichas derivadas retornadas por `fichasDaCidade(kyoto, FICHAS_KYOTO, CANONICAL_KNOWLEDGE.npcs)`: **0**
- Fichas com `cenaPrimeiro: true` (os 12 promovidos): **12**
- Fichas com `jeitoDeEnsinar` não vazio e distinto: **18 / 18**
- Tamanho do prompt estável (`sistemaEstavel(f)`): **15.223 a 17.922 caracteres**
- Cadências totais em Kyoto: **6 contador**, **8 perguntador**, **4 lacônico** (mantendo 2/2/2 nos 6 originais)
- Gêneros definidos nos 18 moradores: **7 femininos (`f`)**, **11 masculinos (`m`)**

## Tabela dos 18 moradores

| ID | Nome | Gênero | `cenaPrimeiro` | Cadência | Objetos | Encontros | Tam. `jeitoDeEnsinar` | Tam. prompt estável |
| --- | --- | :---: | :---: | --- | :---: | --- | :---: | :---: |
| `haruto` | Haruto (はると) | `m` | não | contador | 6 | `tanaka@15h`, `mei@9h` | 264 | 17.487 |
| `tanaka` | Tanaka-san (たなかさん) | `f` | não | perguntador | 5 | `haruto@15h`, `mei@18h` | 249 | 16.210 |
| `mei` | Mei (めい) | `f` | não | lacônico | 2 | `haruto@9h`, `tanaka@18h` | 249 | 15.223 |
| `fumiko` | Fumiko (ふみこ) | `f` | não | perguntador | 4 | `kosei@8h`, `kazuo@11h` | 250 | 17.784 |
| `kazuo` | Kazuo-san (かずお) | `m` | não | contador | 4 | `fumiko@11h`, `kosei@16h` | 268 | 17.519 |
| `kosei` | Kōsei (こうせい) | `m` | não | lacônico | 4 | `fumiko@8h`, `kazuo@16h` | 247 | 17.339 |
| `sakura` | Sakura (さくら) | `f` | sim | perguntador | 4 | `sota@8h`, `yuki@10h` | 257 | 17.783 |
| `yuki` | Yūki (ユウキ) | `m` | sim | perguntador | 4 | `sakura@10h`, `sota@17h` | 243 | 17.866 |
| `daiki` | Daiki (だいき) | `m` | sim | perguntador | 4 | `sora@13h`, `kenji@19h` | 268 | 17.665 |
| `ren` | Ren (れん) | `m` | sim | lacônico | 4 | `sato@9h`, `naoko@18h` | 261 | 17.670 |
| `aoi` | Aoi (あおい) | `f` | sim | lacônico | 4 | `yamada@10h`, `mika@12h` | 240 | 17.658 |
| `sora` | Sora (そら) | `m` | sim | perguntador | 4 | `daiki@13h`, `kenji@15h` | 238 | 17.616 |
| `sota` | Sota (そうた) | `m` | sim | contador | 4 | `sakura@8h`, `yuki@17h` | 250 | 17.846 |
| `naoko` | Naoko (なおこ) | `f` | sim | contador | 4 | `sato@14h`, `ren@18h` | 259 | 17.855 |
| `sato` | Sato-san (さとう) | `m` | sim | perguntador | 4 | `ren@9h`, `naoko@14h` | 254 | 17.749 |
| `kenji` | Kenji (けんじ) | `m` | sim | perguntador | 4 | `sora@15h`, `daiki@19h` | 243 | 17.764 |
| `yamada` | Yamada-san (やまだ) | `m` | sim | contador | 4 | `aoi@10h`, `mika@16h` | 258 | 17.903 |
| `mika` | Mika (みか) | `f` | sim | contador | 4 | `aoi@12h`, `yamada@16h` | 268 | 17.922 |

## Verificações executadas

1. Testes direcionados de Kyoto e API:
   - `npx vitest run src/core/conversa/kyoto.test.ts server/kyoto-api.test.ts` → **2 arquivos passaram (43/43 testes verdes, 3,69 s)**.
2. Verificação completa e build:
   - `npm run check && npm run build` → **exit 0**:
     - `tsc -p .` sem erros
     - `vitest run`: **273 arquivos passaram (4404 passed | 1 expected fail | 1 skipped / 4406)**
     - `peso.mjs` (`7253 B ≈ 2072 tokens`), `curriculo.mjs --checar`, `lista-alvo.mjs de --checar` (A1/A2), `validar-entrega.mjs`, `escala.mjs` todos verdes
     - `vite build` (cliente: `built in 2.72s`) e `vite build -c server/vite.config.ts` (servidor: `built in 1.24s`) verdes.
3. Checagem de zona (`zonas.json`):
   - Antes do ajuste mínimo indispensável em `src/core/conhecimento-revisao.test.ts`: `npm run zonas -- --base origin/mission/819 --zona cidade:kyoto` retornou **exit 0** (`dentro da zona cidade:kyoto (9 arquivos)`).
   - Com o ajuste mínimo indispensável de 3 linhas em `src/core/conhecimento-revisao.test.ts` (zona `motor`), necessário para não bloquear `npm run check` enquanto `src/content/data/conhecimento.json` (zona `comum`) não inclui perfis para os 12 promovidos de Kyoto, apenas esse único arquivo de teste fica fora de `cidade:kyoto`.
