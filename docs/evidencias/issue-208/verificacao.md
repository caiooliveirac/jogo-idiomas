# Evidências — Issue #208 (missão #203, t1 conciliada com r2t1 / PR #219): Intervalo crescente, palavra-alvo nova e teto diário anti-repetição no elo

Data: 2026-12-06  
Branch: `agente/208-aplicar-intervalo-crescente-e-teto-diari` (merge com `mission/203` / `d777228`)

## 1. Regras e contratos aplicados
- `docs/pedagogia.md` (Princípio #3 / P-26): RPG ≠ proficiência; demonstração só sem ajuda e na 1ª tentativa; ajuda e repetição contam apenas como exposição (`0` demonstrado).
- `specs/elos-e-conquistas.md` (T-15, T-17, #203): elo sobe só com evidência nova em calendário real (`diaDe(clock)`), nunca no relógio 12×, nunca cai e nunca tranca conteúdo.
- Conciliação `t1` (#208) + `r2t1` (#212 / PR #219):
  1. **Teto diário por par (`dia` + `pares`):** no máximo 1 demonstração por `(lang, alvo, skill)` (ou `(lang, cena)` na assinatura posicional) por dia real; bloqueio nunca consome o par e relógio andando para trás (`diff < 0`) nunca limpa `pares` nem regride `dia`.
  2. **Intervalo crescente (`ELO_INTERVALOS` / `INTERVALOS_ELO = [1, 3, 7, 14]`):** aplicado tanto por frase exata normalizada / alvo sem frase (`frases`: impede farmar `"Nein, danke."` entre moradores ou repetir `vocab:`/barco/encomenda) quanto por cena (`historico`: impede contornar a espera da mesma cena trocando só o jeito de pedir a mesma palavra).
  3. **Exceção por palavra-alvo nova na cena (`palavras` + `chavePalavra`):** dentro do intervalo da cena (em outro dia real), conta uma vez se trouxer uma palavra-alvo do léxico ainda não demonstrada no idioma, sem reiniciar o intervalo da cena.
  4. **Perfil e retrocompatibilidade:** bloqueio registra só exposição (`applyExposureByLang`); saves pré-#197 e PR #197 (`dia` + `cenas` → `historico`) nunca rebaixam; `normalizeEloHero` é defensiva, clona profundamente e é estritamente idempotente.
- `AGENTS.md` §5: `src/core/` sem DOM, zero API paga em runtime, `docs/vault-patch.md` dentro do teto de 4096 B (`4028 B / 4096 B`).

## 2. Alterações conciliadas no código
| Arquivo | Mudança principal |
|---|---|
| `src/core/elos.ts` | Unificação de `EloHero` (`pontos`, `dia?`, `pares?`, `historico?`, `palavras?`, `frases?`, `cenas?` legado), `ELO_INTERVALOS = [1, 3, 7, 14]` (+ alias `INTERVALOS_ELO`), `intervaloEloDias`, `diasEntre` (via `Date.UTC` com validação de calendário), `normalizarFraseElo`, `chavePalavra`, `migrarDiaECenas`, `normalizeEloHero` (pura, defensiva e idempotente) e `somarAoElo` com sobrecarga para `SomarAoEloInput` e assinatura posicional legada. |
| `src/core/pedagogia.ts` | Helpers puros `applyExposure` e `applyExposureByLang` para registrar apenas exposição (`exposicao` e `ultimo`) em repetições bloqueadas, preservando `scoreEvidence`, `applyEvidence` e `applyEvidenceByLang`. |
| `src/core/rpg.ts` | `normalizeHero` sanitiza `h.elo` via `normalizeEloHero`, omitindo o campo quando ausente/vazio (cópia profunda). |
| `src/core/game.ts` | `recordEvidence(g, ev, meta?)` centraliza evidência + `somarAoElo` + aviso de marco de elo (sem misturar `provaElo` entre idiomas/cidades); `escolher` passa `alvo`, `cena`, `frase` e `palavras` (via `palavrasAlvo`); `recordWordsFromText` passa `alvo: 'vocab:' + e.key`; `grab` passa `alvo: ch.id`. |
| `src/core/encomendas.ts` | `applyEvidenceToGame` delega para `recordEvidence(g, ev, { alvo: ev.challengeId })`, integrando encomendas ao `hero.elo`. |
| `src/core/elos.test.ts` | Suíte expandida e conciliada com **16 testes**, cobrindo toda a matriz de t1 (#208) e r2t1 (#212). |
| `docs/vault-patch.md` | Linha de `specs/elos-e-conquistas.md` conciliada dentro do orçamento (`4028 B / 4096 B`), com referência de teste validada por `scripts/peso.mjs`. |

## 3. Resultados de verificação

### 3.1 Suíte de testes de elo (`npx vitest run src/core/elos.test.ts`)
- **Status:** PASS (`1 passed`, `16 passed (16)`, 152 ms).
- **Progressão verificada em fluxo real:**
  - `hug_dia` (A2 e B1), repetindo `"Wie immer, bitte."` nos dias 0..11:
    - Elo / `fala.demonstrado`: `[1, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4]` (sobe nos dias 0, 1, 4 e 11; bloqueado no mesmo dia real mesmo após +2h reais = +24h no relógio do mundo 12×).
    - `fala.exposicao`: `1..12` (continua registrando exposição em todos os dias).
    - Dia 5 (dentro da espera de 7 dias): `"Ich nehme einen Nusszopf."` (palavra-alvo nova `de:nusszopf`) sobe o elo para `4`; repetir `"Ich nehme einen Nusszopf."` no dia 6 fica bloqueado (mantendo exposição) porque a palavra já não é nova e a cena segue na espera de 7 dias.
  - `hug_ohne` (A1), repetindo `"Eine Tüte, bitte."` nos dias 0..11:
    - Elo: `[2, 4, 4, 4, 6, 6, 6, 6, 6, 6, 6, 8]` (1 `vocab:de:tüte` + 1 `fala` nos dias 0, 1, 4 e 11; 0 ao repetir no mesmo dia).
    - Dia 2: reformular na mesma cena com a mesma palavra já conhecida (`"Ich brauche eine Tüte."`) não fura a espera de 3 dias e registra só exposição; recuperar outra palavra-alvo (`vocab:de:brezel` em `hug_tuete`) sobe vocabulário, fala e elo (`+2 -> 6`).
  - Anti-farming entre moradores (`nico_dia`, `yilmaz_dia`, `hoffmann_dia` com `"Nein, danke."`), teto diário no mesmo par, `grab`, encomenda cross-cidade (`weber-alsacia`), saves pré-#197 e PR #197 (migração para `historico` e round-trip idempotente): todos verdes.

### 3.2 Verificação completa (`npm run check && npm run build`)
- `tsc -p .`: PASS (0 erros).
- `vitest run`: PASS — **61 arquivos, 625 testes passados (0 falhas)**.
  - Inclui `elos.test.ts` (16), `sem-glosa.test.ts` (5), `theo-bis.test.ts` (30), `encomendas-revisao.test.ts` (25), `encomendas.test.ts` (13), `encomendas-hug.test.ts` (11), `pedagogia.test.ts` (31), `memoria.test.ts` (20), `turista.test.ts` (19), `rpg.test.ts` (6).
- `node scripts/peso.mjs`: PASS — `docs/vault-patch.md: 4028 B / 4096 B`; `patch/specs/elos-e-conquistas.md: 310 B / 1638 B`; peso fixo por sessão `6389 B`.
- `node scripts/validar-entrega.mjs`: PASS — 2 cidades, 1 quest, 5 desafios, 0 referências a APIs pagas em `src/` (164 arquivos), 47 links relativos íntegros.
- `node scripts/escala.mjs`: PASS — todas as métricas geométricas e de circuito `OK`.
- `npm run build` (`vite build && node scripts/escala.mjs --json > dist/escala.json`): PASS — 125 módulos transformados, build em 620 ms.

## 4. Verificação dos blocos prontos para o vault
- `specs/elos-e-conquistas.md`: **1550 B / 1638 B** (`≤ 1,6 KB`), 3 referências `` `elos.test.ts › ...` `` conferidas contra `src/core/elos.test.ts`.
- `handoffs/2026-12-06-gemini-elo-anti-repeticao.md`: **909 B / 1024 B** (`≤ 1 KB`), 5 linhas.
- Acesso ausente neste container: clone local `~/Idiomas/Idiomas` inexistente e sem acesso de escrita ao GitHub (`caiooliveirac/jogo-idiomas-vault`).
