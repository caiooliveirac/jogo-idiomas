# Evidências — Issue #1017 (Xi'an · Beiyuanmen: fichas ricas na conversa livre 0 → 5)

## Estado das metas (`npm run metas -- xian`)
- Antes: `moradores com ficha rica na conversa livre: 0 / 10`
- Depois: `moradores com ficha rica na conversa livre: 5 / 10`
  - `já existe: xiaoyun, laoma, laobai, yangayi, laozhou`
  - Próximo lote aberto automaticamente pela fila: `xian-conversa-10 [mission, grupo xian:gente]`
- Aceite (`npm run metas -- xian --eixo conversa --minimo 5`):
  - `Xi'an · Beiyuanmen · moradores com ficha rica na conversa livre: 5 / 5 ✓ bateu, pare aqui` (código `0`)

## Campos completados por morador (`src/content/conversa/xian.ts`)

| Morador | `genero` | Campos completados | `objetivo` da oportunidade | `expressoes` | `fechada` / `aberta` / `alternativas` |
|---|---|---|---|---|---|
| `laoma` (Lǎo Mǎ) | `'m'` | `gostos` (3→4), `relacoes` (2→3), `fatos` (4→5), `oportunidades` (0→1), `genero` | `zh.can.pedir-comida` | `zh.can.pedir-comida`, `zh.lex.辣子` | `大碗还是小碗？` / `今天想吃什么？` / `请给我一碗。` |
| `xiaoyun` (Xiǎo Yún) | `'f'` | `oportunidades` (0→1), `genero` | `zh.can.perguntar-caminho` | `zh.can.perguntar-caminho`, `zh.lex.鼓楼`, `zh.lex.地图` | `你找老马的店吗？` / `今天想去什么地方？` / `请问，老马的店近吗？` |
| `laobai` (Lǎo Bái) | `'m'` | `oportunidades` (0→1), `genero` | `zh.can.dizer-restricao-alimentar` | `zh.can.dizer-restricao-alimentar`, `zh.lex.辣子` | `能吃辣吗？` / `你有什么不吃的？` / `我不吃辣。` |
| `yangayi` (Yáng Āyí) | `'f'` | `oportunidades` (0→1), `genero` | `zh.can.localizar-coisas` | `zh.can.localizar-coisas`, `zh.lex.清真寺` | `小皮影在门口，大的呢？` / `你知道这附近有什么地方吗？` / `就在前面。` |
| `laozhou` (Lǎo Zhōu) | `'m'` | `oportunidades` (0→1), `genero` | `zh.can.dizer-as-horas` | `zh.can.dizer-as-horas`, `zh.lex.大鼓` | `快六点了吗？我没有手机。` / `你帮我看看时间吧。` / `快五点了。` |

Os outros 5 moradores (`hejie`, `liushifu`, `aqiang`, `fangli`, `sujing`), `UNIDADES_ZH`, `PERCURSO_ZH` e `src/content/curriculo/zh.ts` permaneceram intocados.

## Verificações executadas
- Testes direcionados (`npx vitest run src/core/conversa/xian-ficha-rica.test.ts src/core/conversa/xian.test.ts src/core/conversa/xian-revisao-524.test.ts src/core/conversa/ficha-rica.test.ts src/core/xian-curriculo.test.ts server/xian-api.test.ts`): **6 arquivos, 78/78 testes passando** (`10.28s`).
- Verificação de zona (`npm run zonas -- --base origin/main --zona cidade:xian`): **código 0** (apenas arquivos em `cidade:xian` e `livre`).
- Verificação completa (`npm run check && npm run build`): **código 0**
  - `tsc -p .`: OK
  - `vitest run`: **318 arquivos passados (318), 5696 testes passados | 1 expected fail | 1 skipped (5698)**
  - `scripts/peso.mjs`, `scripts/curriculo.mjs --checar`, `scripts/lista-alvo.mjs` (A1/A2), `scripts/validar-entrega.mjs`, `scripts/escala.mjs`: OK
  - `npm run build` (cliente + servidor): OK (`1.81s` cliente, `622ms` servidor)
