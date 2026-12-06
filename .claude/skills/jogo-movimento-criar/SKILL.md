---
name: jogo-movimento-criar
description: Receita curta e barata para pôr uma ação, gesto, jeito de andar ou animação nova num personagem do jogo de idiomas (Meshy, acervo ou IK). Use quando pedirem "nova animação", "novo gesto", "fazer ele sentar/nadar/montar", "trocar o andar".
---
# Criar movimento (barato em tokens e créditos)

Leia antes as regras da `jogo-movimento`. Não abra arquivos inteiros: os pontos de troca são poucos.

**1. Já existe?** Nesta ordem: clipes dos pacotes em `public/modelos/anim/*.glb` (nomes: `node -e` lendo o JSON do glb, ou `scripts/referencia-clipes.json`); acervo `/dados/world/hd/people/*.glb`; CC0 (Quaternius) e Mixamo (exige login do Caio: skill `jogo-pronto`). Pose que é geometria (sentar no banco, pedalar, segurar) sai por IK como `src/render/bicicleta.ts`, sem crédito.

**2. Gerar (Meshy, 3 cr/movimento):** diga o custo ao Caio antes. Biblioteca: `GET /openapi/v1/animations/library` (grátis). `POST /openapi/v1/animations {rig_task_id, action_ids ≤ 10}` com a chave `~/.config/meshy/api_key`. Rigs do acervo em `/dados/world/hd/.tmp/meshy/<nome>.json` (`rig`; expiram em ~3 dias; rig novo = 5 cr). Adulto homem: rig do `player_m`; mulher: `player_f`; criança: `kid_girl`.

**3. Empacotar:** `node scripts/anim-pacote.mjs public/modelos/anim/<pacote>.glb <baixados...>` (deps em `~/git/.ferramentas-gltf`). Medir no esqueleto de origem e gravar em `scripts/referencia-clipes.json` (como em `postura.mjs`). Procedência e sha256 em `public/modelos/CREDITOS.md`.

**4. Ligar (só dado):** em `src/content/elenco.ts`, pacote em `clipes`, clipe no gesto (`gestos`), gesto no `perfil` do NPC ou em `gestosHeroi`/`estilosAndar` do herói. Gesto novo: nome em `Gesto` (`core/comportamento.ts`) e reserva em `RESERVA` (`render/animador.ts`). Ação nova do herói (com tempo e regra própria): `core/acao.ts` + tecla em `ui/acoes-heroi.ts`.

**5. Provar:** `npx vitest run src/render/elenco.test.ts src/core/acao.test.ts` e depois `npm run check`. Andar novo: `node scripts/andar.mjs` e um `ritmo` que caiba entre 0,6× e 1,6×. No PR: custo, números e o que só o Caio julga jogando.
