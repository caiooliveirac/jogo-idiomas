# Correção dos conflitos de publicação — #946 / missão #846

- Base fixada: `bed723d9c1f335ac3563c01aa3ee221457a2762b`; merge local: `35eb5943`.
- Conflitos em `src/ui/conversa-livre.ts` e `src/ui/conversa-livre.css` resolvidos mantendo o aparte, progresso, recapitulação e RTL da aula, os SVGs e tokens do tema da interface (#947). Nenhum motor ou dado de cidade alterado nesta rodada.
- `npm install --ignore-scripts --no-audit --no-fund`: duas dependências de fontes já declaradas na base instaladas; sem mudança adicional no lockfile.
- `npx vitest run src/ui/tema.test.ts src/ui/conversa-livre.test.ts src/ui/conversa-aula.test.ts src/ui/conversa-livre-ajudas.test.ts src/ui/cairo-rtl.test.ts`: 5 arquivos, 81 testes aprovados.
- `npm run check && npm run build`: saída 0; 299 arquivos, 5123 testes passaram, 1 falha esperada, 1 pulado (5125); duração do Vitest 1023,20 s. TypeScript, peso, currículo, listas-alvo, entrega e escala verdes. Build cliente 1,79 s; servidor 571 ms.
- `git diff --check bed723d9..HEAD`: saída 0; `git merge-base --is-ancestor bed723d9 HEAD`: saída 0.
- Sem navegador, API paga, acesso à produção ou publicação. Avisos não fatais de chunk, importação dinâmica e configuração do Vite.
