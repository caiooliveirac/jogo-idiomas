---
name: jogo-cena
description: Criar uma cena ou cidade nova reaproveitando o motor (controles, diálogo por nível, memória, verificação). Use quando o pedido for um lugar, morador ou aventura nova.
---
# Nova cena / nova cidade

A cidade é pacote de dados, nunca motor novo. Carregar só os contratos pertinentes (via jogo-sessao): `docs/contratos/mundo-cidade.md`, `docs/contratos/narrativa-estado.md` e `docs/pedagogia.md` (via `docs/constituicao.md`). Modelo mínimo: `kyoto-mapa.ts`/`kyoto.ts`. Vault: `codigo/cidade-nova.md` (**o que reaproveita × o que nunca se copia**) e `codigo/idioma-novo.md`.

1. **Spec primeiro:** `specs/<cena>.md` pelo `_modelo.md` + linha em `inicio.md`; moradores/locais em `conteudo/<cidade>/`. Decisões sentidas → `01-pendentes.md`.
2. **Mapa greybox** `src/content/<cidade>-mapa.ts`: arquitetura **da cidade** (`estilo` + `kind` do país; sem estilo, criar em `src/render/`), `anchors` caminháveis, `labels`, `stations`. **Nunca copiar** Bächle (`water`), fachadas, marcos, kit de casas nem a lenda de outra cidade.
3. **Falas** `src/content/<cidade>.ts`: mesmos IDs de nós em A1/A2/B1; cada nó com saída alcançável (`ok && !info && !skill` incondicional ou par complementar `flag` + `!flag`); `ok:false` com `reply` que reformula; toda flag em `if` com produtor; `barks.wie_bitte`, `tuning`, `lexicon` (regex válida) e `helpers` no idioma da cidade.
4. **Moradores:** `npcs` com `modelo` + papel em `src/content/elenco.ts` **reusando corpos, rigs e clipes do acervo**. **Proibido** adicionar hardcoding de Lena, Frau Hug, barco ou personagem novo em `src/core/game.ts`; **proibido** qualquer chamada/URL a API paga em `src/`.
4b. **Conversa livre:** `src/content/conversa/<cidade>.ts` (fichas + 1ª unidade, molde Xi'an/Cairo) pela `jogo-motor-npc`.
5. **Desafios e RPG:** desafios versionados em `src/content/desafios.ts` (`bloqueadaPorNivel: false`, `porNivel` distinto em A1/A2/B1, escuta só com `.mp3` real, `exigeProducao` com `producoes`); itens/coleções/skills existentes em `src/content/rpg.ts`.
6. **Mundo:** registrar em `src/content/world.ts` (`cities` + `rails`). Ordem: Freiburg → Strasbourg antes de Japão/China (Kyoto: exceção do Caio, 07/12).
7. **Validar e provar:** rodar `jogo-verificar` (`npm run check` inclui `npm run validar`). Handoff via jogo-sessao; prova: "fluente jogaria?", 30–60 FPS no celular.
8. Só após aprovação jogando: `jogo-vozes` e arte (T-05).

T-09: iniciante age por gesto ou duas palavras; avançado pelo que entende sem apoio. Errar nunca trava.
