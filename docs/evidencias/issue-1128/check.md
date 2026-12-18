# Verificação completa — #1128

Rodado uma vez, no fim, sobre o commit `65cf536b` (correção + testes):
`npm run check > check.log; npm run build > build.log`. As duas etapas saíram com **0**.

## `npm run check` → `CHECK_EXIT:0`

Etapas: vozes, índice de ativos, `tsc -p .`, `vitest run`, peso, currículo, lista-alvo A1/A2, validar-entrega, escala.

```
 Test Files  336 passed (336)
      Tests  5941 passed | 1 expected fail | 4 skipped (5946)
   Duration  371.03s
peso fixo por sessão: 7236 B ≈ 2067 tokens (sem contrato sob demanda)
matriz do currículo em dia
lista-alvo de A1: em dia
lista-alvo de A2: em dia
Encomendas validadas: 2 · variantes: 4
Descobertas validadas: 2 · variantes: 6
Tarefas comunicativas validadas: 2 (2 cidade(s); variação: 0, pós-problema: 0)
Calibração 3D • metros, segundos e frações da tela • 30 Hz
...
OK    percursoCompleto (390×844) 1.0000 [1, 1]
CHECK_EXIT:0
```

## `npm run build` → `BUILD_EXIT:0`

Etapas: vozes, assets mobile, `vite build` (cliente), escala e metas em JSON, `vite build -c server/vite.config.ts`.

```
✓ built in 2.00s
...
dist-server/conversa.mjs             5,821.01 kB │ gzip: 1,390.94 kB
✓ built in 529ms
BUILD_EXIT:0
```

Nada versionado mudou depois do check e do build: `git status` mostra só esta pasta de evidências.
