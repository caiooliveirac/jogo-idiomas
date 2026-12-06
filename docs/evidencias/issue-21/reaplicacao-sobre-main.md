# Reaplicação da missão 21 sobre origin/main d1b8051 (06/12/2026)

Base da main já absorvida pela mission/21 (squash #198): dc317d2. Delta da missão = diff dc317d2..mission/21 (bc33f04), reaplicado por cherry-pick 3-way sobre d1b8051.

## npm run check
 Test Files  76 passed (76)
      Tests  1156 passed (1156)
   Duration  126.45s (tests 89%, import 10%)

testTimeout da main: 30 s (vite.config.ts) — todos passaram, logo cada teste < 30 s.

## npm run build
dist/assets/calibracao-ui-C_Mr4IIA.js    2.54 kB │ gzip:   1.44 kB
dist/assets/index-BoP_k-5H.js            2.81 kB │ gzip:   1.36 kB
dist/assets/main-CRgPFUcn.js           476.21 kB │ gzip: 137.56 kB
dist/assets/input-4ybnGiIq.js          779.29 kB │ gzip: 278.75 kB
dist/assets/three-zOK7ew-1.js          793.18 kB │ gzip: 224.40 kB
✓ built in 604ms

## src/render/ vs main
0 arquivos diferentes (zero: render inteiro da main)

## Merge final rápido com origin/main 7b52192 (main andou 2 commits: #225, #226)
Sem conflitos; manifesto de voz regenerado de novo por `node --experimental-strip-types scripts/vozes.mjs` (sem API paga).
 Test Files  76 passed (76)
      Tests  1188 passed (1188)
   Duration  121.29s (tests 89%, import 11%)
npm run build: built in 595ms
