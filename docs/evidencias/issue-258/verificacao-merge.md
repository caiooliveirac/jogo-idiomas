# Verificação — Merge da issue #258 com `main` (`e0a17f8`)

- **Data:** 07/12/2026
- **Branch:** `mission/258`
- **HEAD de entrada:** `0f421fc14a02546c231516d67146ad9d6d0d1093`
- **Base `main` integrada:** `e0a17f88d21996aa9d0a8ae057e1b2f08618c4e5`

## Conflitos resolvidos (preservando as duas intenções)

1. **`src/content/kyoto-licoes/index.ts` (conflito de conteúdo):** preservadas todas as lições já integradas na `main` (`licao02`, `licao04`, `licao05`, `licao07`, `licao11`, `licao12`, `licao15`, `licao16`) somadas a `licao17` e `licao18`, em ordem numérica.
2. **`src/core/turista.test.ts` (conflito de conteúdo):** mantida a forma da `main` (`const npcsLicoesKyoto = LICOES_KYOTO.flatMap(l => l.npcs ?? []).filter(n => n.node).length; expect(resultados).toHaveLength(90 + npcsLicoesKyoto * LEVELS.length)`), que já torna dinâmica a contagem de moradores das lições de Kyoto sem perder a trava sobre as demais cidades.
3. **`docs/curriculo/matriz.md` (conflito de conteúdo):** regenerada por `npm run curriculo`. O diff contra `main` (`e0a17f8`) restringe-se exclusivamente à seção `ja`: `irodori-a1` passa de 106 → **122** itens em “ouve e diz” (lacunas de 27 → **18**); `ja.licao.irodori-a1-17` ganha 9/11 itens no jogo com os nós `yamada_*` e `ja.licao.irodori-a1-18` ganha 10/11 itens no jogo com os nós `mika_*`.

## Colisões semânticas resolvidas com as lições que entraram na `main`

Entre o fechamento das partes t1 (#276) e t2 (#292) e a publicação do PR #305, outras lições de Kyoto entraram na `main` ocupando os mesmos identificadores e uma coordenada vizinha:

- **Identificadores e nós duplicados:** `licao-15.ts` já ocupa `id/who: 'sato'` e `speakers.sato = 'Sato-san (さとう)'`; `licao-04.ts` já ocupa `id/who: 'yuki'`, `speakers.yuki = 'Yūki (ユウキ)'` e o nó `yuki_post` (o `Object.assign` em `kyoto.ts` sobrescreveria o nó final da lição 4 e os nomes na Trilha, além de duplicar IDs em `kyoto.npcs`).
- **Proximidade espacial e rotas de teste:** `(-6, -3.5)` ficava a 2,06 m da `aoi` (`licao-11.ts`, em `(-6.5, -5.5)`), abaixo do mínimo de 4 m exigido por `kyoto-licoes-11-12.test.ts`, e tanto `(6, -3.5)` quanto `(-6, -3.5)` ficavam a 1,5 m da rota `z = -2` de `kyoto-licao-04.test.ts` (dentro de `TALK_RADIUS = 2,6 m`).
- **Correção aplicada exclusivamente em `licao-17.ts`, `licao-18.ts` e `kyoto-licoes-17-18.test.ts`:**
  - L17: `sato` → **`yamada`** (`Yamada-san (やまだ)`, `やまだ`, nós `yamada_*`, flags `yamada:*`), posicionado no pátio leste ao lado da pagoda em **`{ x: 9, z: -11 }`**.
  - L18: `yuki` → **`mika`** (`Mika (みか)`, `みか`, nós `mika_*`, flags `mika:*`), posicionada ao norte do mesmo pátio em **`{ x: 9.5, z: -17.5 }`** (6,52 m do Yamada-san, linha de visão livre e ≥ 6 m de todos os moradores, árvores e rotas de teste).
  - Nenhum texto pedagógico, estrutura de nível A1/A2/B1, cobertura de itens ou consequência cruzada foi perdido (`yamada:mensagem` gravada em L17 e lida em L18; `mika:onsen` lembrada no dia seguinte).
  - Acrescentado teste em `kyoto-licoes-17-18.test.ts` garantindo IDs únicos em `kyoto.npcs` e distância > 4 m de todos os demais moradores.

## Auditoria de limites contra `main` (`e0a17f8`)

- Arquivos tocados no código em relação à `main`: apenas `src/content/kyoto-licoes/index.ts`, `src/content/kyoto-licoes/licao-17.ts`, `src/content/kyoto-licoes/licao-18.ts`, `src/core/kyoto-licoes-17-18.test.ts`, `docs/curriculo/matriz.md` e evidências.
- Intocados contra `main`: `src/content/kyoto.ts`, `src/content/kyoto-mapa.ts`, `src/content/curriculo/*`, `scripts/dados/regua-base.json`, `src/core/turista.test.ts` e todas as lições `licao-02..16.ts`.

## Comandos executados após o merge

- `npm run curriculo` → exit 0 (`ja ja-2026.12.2`: `irodori-a1` 122 ouve e diz · 12 só ouve · 18 falta · 26 sem forma; `docs/curriculo/matriz.md` regenerada).
- `npm run curriculo -- ja --licoes` → exit 0 (`ja.licao.irodori-a1-17`: 11 itens · 9 no jogo; `ja.licao.irodori-a1-18`: 11 itens · 10 no jogo).
- `npm run lexico` → exit 0 (`kyoto A1/A2/B1`: 47 cenas, 265 falas, 5.9 / 8.5 / 11.1 palavras/fala, 100% na faixa do nível; `Nós novos: dentro da régua.`).
- `npm run consequencias` → exit 0 (sem nova flag órfã; `yamada:mensagem` cruzada entre Yamada-san e Mika; `mika:onsen` lembrada por Mika).
- `npm run metas -- kyoto` → exit 0 (`moradores com corpo do elenco 13 / 10`: todos os 13 IDs distintos).
- `npx vitest run src/core/kyoto-licoes-17-18.test.ts src/core/kyoto-licao-02.test.ts src/core/kyoto-licao-04.test.ts src/core/kyoto-moradores-05-07.test.ts src/core/kyoto-licoes-11-12.test.ts src/core/kyoto-licoes-15-16.test.ts src/core/kyoto-mapa.test.ts src/core/curriculo.test.ts src/core/turista.test.ts src/core/world.test.ts src/core/metas.test.ts src/ui/trilha.test.ts` → exit 0 (12 arquivos, 171 testes).
- `npm run check && npm run build` → **exit 0** (`tsc -p .`, **106 arquivos / 1324 testes**, `peso.mjs` `7253 B ≈ 2072 tokens`, `curriculo.mjs --checar` `matriz do currículo em dia`, `validar-entrega.mjs`, `escala.mjs`, builds cliente + `dist/escala.json` + `dist/metas.json` + SSR `dist-server/conversa.mjs`).
