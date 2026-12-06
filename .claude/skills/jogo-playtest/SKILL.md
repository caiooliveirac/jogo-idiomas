---
name: jogo-playtest
description: Registrar uma sessão em que alguém jogou o jogo de idiomas e transformar o que foi dito em trabalho. Use quando o Caio ou alguém contar como foi jogar, mandar uma impressão, reclamação ou print.
---
# Playtest

O sinal humano é o dado mais caro do projeto: não perca nem resuma demais.

1. **Nota** em `playtests/AAAA-MM-DD-<quem>.md` no vault (até 1 KB): versão no ar (`curl -s https://idiomas.mnrs.com.br/jogo/healthz`), nível, duração, e as frases da pessoa **literais**.
2. **As quatro perguntas do GDD**, nota 1 a 5 quando der: acho a padaria? me importo com os moradores? o idioma me ajudou a agir? quero voltar?
3. **A pergunta de retorno**, literal: "se abrisse o jogo amanhã, onde iria e para quê?". "Quero mostrar o cartão à padeira" vale mais que uma nota.
4. **Primeira continuação espontânea:** o que a pessoa fez sem ninguém pedir.
5. **Triagem**, cada item para um lugar só:
   - defeito → teste que falha + correção (fluxo normal, `jogo-verificar`);
   - sensação ("lento", "infantil", "difícil") → linha em `01-pendentes.md` com a proposta atual;
   - ideia → linha em `ideias.md` pela skill `jogo-ideias`;
   - decisão do Caio → `jogo-decidir`.
6. Ao Caio: o que entrou em cada lugar, em até 5 linhas. Não discuta com a impressão de quem jogou.
