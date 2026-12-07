# Texturas

| Arquivo | Origem | Licença |
|---|---|---|
| chao_paralelepipedo.jpg | acervo do jogo antigo (`/dados/world/arte/cobble.jpg`), pintado para o conceito diorama | do projeto |
| agua_normal1.jpg, agua_normal2.jpg | repositório do three.js r170, `examples/textures/water/Water_{1,2}_M_Normal.jpg` (reduzidas a 512 px) | MIT (three.js authors) |
| chao_freiburg.jpg | Poly Haven, asset `cobblestone_floor_08` (Cobblestone Floor 08, autor Rob Tuytel), mapa *Diffuse* 1K JPEG — https://polyhaven.com/a/cobblestone_floor_08 (arquivo baixado: https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/cobblestone_floor_08/cobblestone_floor_08_diff_1k.jpg, md5 do original `bb640125356d18e3ad8515b9d5bfccef`, 586 KB). Recomprimido com ImageMagick (`-strip -interlace JPEG -sampling-factor 4:2:0 -quality 80`), 1024×1024, 221 KB. Cobre 2 m × 2 m. sha256 `4a32404b365d4fea5c4cfe18aefc1fb2cc6b94899489c36c4f8837729f9d7a49` | CC0 1.0 |
| chao_strasbourg.jpg | Poly Haven, asset `cobblestone_square` (Cobblestone Square, autor Rob Tuytel), mapa *Diffuse* 1K JPEG — https://polyhaven.com/a/cobblestone_square (arquivo baixado: https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/cobblestone_square/cobblestone_square_diff_1k.jpg, md5 do original `bd5280e594d51f1275d45da8856c8b59`, sha256 do original `cd86b70654034629c7f93bd50f49d2e822af16181f378a6ddea788c3cc829999`, 632 KB / 646791 bytes). Pavés quadrados de pedra, para a Place de la Cathédrale e a Rue Mercière. Recomprimido com ImageMagick (`-strip -interlace JPEG -sampling-factor 4:2:0 -quality 80`), 1024×1024, 237 KB (242514 bytes). Asset de 1 m × 1 m. sha256 `10761b2b379fd25bc852d68c7c37accd21065608e4315b209e8b1f835288823f` | CC0 1.0 |
| mosaico_*.jpg | conceito gerado para o jogo (vault `arte/cultura/mosaicos.png`) | do projeto |

Código de terceiros no render: `Sky` e `EffectComposer`/`OutputPass` (three.js, MIT); `n8ao` 2.1.1 (N8python, ISC).
