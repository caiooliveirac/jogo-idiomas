---
name: jogo-vocabulario
description: Planejar o vocabulário de um capítulo, morador ou cidade do jogo de idiomas (o que introduzir, repetir e pedir ao jogador). Use antes de escrever um capítulo ou quando pedirem "mais vocabulário", "avanço de vocabulário", "o que ensinar agora".
---
# Vocabulário (planejar antes de escrever)

Fontes: vault `specs/vocabulario.md`. Cena a cena: `jogo-aprender`. Mede o texto, não o jogador (T-15).

**1. Ler o mapa, não o conteúdo:** `npm run lexico -- --mapa [cidade] [--nivel A2]` (`--tudo`: palavra a palavra; `--json`).

**2. Montar a lista do capítulo, nesta ordem:**
1. **Reusar** as de "1 encontro só" e as "semente": palavra vista uma vez quase não fica. Meta: 8 encontros escritos ao longo do jogo, em dias e bocas diferentes.
2. **Pedir** as "prontas para pedir": ouvir vem antes de dizer, e dizer precisa de treino próprio (`producoes`).
3. **Introduzir** poucas novas (teto da régua), do "núcleo de frequência que ainda não aparece", cada uma com 3 aparições no nível (o check cobra). Rara só se a cidade pede (Bächle, Brezel).
4. Entre duas novas que servem, prefira a **parecida com o português** e a **concreta** (objeto que se vê na cena). Falso amigo: glosa avisa.

**3. Como a palavra nova entra:**
- Primeiro numa história só (uma cena, um morador), com o objeto ou o gesto à vista; depois em outros lugares.
- Texto e voz juntos. Cena só de áudio não estreia palavra: usa as "firmes".
- Não estrear juntas palavras que se confundem (cores, dias, duas frutas): uma na cena, a outra no reencontro.
- Bloco pronto ("Ich hätte gern", "Was darf's sein?") vai inteiro no `lexicon` e pede mais repetição que palavra solta.
- Substantivo alemão entra no `lexicon` com artigo (`die Tüte`).

**4. Onde repetir barato (dado, sem cena nova):**
- **Palavra que volta:** fala ou resposta com `if: 'rev:<palavra sem artigo>'` (ex.: `rev:tüte` no ritual da Hug). O motor liga a flag no dia seguinte para até 2 palavras que o jogador viu e ainda não lembrou sozinho. Escreva uma por palavra-alvo, no morador que tem motivo para dizê-la.
- Balão, placa, cardápio, bilhete, Wanderbuch.
- `objetos` da ficha de conversa livre: cada um com id `lex` no currículo, ou não vira evidência.

**5. Conferir:** rodar o mapa de novo (menos "semente", mais "voltam sozinhas") e `npm run check` (régua, `lexicon` sem repetida, `rev:` só com palavra do `lexicon`). No PR: palavras novas, reusadas e pedidas.

**Não prometer:** palavra no jogo não é vocabulário do jogador.
