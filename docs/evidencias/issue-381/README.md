# Evidências — issue #381 (revisão adversarial de t1/#374, missão #367)

Revisão do calçamento 3D de `MapData.ruas`, geometria da Konviktstraße, minimapa e contrato do validador.
Sem navegador, sem captura de tela: tudo por código, testes determinísticos e números.

## Achado principal (corrigido): sobreposição por amostragem deixava passar obstáculo no meio da faixa

`validarRuas` checava sobreposição com pontos amostrados (passo 0,5 m ao longo do eixo × 5 linhas transversais).
Obstáculos **entre** as linhas escapavam — falha silenciosa que se propagaria para as 15+ próximas missões de ruas:

- banco (1,55 × 0,42 m) a 0,9 m do eixo de uma faixa de 7 m (linhas a cada 1,75 m): **aprovado**, mas `isBlocked` no centro do banco = `true`;
- árvore r = 0,6 a 1,25 m do eixo de uma faixa de 10 m (linhas a cada 2,5 m; raio + margem = 0,96 < 1,25): **aprovado**, ponto bloqueado.

Reprodução: [`contraponto.mjs`](contraponto.mjs) · saída atual: [`contraponto.log`](contraponto.log)
(antes da correção, ambos os casos devolviam `[]`; o comentário no script registra o comportamento antigo).

**Correção** (`src/core/ruas.ts`): sobreposição exata, sem amostragem —
`faixaTocaRetangulo` (SAT nos 4 eixos u, n, x, z para faixa orientada × AABB de prédios/móveis/canais) e
`distanciaFaixa` (ponto → retângulo orientado, para árvores/fontes). Tocar na borda conta como sobreposição
(conservador, como o `dentro` antigo). A checagem de caminhabilidade (`isBlocked`) passou de passo 0,5 → 0,25 m.
Códigos de erro (`rua-sobre-solido`, `rua-sobre-prop`, `rua-sobre-canal`) e mensagens preservados.

## Itens da auditoria (pedido da issue)

1. **Escopo/intocabilidade ✓** — `git diff origin/main...HEAD` (base `04fed5b`): 11 arquivos, só adições de t1;
   `freiburg-mapa.ts` +3 linhas (campo `ruas`, 1 rua); nenhuma outra cidade; `boxes`/`props`/`enfeites`/`mosaicos`/
   `canais`/`water`/`anchors`/`labels`/`bounds` intactos; `map.ts`, `luz.ts`, `ambiente.ts`, `hud.ts` intactos.
2. **Orientação 3D ✓** — `anguloY = -atan2(dz, dx)`: +x local → mundo `(dx, dz)/L`; +z local → normal `(-uz, ux)`,
   a mesma convenção de `waterStrip`. Testes com `matrixWorld` real agora incluem as diagonais não-simétricas
   pedidas `(0,0)→(10,4)` e `(10,4)→(0,0)`, bijeção vértice↔canto (ordenados, 1e-6) e guias contidas na largura
   **no referencial da rua** (projeções em u/n) nas 7 orientações. Nenhum erro de sinal ou troca comprimento/largura.
3. **Camadas/orçamento ✓** — faixa `y = 0,006` ∈ (0; 0,012), abaixo de mosaicos (0,012), capacho (0,018),
   glow (0,016), Bächle (0,045–0,08) e canais (0,015–0,12); `polygonOffset -1/-1`, `receiveShadow`.
   3 malhas/rua (1 quad de 4 vértices + 2 guias), geometria de guia partilhada entre as duas guias, material de
   guia comum a todas as ruas (3 ruas → 9 malhas, 4 materiais). Fallback limpo sem `document`, com `getContext`
   devolvendo `null` ou ausente. Topo das guias (0,022) fica acima dos mosaicos/capachos, mas a Konviktstraße
   tem folga ≥ 1,2 m de todos eles (abaixo) — sem conflito real; a arte plana continua por cima do calçamento.
4. **Isolamento ✓** — grupo `ruas` filho de `street-root`; invisível dentro da padaria (teste de t1, reexecutado);
   mapa sem `ruas` (ou `[]`) não cria grupo nem mexe no pai.
5. **Geometria real e rota ✓** — folga mínima medida da faixa inteira (bordas e guias incluídas, pois moram
   dentro da largura): **1,20 m** (árvore em 45,9); barraca mercado5 1,80 m; portal Weber 3,60 m; portal Sommer
   5,00 m; coro do Münster 4,50 m; banco mais próximo 4,81 m; Bächle 6,50 m; mosaicos e canais muito além.
   Script: [`folgas.mjs`](folgas.mjs) · saída: [`folgas.log`](folgas.log). Teste de regressão exige ≥ 0,3 m de
   tudo (prédios, barracas, bancos, árvores, fonte, mosaicos, canais, portais, Bächle). `walkingRoute` de
   `anchors.start` até `de`, `ate`, Weber e Sommer (teste de t1) ✓; `casario.test.ts` e `proporcao.test.ts` ✓.
6. **Minimapa/mapa grande ✓** — 16 ângulos de câmera (0..2π) × 2 ruas (Konviktstraße N-S + diagonal assimétrica):
   polígono desenhado = `paraTela ∘ cantosRua` exato; nome com giro ∈ [−π/2, π/2] em todos os ângulos (nunca de
   cabeça para baixo); modo mini sem texto da rua; clique do mapa grande volta ao mundo com erro < 1e-6 m
   (rect deslocado, 4 giros); `paraTela ↔ paraMundo` fecha em 1e-9 nos 16 ângulos.
7. **Validador ✓ (após correção)** — rejeita nome vazio/duplicado (sem caixa, locale de), números não finitos,
   comprimento < 4 m (incl. zero), largura < 2 m (incl. 0 e negativa), fora dos bounds, bloqueada, sobre
   prédio/móvel/árvore/fonte/canal — agora de forma exata; aprova todas as cidades reais
   (`validateWorldContent(world)` sem erros `rua-*`).
8. **Regressões ✓** — 16 testes novos (982 → 998), todos determinísticos, sem navegador.

## Comandos (saídas commitadas)

| Comando | Resultado |
| --- | --- |
| `npm run metas -- freiburg --eixo ruas --minimo 1` | **exit 0** · `1 / 1 ✓ bateu, pare aqui` ([`metas.log`](metas.log)) |
| `npm run metas -- freiburg` | `ruas nomeadas 1 / 3 · já existe: Konviktstraße` (todas as metas batidas seguem batidas) |
| `npm run check` | **exit 0** · tsc + **85 arquivos / 998 testes** + peso + currículo + validar-entrega + escala ([`check.log`](check.log)) |
| `npm run build` | **exit 0** ([`build.log`](build.log)) |

Nota: com `--minimo 1` o script imprime `1 / 1` (o mínimo pedido substitui o alvo na linha); o `1 / 3` da meta
final aparece em `npm run metas -- freiburg`. Semântica preexistente de `scripts/metas.mjs`, igual para todas as
missões — não é defeito de t1.

## Arquivos tocados nesta revisão

- `src/core/ruas.ts` — sobreposição exata (`faixaTocaRetangulo`, `distanciaFaixa` exportadas, puras, sem DOM);
  amostragem de caminhabilidade 0,5 → 0,25 m.
- `src/core/ruas.test.ts` — +9 testes (contrapontos do banco/árvore, diagonal rente à borda, toque na borda,
  dimensões ≤ 0, exatidão das funções, folga real da Konviktstraße em 3 testes).
- `src/render/ruas.test.ts` — +2 casos de orientação (assimétrica e inversa), bijeção de vértices, guias no
  referencial local, orçamento de render, fallback de Canvas 2D (+4 testes).
- `src/ui/minimapa.test.ts` — +3 testes (varredura de câmera, clique, ida-e-volta).

Render (`render/ruas.ts`, `scene.ts`), UI (`minimapa.ts`), conteúdo e demais cidades: **inalterados** — a
auditoria não encontrou defeito neles.

## Observações registradas (sem correção, com motivo)

- **Guias × arte plana**: topo 0,022 > mosaicos 0,012 / capacho 0,018. Sem conflito na Konviktstraße (folga
  medida). Rua futura que cruze mosaico desenha o mosaico por cima do calçamento (correto); só a guia na borda
  poderia cruzar a arte — julgamento visual do dono no lote futuro. Não se rejeita rua sobre mosaico/portal de
  propósito: calçada diante de porta é o caso de uso normal das próximas ruas.
- **Bächle fora do validador** (documentado por t1): ruas reais cruzam Bächle; a água (0,045+) fica por cima.
- **Slug de grupo**: `Konviktstraße` e `Konviktstrasse` geram o mesmo slug `rua:konviktstrasse`; nenhum código de
  produção busca por slug (só testes), então não há efeito. Nomes duplicados de verdade já são rejeitados.
