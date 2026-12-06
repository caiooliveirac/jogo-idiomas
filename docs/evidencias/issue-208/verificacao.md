# Evidências — Issue #208 (missão #203, t1): Intervalo crescente e teto diário anti-repetição no elo

Data: 2026-12-06  
Branch: `agente/208-aplicar-intervalo-crescente-e-teto-diari`

## 1. Regras e contratos aplicados
- `docs/pedagogia.md` (Princípio #3 / P-26): RPG ≠ proficiência; demonstração só sem ajuda e na 1ª tentativa; ajuda e repetição contam apenas como exposição.
- `specs/elos-e-conquistas.md` (T-15, T-17, #203): elo sobe só com evidência nova (teto diário por `(lang, alvo, skill)` + intervalo crescente `1, 3, 7, 14, 30` dias reais em calendário real `diaDe(clock)`), nunca cai e nunca tranca conteúdo.
- `src/core/tempo.ts`: espaçamento usa exclusivamente calendário real (`clock(s)`), nunca o relógio do mundo 12× (`agoraJogo`).
- `AGENTS.md` §5: `src/core/` sem DOM, zero API paga em runtime, `docs/vault-patch.md` preservado dentro do teto de 4096 B (3655 B).

## 2. Alterações no código
| Arquivo | Mudança principal |
|---|---|
| `src/core/elos.ts` | Evolução de `EloHero` (`pontos`, `dia?`, `pares?`, `frases?`, `cenas?` legado), `INTERVALOS_ELO = [1, 3, 7, 14, 30]`, `intervaloEloDias`, `diasEntre` (via `Date.UTC`, imune a DST e `diff < 0`), `normalizarFraseElo` (NFC, minúsculas, apóstrofos, preserva `ü`/`ß`), `normalizeEloHero` (pura e idempotente), `somarAoElo` com teto diário por par + intervalo crescente e compatibilidade com `cenas` legado do PR #197. |
| `src/core/pedagogia.ts` | Novos helpers puros `applyExposure` e `applyExposureByLang` para registrar apenas exposição (`exposicao` e `ultimo`) quando uma demonstração é bloqueada por repetição, mantendo `scoreEvidence`, `applyEvidence` e `applyEvidenceByLang` intactas. |
| `src/core/rpg.ts` | `normalizeHero` agora sanitiza `h.elo` via `normalizeEloHero` e omite o campo quando ausente/vazio (cópia profunda, sem compartilhar referências). |
| `src/core/game.ts` | Centralização do fluxo evidência + elo + aviso de marco em `recordEvidence(g, ev, meta?)`; remoção da chamada agregada antiga em `choose()`; `recordWordsFromText` passa `alvo: 'vocab:' + e.key`, `escolher` passa `alvo: city:node` + `frase: ownWords`, `grab` passa `alvo: ch.id`; aviso menciona `g.city.provaElo` apenas quando `ev.lang === g.city.lang`. |
| `src/core/encomendas.ts` | `applyEvidenceToGame` delega para `recordEvidence(g, ev, { alvo: ev.challengeId })`, integrando encomendas ao `hero.elo` e ao aviso de subida de elo sem misturar cidades/idiomas. |
| `src/core/elos.test.ts` | Expansão para 13 testes cobrindo `normalizarFraseElo`, `diasEntre` (DST/bissexto/`diff < 0`), `somarAoElo`, fluxo real de `hug_dia` (A2/B1) e `hug_ohne` (A1) por 12 dias reais, mesma frase entre moradores (`nico_dia`/`yilmaz_dia`/`hoffmann_dia`), teto diário por par, `grab`, encomenda cross-cidade (`weber-alsacia`), saves pré-#197, saves PR #197 e round-trip idempotente. |

## 3. Resultados de verificação

### 3.1 Suíte de testes de elo (`npx vitest run src/core/elos.test.ts`)
- **Status:** PASS (`1 passed`, `13 passed (13)`, 129 ms).
- **Progressão verificada em fluxo real:**
  - `hug_dia` (A2 e B1), repetindo `"Wie immer, bitte."` nos dias 0..11:
    - Elo / `fala.demonstrado`: `[1, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4]` (sobe nos dias 0, 1, 4 e 11; bloqueado nos dias 2–3 e 5–10; também bloqueado no mesmo dia real após +2h reais = +24h no relógio do mundo 12×).
    - `fala.exposicao`: `1..12` (continua registrando exposição em todos os dias).
    - Dizer `"Ich nehme einen Nusszopf."` no dia 2 (com `"Wie immer, bitte."` bloqueada): sobe elo para `3`.
  - `hug_ohne` (A1), repetindo `"Eine Tüte, bitte."` nos dias 0..11:
    - Elo: `[2, 4, 4, 4, 6, 6, 6, 6, 6, 6, 6, 8]` (1 `vocab:de:tüte` + 1 `fala` nos dias 0, 1, 4 e 11).
    - `fala.exposicao` e `vocabulario.exposicao`: `1..12`.
    - Dizer `"Ich brauche eine Tüte."` no dia 2: `vocab:de:tüte` segue em espera, mas `fala` sobe (+1 → elo `5`).
    - Recuperar outra palavra-alvo (`vocab:de:brezel` em `hug_tuete`) no dia 2: sobe `vocabulario` e `fala` (+2 → elo `6`).

### 3.2 Verificação completa (`npm run check && npm run build`)
- `tsc -p .`: PASS (0 erros).
- `vitest run`: PASS — **61 arquivos, 622 testes passados (0 falhas)**.
  - Inclui `elos.test.ts` (13), `sem-glosa.test.ts` (5), `theo-bis.test.ts` (30), `encomendas-revisao.test.ts` (25), `encomendas.test.ts` (13), `encomendas-hug.test.ts` (11), `pedagogia.test.ts` (31), `memoria.test.ts` (20), `turista.test.ts` (19), `rpg.test.ts` (6).
- `node scripts/peso.mjs`: PASS — `docs/vault-patch.md: 3655 B / 4096 B` (intacto); peso fixo por sessão `6389 B`.
- `node scripts/validar-entrega.mjs`: PASS — 2 cidades, 1 quest, 5 desafios, 0 referências a APIs pagas em `src/` (164 arquivos), 47 links relativos íntegros.
- `node scripts/escala.mjs`: PASS — todas as métricas geométricas e de circuito `OK`.
- `npm run build` (`vite build && node scripts/escala.mjs --json > dist/escala.json`): PASS — 125 módulos transformados, build em 812 ms.

## 4. Verificação dos blocos prontos para o vault
- `specs/elos-e-conquistas.md`: **1579 B / 1638 B** (`≤ 1,6 KB`), 4 referências `` `elos.test.ts › ...` `` conferidas contra `src/core/elos.test.ts`.
- `handoffs/2026-12-06-gemini-elo-anti-repeticao.md`: **822 B / 1024 B** (`≤ 1 KB`), 5 linhas.
- Acesso ausente neste container: clone local `~/Idiomas/Idiomas` inexistente e sem acesso de escrita ao GitHub (`caiooliveirac/jogo-idiomas-vault`).
