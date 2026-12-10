# Dublin 3D (Diorama Chibi) — guia de avaliação da mala perdida

Cliente 3D estilizado em Three.js (estética diorama chibi com câmera inclinada, inspirada no estilo visual de Pokémon Brilliant Diamond, 100% procedural e `CC0-1.0`) mantendo integralmente os mapas, a jogabilidade, a conversa real, o Caderno e as consequências da cena da mala perdida de Dublin (`#976`), sem alterar nem remover `/jogo/2d/`.

## Como abrir

- **Local (desktop):** rode `npm run dev` e abra [http://localhost:4170/jogo/3d/](http://localhost:4170/jogo/3d/).
- **Local (iPhone / celular na mesma rede):** rode `npm run dev -- --host 0.0.0.0 --port 4170` e abra `http://<IP-DO-COMPUTADOR>:4170/jogo/3d/`.
- **Preview sugerido (antes da publicação):** [https://idiomas.mnrs.com.br/jogo-preview/dublin-3d-bdsp/3d/](https://idiomas.mnrs.com.br/jogo-preview/dublin-3d-bdsp/3d/) (`/jogo-preview/dublin-3d-bdsp/3d/`).
- **Rota de produção (após merge na `main`):** [https://idiomas.mnrs.com.br/jogo/3d/](https://idiomas.mnrs.com.br/jogo/3d/) (`/jogo/3d/`).
- **Rota 2D preservada:** `/jogo/2d/` continua intacta, com save separado (`jogo-idiomas-2d-dublin-v1` vs. `jogo-idiomas-3d-dublin-v1` no `/jogo/3d/`).

## Controles e fluxo rápido

- **Celular / toque:** toque diretamente em qualquer piso, morador, mala verde ou placa para andar via BFS (com anel 3D no destino) e interagir ao chegar; ou use o D-pad virtual + botão **A** (ocultos automaticamente durante diálogo/Caderno).
- **Computador:** clique no cenário ou use `WASD`/Setas, `Enter`/`Espaço` (interagir), `Esc` (fechar painel) e `C` (Caderno).
- **Rota A (devolver ao dono):** Connolly Station `(6, 7)` → inspecione a mala verde na plataforma 2 → fale com Ciarán (`Can I help?` → `I can find the owner.`) → saia para o exterior → atravesse a Ha'penny Bridge → entre em *The Liffey Lantern* → pergunte a Maeve/Aoife sobre `E. D.` → saia e devolva a mala a Eoin perto da ponte → continue conversando pós-resolução → volte à estação e confirme que a mala sumiu.
- **Rota B (Achados e Perdidos):** inspecione a mala → fale com Ciarán (`Can I help?` → `Lost and Found, please.` → informe o trem e seu nome) → siga conversando após a resolução.

## Métricas reais medidas após `npm run build`

Evidência completa em [bundle-3d.json](../evidencias/issue-1062/bundle-3d.json). Todos os assets 3D, texturas procedurais e 6 retratos chibi SVG são `CC0-1.0` e inventariados em [CREDITOS-3D.md](../../src/cliente3d/CREDITOS-3D.md) (zero assets pagos, zero `src/render/`, zero `.glb` de `public/modelos/`).

### Orçamento de bundle e assets

Reprodução: `METRICAS_3D=1 npx vitest run src/cliente3d/auditoria-3d.test.ts src/cliente2d/bundle.test.ts --silent=false` após o build. Gzip medido com `node:zlib` (`gzipSync`), não com as estimativas exibidas pelo Vite. O grafo inclui os chunks transitivos, inclusive imports dinâmicos.

| Medida | `/jogo/3d/` (medido) | Orçamento `/jogo/3d/` | `/jogo/2d/` (preservado) | `/jogo/` (principal) |
| --- | ---: | ---: | ---: | ---: |
| HTML bruto / gzip (`3d/index.html`, CSS inline) | 19.496 B / 4.743 B | — | 13.998 B / 3.430 B | 61.810 B / 13.846 B |
| JS total transitivo (bruto) | **1.869.729 B** (1,78 MiB) | ≤ 2.726.298 B (2,6 MiB) | 1.013.324 B (0,97 MiB) | 8.703.538 B (8,30 MiB) |
| JS total transitivo (gzip) | **555.286 B** (542,3 KiB) | ≤ 768.000 B (750 KiB) | 312.968 B (305,6 KiB) | 2.736.253 B (2,61 MiB) |
| HTML + JS + CSS total (gzip) | **560.028 B** (546,9 KiB) | ≤ 798.720 B (780 KiB) | 316.398 B (309,0 KiB) | 2.763.424 B (2,64 MiB) |
| Chunk dedicado `three-*.js` (bruto / gzip) | 797.749 B / 223.903 B | isolado | **0 B / 0 B** | 797.749 B / 223.903 B |
| Chunk próprio `cliente3d-*.js` (bruto / gzip) | 81.633 B / 26.963 B | — | — | — |
| Assets externos em `public/3d/` | **0 B** (100% procedural) | ≤ 262.144 B (256 KiB) | 0 B | — |

### Orçamento 3D por mapa (alvo 60fps mobile/notebook)

| Mapa | Triângulos (teto ≤ 35.000) | Meshes (teto ≤ 220) | `InstancedMesh` | Materiais únicos | Geometrias únicas | Câmera (pitch / FOV) | ShadowMap / DPR |
| --- | ---: | ---: | ---: | ---: | ---: | :---: | :---: |
| `interior-connolly` (Connolly Station) | **3.685** | **65** | 3 | 47 | 55 | 50° / 38° | 1024 px / ≤ 2 |
| `exterior` (Rua, Ha'penny Bridge & Liffey) | **27.699** | **130** | 24 | 79 | 108 | 50° / 38° | 1024 px / ≤ 2 |
| `interior-lantern` (The Liffey Lantern) | **5.802** | **67** | 9 | 44 | 56 | 50° / 38° | 1024 px / ≤ 2 |

Números da cena: [cenas-3d.json](../evidencias/issue-1062/cenas-3d.json), emitidos pelo teste headless. A contagem inclui os objetos ocultos e não aplica culling; meshes são aproximação de draw calls do passe principal, não uma medição da GPU. O passe de sombra pode adicionar até 39/86/44 meshes e 2.725/20.609/4.012 triângulos (estação/exterior/pub), respectivamente. Assim, a soma conservadora de meshes dos dois passes é 104/216/111. Os orçamentos não demonstram 60fps em dispositivo real.

Oclusão geométrica: [oclusao.json](../evidencias/issue-1062/oclusao.json). Nenhum dos 187 tiles livres analisados nos interiores intercepta o raio entre câmera e cabeça do jogador; 16 de 196 no exterior têm alguma interseção, principalmente atrás das duas fachadas sul. Verificar o impacto visual no preview.

## Checklist visual para avaliação humana (comparação com Pokémon Brilliant Diamond)

Nenhum navegador ou avaliação visual por IA foi usado neste entregável; os itens abaixo são para conferência direta no iPhone e no notebook:

- [ ] **Câmera inclinada:** enquadramento em perspectiva de cima (~50° na exploração, ~47° no diálogo) com leitura clara dos interiores (paredes frontais abertas) e da rua/ponte.
- [ ] **Proporções chibi:** jogador e 6 moradores com cabeça grande (~47% da altura), rostos expressivos, silhuetas distintas e passo saltitante suave ao caminhar.
- [ ] **Árvores arredondadas e vegetação:** fileiras de árvores estilizadas em 3 camadas, grama verde saturada com flores coloridas e tufos sem ruído visual.
- [ ] **Caminhos, arquitetura e marcos de Dublin:** caminhos de terra/calçada bem contrastados, Connolly Station, Ha'penny Bridge sobre o Liffey, The Liffey Lantern verde, caixa de correio irlandesa e placas de madeira.
- [ ] **Iluminação e sombras suaves:** luz ensolarada quente com soft/toon shading e sombras suaves (PCFSoft 1024 px) sem serrilhado nem zonas escuras demais.
- [ ] **Diálogo moderno e HUD:** pílula superior limpa, caixa de diálogo translúcida com retratos chibi SVG, tradução PT alternável, chips clicáveis e teclado virtual no celular sem cobrir o campo de resposta.
- [ ] **Fluidez a 60fps e transições:** movimento suave a 60fps no iPhone e notebook, fade limpo entre estação ↔ exterior ↔ pub sem loop de portal, e sumiço físico da mala verde ao concluir a cena.
