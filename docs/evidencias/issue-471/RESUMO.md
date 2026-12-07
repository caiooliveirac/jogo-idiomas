# Xi'an · Beiyuanmen: ruas nomeadas 2 → 3 (meta 3/3) — #471

## O que mudou
- **`src/content/xian-mapa.ts`**: entrou **só** a 3ª entrada no fim de `xianMapa.ruas`:
  `{ nome: '大皮院 · Dapiyuan', de: { x: 45.75, z: 29 }, ate: { x: 45.75, z: -20 }, largura: 4 }` (49 m × 4 m).
  O 大皮院 é uma rua real do bairro muçulmano de Xi'an. Ela já aparecia no mapa (rótulo, 牌坊 próprio, fala da farmácia), mas sem calçamento.
  A rua abre a metade leste, que até agora não tinha rua nomeada. Sai da rua da estação, passa sob o `牌坊 · 大皮院` e pela farmácia (药店) da **Hé Jiě**, e termina no **鼓楼东广场**.
  As ruas `北院门 · Beiyuanmen` e `化觉巷 · Huajuexiang`, os bounds, os prédios, os labels e os demais eixos ficaram como estavam.
- O render (`montarRuas` → `rua:dapiyuan`, calçamento na paleta china + 2 guias) e o minimapa funcionaram sem mexer em código. O rótulo solto `大皮院 · Dapiyuan` continua nos dados, mas não sai repetido no mapa grande. O rótulo `大皮院北口 · entrada norte de Dapiyuan` continua aparecendo.
- **Testes**:
  - `src/core/xian-ruas.test.ts`: contagem passou de 2 para 3. A suíte nova do Dapiyuan cobre geometria e bounds, `validarRuas` + `validateWorldContent` e caminhabilidade a cada 0,25 m.
  - Ainda no core: folga ≥ 0,6 m de todos os sólidos, móveis, árvores e do portal do paomo, e 0,8 m exatos até a face interna de cada pilar do 牌坊.
  - Também no core: calçadas de 2,25 m, mais de 40 m de distância das 2 ruas anteriores, Hé Jiě na borda oeste, chegada ao largo e `walkingRoute` saindo do início e do `西安站`.
  - `src/render/xian-ruas.test.ts`: confere `rua:dapiyuan`, o `userData`, os 4 vértices iguais a `cantosRua` em `RUA_Y`, as 2 guias dentro da faixa e a textura repetida 24,5 × 2.
  - `src/ui/xian-ruas-minimapa.test.ts`: confere 3 faixas e cada nome escrito 1 vez em 16 giros, `大皮院北口` ainda desenhado e o minimapa circular com o jogador sobre o Dapiyuan (faixa desenhada, sem texto).

## Como testei
- `npm run metas -- xian --eixo ruas --minimo 3` → `3 / 3 ✓ bateu, pare aqui`, exit 0 (`docs/evidencias/issue-471/metas.txt`, onde os outros eixos aparecem inalterados).
- `npx vitest run` nos 3 arquivos de ruas de Xi'an → 36/36 passaram (`docs/evidencias/issue-471/testes-ruas.txt`).
- `npm run check` → verde (exit 0: tsc, vitest, peso, currículo, validar-entrega, escala e postura). `npm run build` → verde.

## Para o dono olhar (preview, sem screenshot de IA)
Preview: `idiomas.mnrs.com.br/jogo-preview/<branch>/`, cidade Xi'an.
Rota: sair do **西安站**, seguir para leste pela rua da estação até x≈46, virar para o norte sob o **牌坊 · 大皮院**, subir passando pela farmácia da **Hé Jiě** e chegar ao **鼓楼东广场**.
O que conferir:
1. Calçamento e guias acompanhando a rua inteira, sem invadir as fachadas.
2. Passagem sob o 牌坊: 0,8 m de folga em cada pilar.
3. Hé Jiě parada a 0,75 m para dentro da borda oeste do calçamento.
4. Nome `大皮院 · Dapiyuan` escrito uma vez no mapa grande, ao longo da faixa.

## Suposições, riscos e limites
- Sem `gh` neste container, não deu para ler `arte/cidades/xian/rua.json` no vault nem listar os PRs abertos. Usei o nome que o próprio jogo já usa (rótulo, 牌坊, diálogo da farmácia), que é uma rua real de Xi'an.
- A Hé Jiě (44,5, 14) fica 0,75 m para dentro da faixa, na borda oeste, como já acontece com a Yáng Āyí na 化觉巷. Não mudei a posição dela.
- A meta 3/3 foi batida, então parei aqui. Nenhum outro eixo foi mexido.
