---
name: sessao
description: Abrir e fechar uma sessão de trabalho no jogo de idiomas. Use no início de QUALQUER tarefa neste repo e ao terminá-la (handoff curto no vault).
---
# Sessão: abrir e fechar

**Abrir (antes de tocar em código):**
1. Ler só três notas do vault `~/Idiomas/Idiomas`: `00 Decisões travadas.md`, `01 Pendentes do Caio.md` e o handoff mais recente (`ls -t ~/Idiomas/Idiomas/handoffs | head -1`).
2. Ler a nota de `sistemas/` do sistema que a tarefa toca. Não abrir o resto.
3. Devolver o plano em 3–5 linhas antes de codar.

**Regras durante:** uma tarefa por sessão; decisão que o jogador sente (ritmo, personagem, recompensa, voz, dificuldade) não se trava — vira linha em `01 Pendentes do Caio.md` com a proposta usada no jogo.

**Fechar:**
1. Rodar a skill `verificar`.
2. Escrever `handoffs/AAAA-MM-DD <tarefa>.md` pelo modelo `_modelos/Handoff.md` (5 linhas: estado, o que mudou, verificado, próximo passo, pendências tocadas).
3. Se a nota de sistema ficou velha, corrigir a nota (não criar outra). Se um passo se repetiu 3 vezes, propor skill nova.
   Decisão tomada pelo Caio: linha curta em `00` e sai de `01`. Handoffs antigos não são lidos; não resumir histórico neles.
   `npm run peso` precisa passar (orçamento T-12); passou do limite → enxugar, não aumentar o limite.
4. `git -C ~/Idiomas/Idiomas add -A && git -C ~/Idiomas/Idiomas commit -m "<tarefa>"`.
