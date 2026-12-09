# Evidência — Issue #985: Kyoto · rua do templo — desafios pedagógicos com situação (6 → 8 / meta 8)

## Resumo do lote
- **Cidade:** Kyoto · rua do templo (`kyoto`, idioma `ja`)
- **Eixo:** `desafios` (desafios pedagógicos com situação em `src/core/metas.ts`)
- **Evolução:** `6 / 8` → **`8 / 8`** (meta final batida)
- **Preservados intactos:** `kyoto-michi`, `kyoto-shiki`, `kyoto-aji`, `kyoto-omiyage`, `kyoto-shigoto`, `kyoto-genki`
- **Adicionados neste lote:**
  1. `kyoto-kara` (*De onde viemos?*, `modalidade: 'fala-livre'`, `skill: 'fala'`, `exigeProducao: true`, storylet `sakura-kara`, âncora `sakura_kara` → `yuki_kara` → `sota_kara`, `vocabAlvo: ['めいし', 'ようこそ', 'お寺', '改札', 'あそこ']`, `interesse:kyoto-origem`)
  2. `kyoto-matsuri` (*O festival do templo*, `modalidade: 'leitura-identificar'`, `skill: 'leitura'`, `exigeProducao: false`, storylet `sora-matsuri`, âncora `sora_matsuri` → `daiki_matsuri` → `kenji_matsuri`, `vocabAlvo: ['だんご', 'いらっしゃいませ', '営業中', 'おちゃ', 'お寺']`, `interesse:kyoto-festival`)
- **Equilíbrio de modalidades em Kyoto:** 4 `fala-livre` + 4 `leitura-identificar`, `0` escuta (honestidade de modalidade: não há `.mp3` físicos de Kyoto em `public/voz/`).
- **Ajustes `production-copy` (7 colisões removidas em `producoes`, preservando ≥ 3 variantes e ao menos 1 em kana puro em cada nó/nível):**
  - `src/content/kyoto-kara.ts`: `sakura_kara` A1 (`"どちらからですか？"`), `sakura_kara` B1 (`"ご出身は、どちらですか？"`), `sota_kara` A1 (`"改札は、あそこです。"`)
  - `src/content/kyoto-matsuri.ts`: `sora_matsuri` A1/A2/B1 (`"暑いですね。"`), `daiki_matsuri` A1 (`"おすすめは、何ですか？だんごを、ください。"`)

## Verificação executada

### 1. Metas (`npm run metas -- kyoto --eixo desafios --minimo 8` e `npm run metas -- kyoto`)
- Código de saída: `0`
- Resultado: `Kyoto · rua do templo · desafios pedagógicos com situação: 8 / 8 ✓ bateu, pare aqui`
- Painel da cidade: `9/13 metas batidas` (`desafios pedagógicos com situação 8 / 8: kyoto-michi, kyoto-shiki, kyoto-aji, kyoto-omiyage, kyoto-shigoto, kyoto-genki, kyoto-kara, kyoto-matsuri`).

### 2. Régua lexical (`npm run lexico`)
- Código de saída: `0`
- Kyoto: `A1 99.9%`, `A2 99.9%`, `B1 100%` na faixa do nível; `Nós novos: dentro da régua.`

### 3. Testes focados de Kyoto
- `npx vitest run src/core/kyoto-desafios.test.ts`: `6 passed (6)`
- `npx vitest run src/core/kyoto-kara.test.ts src/core/kyoto-matsuri.test.ts src/core/kyoto-fios-revisao.test.ts src/core/kyoto-fios-8-revisao.test.ts`: `127 passed (127)`
- `npx vitest run src/core/metas.test.ts`: `8 passed (8)`

### 4. Verificação completa e build (`npm run check && npm run build`)
- Código de saída: `0`
- `tsc -p .`: sem erros
- `vitest run`: `Test Files 307 passed (307)` · `Tests 5375 passed | 1 expected fail | 1 skipped (5377)`
- `peso.mjs`, `curriculo.mjs --checar`, `lista-alvo.mjs de --checar` (A1 e A2), `validar-entrega.mjs` (`=== VALIDAÇÃO DE ENTREGA: PASS ===`), `escala.mjs`: todos verdes
- `npm run build`: cliente (`✓ built in 1.40s`) + servidor SSR (`✓ built in 439ms`)

### 5. Zonas (`npm run zonas -- --base origin/main --zona cidade:kyoto`)
- Arquivos na zona `cidade:kyoto`: `src/content/kyoto-desafios.ts`, `src/content/kyoto-storylets.json`, `src/content/kyoto-kara.ts`, `src/content/kyoto-matsuri.ts`, `src/core/kyoto-desafios.test.ts`.
- Arquivo na zona `livre`: `docs/evidencias/issue-985/verificacao.md`.
- Toque mínimo indispensável fora da zona (`motor`): `src/core/metas.test.ts` (2 linhas: o teste unitário de geração de lotes usava o estado real de Kyoto supondo que ainda faltavam desafios; ao Kyoto bater `8/8`, passou a simular `desafios: 0`, seguindo o mesmo precedente do commit `#977` quando Kyoto bateu `guia 18/18`).
