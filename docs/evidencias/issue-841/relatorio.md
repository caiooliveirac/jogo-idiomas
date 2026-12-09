# Evidência — Issue #841: Cairo · Shari' al-Muizz (`area` 8832 → 13056 m²)

## Resumo numérico

| Métrica | Antes (`main`) | Depois (`#841`) | Meta do lote / final |
|---|---:|---:|---:|
| `bounds` | `x ∈ [-24, 72]`, `z ∈ [-60, 32]` (`96 × 92 m`) | `x ∈ [-24, 72]`, `z ∈ [-104, 32]` (`96 × 136 m`) | — |
| `area` (área caminhável, m²) | `8832` | `13056` | `≥ 12832` (`< 13600`, final `15000`) |
| `boxes` totais | `72` (`15` da `#309` + `57` da `#479`) | `113` (`+41` em `QUARTEIROES_NORTE`) | — |
| `fachadas` (vagas `casario()`) | `67` | `106` (`+39` casas comuns `cairo-casa1..6`) | `24` (batida) |
| Arcos (`kind: 'arco'`) | `3` (`1` antigo + `2` no leste) | `5` (`+2` no norte) | — |
| `props` (bancos/árvores) | `6` | `10` (`+4` no Largo de Bab al-Futuh) | — |
| `labels` bilíngues | `9` | `13` (`+4` no setor norte) | — |
| Outros eixos (`ambiente`, `ruas`, `kit`, `marcos`, `enfeites`, `interiores`, `npcs`, `conversa`, `guia`, `missoes`, `desafios`) | `3 / 1 / 6 / 3 / 0 / 1 / 10 / 6 / 6 / 0 / 0` | `3 / 1 / 6 / 3 / 0 / 1 / 10 / 6 / 6 / 0 / 0` | Inalterados |

## Traçado do novo setor norte (`z ∈ [-104, -60]`)

- **Costas-com-costas sobre o fecho norte do Largo do Khan (`z = -60`, `x ∈ [18.5, 72]`)**: 7 casas `kind: 'cairo'` (`w ≈ 7,64 m`, `d = 7 m`, `frente: '-z'`), sem nenhum fundo exposto.
- **Passagem Leste (`x ∈ [5, 18.5]`, `z ∈ [-67, -60]`)**: abertura de `13,5 m` conectando o Largo do Khan / passagem atrás de Katkhuda diretamente à via L-O **حارة الجمالية · Harat al-Gamaliyya**.
- **Via L-O حارة الجمالية · Harat al-Gamaliyya (`z ∈ [-74, -67]`)**: `7,0 m` livres de ponta a ponta entre o bloco costas-com-costas e os quarteirões do miolo norte.
- **Quatro vias N-S de `7,0 m`** entre os pares geminados costas-com-costas (`x = -11`, `11.75`, `32` e `52`) e a borda leste (`x ∈ [65.5, 72]`):
  - **حارة الخرنفش · Harat al-Khurunfish** (`x ∈ [-24, -17]`, aberta ao Vale do Nilo a oeste);
  - **سوق النحاسين · Suq al-Nahhasin** (`x ∈ [18.5, 25.5]`, prolongamento norte do Suq al-Sagha);
  - Prolongamento norte de Darb al-Asfar (`x ∈ [38.5, 45.5]`);
  - Prolongamento norte de Khan el-Khalili (`x ∈ [58.5, 65.5]`).
- **Prolongamento norte da Shari' al-Muizz (`x ∈ [-5, 5]`)**: `10,0 m` livres até `minZ = -104`, com arco pontudo de `10 m` (vão livre `8,2 m`) em `z = -95.5`.
- **Largo de Bab al-Futuh (`ساحة باب الفتوح`, `z ∈ [-97, -88]`)**: praça linear de `9,0 m` livres com 2 bancos e 2 árvores alinhados com os quarteirões (`x = -11, 12, 32, 52`, fora dos eixos das ruas e a `> 40 m` de todos os moradores), arco de `7 m` (vão livre `5,2 m`) na boca norte de Suq al-Nahhasin (`x = 22, z = -90`), e fecho norte contínuo em `z ∈ [-104, -97]`.
- **Escala humana**: todas as 39 casas novas têm 2 ou 3 pavimentos (`6,0–9,6 m`, razão `3,4–5,6×` o herói de `1,74 m`), fachada `6,25–7,64 m` e profundidade `6,0–7,0 m`, todas preenchidas pelo kit `cairo-casa1..6`.

## Rota de inspeção visual (para o Caio no preview `?cidade=cairo`)

1. Partir da estação **محطة مصر** (`(0, 28)`) e subir a **Shari' al-Muizz** passando pela ahwa do ʿAmm Sayyid, Qalawun, Sabil-Kuttab de Katkhuda e sob o arco antigo (`z = -52`).
2. Conferir a abertura à esquerda para **Harat al-Khurunfish** (`x = -20.5`, vista aberta para o Vale do Nilo) e à direita para a passagem do Largo do Khan até **Harat al-Gamaliyya** (`z = -70.5`).
3. Subir a continuação norte da **Shari' al-Muizz** sob o arco norte (`z = -95.5`) até a borda norte (`z = -102`), depois dobrar a leste pelo **Largo de Bab al-Futuh** (`z = -92.5`) observando bancos, árvores, o fecho norte e o arco de **Suq al-Nahhasin** (`(22, -90)`).
4. Descer por **Suq al-Nahhasin** (`x = 22`) ou **Harat al-Gamaliyya** (`z = -70.5`), conferindo a emenda costas-com-costas (`z = -60`) ao cruzar de volta para o **Largo do Khan** (`z = -44.5`).

## Verificação executada

- `npm run metas -- cairo --eixo area --minimo 12832` → código `0` (`13056 / 12832 ✓ bateu, pare aqui`).
- `npm run metas -- cairo` → `area = 13056 / 15000`, `fachadas = 106 / 24`, próximo lote `cairo-area-15000`, demais eixos inalterados.
- `npm run zonas -- --base origin/main --zona cidade:cairo` → código `0` (todos os arquivos alterados pertencem a `cidade:cairo` ou `livre`).
- `npm run check && npm run build` → código `0` (`tsc -p .`, `vitest run` com `276/276` arquivos e `4547` testes passando, validações de peso, currículo, lista-alvo, entrega, escala e builds Vite cliente/servidor verdes).
