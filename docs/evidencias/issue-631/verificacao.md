# Evidências — Issue #631 (Xi'an · missões de 4 para 6)

Data: 2026-12-08
Branch: `agente/631-criar-2-missoes-fios-do-caderno-em-xi-an`

## 1. Metas de Xi'an (`npm run metas -- xian` e `--eixo missoes --minimo 6`)

```text
Xi'an · Beiyuanmen (xian): 6/11 metas batidas
  ✓ céu, luz e chão próprios                              3 / 3
  ✓ ruas nomeadas                                         3 / 3
      já existe: 北院门 · Beiyuanmen, 化觉巷 · Huajuexiang, 大皮院 · Dapiyuan
  ✓ área caminhável (m²)                              15180 / 15000
  ✓ fachadas figurantes (casario com o kit da cidade)    153 / 24
  ✓ moradores com corpo do elenco                        10 / 10
      já existe: xiaoyun, laoma, laobai, yangayi, laozhou, hejie, liushifu, aqiang, fangli, sujing
  ✓ moradores na conversa livre                           6 / 6
  · missões (fios do caderno)                             6 / 8
      já existe: jiaren, meitian, zhonglou, bangmang, lazi, ditu
  · prédios realistas (modelo próprio)                    3 / 8  (motor visual)
  · variações do kit de casario                           6 / 12  (motor visual)
  · enfeites e barracas modelados                         0 / 8  (motor visual)
  · interiores visitáveis                                 1 / 3  (motor visual)

Xi'an · Beiyuanmen · missões (fios do caderno): 6 / 6 ✓ bateu, pare aqui
```

## 2. Régua de aquisição (`npm run lexico -- --cidade xian` e `npm run lexico`)

```text
Nada a corrigir em xian.

xian A1: 31 cenas, 278 falas, 5.6 palavras/fala, 100% na faixa do nível · palavras-alvo em uso: 35, em um lugar só 6, nunca ditas pelo jogador 0
xian A2: 31 cenas, 278 falas, 9.1 palavras/fala, 100% na faixa do nível · palavras-alvo em uso: 35, em um lugar só 6, nunca ditas pelo jogador 0
xian B1: 31 cenas, 278 falas, 13.6 palavras/fala, 100% na faixa do nível · palavras-alvo em uso: 35, em um lugar só 4, nunca ditas pelo jogador 0

Nós novos: dentro da régua.
```

## 3. Currículo de mandarim (`npm run curriculo -- --checar`)

```text
zh zh-2026.12.4: 84 itens
  gf0025-2021             8 itens · ouve e diz 3 · só ouve 0 · falta 0 · sem forma 5
  hsk30-2025              3 itens · ouve e diz 0 · só ouve 0 · falta 0 · sem forma 3
  tiyan-shenghuo         53 itens · ouve e diz 50 · só ouve 0 · falta 0 · sem forma 3
  jogo-xian              22 itens · ouve e diz 22 · só ouve 0 · falta 0 · sem forma 0

matriz do currículo em dia
```

- `zh.can.pechinchar` passou a ter cena declarada (`sujing_lazi`) e status `ouve e diz`.
- Todos os 10 itens `zh.lex.*` que estavam em `falta` (`二维码`, `地图`, `牛肉`, `辣子`, `牛皮`, `刻刀`, `大鼓`, `围巾`, `感冒药`, `体温计`) passaram para `ouve e diz`.

## 4. Verificação completa (`npm run check && npm run build`)

- `node scripts/vozes.mjs --juntar`: `manifesto de vozes: 6625 clipes de 5 cidades → public/voz/manifest.json`
- `tsc -p .`: 0 erros
- `vitest run`: **195 arquivos de teste aprovados (195/195), 3257 testes aprovados (3257/3257)**, incluindo:
  - `src/core/xian-lazi.test.ts` (32 testes)
  - `src/core/xian-ditu.test.ts` (32 testes)
  - `src/core/xian-zhonglou.test.ts` (31 testes)
  - `src/core/xian-bangmang.test.ts` (31 testes)
  - `src/core/xian-jiaren.test.ts` (27 testes)
  - `src/core/xian-meitian.test.ts` (27 testes)
  - `src/core/xian-fios-revisao.test.ts` (21 testes)
  - `src/core/xian-fios-4-revisao.test.ts` (68 testes)
  - `src/core/conversa/xian.test.ts` (41 testes)
- `node scripts/peso.mjs`: `peso fixo por sessão: 7253 B ≈ 2072 tokens`
- `node scripts/curriculo.mjs --checar`: `matriz do currículo em dia`
- `node scripts/validar-entrega.mjs`: OK
- `node scripts/escala.mjs`: todos os checks OK
- `npm run build`: cliente (`dist/`, 1.17s) e servidor SSR (`dist-server/conversa.mjs`, 249ms) gerados sem erro.
