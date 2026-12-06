---
name: jogo-movimento
description: Regras de dinâmica e motricidade de todo personagem do jogo de idiomas (andar, correr, pular, rolar, gestos, bicicleta, escala). Use antes de mexer em animação, ação do herói, NPC que se move ou quando algo "anda estranho", "patina", "está torto", "efeminado" ou "gigante".
---
# Movimento (regras base)

**Onde vive:** núcleo puro `src/core/acao.ts` (ações do herói), `comportamento.ts` (gesto de cada um), `ronda.ts` (passeio); dados `src/content/elenco.ts` (altura, clipes, gestos, `estilosAndar`, `gestosHeroi`); cena `src/render/animador.ts`, `clipe.ts` (retarget), `bicicleta.ts` (IK); entrada `src/ui/acoes-heroi.ts`.

**Regras que todo personagem respeita (cada uma tem teste):**
1. Altura em pé contra a porta de 2,12 m: adulto 1,55–1,85, criança à parte (`elenco.test › altura em pé`).
2. Pé não patina: o clipe toca entre 0,6× e 1,6× da velocidade natural (`› pé sem patinar`). Velocidade nova = estilo com `ritmo`, nunca clipe acelerado além disso.
3. Clipe transferido mantém rosto, pernas e chão do original (`› cada clipe dos pacotes`); parado/andando/falando olha para a frente (≤ 55°).
4. Ninguém fica parado sempre igual (`comportamento.test`); gesto nunca repete em seguida.
5. Ação não empilha; andar corta gesto, não corta pulo; de bicicleta só pedala (`acao.test`).
6. Pose por IK fecha: pé ≤ 4 cm do pedal, mão ≤ 6 cm do guidão (`bicicleta.test`).
8. Vida aditiva (`render/vivacidade.ts`: olhar, respiração, postura por `jeito`) volta à base se o mixer não reescreveu o osso (senão acumula); teste em `vivacidade.test`.
7. "Rebolado" é número: `node scripts/andar.mjs <modelo> <pacotes> <clipes>` (bacia, giro de tronco, largura do passo). Andar padrão masculino tem tronco ≤ metade do Quick_Walk.

**Teclas:** Shift correr · Espaço pular (se não há o que pegar) · R rolar · B bicicleta · T jeito de andar · 1–6 gestos. No toque: coluna de botões à direita.

**Sensação (game feel):** resposta visível em ≤ 100 ms; feedback nunca esconde a próxima decisão. Detalhes e receitas: `referencias/game-feel.md` (MIT); mixer, crossfade e IK no three.js: `referencias/threejs-animation.md` (MIT). Ler só a seção pedida.

**Não fazer:** clipe novo sem medir (`postura.mjs`, `andar.mjs`); quantizar malha com pele no meshopt (desmonta); física de terceiros só para enfeite (o jogo tem colisão própria e escala calibrada em `npm run escala`).

Ação ou animação nova: skill `jogo-movimento-criar`.
