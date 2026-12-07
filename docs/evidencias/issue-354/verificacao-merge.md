# Verificação — Merge da issue #354 com `main` (`692a556`)

- **Data:** 07/12/2026
- **Branch:** `mission/354`
- **HEAD de entrada:** `51c7a5f15940658651459d01d67695c3f1e0012f`
- **Base `main` integrada:** `692a5565dc6e766b523ec3db4ad046c4f77973a2` (inclui PR #330, currículo `de-2026.12.2` + norte nas 81 cenas de Freiburg + `NORTE_COBRADO = ['kyoto', 'freiburg', 'xian']`)
- **Commit de merge:** `58eec46`
- **Versão do currículo de alemão:** `de-2026.12.3`

## Conflitos resolvidos (preservando as duas intenções)

1. **`src/content/curriculo/de.ts` (conflito add/add):** preservado todo o currículo oficial da `main` (#330, `de-2026.12.2`) somado aos 9 itens `de.lex.*` dos objetos da conversa livre de Freiburg (`Brezel`, `Nusszopf`, `Tüte`, `Kaffee`, `Fahrrad`, `Holz`, `Werkzeug`, `Boot`, `Uhr`, fonte `jogo-freiburg`), mantendo a versão `de-2026.12.3`.
2. **`src/content/curriculo/index.ts` (auto-merge conferido):** preservado `NORTE_COBRADO = ['kyoto', 'freiburg', 'xian']` da `main` (#330).
3. **`src/core/curriculo.test.ts` (auto-merge ajustado):** mantidos todos os testes de norte da `main` (Kyoto, Freiburg e Xi'an) e os testes da conversa livre de Freiburg (#364), atualizando a asserção de `NORTE_COBRADO` do bloco `#364` (antes travada em `['kyoto', 'xian']` apenas porque #330 ainda não estava na `main`) para verificar `expect.arrayContaining(['kyoto', 'freiburg', 'xian'])`.
4. **`src/ui/trilha.test.ts` (conflito de conteúdo):** preservadas todas as asserções da `main` sobre `"Onde praticar:"` real de Freiburg (Lena, Frau Hug, Frau Yilmaz, Jonas, Mosaik, Schild e ausência de `"Ainda sem cena nesta cidade"`) junto com o teste da #364 para resolução `who → nome`.
5. **`docs/curriculo/matriz.md` (conflito de conteúdo):** regenerada por `npm run curriculo`. O diff contra `main` (`692a556`) restringe-se exclusivamente à seção `de` (versão `de-2026.12.3`, contagem de `jogo-freiburg` de 4 para 13 e as 9 linhas `de.lex.*`); `ja`, `zh`, `arz` e `ar` permanecem intactos.
6. **`docs/curriculo/README.md` (conflito de conteúdo):** mantida a versão `de-2026.12.3` na tabela e atualizada a leitura rápida da matriz com os números da `main` (81 cenas, 16 moradores, 104 itens distintos em `NORTE_COBRADO`) somados aos 13 itens de `jogo-freiburg` (4 locais + 9 `de.lex.*` da conversa livre).

## Auditoria de escopo contra `main` (`692a556`)

- `git diff --stat 692a556..58eec46`: 21 arquivos (somente o trabalho da #354 sobre currículo `de-2026.12.3`, motor/UI/servidor de conversa livre, fichas de Freiburg, testes e evidências).
- Arquivos intocados contra `main` (`692a556`): `src/content/freiburg*.ts`, `src/content/conversa/{kyoto,xian,cairo}.ts`, `src/content/curriculo/index.ts`, `docs/vault-patch.md`.

## Verificação após o merge

- `npm run curriculo`: exit 0 (`de de-2026.12.3: 145 itens` — `netzwerk-neu-a1` 77, `netzwerk-neu-a2` 49, `jogo-freiburg` 13 ouve e diz, 7 referências Goethe fora do chat).
- `npx vitest run src/core/conversa server src/core/curriculo.test.ts src/core/metas.test.ts src/ui/trilha.test.ts src/ui/conversa-livre.test.ts`: exit 0 (**8 arquivos, 123/123 testes**).
- `npm run metas -- freiburg`: `moradores na conversa livre 3 / 6` (próximo lote: `freiburg-conversa-6`).
- `npm run metas -- freiburg --eixo conversa --minimo 3`: `3 / 3 ✓ bateu, pare aqui` (exit 0).
- `npm run check`: exit 0 (`tsc -p .`, **93 arquivos / 1108 testes**, `peso.mjs` `7253 B ≈ 2072 tokens`, `curriculo.mjs --checar` `matriz do currículo em dia`, `validar-entrega.mjs`, `escala.mjs`).
- `npm run build`: exit 0 (build cliente + `dist/escala.json` + `dist/metas.json` + build SSR `dist-server/conversa.mjs`).
