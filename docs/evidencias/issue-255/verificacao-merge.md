# Verificação — Merge da issue #255 com `main` (`6cd8d4b`)

- **Data:** 07/12/2026
- **HEAD de entrada:** `bbc1d9bd6a8f4a70c2bd9333d8e1fc54f2fd33e7`
- **Base `main` integrada:** `6cd8d4b0a6192045b41bbab8a47d29c42353d25a`
- **Versão do currículo de japonês:** `ja-2026.12.2`

## Conflitos resolvidos (preservando as duas intenções)

1. `src/content/kyoto-licoes/index.ts`: união ordenada das lições já integradas na `main` (`licao02`, `licao04`, `licao05`, `licao07`, `licao15`, `licao16`) com as lições desta missão (`licao11`, `licao12`) em `LICOES_KYOTO`.
2. `src/core/turista.test.ts`: preservada a contagem dinâmica da `main` (`90 + npcsLicoesKyoto * LEVELS.length`), que já soma automaticamente os moradores das lições registradas em `LICOES_KYOTO` e contempla os moradores novos de Xi'an. Diff líquido contra `main` neste arquivo: zero linhas.
3. `docs/curriculo/matriz.md`: regenerada via `npm run curriculo`; diff contra `main` (`6cd8d4b`) restrito exclusivamente à seção `ja` (linhas 215–621; zero alteração em `de`, `zh`, `arz` ou `ar`).

## Compatibilidade com as lições novas de Kyoto na `main`

- `src/core/kyoto-licoes-11-12.test.ts`: ajustados os pontos intermediários de `rotaAoi`, `rotaSoraDeInicio` e `rotaSoraDeAoi` para não cruzarem o raio de conversa (`TALK_RADIUS = 2.6`) da Sakura (`licao-02`, em `x: -10, z: -2`), que entrou na `main` em #289; checagem de distância mínima (> 4 m) ampliada para comparar Aoi e Sora contra **todos** os demais moradores vivos em Kyoto (não só os 3 originais).
- `src/core/kyoto-moradores-05-07.test.ts`: atualizada a contagem de moradores com corpo do elenco de `9` para dinâmica (`>= 11`, conferindo explicitamente `ANTIGOS`, `NOVOS`, `sakura`, `aoi` e `sora`), incluindo todos os moradores vivos na verificação de distância de Fumiko e Kazuo-san e removendo `aoi`/`sora` da lista de `pendentes` (seguindo o mesmo padrão usado para `sakura` no commit `ff2f504`).

## Auditoria de limites (`git diff --name-only 6cd8d4b`)

Apenas os arquivos abaixo diferem da `main`:
- `docs/curriculo/matriz.md`
- `docs/evidencias/issue-255/verificacao-merge.md`
- `docs/evidencias/issue-267/verificacao.txt`
- `docs/evidencias/issue-287/verificacao.txt`
- `src/content/kyoto-licoes/index.ts`
- `src/content/kyoto-licoes/licao-11.ts`
- `src/content/kyoto-licoes/licao-12.ts`
- `src/core/kyoto-licoes-11-12.test.ts`
- `src/core/kyoto-moradores-05-07.test.ts`

`src/content/kyoto.ts`, `src/content/curriculo/ja.ts`, `scripts/dados/regua-base.json`, `src/core/curriculo.test.ts` e `src/core/turista.test.ts` não diferem da `main`.

## Cobertura após o merge (`ja-2026.12.2`)

- `irodori-a1`: 178 itens · ouve e diz 106 · só ouve 19 · falta 27 · sem forma 26
- `ja.licao.irodori-a1-11`: 10 itens · no jogo 9 (`ouve e diz`) + 1 `sem forma` (`ja.can.ler-perfil`) · servida por `kyoto/aoi_hobby`, `kyoto/aoi_folga`, `kyoto/aoi_perfil`, `kyoto/morador:aoi`
- `ja.licao.irodori-a1-12`: 10 itens · no jogo 8 (`ouve e diz`) + 2 `sem forma` (`ja.can.ler-aviso-de-evento`, `ja.can.responder-convite-por-mensagem`) · servida por `kyoto/sora_aviso`, `kyoto/sora_convite`, `kyoto/sora_mensagem`, `kyoto/morador:sora`
- `npm run metas -- kyoto`: moradores com corpo do elenco `11 / 10` (`haruto, tanaka, mei, sakura, yuki, fumiko, kazuo, aoi, sora, sato, kenji`).

## Comandos executados

- `npm run curriculo` → exit 0 (`docs/curriculo/matriz.md` regenerada)
- `npm run lexico` → exit 0 (`Nós novos: dentro da régua.`; Kyoto A1/A2/B1: 33 cenas, 201 falas, 100% na faixa do nível)
- `npm run lexico -- kyoto` → exit 0 (`Nada a corrigir em kyoto.`)
- `npm run consequencias` → exit 0 (0 novas flags órfãs, 0 novas `soQuemGravou`, 0 novas `semOrigem`; `l11:hobby:ongaku` e `l11:hobby:shashin` conectam Aoi → Sora)
- `npx vitest run src/core/kyoto-licoes-11-12.test.ts src/core/kyoto-moradores-05-07.test.ts src/core/turista.test.ts` → exit 0 (3 arquivos, 56 testes)
- `npm run check` → exit 0:
  - `tsc -p .`: sem erros
  - `vitest run`: **105 arquivos, 1267 testes aprovados** (incluindo `curriculo.test.ts` com 33/33)
  - `node scripts/peso.mjs`: OK (`7253 B ≈ 2072 tokens`)
  - `node scripts/curriculo.mjs --checar`: `matriz do currículo em dia`
  - `node scripts/validar-entrega.mjs`: `=== VALIDAÇÃO DE ENTREGA: PASS ===` (`kyoto (ja) — 11 NPCs úteis`)
  - `node scripts/escala.mjs`: todos os checks OK
- `npm run build` → exit 0 (cliente construído em 1.59s + `dist/escala.json` + `dist/metas.json` + SSR servidor em 362ms)
