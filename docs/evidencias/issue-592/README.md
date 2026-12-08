# Evidências da issue #592 — variar aparência, gestos e ritmo de figurantes e personagens

Provas numéricas sem navegador (regra do projeto: julgamento visual é humano no preview).
Rodar a partir da raiz do repositório:

- `node docs/evidencias/issue-592/diversidade.mjs` → regenera `diversidade.txt`
  (paletas/jeitos/silhuetas/ritmos por hora, clones consecutivos, fase de entrada,
  paradas que alternam gestos, determinismo).
- `node docs/evidencias/issue-592/postura-figurantes.mjs` → regenera `postura-figurantes.txt`
  (transferência dos clipes novos nos esqueletos da multidão: rosto, pernas e pé no chão,
  com os mesmos critérios de `src/render/elenco.test.ts`).
- Testes unitários: `npx vitest run src/core/multidao.test.ts src/core/comportamento.test.ts src/render/multidao.test.ts src/render/person.test.ts src/render/elenco.test.ts`.
- Verificação completa: `npm run check && npm run build` (saídas em `check.txt` e `build.txt`;
  173 arquivos de teste, 3151 testes, todos verdes; build de produção ok).
