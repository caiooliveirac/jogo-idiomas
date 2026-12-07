# Verificação — Merge da issue #259 com `main` (`d9be0a0`)

- **Data:** 07/12/2026
- **HEAD de entrada:** `3efeeef0459170a2903ab318ae63a6aba95966cd`
- **Base `main` integrada:** `d9be0a0f89f340ab9228623cdb791da316f107d3`
- **Versão do currículo de alemão:** `de-2026.12.2`

## Conflitos resolvidos (preservando as duas intenções)

1. `src/content/curriculo/index.ts`: `NORTE_COBRADO` combinado para `['kyoto', 'freiburg', 'xian']` (preservando `'freiburg'` da #259 e `'xian'` da #338).
2. `src/content/freiburg.ts`: morador `passant` mantém `curriculo` da #259 e os dois capítulos `passant_dia` introduzidos na `main` (#234).
3. `src/core/curriculo.test.ts`: mantidos os dois blocos de teste de norte (Freiburg e Xi'an), com asserções adicionais em Freiburg para as cenas novas de `freiburg-placas.ts`.

## Cenas novas de Freiburg integradas da `main` (`src/content/freiburg-placas.ts`)

A `main` (#234) adicionou 5 nós de diálogo em `src/content/freiburg-placas.ts` (`placa_markt`, `placa_kornhaus`, `placa_archiv`, `placa_kaufhaus`, `passant_dia`), elevando Freiburg de 76 para **81 cenas**. Todas receberam declaração `curriculo` pertinente sem alteração de nenhuma fala, escolha ou glosa:

- `placa_markt`: `['de.can.dizer-dias-da-semana', 'de.can.fazer-compras-de-alimentos', 'de.can.contar-ate-vinte', 'de.gram.tempo-am-um-von-bis']`
- `placa_kornhaus`: `['de.can.falar-de-oficina-e-conserto', 'de.can.falar-de-trabalho-e-profissao', 'de.can.nomear-lugares-na-cidade', 'de.gram.artigo-definido-plural']`
- `placa_archiv`: `['de.can.falar-de-cultura-e-historia', 'de.can.descrever-a-cidade', 'de.can.localizar-com-dativo', 'de.gram.dativo-com-mit-e-lugar']`
- `placa_kaufhaus`: `['de.can.ler-avisos-e-placas-locais', 'de.can.dar-e-entender-instrucoes', 'de.can.perguntar-e-dar-caminho', 'de.gram.modais-sollen-duerfen']`
- `passant_dia`: `['de.can.cumprimentar', 'de.can.despedir-se', 'de.can.nomear-lugares-na-cidade', 'de.can.dizer-dias-da-semana']`

## Métricas após o merge (`de-2026.12.2`)

- **Cenas marcadas com norte:** 81/81 (`conferirNorte` retornou `[]`).
- **Moradores marcados com norte:** 16/16.
- **Itens distintos declarados em Freiburg:** 104 (antes do merge: 103).
- **Cobertura por texto (136 itens únicos):** 107 ouve e diz · 12 só ouve · 5 falta · 12 sem forma.
  - Por fonte (`npm run curriculo`):
    - `netzwerk-neu-a1`: 77 itens · 68 ouve e diz · 4 só ouve · 0 falta · 5 sem forma
    - `netzwerk-neu-a2`: 49 itens · 36 ouve e diz · 8 só ouve · 5 falta · 0 sem forma
    - `jogo-freiburg`: 4 itens · 4 ouve e diz · 0 só ouve · 0 falta · 0 sem forma
    - `goethe-a1-wl` (1), `goethe-a1-db` (4), `goethe-a2-wl` (1), `goethe-a2-db` (1): 7 itens `sem forma` (`foraDoChat: true`)
  - Itens ainda em falta no texto de Freiburg (5): `de.gram.genitivo-com-nome`, `de.can.opinar-sobre-midia-e-filmes`, `de.gram.perguntas-indiretas`, `de.gram.deshalb-e-trotzdem`, `de.gram.oracao-relativa-nom-akk`. (Com `freiburg-voltam.ts` da `main`, `de.gram.konjunktiv-ii-sollte` passou a ocorrer no texto.)
- **Matriz (`docs/curriculo/matriz.md`):** regenerada via `npm run curriculo`; diff contra `main` (`d9be0a0`) restrito exclusivamente à seção `de` (+197 linhas; zero alteração em `ja`, `zh`, `arz` ou `ar`).
- **Auditoria de limites:** `git diff d9be0a0 -- src/content/freiburg*.ts src/content/provas-elo.ts` contém apenas adições de `curriculo` e o parâmetro opcional em `prova(...)` (exclusivo de `PROVA_HUG`); nenhuma fala, escolha, glosa, recompensa ou arquivo de Strasbourg/Kyoto/Xi'an foi modificado.

## Comandos executados

- `npm run curriculo` → exit 0 (`docs/curriculo/matriz.md` atualizada).
- `npx vitest run src/core/curriculo.test.ts src/ui/trilha.test.ts` → exit 0 (2 arquivos, 35 testes aprovados).
- `npm run check` → exit 0:
  - `tsc -p .`: sem erros.
  - `vitest run`: **81 arquivos, 939 testes aprovados**, incluindo `de: ids, fontes e seções válidos`, `freiburg: toda cena declara itens reais do currículo e usa as formas deles`, `kyoto: toda cena declara itens reais do currículo e usa as formas deles` e `xian: toda cena declara itens reais do currículo e usa as formas deles`.
  - `node scripts/peso.mjs`: OK (`7253 B ≈ 2072 tokens`).
  - `node scripts/curriculo.mjs --checar`: `matriz do currículo em dia`.
  - `node scripts/validar-entrega.mjs` e `node scripts/escala.mjs`: OK.
- `npm run build` → exit 0 (build cliente + `dist/escala.json` + `dist/metas.json` + build SSR servidor).
