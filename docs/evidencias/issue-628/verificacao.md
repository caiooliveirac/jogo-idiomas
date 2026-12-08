# Evidências — Issue #628 (Cairo: 8 → 10 moradores com corpo do elenco)

Data: 2026-12-08  
Branch: `agente/628-adicionar-2-moradores-com-corpo-do-elenc`  
Zona: `cidade:cairo` (`zonas.json`)

## 1. Metas (`npm run metas -- cairo`)

- `npm run metas -- cairo --eixo npcs --minimo 10` → código **0**:
  `Cairo · Shari' al-Muizz · moradores com corpo do elenco: 10 / 10 ✓ bateu, pare aqui`
- Resumo de `npm run metas -- cairo`:
  - `moradores com corpo do elenco`: **10 / 10 ✓** (`hasan, sayyid, salma, nadia, karim, tarek, zeinab, hoda, omar, amira`)
  - `moradores na conversa livre`: **6 / 6 ✓** (inalterado)
  - `missões (fios do caderno)`: **0 / 8** (inalterado)
  - `céu, luz e chão próprios`: **3 / 3 ✓** (inalterado)
  - `área caminhável (m²)`: **8832 / 15000** (inalterado)
  - `ruas nomeadas`: **1 / 3** (inalterado)
  - `interiores visitáveis`: **1 / 3** (inalterado)
  - O lote `cairo-npcs-10` saiu da fila de próximos.

## 2. Zonas (`npm run zonas -- --base origin/main --zona cidade:cairo`)

- Código **0**: `dentro da zona cidade:cairo (12 arquivos)` (mais esta evidência em `docs/evidencias/**`, zona `livre`).
- Nenhum arquivo editado em `motor`, `comum` ou outra cidade.

## 3. Currículo (`npm run curriculo -- arz`)

- `kallimni-bishweesh`: **35 itens · ouve e diz 32 · só ouve 2 · falta 0 · sem forma 1** (**0 itens em `falta`**).
- Itens promovidos pelos 2 novos moradores (todos em **`ouve e diz`**):
  - `arz.can.pedir-servico` (antes `falta` → `ouve e diz`) — `omar_taksi`
  - `arz.gram.futuro-ha` (`ouve e diz`) — `omar_taksi`
  - `arz.can.falar-de-habitos` (antes `só ouve` → `ouve e diz`) — `omar_taksi_yom`
  - `arz.gram.bi-presente` (`ouve e diz`) — `omar_taksi_yom`
  - `arz.can.localizar-na-casa` (antes `falta` → `ouve e diz`) — `amira_oda`
  - `arz.can.visitar-e-convidar` (antes `só ouve` → `ouve e diz`) — `amira_oda_diyafa`
  - `arz.can.oferecer-e-aceitar` (antes `só ouve` → `ouve e diz`) — `amira_oda_diyafa`

## 4. Léxico, consequências e vozes

- `npm run lexico -- --cidade cairo` → código **0** (`Nada a corrigir em cairo.`)
- `npm run consequencias -- --cidade cairo` → código **0** (zero flags órfãs novas; ciclo mútuo `omar:taksi ↔ amira:oda`, `omar` lembra `hoda:kushari`, `amira` lembra `zeinab:sabil`)
- `npm run vozes` → atualizou exclusivamente `public/voz/manifest/cairo.json` (`omar`: 2144 chars, `amira`: 2170 chars; 6507 clipes totais).

## 5. Verificação completa (`npm run check && npm run build`)

- `npm run check` → código **0**:
  - `tsc -p .` → verde
  - `vitest run` → **194 arquivos, 3211 testes passando (0 falhas)**, incluindo:
    - `src/core/cairo-moradores-10.test.ts` (16 testes)
    - `src/core/cairo-moradores-8.test.ts` (22 testes)
    - `src/core/cairo-moradores-5.test.ts` (19 testes)
    - `src/core/cairo-mapa.test.ts` (12 testes)
    - `src/core/cairo-conteudo.test.ts` (2 testes)
    - `src/core/cairo-saydaliyya.test.ts`
    - `src/core/cairo.test.ts`
    - `src/core/conversa/cairo-revisao-541.test.ts`
    - `src/core/mundo-integridade.test.ts` (9 testes)
    - `src/render/elenco.test.ts` (57 testes, validando altura, clipes e postura 3D de `omar`/`base_m` e `amira`/`fig_turista`)
  - `scripts/peso.mjs`, `scripts/curriculo.mjs --checar`, `scripts/validar-entrega.mjs`, `scripts/escala.mjs` → todos verdes.
- `npm run build` → código **0** (client build em 1.25s + server SSR build em 276ms).
- Sem uso de navegador (Playwright/Chromium), conforme regra de julgamento visual do dono.
