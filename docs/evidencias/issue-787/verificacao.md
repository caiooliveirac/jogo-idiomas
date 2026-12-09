# Evidências de verificação — Issue #787 (Parte A da #645 / Missão #782)

## Escopo e pré-requisitos
- **Issue origem:** `#645` — Parte A (`zona cidade:strasbourg`, com exceção mínima de 2 linhas em `src/content/interiores.ts` autorizada na `#645` e `#787`).
- **Texto integral da `#645`:** recuperado integralmente via API pública do GitHub (`repos/caiooliveirac/jogo-idiomas/issues/645`), destravando os 4 pontos da Parte A.
- **Pré-requisito `#613`:** confirmado na `origin/main` e na `HEAD` (PR `#656`, commit `3112eace`).
- **Pré-requisito `#625`:** ainda aberto no PR `#799` (`origin/mission/625`, commit `7726f1a8`). Conferido via `git diff origin/main...origin/mission/625`: `#625` não corrige nenhum dos 4 pontos da Parte A nem toca nas linhas editadas aqui (em `strasbourg-praca.ts`, `strasbourg-winstub.ts`, `interiores.ts`, `ROUX.fatos` linha 28, ou `curriculo` de `roux`/`lucie`/`bastien`).
- **Branch base:** `mission/782` (`e1b2f375`, já contendo a Parte C / PR `#803`).
- **Branch da parte:** `agente/787-aplicar-retoques-de-canone-e-cena-em-str`.
- **Nenhuma outra fala antiga tocada; zero voz paga invalidada (`clipesComMp3 = 0` em `public/voz/manifest/strasbourg.json`, 1984 clipes).**

## O que mudou
1. **Tradução de `bastien_ecole` (`src/content/strasbourg-praca.ts:495`):** `durante quarenta anos` → `durante vinte anos` nos 3 níveis (`A1`, `A2`, `B1`), alinhando ao francês (`pendant vingt ans`) e à ficha canônica `BASTIEN` (`src/content/conversa/strasbourg.ts:145`).
2. **Eco do Henri em B1 (`src/content/strasbourg-winstub.ts:124`):** `ECOS_MATHIS.B1.henri` reescrito para `Mathis m’a dit que tu as commandé la tarte flambée. Elle est cuite au feu de bois, la meilleure de la ville.` / `O Mathis me disse que você pediu a tarte flambée. Ela é assada no forno a lenha, a melhor da cidade.`, removendo `"Il la fait au feu de bois"` e mantendo `who: 'henri'`, `if: 'mathis:winstub'`, tratamento `tu` e apóstrofo tipográfico `’` (21 palavras, dentro da régua B1).
3. **Horário da padaria alinhado em `6 h`:**
   - `src/content/interiores.ts:1282-1283` (`rouxInterior` › `roux-chevalet`, arquivo `comum` — mudança mínima autorizada): `Ouvert de 7 h à 19 h.` / `Aberto das 7h às 19h.` → `Ouvert de 6 h à 19 h.` / `Aberto das 6h às 19h.`.
   - `src/content/conversa/strasbourg.ts:28` (`ROUX.fatos`): `ouvert de 7 h à 19 h` → `ouvert de 6 h à 19 h`.
   - `src/content/strasbourg-horloge.ts:2`: comentário descritivo atualizado de `7 h à 19 h` para `6 h à 19 h`.
   - `src/core/conversa/strasbourg.test.ts:66-69`: asserções da lousa atualizadas para `6 h à 19 h` + teste de alinhamento triplo cena × lousa × ficha.
4. **Trilha (`fr.licao.jogo-strasbourg-00`):**
   - `src/content/strasbourg.ts` (`roux`, `lucie`, `bastien`): declarados os 12 `fr.lex.*` da conversa livre em `npc.curriculo` (4 por morador, seguindo o precedente de `src/content/kyoto.ts`). Conferido que `assuntos` (`src/main.ts:992`) e `linhasDeObjetivos` (`src/core/conversa/consulta.ts:112`) filtram apenas `.can.`/`tipo === 'can'`, não alterando previsões, fichas nem testes que congelam moradores.
   - `docs/curriculo/matriz-fr.md`: regenerado via `npm run curriculo`; linha 43 (`fr.licao.jogo-strasbourg-00`) passou de `—` para `strasbourg/morador:roux, strasbourg/morador:lucie, strasbourg/morador:bastien`.
   - `public/voz/manifest/strasbourg.json`: regenerado via `node scripts/vozes.mjs` (3 `pt` de `bastien_ecole` preservando o mesmo `id` + 1 clipe B1 `henri-uydzkt` sem mp3 pré-gravado).
5. **Testes determinísticos adicionados (sem navegador):**
   - `src/core/strasbourg-praca.test.ts`: tradução `vingt ans` ↔ `vinte anos` em A1/A2/B1 alinhada à ficha `BASTIEN`.
   - `src/core/strasbourg-moradores.test.ts`: `ECOS_MATHIS.B1.henri` sem `"Il la fait"`, com `"Elle est cuite au feu de bois"`, propagado em `henri_c2` e `henri_metier`.
   - `src/core/conversa/strasbourg.test.ts`: alinhamento triplo do horário `6 h` entre `roux_four`, `rouxInterior` (`roux-chevalet`) e `FICHAS_STRASBOURG.roux.fatos`.
   - `src/core/strasbourg-curriculo.test.ts`: `servidoPor`, `percursoDoIdioma` e `renderTrilhaHtml` apontando `Madame Roux, Lucie, Bastien` em `fr.licao.jogo-strasbourg-00`, e invariância de `.can.`/`assuntos`.

## Comandos executados e resultados

### 1. Testes direcionados (Strasbourg + Trilha + Caderno)
- Comando: `npx vitest run src/core/strasbourg-praca.test.ts src/core/strasbourg-moradores.test.ts src/core/conversa/strasbourg.test.ts src/core/conversa/strasbourg-revisao.test.ts src/core/strasbourg-curriculo.test.ts src/core/strasbourg-moradores-7.test.ts src/core/strasbourg-moradores-10.test.ts src/core/strasbourg-fios-novos.test.ts src/core/strasbourg-revisao.test.ts src/core/strasbourg-roux-theo.test.ts src/ui/trilha.test.ts src/ui/progresso.test.ts`
- Resultado: **12 passed (12) · 349 passed (349)** em 13.79s (exit 0).

### 2. Régua lexical, currículo e manifesto de vozes
- `npm run lexico -- henri_c2` → `Nada a corrigir em henri_c2.` (exit 0)
- `npm run lexico -- henri_metier` → `Nada a corrigir em henri_metier.` (exit 0)
- `npm run lexico -- bastien_ecole` → `Nada a corrigir em bastien_ecole.` (exit 0)
- `npm run lexico` → `Nós novos: dentro da régua.` (exit 0)
- `npm run curriculo -- --checar` → `matriz do currículo em dia` (exit 0)
- `node scripts/vozes.mjs` → `clipes 6814 · faltam 6808` (apenas `public/voz/manifest/strasbourg.json` atualizado; 0 mp3 existente em Strasbourg).

### 3. Verificação de zonas
- `npm run zonas -- --base mission/782 --zona cidade:strasbourg` → exit `1` reportando exclusivamente `comum: src/content/interiores.ts` (exceção mínima de 2 linhas em `roux-chevalet` explicitamente prevista na `#645` e `#787`; todos os outros 11 arquivos da parte estão em `cidade:strasbourg` ou `livre`).
- `npm run zonas -- --base origin/main --zona cidade:strasbourg` → exit `1` reportando `comum: src/content/interiores.ts` + os 4 arquivos de `cidade:cairo` herdados do PR `#803` em `mission/782`.

### 4. Verificação completa (`npm run check && npm run build`)
- **Código de saída:** `0`
- `node scripts/vozes.mjs --juntar`: `manifesto de vozes: 6814 clipes de 6 cidades → public/voz/manifest.json`
- `tsc -p .`: 0 erros
- `vitest run`: **259 passed (259) · 4036 passed | 1 skipped (4037)** (644.79s)
- `node scripts/peso.mjs`: `peso fixo por sessão: 7253 B ≈ 2072 tokens`
- `node scripts/curriculo.mjs --checar`: `matriz do currículo em dia`
- `node scripts/lista-alvo.mjs de --checar` e `--nivel A2 --checar`: `em dia`
- `node scripts/validar-entrega.mjs` e `node scripts/escala.mjs`: OK
- `npm run build`: cliente `dist/` (`built in 1.39s`) + servidor `dist-server/conversa.mjs` (`built in 455ms`).
