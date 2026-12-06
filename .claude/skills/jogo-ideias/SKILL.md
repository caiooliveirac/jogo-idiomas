---
name: jogo-ideias
description: Trazer, avaliar ou registrar ideias novas para o jogo de idiomas (ensino, diversão, venda) sem reler o projeto inteiro. Use quando pedirem "mais ideias", sugestões, brainstorm, ou ao receber ideias de outra IA.
---
# Ideias novas (barato em tokens)

**Ler só:** vault `ideias.md` (banco + receitas) e `01-pendentes.md`. Nada de reler contratos inteiros: o crivo abaixo já é o resumo deles. Abra um contrato só se a ideia tocar a regra dele de perto.

**1. Gerar por receita, não do zero.** Ideia = receita × morador × lugar × habilidade. As receitas estão em `ideias.md`; combine com o elenco e os lugares que já existem (`src/content/freiburg.ts`, `elenco.ts`). Receita nova só se nenhuma servir; aí ela entra na lista.

**2. Crivo (todas sim, senão descartar ou reescrever):**
1. O idioma muda a ação? Entender abre algo; errar reformula, nunca trava (T-09).
2. Uma pessoa fluente ainda jogaria? (`pipeline-conteudo.md`)
3. Cabe como situação entre várias, sem trilho nem "if" de personagem no motor? (`narrativa-estado.md`)
4. Prova honesta: a modalidade cobrada é a praticada; ajuda vira exposição, não acerto (T-15, P-26).
5. Zero API paga durante o jogo; voz é mp3 gravado uma vez (T-07).
6. Faltar nunca pune: sem vida, energia ou ofensiva que tranca (`agenda-recompensas.md`).
7. Pouco texto na tela; o resto vira gesto, lugar ou objeto.
8. Reusa o que existe: só dado em `src/content/`, ou diz qual peça de motor falta.

**3. Cruzar antes de registrar.** `grep` da ideia em `ideias.md`, `01-pendentes.md` e `gh issue list`. Já existe? Some à linha existente, não crie outra. Bate numa decisão travada (`00-decisoes.md`) ou pendente? Marque **conflito** com o número e não escolha pelo Caio.

**4. Registrar (uma linha por ideia em `ideias.md`):**
`| nome | receita | morador/lugar | habilidade | custo: dado/motor/arte/pago | depende de | estado |`
Estado: `nova` → `coberta (onde)` → `conflito (T/P-xx)` → `aprovada` → `issue #n`. Origem longa (conversa de outra IA) vai em `conversas/`, a linha só aponta.

**5. Não fazer sem o Caio:** abrir issue ou implementar ideia `nova`; gasto pago; mudar decisão travada; preço e venda. Ideia `aprovada` segue `jogo-cena`.

**Fechar:** commit só de `ideias.md` (e da conversa, se houver) na `main` do vault, como em `jogo-sessao`. Ao Caio: coberto, novo, conflitos, ordem sugerida, em poucas linhas.
