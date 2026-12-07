---
name: jogo-cidade-visual
description: Motor de produção visual de uma cidade do jogo de idiomas (rua real → referências → conceitos diorama → Tripo → GLB no mapa → antes/depois). Use ao criar ou melhorar o visual de qualquer cidade.
---
# Motor visual de cidade
Caminho que deu certo em Freiburg, em scripts (`scripts/visual/`). Dados e imagens no vault: `arte/cidades/<cidade>/` (`rua.json`, `refs/`, `pranchas/`, `prompts/`, `conceitos/`, `tripo/`, `jogo/`). Regras de identidade: vault `codigo/cidade-nova.md`.

1. **Rua** (`rua.json`): um trecho real que valha a caminhada (marco visível de longe, casario, um estabelecimento ligado aos moradores). Peças: `ambiente` (canais, pontes, ruas, calçamento, luz), `marco` (Tripo multivista), `loja`, `kit` (6 casas), `interior` (6 móveis). Para cada peça: buscas também no idioma local e **3 traços** que sobrevivem à estilização. Desvio do real por causa do jogo vai em `desvios`.
2. **Referências** (VPS, rede): `node scripts/visual/referencias.mjs <vault> <cidade>` → Commons com autor e licença. **Mínimo 12 grandes referências por cidade** além do ambiente geral; faltou, busque melhor (idioma local) e só então empreste de cidade vizinha da região.
3. **Pranchas**: escolher olhando, `python3 -I scripts/visual/prancha.py <vault> <cidade> <peça> 01.jpg …` (conta o mínimo). Mostrar ao Caio e na galeria.
4. **Conceitos** (VPS, assinatura): `python3 -I scripts/visual/prompts.py` → `node scripts/visual/conceitos.mjs <vault> <cidade>` (Codex + image_gen, estilo = Kaufhaus/kitA/weinstube de Freiburg). Letreiros sempre em branco: o jogo escreve o texto.
5. **Tripo** (orçamento autorizado; registre task e chave em `rua.json.tripo`, consulte antes de repetir): marco = `vistas.py` (frente|esquerda|costas) → upload (`subir.sh`) → multivista HD v3.5, 20–50k faces, textura 2K. Kit/móveis = `grade.py` → imagem única HD v3.1, 20k.
6. **Integrar**: `node scripts/visual/integrar.mjs <glb> <nome> "<procedência>" "<task → modelo>"` (frente medida, sha256, CREDITOS). No mapa: `modelo: { nome, giro }` (frente +x; `giroPara`), `kit` nas casas comuns, `enfeites`, interior em `map.interiors`.
7. **Provar**: `npm run check`; antes/depois na mesma rota pela câmera do jogador, desktop e celular; galeria `python3 -I scripts/visual/galeria.py`. Julgamento final é do Caio.
