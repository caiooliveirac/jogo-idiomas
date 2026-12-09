# Verificação de integração — issue #782

Base: b470c696afc80fad16e11b9dc9df2a28f583459a. Merge: 995e9e32. Ajuste do teste: 7d7d5af2.

Matriz regenerada por npm run curriculo (exit 0); diff contra a base conserva todas as linhas das novas cenas e acrescenta apenas a cobertura da Hoda em dois itens. Manifestos conferidos pelo gerador sem diferenças adicionais.

Teste direcionado: npx vitest run src/core/cairo-moradores-10.test.ts src/core/cairo-kushari.test.ts (exit 0).

```text

 RUN  v5.1.2 /work/repo


 Test Files  2 passed (2)
      Tests  25 passed (25)
   Start at  20:08:33
   Duration  6.73s (tests 77%, transform 12%, import 11%)

```

Verificação completa final: npm run check && npm run build (exit 0).

```text
manifesto de vozes: 7274 clipes de 6 cidades → public/voz/manifest.json
 Test Files  272 passed (272)
      Tests  4383 passed | 1 expected fail | 1 skipped (4385)
   Duration  770.89s (tests 87%, import 13%)
peso fixo por sessão: 7253 B ≈ 2072 tokens (sem contrato sob demanda)
matriz do currículo em dia
lista-alvo de A1: em dia
lista-alvo de A2: em dia
peso fixo por sessão: 7253 B ≈ 2072 tokens (sem contrato sob demanda)
manifesto de vozes: 7274 clipes de 6 cidades → public/voz/manifest.json
✓ built in 1.59s
✓ built in 897ms
```

O primeiro check detectou somente a expectativa de hash desatualizada da cena da Hoda; a suíte direcionada e a execução completa subsequente confirmam a correção. Sem navegador, chamadas pagas ou publicação.
