# Créditos e licença — Cena 3D de Dublin (Diorama Chibi)

## Licença

Toda a geometria procedural 3D, animações procedurais, texturas procedurais em Canvas 2D / `DataTexture`, materiais toon/standard e retratos vetoriais chibi em SVG criados na pasta `src/cliente3d/` são **obra 100% original** desenvolvida especificamente para este repositório e dedicada ao domínio público sob a licença **CC0 1.0 Universal (Creative Commons Zero v1.0 Universal)**:

- **Identificador SPDX**: `CC0-1.0`
- **Autoria**: Equipe e colaboradores deste repositório (`jogo-idiomas`)
- **Origem**: Geração 100% procedural em código TypeScript + Three.js + SVG vetorial (`src/cliente3d/`)
- **Texto legal**: <https://creativecommons.org/publicdomain/zero/1.0/>

## Inventário dos modelos 3D procedurais (`src/cliente3d/`)

| Grupo | Módulo | Elementos | Licença / Origem |
| --- | --- | --- | --- |
| Personagens chibi (7 modelos) | `personagens.ts` | Jogador (viajante de Dublin: gorro/boné coral, jaqueta azul-petróleo, cachecol âmbar, mochila) + 6 moradores (`ciaran` uniforme ferroviário/quepe, `aoife` avental verde e coque, `niamh` cardigã vibrante e cesto da feira, `maeve` suéter bordô, óculos redondos e chanel, `eoin` capa bege e cabelo desalinhado, `seamus` paletó tweed, boina e barba grisalha) | `CC0-1.0` · Procedural original |
| Prédios estilizados de Dublin (4 marcos) | `cenarios.ts` | Connolly Station (tijolo, telhado ardósia inclinado, frontão com relógio e arco), casario georgiano norte com chaminés, The Liffey Lantern (fachada verde, telhado verde-esmeralda, toldo e lanterna pendente), Merrion Bookshop & esquina georgiana | `CC0-1.0` · Procedural original |
| Ponte e rio | `cenarios.ts` | Rio Liffey com superfície animada e faixas de brilho, muros de cais de granito (`InstancedMesh`) e Ha'penny Bridge em arco branco com lanterna central | `CC0-1.0` · Procedural original |
| Vegetação estilizada | `cenarios.ts` | Pinheiros/árvores arredondados em 3 camadas (`InstancedMesh`), flores coloridas em 4 cores (`InstancedMesh`) e tufos de grama (`InstancedMesh`) | `CC0-1.0` · Procedural original |
| Mobiliário urbano e props | `cenarios.ts` | Barracas listradas da Moore Street Market com produtos, caixa de correio irlandesa verde, bancos de madeira, postes de ferro com brilho quente e placas de madeira | `CC0-1.0` · Procedural original |
| Interiores em corte diorama | `cenarios.ts` | Connolly Station (trilhos, dormentes, plataforma 2 com faixa amarela, painel de partidas, balcão do Ciarán, bancos, tapete de saída) e The Liffey Lantern (assoalho de madeira, janelas com feixes de luz solar, estantes com livros/bules coloridos, balcão da Aoife, mesas redondas com xícaras, bancos, lousa do cardápio) | `CC0-1.0` · Procedural original |
| Objeto interativo central (`mala-verde`) | `cenarios.ts` | Mala de couro verde com cintas reforçadas, alça marrom, fechos de latão, etiqueta `E. D.` e halo luminoso suave | `CC0-1.0` · Procedural original |
| Feedback visual 3D | `personagens.ts`, `render3d.ts` | Bolha/marcador 3D flutuante de interação (`…`, `!`, `?`), anel 3D pulsante de destino ao tocar e sombra de contato macia | `CC0-1.0` · Procedural original |

## Inventário dos retratos vetoriais chibi (`src/cliente3d/retratos.ts`)

| Grupo | Módulo | Elementos | Licença / Origem |
| --- | --- | --- | --- |
| Retratos chibi SVG dos 6 moradores | `retratos.ts` | 6 retratos vetoriais em SVG declarativo (sem pixel art): `ciaran` (quepe ferroviário azul-marinho, distintivo dourado e bigode grisalho), `aoife` (coque ruivo e avental verde-esmeralda), `niamh` (lenço mostarda e cardigã bordô), `maeve` (cabelos pretos, óculos redondos e blazer azul-ameixa), `eoin` (cabelo loiro-acobreado despenteado, capa bege e alça de bolsa), `seamus` (boina tweed, óculos finos, barba grisalha e gravata-borboleta vinho) | `CC0-1.0` · Vetorial SVG original |

## Inventário das texturas procedurais (`src/cliente3d/materiais.ts`)

| Textura | Técnica | Uso | Licença |
| --- | --- | --- | --- |
| Mapa de gradiente toon (5 faixas) | `THREE.DataTexture` (`NearestFilter`) | Soft cel/toon shading de todo o diorama | `CC0-1.0` |
| Terreno e pisos (`grama`, `calcada`, `terra`, `rua`, `madeira`, `plataforma`, `agua`) | Canvas 2D procedural (com fallback `DataTexture` headless) | Chão saturado, caminhos, ruas, rio Liffey e assoalhos | `CC0-1.0` |
| Arquitetura e placas (`tijolo`, `telha`, `placa-madeira`, `painel-partidas`, `lousa-pub`) | Canvas 2D procedural (com fallback `DataTexture` headless) | Fachadas, telhados inclinados, placas, painel e cardápio | `CC0-1.0` |
| Rostos chibi (7 texturas) e bolhas (`…`, `!`, `?`) + `sombra-contato` | Canvas 2D procedural (com fallback `DataTexture` headless) | Expressões dos personagens, marcadores 3D e sombra sob os pés | `CC0-1.0` |

## Declarações obrigatórias

- **Zero assets pagos**: nenhum modelo, textura ou serviço pago (como Meshy, Tripo ou packs comerciais) é utilizado ou importado por `src/cliente3d/`. Nenhum arquivo de `public/modelos/` ou `src/render/` é importado.
- **Zero IP da Nintendo ou da Game Freak**: nenhum nome, personagem, textura, malha, paleta proprietária ou elemento de franquias da Nintendo/Game Freak foi copiado ou adaptado. Toda a estética refere-se exclusivamente à técnica artística genérica de diorama 3D estilizado visto de cima com proporções chibi, aplicada a cenários e personagens 100% originais de Dublin.

## Biblioteca de renderização

- **Three.js** (dependência `three` do projeto): autoria dos colaboradores de Three.js, licença MIT, origem [repositório oficial](https://github.com/mrdoob/three.js). A licença CC0 acima cobre a arte procedural e os retratos originais, não a biblioteca de terceiros.
- A cena não inclui fontes remotas, modelos binários nem texturas importadas. Os dados de mapa, diálogo e controles vêm do cliente 2D existente, cujo código não é relicenciado por este inventário.
