# Evidências de verificação — Issue #788 (Parte C da #645 / Missão #782)

## Escopo e pré-requisitos
- **Issue origem:** `#645` — Parte C (`zona cidade:cairo`), cena da Hoda em `src/content/cairo-kushari.ts` (`hoda_kushari_hisab`).
- **Pré-requisito `#627` confirmado na `origin/main`:** commit `de9fc3b5` (`Agente: Cairo · Shari' al-Muizz: moradores com corpo do elenco de 8 para 10 (meta 10) (#775)`).
- **Base da branch de integração `mission/782`:** `fca4858e` (1 commit antes de `de9fc3b5`).
- **Branch da parte:** `agente/788-aplicar-retoques-de-canone-e-cena-no-cai`.
- **Nenhuma outra fala antiga tocada; zero voz paga (`clipesComMp3 = 0` no Cairo).**

## O que mudou
- `src/content/cairo-kushari.ts`: adicionado o ramo honesto `مابحبش الكشري. الحساب لو سمحت.` em `hoda_kushari_hisab.choices` (índice 2, logo após o ramo positivo e antes da curiosidade), com `ok: true`, `set: ['hoda:kushari']`, `reward: { xp: 10, friend: 'Hoda', stat: { cultura: 1 } }`, `effect: 'fechar'`, `producoes` para `"مابحبش الكشري"`, `"أنا مابحبش الكشري. الحساب لو سمحت"` e variações naturais cairotinas (`ما بحبش`, `مابحبهوش`, `مش بحب`, `لأ، …`), reação natural da Hoda nos 3 níveis (`A1` com romanização cairotina entre `«»`, `A2`/`B1` sem `«»`/diacríticos e progressão `A1 → A2 → B1`), já trazendo a conta (`الحساب عشرين جنيه`) na primeira linha do `reply` (exibida no balão de fechamento `s.bubble`).
- `src/core/cairo-kushari.test.ts`: 6 testes determinísticos sem navegador (incluindo matriz de 3 níveis × 13 bases × 9 variações ortográficas/vocativos = 351 casos de `sayFree`, não-sequestro das respostas positivas/erradas/info e de `"مابحبش الشاي"`, romanização A1, ausência em A2/B1, progressão A1→A2→B1, gênero feminino, régua `lexico` e norte curricular `arz`/`ar`).
- `public/voz/manifest/cairo.json`: regenerado com `node scripts/vozes.mjs` (0 mp3 pré-gravado alterado).
- `docs/curriculo/matriz-arz.md`: regenerada com `npm run curriculo` (reencontro de `مفيش` e `مفيش مشكلة` em `cairo/hoda_kushari_hisab`).

## Comandos executados e resultados (branch atual)

### 1. Verificação completa (`npm run check && npm run build`)
- **Código de saída:** `0`
- `node scripts/vozes.mjs --juntar`: `manifesto de vozes: 6814 clipes de 6 cidades → public/voz/manifest.json`
- `tsc -p .`: sem erros
- `vitest run`: `259 passed (259)` · `4032 passed | 1 skipped (4033)` · `src/core/cairo-kushari.test.ts (6 tests)` verde · `src/core/cairo-moradores-8.test.ts (22 tests)` verde
- `node scripts/curriculo.mjs --checar`: `matriz do currículo em dia`
- `node scripts/peso.mjs`, `lista-alvo`, `validar-entrega`, `escala`: verdes
- `vite build`: cliente `built in 1.33s` · servidor `built in 399ms`

### 2. Checagens específicas da Parte C e de zona
- `npm run lexico -- hoda_kushari_hisab` → `Nada a corrigir em hoda_kushari_hisab.` (exit 0)
- `npm run lexico -- cairo` → `Nada a corrigir em cairo.` (exit 0)
- `npm run curriculo -- --checar` → `matriz do currículo em dia` (exit 0)
- `npm run zonas -- --base origin/main --zona cidade:cairo` → `dentro da zona cidade:cairo` (exit 0)
- `npm run zonas -- --base mission/782 --zona cidade:cairo` → `dentro da zona cidade:cairo` (exit 0)

## Verificação contra `origin/main` (`de9fc3b5`, já com `#627` integrada)
Executada em worktree descartável (`/tmp/cairo-788-main`, removido após o teste) aplicando `src/content/cairo-kushari.ts` e `src/core/cairo-kushari.test.ts` sobre `origin/main` (`de9fc3b5`):
- `node scripts/vozes.mjs`, `npm run curriculo`, `npm run curriculo -- --checar` → `matriz do currículo em dia` (exit 0)
- `npm run lexico -- cairo` → `Nada a corrigir em cairo.` (exit 0)
- `src/core/cairo-kushari.test.ts`: `6 passed (6)`
- `src/core/cairo-moradores-8.test.ts`: `22 passed (22)`
- `src/core/cairo-moradores-10.test.ts` (introduzido em `#627`/`#775`):
  - **18/19 passaram imediatamente.**
  - O único teste que falhou foi o congelamento de hash `HASH_ANTIGOS_8` (previsto na issue `#645`):
    - Anterior (`origin/main`): `b01410fdd1a35ddd6ff51fd7a2f3388372658d25d6d2c0f29f9614430546a34e`
    - Novo após Parte C: `7cd402e78bdc0d2dea9d7bf23fbf95b07b911239073c6874c6a5619e1413cd80`
  - Atualizando `HASH_ANTIGOS_8` para `7cd402e78bdc0d2dea9d7bf23fbf95b07b911239073c6874c6a5619e1413cd80`, `src/core/cairo-moradores-10.test.ts` passa `19/19` (`25/25` somado a `cairo-kushari.test.ts`).
