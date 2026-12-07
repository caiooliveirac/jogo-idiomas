# Xi'an · Beiyuanmen: área caminhável de 7740 para 11868 m² (lote xian-area-11740)

## Esta rodada (nova conferência após a base avançar)
- A publicação anterior falhou porque a `main` andou de `a1f904c` para `e5c44e6` (#368 Strasbourg, #380 Kyoto e, antes, #370/#376 de Xi'an). Causa corrigida: mesclei `origin/main` (`e5c44e6`) na branch.
- Único conflito: `src/core/xian-mapa.test.ts`. A `main` (#376) passou a ter casas-loja próprias de Xi'an (`kitCasas`, 6 variações) e tirou a exigência `kit = 0`; mantive as asserções do lote 11740 (área ≥ 11740 e < 15000, bounds exatos) e removi `kit = 0`, pois o eixo kit agora é do motor visual.
- `src/content/xian-mapa.ts` mesclou sem conflito: as 59 caixas novas a oeste continuam lá e agora usam o kit da cidade → fachadas figurantes 117/24 nas metas.

## O que mudou e por quê
- `src/content/xian-mapa.ts`: `bounds.minX` de −32 para **−80** → `{ minX: -80, maxX: 58, minZ: -40, maxZ: 46 }` = 138 × 86 = **11868 m²** (≥ 11740, < 15000; o próximo item da fila passa a ser `xian-area-15000`).
- Novo bloco `QUARTEIROES_OESTE` com **59 caixas** (55 `loja-xian`, 2 `paifang`, 2 `quiosque`), anexado **depois** de `...QUARTEIROES_NOVOS`. As 69 caixas anteriores ficam idênticas e na mesma ordem (128 caixas no total).
- Traçado novo, a oeste da Beiyuanmen e da Mesquita:
  - **鼓楼西广场 · Largo Oeste da Torre do Tambor** (x −32…−12, z −40…−23), com 2 árvores, 2 bancos e um quiosque; uma casa-loja (x −19,5…−12,5, z −23…−15) fecha as costas da fileira oeste antiga ao norte da Mesquita.
  - **大学习巷 · Daxuexixiang** (x −27,5…−19,5, 8 m), da rua da Estação até a fachada sul da Mesquita; o lado leste fica de costas para a fileira oeste da Beiyuanmen (cobre as costas antes à mostra).
  - Travessa sul da Mesquita (z −1…3, 4 m) e beco oeste da Mesquita (x −34,5…−30, 4,5 m), ligando o 大学习巷 ao largo e ao 光明巷.
  - **北广济街 · Beiguangjijie** (x −49,5…−41,5, 8 m) e **大麦市街 · Damaishijie** (x −72…−63,5, 8,5 m), ruas N-S.
  - **光明巷 · travessa Guangming** (z −10…−5, 5 m), cortando os quarteirões entre o beco da Mesquita e o 大麦市街.
  - **红埠街 · Hongbujie** (z −33…−25, 8 m), rua L-O ao norte, com casario do lado norte (z −40…−33).
  - **站前街 · rua da Estação**: casario do lado sul continua até x −80.
  - 2 牌坊 nas bocas do 大学习巷 e do 北广济街 (vindo da rua da Estação), w 7 m, vão livre ≥ 4,5 m.
- Casario: todas as `loja-xian` novas têm `frente` explícita, `floors` 1–2, fundo 7–8 m, fachada 6–7,5 m (1 vaga do kit por casa, largura 6–7,5 m).
- Não mexi em `anchors`, `stations`, `interiors`, `multidao`, `water`, `kitCasas`, `ruas`, `ambiente`, NPCs, render nem outras cidades.
- `src/core/xian-mapa.test.ts`: suíte do lote 11740 (área ≥ 11740 e < 15000, bounds exatos), verificação explícita de que as 51 caixas do lote 7496 (índices 18..68) estão inalteradas, lote novo todo a oeste de x −12,5, largura entre paredes 6–9 m nas ruas novas (大学习巷, 北广济街, 大麦市街, 红埠街, rua da Estação oeste), ≥ 4 m nas travessas (光明巷, beco e travessa da Mesquita), passagem sob os novos paifang e `walkingRoute` desde `anchors.start` até cada rua, travessa, largo e canto novo.

## Como testei
- `npm run metas -- xian --eixo area --minimo 11740` → `11868 / 11740 ✓ bateu, pare aqui`, sai 0 (`docs/evidencias/issue-363/metas-area-11740.txt`).
- `npm run metas -- xian` → área 11868 / 15000; depois da mesclagem: fachadas 117/24, kit 6/12, moradores 5/10 (vindos da main), ruas 0, ambiente 0; próximo `xian-area-15000` (`docs/evidencias/issue-363/metas-xian.txt`).
- `npx vitest run src/core/xian-mapa.test.ts src/render/china.test.ts src/core/multidao.test.ts src/render/scene-interiores.test.ts` → 36 testes verdes.
- `npm run check && npm run build` → verde após a mesclagem com a main e5c44e6 (87 arquivos, 1014 testes; peso, currículo, validar-entrega, escala ok; build ok) (`docs/evidencias/issue-363/check.txt`).

## Para o Caio olhar (sem navegador do meu lado)
Preview: `?cidade=xian`. Rota a pé (~5 min):
1. Do spawn (rua da Estação, diante da estação) vire para oeste (esquerda) e entre pelo 牌坊 do **大学习巷**; suba até a Mesquita — a rua deve parecer viela de bairro, casas de 1–2 andares dos dois lados, sem as costas nuas da Beiyuanmen.
2. Diante da Mesquita, dobre à esquerda pela travessa (4 m) e suba pelo beco oeste da Mesquita até o **Largo Oeste da Torre do Tambor** (quiosque, árvores, bancos). Conferir escala do beco contra o herói.
3. Volte pelo beco e pegue o **光明巷** para oeste, cruzando o **北广济街** até o **大麦市街**.
4. Desça o 大麦市街 até a rua da Estação, siga para leste ao longo do casario sul e volte ao spawn; opcional: suba o 北广济街 (牌坊) até o **红埠街** e retorne pelo largo e pela passagem atrás da Torre.
O que olhar: proporção das ruas (8 m) e travessas (4–5 m) contra o herói de 1,74 m; se o oeste não parece "grade repetida" demais; se a borda x −80 (casario do 大麦市街) fecha bem o mundo.

## Riscos e limitações
- O casario novo usa as casas-loja do kit de Xi'an (#376) por herança da mesclagem; não conferi visualmente como as 6 variações se repetem nas ruas do oeste.
- Nomes de rua são reais do bairro muçulmano, mas a disposição relativa é simplificada (o oeste foi montado em grade para caber no lote).
- Os moradores novos de #370 não foram postos no oeste; sem moradores, multidão ou missões lá: ele está caminhável, mas vazio de gente até os próximos lotes.
- Não há `gh` no ambiente: não pude conferir PRs abertos de Xi'an; a branch deriva da main com o lote #351 já mergeado.
