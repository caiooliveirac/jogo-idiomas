# Acervo do jogo antigo (`caiooliveirac/idiomas`)

Só os ativos que custaram dinheiro ou trabalho e servem ao jogo novo. Nada de código, motor ou documento de plano.
Fonte: `caiooliveirac/idiomas@789aaaf` (05/12/2026). Tudo o que entra no jogo sai daqui pelo `manifesto.json`.

| Pasta | O que tem |
|---|---|
| `voz/de`, `voz/fr` | 104 mp3 ElevenLabs `eleven_v4` já pagos (9 narração + 91 moradores DE, 4 FR). No manifesto: texto exato, tradução, falante, voice_id e prompt com as tags. |
| `voz/vozes-candidatas.json` | Vozes escolhidas por idioma, para gerar falas novas com as mesmas vozes. |
| `modelos/kit`, `modelos/texturas`, `modelos/ceu` | 16 glb CC0 (Quaternius, Kenney) + `stadtarchiv.glb` original; texturas e céu Poly Haven CC0. Créditos em `modelos/CREDITOS-kit.md`. |
| `modelos/meshy-npcs-prompts.json` | Prompts, altura, animações e objetos de mão dos 13 personagens do Meshy. |
| `conceitos/personagens` | 13 conceitos pintados (IA de imagem) usados como entrada do Meshy. |
| `vocabulario/de`, `vocabulario/fr` | Pacote (frequência, lema, gênero, plural, IPA, CEFR, exemplos traduzidos) e léxico (sentidos com glosa PT). Os outros 23 idiomas ficam no repo antigo. |
| `conteudo/` | Histórias `historia/1` (café, padaria, pão), revisão em enredo, 24 moradores com rotina e falas, cultura de Freiburg, regiões Freiburg e Saint-Claire, missões e pacotes RPG convertidos de TypeScript para JSON. |

**Modelos do Meshy (pagos):** os 15 personagens e objetos riggados que ficavam só em `magalu:/dados/world/hd/` foram copiados em 06/12 para `modelos/meshy/` (sha256 no manifesto; originais intactos no servidor). Os que o jogo usa também estão em `public/modelos/` (mesmo conteúdo, o git guarda uma vez só).

Manifesto: cada item tem `id`, `tipo`, `arquivo`, `idioma`, `texto` ou `descricao`, `origem` (fonte, licença, caminho antigo), `pago`, `bytes` e `sha256`.
Esta pasta não é servida pelo site; o jogo copia para `public/` só o que usar.
