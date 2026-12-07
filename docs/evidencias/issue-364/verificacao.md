# Issue #364 — verificação (07/12/2026)

## Metas
```
Freiburg · Münsterplatz · moradores na conversa livre: 3 / 3 ✓ bateu, pare aqui
saída: 0
  · moradores na conversa livre                           3 / 6
  → próximo: freiburg-conversa-6 [mission, grupo freiburg:gente]
```

## Testes focados
```
npx vitest run src/core/conversa server src/core/curriculo.test.ts src/core/metas.test.ts src/ui/trilha.test.ts src/ui/conversa-livre.test.ts
 Test Files  8 passed (8)
      Tests  108 passed (108)
```

## Check completo e build
```
      Tests  967 passed (967)
 Test Files  83 passed (83)
EXIT 0
matriz do currículo em dia
peso fixo por sessão: 7253 B ≈ 2072 tokens (sem contrato sob demanda)
npm run build → EXIT 0
```

## Prompts de ja/zh/arz
Comparados byte a byte com a versão anterior de prompt.ts (todas as fichas de Kyoto, Xi'an e Cairo): idênticos, exceto REGRAS_VERSAO (conversa-2026.12.7 → 12.8).
