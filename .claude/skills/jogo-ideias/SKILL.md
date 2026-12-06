---
name: jogo-ideias
description: Trazer, avaliar ou registrar ideias novas para o jogo de idiomas (ensino, diversão, venda) sem reler o projeto inteiro. Use quando pedirem "mais ideias", sugestões, brainstorm, ou ao receber ideias de outra IA.
---
# Ideias novas (barato em tokens)

**Ler só:** vault `roteiro/inicio.md` (espinha, elenco, decisões abertas) e `ideias.md` (receitas + banco). O crivo abaixo resume os contratos; abra um só se a ideia tocar a regra dele de perto.

**0. Legado antes de inventar.** `grep` a ideia em `docs/inventario/jogo-antigo.json`: muito já está escrito e pago no `idiomas`. Se existe, a linha vira "portar", não "nova".

**1. Gerar por receita.** Ideia = receita (`ideias.md`) × morador × lugar × habilidade que já existem (`npm run fatia`). Receita nova só se nenhuma servir.

**2. Crivo (todas sim, senão reescrever):**
1. O idioma muda a ação? Entender abre algo; errar reformula, nunca trava (T-09).
2. Uma pessoa fluente ainda jogaria? (`pipeline-conteudo.md`)
3. Cabe como situação entre várias, sem trilho nem "if" de personagem no motor? (`narrativa-estado.md`)
4. Prova honesta: a modalidade cobrada é a praticada; ajuda vira exposição, não acerto (T-15, P-26).
5. Zero API paga durante o jogo; voz é mp3 gravado uma vez (T-07).
6. Faltar nunca pune: sem vida, energia ou ofensiva que tranca (`agenda-recompensas.md`).
7. Pouco texto na tela; o resto vira gesto, lugar ou objeto.
8. Reusa o que existe: só dado em `src/content/`, ou diz qual peça de motor falta.
9. Cria um motivo de voltar (fio aberto, compromisso, vínculo, projeto, revisão que vira pedido; ver `jogo-semana`).

**3. Cruzar antes de registrar.** `grep` da ideia em `ideias.md`, `01-pendentes.md` e `gh issue list`. Já existe? Some à linha existente, não crie outra. Bate numa decisão travada (`00-decisoes.md`) ou pendente? Marque **conflito** com o número e não escolha pelo Caio.

**4. Registrar (uma linha por ideia em `ideias.md`):**
`| nome | receita | morador/lugar | habilidade | custo: dado/motor/arte/pago | depende de | estado |`
Estado: `nova` · `portar (legado)` · `coberta (onde)` · `conflito (T/P-xx)` · `aprovada` · `issue #n`. Origem longa vai em `conversas/`.

**5. Sem o Caio, não:** issue ou código de ideia `nova`; gasto pago; mudar decisão travada; preço e venda. `aprovada` segue `jogo-semana` ou `jogo-morador`.

**Fechar:** commit só de `ideias.md` (e da conversa) na `main` do vault. Ao Caio: coberto, novo, conflitos, ordem, em poucas linhas.
