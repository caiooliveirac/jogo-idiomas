# Evidências — Issue #1027 (Xi'an · Beiyuanmen: fichas ricas na conversa livre 5 → 10)

## Estado das metas (`npm run metas -- xian`)
- Antes: `moradores com ficha rica na conversa livre: 5 / 10` (`xiaoyun, laoma, laobai, yangayi, laozhou`)
- Depois: `moradores com ficha rica na conversa livre: 10 / 10` (meta final atingida; `9/13` metas totais da cidade batidas)
  - `já existe: xiaoyun, laoma, laobai, yangayi, laozhou, hejie, liushifu, aqiang, fangli, sujing`
- Aceite (`npm run metas -- xian --eixo conversa --minimo 10`):
  - `Xi'an · Beiyuanmen · moradores com ficha rica na conversa livre: 10 / 10 ✓ bateu, pare aqui` (código `0`)

## Campos completados por morador (`src/content/conversa/xian.ts`)

| Morador | `genero` | Campos completados | `objetivo` da oportunidade | `expressoes` | `fechada` / `aberta` / `alternativas` |
|---|---|---|---|---|---|
| `hejie` (Hé Jiě) | `'f'` | `genero`, `oportunidades` (0→1) | `zh.can.explicar-sintomas` | `zh.can.explicar-sintomas`, `zh.lex.感冒药` | `外面风大，你感冒了吗？` / `今天身体怎么样？` / `我感冒了。` |
| `liushifu` (Liú Shīfu) | `'m'` (já existia) | `oportunidades` (0→1) | `zh.can.pegar-taxi-ou-metro` | `zh.can.pegar-taxi-ou-metro`, `zh.lex.钟楼` | `你打车去大雁塔吗？` / `今天想去西安什么地方？` / `我想去大雁塔。` |
| `aqiang` (Ā Qiáng) | `'m'` (já existia) | `oportunidades` (0→1) | `zh.can.dizer-o-que-sabe-fazer` | `zh.can.dizer-o-que-sabe-fazer`, `zh.lex.大鼓` | `你学过打鼓吗？要不要试试？` / `你还会做什么？` / `我还没学过。` |
| `fangli` (Fāng Lì) | `'f'` (já existia) | `oportunidades` (0→1) | `zh.can.pedir-conserto` | `zh.can.pedir-conserto`, `zh.lex.手机` | `屏幕不亮了吗？给我看看。` / `今天带什么过来修？` / `屏幕不亮，请看一下。` |
| `sujing` (Sū Jìng) | `'f'` (já existia) | `oportunidades` (0→1) | `zh.can.descrever-onde-mora` | `zh.can.descrever-onde-mora`, `zh.lex.鼓楼` | `有你的快递，你住北院门吗？` / `你的快递送到哪条街？` / `对，在北院门。` |

Os 5 moradores já ricos (`laoma`, `xiaoyun`, `laobai`, `yangayi`, `laozhou`), `UNIDADES_ZH`, `PERCURSO_ZH` e `src/content/curriculo/zh.ts` permaneceram intocados.

## Verificações executadas
- Testes direcionados (`npx vitest run src/core/conversa/xian-ficha-rica.test.ts src/core/conversa/xian.test.ts src/core/conversa/xian-revisao-524.test.ts server/xian-api.test.ts`): **4 arquivos, 70/70 testes passando** (`5.30s`).
- Verificação de metas (`npm run metas -- xian --eixo conversa --minimo 10`): **código 0** (`10 / 10`).
- Verificação de zona (`npm run zonas -- --base origin/main --zona cidade:xian`): **código 0** (apenas arquivos em `cidade:xian` e `livre`).
- Verificação completa (`npm run check && npm run build`): **código 0**
  - `tsc -p .`: OK
  - `vitest run`: **326 arquivos passados (326), 5759 testes passados | 1 expected fail | 3 skipped (5763)**
  - `scripts/peso.mjs`, `scripts/curriculo.mjs --checar`, `scripts/lista-alvo.mjs` (A1/A2), `scripts/validar-entrega.mjs`, `scripts/escala.mjs`: OK
  - `npm run build` (cliente + servidor): OK (`2.02s` cliente, `552ms` servidor)
