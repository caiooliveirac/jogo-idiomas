# Evidências de verificação — Issue #739 (parte t1 de #736)

Branch: `agente/739-criar-nucleo-puro-de-mescla-de-save-e-pr`
Base: `0b1083d4` (`origin/mission/736`)
Data: 2026-12-08

## 1. Arquivos entregues
- `src/core/save-sinc.ts`: módulo puro (zero DOM, zero rede, zero `src/ui/`, `server/`, `src/content/` ou API paga).
- `src/core/save-sinc.test.ts`: 14 testes cobrindo fronteira arquitetural, exclusão de `vocab`, mescla offline em cidades diferentes e na mesma cidade, resolução por carimbo (`atualizadoEm` e `opts.recebidoMaisNovo`), atualizações parciais (`SaveContaParcial`), idempotência, comutatividade, imutabilidade, entradas malformadas/hostis (incluindo `Infinity` e prototype pollution), retrocompatibilidade v1/v2/v3 e `assinaturaSaveConta`.
- Nenhuma alteração em `src/core/pedagogia.ts` nem nos demais módulos de `src/core/`.

## 2. Resultados dos comandos

### Testes da entrega + checagem de tipos
```text
$ npx vitest run src/core/save-sinc.test.ts && npm run typecheck
 ✓ src/core/save-sinc.test.ts (14 tests) 89ms
 Test Files  1 passed (1)
      Tests  14 passed (14)
> tsc -p . (exit 0)
```

### Suíte completa e validadores (`npm run check`)
- `node scripts/vozes.mjs --juntar`: OK
- `node scripts/assets-mobile.mjs --indice`: OK
- `tsc -p .`: OK (0 erros)
- `vitest run`: **247 passed (247)** · **3908 passed | 1 skipped (3909)** · 0 failed
- `node scripts/peso.mjs`: OK (`peso fixo por sessão: 7253 B ≈ 2072 tokens`)
- `node scripts/lista-alvo.mjs de --checar`: `lista-alvo de A1: em dia`
- `node scripts/lista-alvo.mjs de --nivel A2 --checar`: `lista-alvo de A2: em dia`
- `node scripts/validar-entrega.mjs`: `=== VALIDAÇÃO DE ENTREGA: PASS ===` (`0 referências a APIs pagas em src/ (537 arquivos)`, `42 links relativos verificados (0 quebrados)`)
- `node scripts/escala.mjs`: todos os indicadores `OK`
- `node scripts/curriculo.mjs --checar`: **falha pré-existente no commit base `0b1083d4` (#732)** — `matriz do currículo desatualizada (curriculo/matriz-en.md): rode npm run curriculo`. Não alterado aqui porque `docs/curriculo/matriz-en.md` pertence à zona `cidade:dublin`, fora da zona `motor` desta tarefa.

### Build de produção (`npm run build`)
- Frontend Vite: `✓ built in 1.33s`
- Servidor SSR Vite (`server/vite.config.ts`): `✓ built in 378ms` (`dist-server/conversa.mjs`)
- Exit code: `0`

### Conferência de zona (`zonas.json`)
```text
$ npm run zonas -- --base origin/mission/736 --zona motor
dentro da zona motor (2 arquivos)
```
(`docs/evidencias/issue-739/verificacao.md` pertence à zona `livre`, permitida em qualquer missão.)
