# Evidências #663 (sem navegador)

```
 Test Files  3 passed (3)
      Tests  46 passed (46)
 Test Files  214 passed (214)
      Tests  3501 passed (3501)
npm run build=0
npm run check=0
```

## Build (dist)
```
dist/index.html: 52510 B (12415 B gzip) — cartão + CSS crítico + micro-script inline
dist/assets/index-Dq1enCH8.js (src/entry.ts): 8094 B (3726 B gzip), sem three
"three" no chunk de entrada: só o nome do arquivo na lista de preload do Vite (assets/three-*.js), o código da biblioteca não entra
```
