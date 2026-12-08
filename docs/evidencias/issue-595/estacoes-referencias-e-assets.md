# Estações culturais das cinco cidades — referências, kit e assets (#595 · parte t2 / #598)

Código: volume físico em `src/core/estacoes.ts` (chave `station.id`), identidade em `src/content/estacoes.ts`,
desenho em `src/render/estacao.ts` (`montarEstacoes`, chamado em `src/render/scene.ts` no lugar da cabine azul
`#2f5d8a`). Mapas (`stations`, `boxes`) **não mudaram**.

## 1. Referências reais e os 3 traços que sobrevivem ao diorama

Fontes livres: categorias do Wikimedia Commons (fotos com autor e licença individuais, majoritariamente CC BY-SA),
conferidas por HTTP 200 em 07/12/2026. As imagens não foram baixadas nem analisadas; os traços vêm da
documentação pública dos prédios.

| Estação | Referência (Commons) | Prédio real | 3 traços no jogo |
|---|---|---|---|
| Freiburg · `Hauptbahnhof` | [Category:Freiburg (Breisgau) Hauptbahnhof](https://commons.wikimedia.org/wiki/Category:Freiburg_(Breisgau)_Hauptbahnhof) | Prédio de recepção de 1999–2001: volume claro e envidraçado, marquise de aço sobre a entrada, torre de escritórios, ponte Stühlinger e bonde à porta | marquise fina de aço e vidro; torre com relógio ferroviário (mostrador branco); faixa azul-marinho com letreiro branco |
| Strasbourg · `Gare de Strasbourg` | [Category:Gare de Strasbourg](https://commons.wikimedia.org/wiki/Category:Gare_de_Strasbourg) | Prédio de 1883 em arenito rosa dos Vosges, envolto desde 2007 pela verrière curva de vidro e aço (AREP, ~120 × 25 m) | casca curva de vidro diante da fachada; arenito rosa com arcos redondos; relógio central no frontão |
| Kyoto · `京都駅` | [Category:Kyoto Station](https://commons.wikimedia.org/wiki/Category:Kyoto_Station) | Hiroshi Hara, 1997: átrio-vale de aço e vidro com grelha espacial (matrix), pórtico geométrico cinza | grelha de aço sobre vidro; pórtico retangular cinza-grafite; placa branca limpa `京都駅` (CJK) |
| Cairo · `محطة مصر` (Ramsés) | [Category:Ramses Station](https://commons.wikimedia.org/wiki/Category:Ramses_Station) | Estação de 1893 refeita em estilo neo-islâmico/mameluco (1955): arenito ocre/creme, ablaq, arcos pontudos, torreão de relógio | faixas ablaq e arcos pontudos; torreão de relógio com cúpula; letreiro árabe RTL `محطة مصر` + muxarabi |
| Xi'an · `西安站` | [Category:Xi'an Railway Station](https://commons.wikimedia.org/wiki/Category:Xi%27an_Railway_Station) | Fachada reformada em estilo Tang/Ming, defronte à muralha: tijolo cinza, colunas vermelhas, telhado duplo | telhado duplo de beiral curvo (飞檐); colunas vermelhas e arcos simétricos em tijolo cinza; lanternas vermelhas e letreiro dourado `西安站` |

Desvios do real por causa do jogo: escala de diorama (corpo 4,4–5,6 m, topo 5,6–8,6 m para o herói de 1,74 m);
fachadas reduzidas a 4–8 m; não se entra no prédio (o painel de viagem abre no ponto `st.at`, diante da fachada).

## 2. Volume físico (m) — `src/core/estacoes.ts`

| id | centro | w × d | h / topo | frente | marquise | folga até `st.at` |
|---|---|---|---|---|---|---|
| freiburg | (-54, 8.5) | 7 × 8 | 5.2 / 8.6 | +x | 1.8 | 3.25 |
| strasbourg | (-31.4, 8.85) | 4 × 6.2 | 4.6 / 5.6 | +x | 1.4 (verrière dentro da pegada) | 2.4 |
| kyoto | (-31.6, 4) | 4.6 × 7.6 | 5.6 / 6.2 | +x | 1.2 | 2.3 |
| cairo | (-5.1, 29.6) | 7.4 × 4.4 | 4.8 / 7.4 | +x | 0 | 1.4 |
| xian | (-3, 35.3) | 7 × 2.2 | 4.4 / 6.6 | -z | 0.9 | 1.2 |

- Colisão pedestre: `stationSolids(map)` entra em `walkBarriers` (`core/map.ts`) e na validação de ruas (`core/ruas.ts`).
- Câmera: `cameraSolids` usa `stationCameraSolids(map)` (corpo + laje da marquise); o cubo fixo `st.at.x - 1.2` saiu.
- **Desvios da sugestão da issue** (os testes existentes mandam):
  - Cairo: a sugestão era `x = 0, z ≈ 30.6`, mas `cairo-mapa.test.ts` e `cairo.test.ts` exigem o eixo `x = 0` livre até `z = 31`. O pavilhão foi para o terreno vazio a oeste do eixo (`x ∈ [-8.8, -1.4], z ∈ [27.4, 31.8]`), com a fachada para a al-Muizz.
  - Xi'an: com `z ≈ 36.2` e 2,6 m de fundo, a porta da loja `(-5, 42)` ficava bloqueada (`xian-mapa.test.ts`). Ficou em `z ∈ [34.2, 36.4]`: corredor de 5,2 m no 站前街 e beco de 1,6 m até as portas do sul.

## 3. Kit modular (`src/render/estacao.ts`)

Peças comuns: `plataforma`, `banco` (assento a 0,46 m), `relogio`, `quadroPartidas`, `lampiao` (malha
`entrance-lantern`, acende à noite por `amb.registrarLampiao`), `portico`, `bilheteria`, `bicicletario`,
`muxarabi`, `placaEstacao` (canvas 1024 px; árabe com `aplicarDirecao` → RTL; família CJK para 京都駅/西安站).
Silhuetas por cidade: `marquise-aco-vidro` (Freiburg), `bolha-vidro-curva` (Strasbourg), `trelica-vidro` (Kyoto),
`arcos-cupula` (Cairo), `beiral-duplo` (Xi'an). Grupo `estacao-casca` (some quando houver `.glb`) e `estacao-kit`
(letreiro, luz e mobiliário ficam). `montarEstacoes` devolve `{ grupos, carregamentos }`; `View.carregamentosEstacoes`
expõe as promessas para o pré-carregador de cena (t3).

## 4. Assets e créditos Tripo3D

| Asset | Situação |
|---|---|
| `public/modelos/<cidade>-estacao.glb` (5) | **não gerados** — nenhum existia antes (conferido em `public/modelos/`) |

- **Bloqueio registrado:** o ambiente desta execução (container descartável do Mission) não tem o cliente Tripo
  (`~/.config/tripo/tripo.mjs` ausente; `~/.config` não existe) nem credencial configurada. Por regra, não se
  buscou credencial por outro meio. Saldo antes/depois: **não verificável aqui**. Créditos consumidos: **0**.
  Gerações feitas: **0** (autorização do Caio intacta para as 5 estações, 1 geração por estação no máximo).
- O catálogo (`ESTACOES_VISUAIS[id].modelo`) fica vazio enquanto não houver arquivo: nenhum pedido 404 no celular.
  `src/render/estacoes.test.ts` exige "declarado ⇔ existe" e, para cada `.glb` presente, `sha256` em
  `public/modelos/CREDITOS.md`, ≤ 2,5 MB e frente medida por `scripts/frente.mjs`.
- Para gerar depois (VPS com o cliente Tripo, seguindo `.claude/skills/jogo-cidade-visual/SKILL.md`):
  1 multivista por estação a partir de conceito diorama com os 3 traços acima → `scripts/visual/baixar-tripo.mjs`
  → `node scripts/leve.mjs` (WebP ≤ 1024 px) → `node scripts/frente.mjs` → copiar para `public/modelos/<id>-estacao.glb`,
  preencher `modelo` (e `frenteModelo` se a frente medida não for `+z`) em `src/content/estacoes.ts` e a linha
  com task/model ID, sha256 e créditos em `CREDITOS.md`. O `marco()` encaixa na pegada `w × d` com pivô no chão.

## 5. O que o Caio deve conferir no preview (sem captura de tela)

1. Freiburg, saída oeste do Münsterplatz: marquise de aço, torre com relógio, faixa azul `Hauptbahnhof`.
2. Strasbourg, junto à Camille: fachada rosa atrás da bolha de vidro, letreiro `Gare de Strasbourg`.
3. Kyoto, início de Sannenzaka: grelha de aço/vidro e placa branca `京都駅` legível.
4. Cairo, ao chegar (sul da al-Muizz): arcos pontudos, faixas ablaq, cúpula do relógio, `محطة مصر` lido da direita para a esquerda.
5. Xi'an, 站前街: telhado duplo de beiral curvo, colunas e lanternas vermelhas (acesas à noite), letreiro dourado.
6. Em todas: andar até a estação abre o painel de viagem; ninguém atravessa o prédio; a câmera não entra nele.
