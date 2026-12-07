# Evidências de verificação — Issue #301 (Norte curricular em Freiburg)

Data: 07/12/2026  
Branch: `agente/301-marcar-norte-curricular-em-freiburg-e-at`

## Métricas consolidadas

- **Cenas de Freiburg marcadas:** 76 / 76 (13 arquivos: `freiburg.ts`, `freiburg-moradores.ts`, `freiburg-krokodil.ts`, `freiburg-mosaik.ts`, `freiburg-cap2.ts`, `freiburg-cap3.ts`, `freiburg-cap4.ts`, `freiburg-cap6.ts`, `freiburg-cap7.ts`, `freiburg-cap8.ts`, `freiburg-cap9.ts`, `freiburg-haruto.ts`, `provas-elo.ts` apenas em `PROVA_HUG`).
- **Moradores de Freiburg marcados:** 16 / 16 (`freiburg.npcs`).
- **Itens distintos declarados (`servidoPor`):** 102 itens do currículo `de` (`de-2026.12.1`).
- **Lições jogáveis cobertas na trilha:** 25 / 25 (todos os 12 capítulos do *Netzwerk neu A1*, os 12 capítulos do *Netzwerk neu A2* e o bloco local `jogo-freiburg`), sem nenhuma lição com "Ainda sem cena nesta cidade".
- **Erros em `conferirNorte(world.cities.freiburg.content, CURRICULOS.de)`:** 0.
- **Alterações em `src/content/curriculo/de.ts`:** nenhuma (todas as formas previstas em `t1` casaram naturalmente sem necessidade de ajustes nem criação de itens extras).
- **Alterações fora de escopo:** 0 linhas em Strasbourg (`strasbourg*.ts`, `PROVA_HENRI`, `EXTRAS_STRASBOURG`) e 0 linhas em Kyoto (`kyoto.ts`, `kyoto-licoes/`).
- **Reescrita de falas, escolhas, produções ou glosas em Freiburg:** 0 linhas (verificado via `git diff src/content/freiburg*.ts src/content/provas-elo.ts`).

## Cobertura declarada por lição (`servidoPor`)

| Lição | Seção | Nível | Itens declarados | Cenas e moradores |
|---|---|---|---:|---:|
| `de.licao.netzwerk-neu-a1-01` | Kapitel 1 (Guten Tag!) | A1 | 7/9 | 23 |
| `de.licao.netzwerk-neu-a1-02` | Kapitel 2 (Freunde, Kollegen und ich) | A1 | 5/8 | 23 |
| `de.licao.netzwerk-neu-a1-03` | Kapitel 3 (In Hamburg) | A1 | 8/8 | 28 |
| `de.licao.netzwerk-neu-a1-04` | Kapitel 4 (Guten Appetit!) | A1 | 6/6 | 26 |
| `de.licao.netzwerk-neu-a1-05` | Kapitel 5 (Alltag und Familie) | A1 | 7/7 | 21 |
| `de.licao.netzwerk-neu-a1-06` | Kapitel 6 (Zeit mit Freunden) | A1 | 5/7 | 14 |
| `de.licao.netzwerk-neu-a1-07` | Kapitel 7 (Arbeitsalltag) | A1 | 5/6 | 14 |
| `de.licao.netzwerk-neu-a1-08` | Kapitel 8 (Fit und gesund) | A1 | 5/5 | 8 |
| `de.licao.netzwerk-neu-a1-09` | Kapitel 9 (Meine Wohnung) | A1 | 3/5 | 8 |
| `de.licao.netzwerk-neu-a1-10` | Kapitel 10 (Studium und Beruf) | A1 | 5/5 | 15 |
| `de.licao.netzwerk-neu-a1-11` | Kapitel 11 (Die Jacke gefällt mir!) | A1 | 5/5 | 12 |
| `de.licao.netzwerk-neu-a1-12` | Kapitel 12 (Ab in den Urlaub!) | A1 | 3/5 | 13 |
| `de.licao.netzwerk-neu-a2-01` | Kapitel 1 (Und was machst du?) | A2 | 2/4 | 5 |
| `de.licao.netzwerk-neu-a2-02` | Kapitel 2 (Nach der Schulzeit) | A2 | 2/4 | 5 |
| `de.licao.netzwerk-neu-a2-03` | Kapitel 3 (Immer online?) | A2 | 3/4 | 6 |
| `de.licao.netzwerk-neu-a2-04` | Kapitel 4 (Große und kleine Gefühle) | A2 | 3/4 | 8 |
| `de.licao.netzwerk-neu-a2-05` | Kapitel 5 (Leben in der Stadt) | A2 | 4/5 | 17 |
| `de.licao.netzwerk-neu-a2-06` | Kapitel 6 (Arbeitswelten) | A2 | 3/4 | 4 |
| `de.licao.netzwerk-neu-a2-07` | Kapitel 7 (Ganz schön mobil) | A2 | 3/4 | 5 |
| `de.licao.netzwerk-neu-a2-08` | Kapitel 8 (Gelernt ist gelernt!) | A2 | 3/4 | 16 |
| `de.licao.netzwerk-neu-a2-09` | Kapitel 9 (Sportlich, sportlich) | A2 | 3/4 | 6 |
| `de.licao.netzwerk-neu-a2-10` | Kapitel 10 (Zusammen leben) | A2 | 3/4 | 7 |
| `de.licao.netzwerk-neu-a2-11` | Kapitel 11 (Wie die Zeit vergeht!) | A2 | 2/4 | 3 |
| `de.licao.netzwerk-neu-a2-12` | Kapitel 12 (Gute Unterhaltung!) | A2 | 3/4 | 11 |
| `de.licao.jogo-freiburg-00` | Freiburg · pronúncia e registro | A1 | 4/4 | 21 |
| `de.licao.goethe-a1-db-01` | Durchführungsbestimmungen A1 (`foraDoChat`) | A1 | 0/4 | 0 |
| `de.licao.goethe-a2-db-02` | Durchführungsbestimmungen A2 (`foraDoChat`) | A2 | 0/1 | 0 |
| `de.licao.goethe-a1-wl-01` | Wortliste A1 (`foraDoChat`) | A1 | 0/1 | 0 |
| `de.licao.goethe-a2-wl-02` | Wortliste A2 (`foraDoChat`) | A2 | 0/1 | 0 |

## Comandos executados e resultados

1. `npm run curriculo` → regenerou `docs/curriculo/matriz.md` com as colunas "Cenas e moradores" e "Cenas que seguem" preenchidas para Freiburg (sem alterar os outros idiomas).
2. `npx vitest run src/core/curriculo.test.ts src/ui/trilha.test.ts` → **2 arquivos, 27 testes aprovados** (incluindo `de: ids, fontes e seções válidos`, `freiburg: toda cena declara itens reais do currículo e usa as formas deles`, `Freiburg: cenas e moradores servem compras, placas, profissões, tratamento du/Sie e prova de elo` e `Freiburg: renderiza a trilha de alemão com lições reais e mostra onde praticar com moradores e spots`).
3. `npm run check` → **100% verde**:
   - `tsc -p .`: sem erros;
   - `vitest run`: **73 arquivos, 817 testes aprovados**;
   - `node scripts/peso.mjs`: OK (`7033 B ≈ 2009 tokens`);
   - `node scripts/curriculo.mjs --checar`: `matriz do currículo em dia`;
   - `node scripts/validar-entrega.mjs` e `node scripts/escala.mjs`: OK.
4. `npm run build` → **100% verde** (`vite build` cliente em 720 ms + `dist/escala.json` + `vite build -c server/vite.config.ts` SSR em 164 ms).
