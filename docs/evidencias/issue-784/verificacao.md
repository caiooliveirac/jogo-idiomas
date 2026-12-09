# Evidências — Issue #784 (relacionada à #643)

Verificação da blindagem das 12 cenas "Heute ohne Hilfe!" (`<npc>_ohne`, `semGlosa: true`) de Freiburg contra vazamento da palavra-alvo no nó pai.

## 1. Cobertura de regressão (`src/core/freiburg-sem-glosa.test.ts`)

Comando:
```bash
npx vitest run src/core/freiburg-sem-glosa.test.ts src/core/sem-glosa.test.ts src/core/rev.test.ts
```

Resultado:
- `src/core/sem-glosa.test.ts`: 37/37 passaram
- `src/core/freiburg-sem-glosa.test.ts`: 5/5 passaram
  - Confirma cobertura exata das 12 cenas `semGlosa: true` de Freiburg (`hug_ohne`, `joris_ohne`, `yilmaz_ohne`, `meier_ohne`, `hoffmann_ohne`, `mia_ohne`, `sommer_ohne`, `lenz_ohne`, `seidel_ohne`, `vogt_ohne`, `nico_ohne`, `selin_ohne`).
  - Caso explícito de Selin (`selin_dia` → `selin_ohne`, A1/A2/B1) e Mia (`mia_c2` → `mia_ohne`, A1/A2/B1): convite visível e zero vazamento de `Café` ou `gewinnen`/`gewonnen`.
  - Varredura de calendário: 28 dias consecutivos × 3 períodos (8h, 15h, 21h), cobrindo dias da semana, `semana:par`/`semana:impar`, `semana:0..3` e flags de história nos 12 pares × 3 níveis (A1/A2/B1) → 0 vazamentos em falas exibidas, botões visíveis e replies não-fechantes.
  - Varredura de todas as flags `rev:` válidas de cada nó pai × 3 níveis → 0 vazamentos quando o convite está visível.
  - Prova de ocultação do convite `Heute ohne Hilfe!` nos 7 moradores cuja palavra-alvo tem fala `rev:` própria (`rev:tüte`, `rev:café`, `rev:nebenan`, `rev:schneien`, `rev:doktor`, `rev:maß`, `rev:kette`) nos níveis A1, A2 e B1.
- `src/core/rev.test.ts`: 8/8 passaram
- Total direcionado: **3 arquivos · 50 testes passaram (100%)**.

## 2. Régua lexical (`npm run lexico`)

```text
freiburg A1: 102 cenas, 877 falas, 5.7 palavras/fala, 99.3% na faixa do nível · palavras-alvo em uso: 102, em um lugar só 1, nunca ditas pelo jogador 5
freiburg A2: 102 cenas, 879 falas, 8.6 palavras/fala, 99% na faixa do nível · palavras-alvo em uso: 107, em um lugar só 1, nunca ditas pelo jogador 1
freiburg B1: 102 cenas, 881 falas, 11.2 palavras/fala, 98.9% na faixa do nível · palavras-alvo em uso: 106, em um lugar só 0, nunca ditas pelo jogador 3
Nós novos: dentro da régua.
```

## 3. Verificação completa e build (`npm run check && npm run build`)

- `node scripts/vozes.mjs --juntar`: 6808 clipes de 6 cidades → `public/voz/manifest.json`
- `tsc -p .`: 0 erros
- `vitest run`: **259 arquivos passaram · 4031 testes passaram** (1 skipped)
- `node scripts/peso.mjs`: OK
- `node scripts/curriculo.mjs --checar`: `matriz do currículo em dia`
- `node scripts/lista-alvo.mjs de --checar`: `lista-alvo de A1: em dia`
- `node scripts/lista-alvo.mjs de --nivel A2 --checar`: `lista-alvo de A2: em dia`
- `node scripts/validar-entrega.mjs`: OK
- `vite build`: concluído em 1.94s
- `vite build -c server/vite.config.ts`: concluído em 826ms

## 4. Conformidade de zona (`cidade:freiburg`)

Arquivos alterados/criados:
- `src/content/freiburg-cap2.ts` (`cidade:freiburg`)
- `src/content/freiburg-cap4.ts` (`cidade:freiburg`)
- `src/content/freiburg-cap6.ts` (`cidade:freiburg`)
- `src/content/freiburg-cap8.ts` (`cidade:freiburg`)
- `src/content/freiburg-cap9.ts` (`cidade:freiburg`)
- `src/content/freiburg-voltam.ts` (`cidade:freiburg`)
- `src/core/freiburg-sem-glosa.test.ts` (`cidade:freiburg`)
- `public/voz/manifest/freiburg.json` (`cidade:freiburg`)
- `docs/evidencias/issue-784/verificacao.md` (`livre`)

`src/content/freiburg.ts`, `src/core/sem-glosa.test.ts`, `public/voz/manifest/_base.json` e todos os arquivos de `motor`/`comum` permaneceram intocados.
