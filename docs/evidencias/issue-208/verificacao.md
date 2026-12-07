# Evidências — Issue #208 (missão #203, t1 conciliada com r2t1 / PR #219 e r2t2 / PR #227): Intervalo crescente, palavra-alvo nova e teto diário anti-repetição no elo

Data: 2026-12-06  
Branch: `agente/208-aplicar-intervalo-crescente-e-teto-diari` (merge com `mission/203` / `6a58479`)

## 1. Regras e contratos aplicados
- `docs/pedagogia.md` (Princípio #3 / P-26): RPG ≠ proficiência; demonstração só sem ajuda e na 1ª tentativa; ajuda e repetição contam apenas como exposição (`0` demonstrado).
- `specs/elos-e-conquistas.md` (T-15, T-17, #203): elo sobe só com evidência nova em calendário real (`diaDe(clock)`), nunca no relógio 12×, nunca cai e nunca tranca conteúdo.
- Conciliação `t1` (#208) + `r2t1` (#212 / PR #219) + `r2t2` (#220 / PR #227):
  1. **Teto diário por par (`dia` + `pares`) e por cena (`ultimo`):** no máximo 1 demonstração por `(lang, alvo, skill)` e por `(lang, cena)` por dia real — inclusive quando uma cena conta por palavra-alvo nova no meio do intervalo (`EloCena.ultimo`); bloqueio nunca consome o par nem palavras novas, e relógio andando para trás (`diff < 0` ou `<= ultimo`) nunca pontua, nunca limpa `pares` e nunca regride `dia`.
  2. **Intervalo crescente (`ELO_INTERVALOS` / `INTERVALOS_ELO = [1, 3, 7, 14]`):** aplicado tanto por frase exata normalizada / alvo sem frase (`frases`: impede farmar `"Nein, danke."` entre moradores ou repetir `vocab:`/barco/encomenda) quanto por cena (`historico`: impede contornar a espera da mesma cena trocando só o jeito de pedir a mesma palavra).
  3. **Exceção por palavra-alvo nova na cena (`palavras` + `chavePalavra`):** dentro do intervalo da cena (em outro dia real), conta uma vez se trouxer uma palavra-alvo do léxico ainda não demonstrada no idioma, registrando `ultimo` sem reiniciar `dia`/`vezes` da cena (e limpando `ultimo` quando o intervalo normal avança).
  4. **Robustez, perfil e retrocompatibilidade:** bloqueio registra só exposição (`applyExposureByLang`); `diasEntre` usa `parseDiaUTC` com verificação de round-trip (rejeita datas impossíveis como `2026-02-29`/`2026-02-30` retornando `NaN`); `normalizeEloHero` valida `typeof v === 'number'` com `Number.isFinite` e `round2`, canoniza `palavras` via `normalizarChaveSalva`, bloqueia chaves proibidas (`__proto__`/`constructor`/`prototype`), clona profundamente (inclusive `ultimo`) e é estritamente idempotente; saves pré-#197 e PR #197 (`dia` + `cenas` → `historico`) nunca rebaixam.
- `AGENTS.md` §5: `src/core/` sem DOM, zero API paga em runtime, `docs/vault-patch.md` dentro do teto de 4096 B (`4038 B / 4096 B`).

## 2. Alterações conciliadas no código
| Arquivo | Mudança principal |
|---|---|
| `src/core/elos.ts` | Unificação de `EloHero` (`pontos`, `dia?`, `pares?`, `historico?` com `EloCena.ultimo?`, `palavras?`, `frases?`, `cenas?` legado), `ELO_INTERVALOS = [1, 3, 7, 14]` (+ alias `INTERVALOS_ELO`), `intervaloEloDias`, `diasEntre` (`number`, `NaN` para datas inválidas/impossíveis via `parseDiaUTC`), `normalizarFraseElo`, `chavePalavra`, `normalizarChaveSalva`, `migrarDiaECenas` (limpando `ultimo` obsoleto), `normalizeEloHero` (pura, defensiva, clonagem profunda e idempotente), `pontosDoElo` (proteção contra chaves proibidas e valores não finitos) e `somarAoElo` com sobrecarga para `SomarAoEloInput` e assinatura posicional legada. |
| `src/core/pedagogia.ts` | Helpers puros `applyExposure` e `applyExposureByLang` para registrar apenas exposição (`exposicao` e `ultimo`) em repetições bloqueadas, preservando `scoreEvidence`, `applyEvidence` e `applyEvidenceByLang`. |
| `src/core/rpg.ts` | `normalizeHero` sanitiza `h.elo` via `normalizeEloHero`, omitindo o campo quando ausente/vazio (cópia profunda). |
| `src/core/game.ts` | `recordEvidence(g, ev, meta?)` centraliza evidência + `somarAoElo` + aviso de marco de elo (sem misturar `provaElo` entre idiomas/cidades); `escolher` passa `alvo`, `cena`, `frase` e `palavras` (via `palavrasAlvo`); `recordWordsFromText` passa `alvo: 'vocab:' + e.key`; `grab` passa `alvo: ch.id`. |
| `src/core/encomendas.ts` | `applyEvidenceToGame` delega para `recordEvidence(g, ev, { alvo: ev.challengeId })`, integrando encomendas ao `hero.elo`. |
| `src/core/elos.test.ts` | Suíte consolidada com **20 testes**, cobrindo toda a matriz de t1 (#208), r2t1 (#212) e r2t2 (#220). |
| `docs/vault-patch.md` | Linha de `specs/elos-e-conquistas.md` conciliada dentro do orçamento (`4038 B / 4096 B`), preservando a referência de teste validada por `scripts/peso.mjs`. |

## 3. Resultados de verificação

### 3.1 Suíte focada (`npx vitest run src/core/elos.test.ts src/core/sem-glosa.test.ts`)
- **Status:** PASS (`2 passed`, `25 passed (25)` — 20 em `elos.test.ts` + 5 em `sem-glosa.test.ts`).
- **Progressão e regressões verificadas:**
  - `hug_dia` (A2 e B1), repetindo `"Wie immer, bitte."` nos dias 0..11: elo e `fala.demonstrado` = `[1, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4]`, `fala.exposicao` = `1..12`; bloqueado no mesmo dia mesmo após +24h no relógio 12×; Nusszopf (palavra nova) no dia 5 sobe para 4 e repetir no dia 6 fica bloqueado.
  - `hug_ohne` (A1), repetindo `"Eine Tüte, bitte."` nos dias 0..11: elo = `[2, 4, 4, 4, 6, 6, 6, 6, 6, 6, 6, 8]`; em 8 dias seguidos fica em 6 pontos (Bronze, abaixo de Prata = 8), sem falso aviso de promoção e sem `prova para Prata` no caderno (inclusive quando o perfil tem `demonstrado` alto).
  - Rituais com dois cardápios (`yilmaz_dia` e `selin_dia` por 8 dias alternando palavras já conhecidas): `yilmaz_dia` soma `[sim, sim, não, não, sim, não, não, não]` = 3 pontos (`exposicao = 8`, `demonstrado = 3`); `selin_dia` soma `[sim, não, sim, não, não, não, sim, não]` = 3 pontos (ambos ficam em Bronze).
  - Mesmo dia real e relógio atrasado bloqueados mesmo com palavra-alvo nova (sem consumir a palavra nova, inclusive trocando `fala` ↔ `escrita`, via `EloCena.ultimo`); datas impossíveis (`2026-02-29`, `2026-02-30`, `2026-04-31`, `2026-13-01`, `2026-00-10`, `ontem`, `''`), bissexto, DST, valores não finitos (`NaN`, `Infinity`) e isolamento `de` vs `fr`.
  - Anti-farming entre moradores (`nico_dia`, `yilmaz_dia`, `hoffmann_dia` com `"Nein, danke."`), teto diário no mesmo par, `grab`, encomenda cross-cidade (`weber-alsacia`), saves pré-#197, PR #197, round-trip idempotente com clonagem profunda e fallback seguro contra corrupção.

### 3.2 Verificação completa (`npm run check && npm run build`)
- `tsc -p .`: PASS (0 erros).
- `vitest run`: PASS — **61 arquivos, 629 testes passados (0 falhas)**.
  - Inclui `elos.test.ts` (20), `sem-glosa.test.ts` (5), `theo-bis.test.ts` (30), `encomendas-revisao.test.ts` (25), `encomendas.test.ts` (13), `encomendas-hug.test.ts` (11), `pedagogia.test.ts` (31), `memoria.test.ts` (20), `turista.test.ts` (19), `rpg.test.ts` (6).
- `node scripts/peso.mjs`: PASS — `docs/vault-patch.md: 4038 B / 4096 B`; `patch/specs/elos-e-conquistas.md: 320 B / 1638 B`; peso fixo por sessão `6389 B`.
- `node scripts/validar-entrega.mjs`: PASS — 2 cidades, 1 quest, 5 desafios, 0 referências a APIs pagas em `src/` (164 arquivos), 47 links relativos íntegros.
- `node scripts/escala.mjs`: PASS — todas as métricas geométricas e de circuito `OK`.
- `npm run build` (`vite build && node scripts/escala.mjs --json > dist/escala.json`): PASS — 125 módulos transformados, build em 865 ms.

## 4. Verificação dos blocos prontos para o vault
- `specs/elos-e-conquistas.md`: **1629 B / 1638 B** (`≤ 1,6 KB`), com 3 referências `` `elos.test.ts › ...` `` conferidas contra `src/core/elos.test.ts`.
- `handoffs/2026-12-06-gemini-elo-anti-repeticao.md`: **971 B / 1024 B** (`≤ 1 KB`), 5 linhas.
- Acesso ausente neste container: clone local `~/Idiomas/Idiomas` inexistente e sem acesso de escrita ao GitHub (`caiooliveirac/jogo-idiomas-vault`).
