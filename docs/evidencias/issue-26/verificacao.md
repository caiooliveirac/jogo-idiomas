# Evidências — Issue #26 (Parte t3 da missão #21)

**Regras aplicadas:** Regra 5 e Regra 12 (`Refs #7`, `docs/direcao.md`).  
**Verificação sem navegador:** conforme política do projeto (05/12/2026), validação feita por código, testes unitários determinísticos e build de produção.

## Métricas da base canônica (`src/content/data/conhecimento.json`)

| Cidade | Idioma | Intenções canônicas | Sempre ativas | Condicionadas (`ifFlag`) | Perfis de NPC |
|---|---:|---:|---:|---:|---:|
| Freiburg (`freiburg`) | `de` | **14** | 12 | 2 (`devolvido`, `pista:jonas`) | **9** (`lena`, `hug`, `jonas`, `passant`, `hanna`, `opa`, `klara`, `lukas`, `weber`) |
| Strasbourg (`strasbourg`) | `fr` | **8** | 7 | 1 (`pista:weber`) | **4** (`roux`, `henri`, `camille`, `theo`) |
| **Total** | `pt`/`de`/`fr` | **22** | **19** | **3** | **13** |

## Resultados dos comandos de verificação

### 1. `npm run check`
- `tsc -p .`: 0 erros (strict mode).
- `vitest run`: **12 arquivos / 123 testes passaram** (0 falhas):
  - `src/core/conhecimento.test.ts`: 9 testes passaram (integridade da base, zero contradição Guia × NPC nos níveis A1/A2/B1, admissão honesta + encaminhamento + diário quando NPC não sabe, rejeição de perguntas desconhecidas sem inventar fatos, normalização `pt`/`de`/`fr` e `ß -> ss`, flags `ifFlag` positivas e negadas, sugestões por NPC/cidade).
  - `src/core/diario.test.ts`: 5 testes passaram (schema v1, imutabilidade, deduplicação por `id`, resolução de pistas, filtro por cidade, `travelCluesFromDiary`, normalização segura de payloads corrompidos).
  - `src/ui/guia.test.ts`: 5 testes passaram (abas Guia/FAQ e Diário, escape XSS em todos os campos, `alvo-toque` ≥ 44px, encaminhamento claro no bloco fora de missão, controlador `createGuideController` gravando no diário).
- `node scripts/peso.mjs`: `3.5 KB ≈ 1014 tokens` (dentro do orçamento).

### 2. `npm run build`
- `vite build`: `✓ built in 252ms` (33 módulos transformados, sem erros).

### 3. Pureza e fronteira de paralelismo
- `src/core/conhecimento.ts` e `src/core/diario.ts`: zero imports ou referências a DOM, `three`, áudio ou APIs de rede/IA paga.
- Arquivos intocados (fronteira de paralelismo respeitada): `index.html`, `src/main.ts`, `src/core/game.ts`, `src/content/freiburg*`, `src/content/strasbourg*`, `src/ui/hud.ts`.
