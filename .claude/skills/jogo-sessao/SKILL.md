---
name: jogo-sessao
description: Abrir e fechar uma sessão de trabalho no jogo de idiomas. Use no início de QUALQUER tarefa neste repo e ao terminá-la (handoff curto no vault).
---
# Sessão: abrir e fechar

**Abrir (antes de tocar em código):**
1. Ler só três notas do vault `~/Idiomas/Idiomas`: `00-decisoes.md`, `01-pendentes.md` e o handoff mais recente (`ls ~/Idiomas/Idiomas/handoffs | grep -v _modelo | sort | tail -1`).
2. Achar a linha da tarefa no roteador `inicio.md` e abrir **só** a spec e a nota de `codigo/` dela. Sem spec: criar pelo `specs/_modelo.md` antes de codar. Quest, NPC, cidade, item ou agenda: abrir `docs/direcao.md` e citar o nº da regra aplicada. Desafio ou vocabulário: `docs/pedagogia.md`. Spec + esses dois são o contrato; não inventar regra fora deles (dúvida de design → `01-pendentes.md`). Memória de agentes **não** é fonte de verdade.
3. Devolver o plano em 3–5 linhas antes de codar, citando os critérios de aceite que vai provar.

**Regras durante:** uma tarefa por sessão; decisão que o jogador sente (ritmo, personagem, recompensa, voz, dificuldade) não se trava — vira linha em `01-pendentes.md` com a proposta usada no jogo.

**Fechar:**
1. Rodar a skill `jogo-verificar`.
2. Escrever `handoffs/AAAA-MM-DD-N-<tarefa>.md` (N = ordem no dia, nome sem acento) pelo modelo `handoffs/_modelo.md` (5 linhas: estado, o que mudou, verificado, próximo passo, pendências tocadas).
3. Spec e nota de `codigo/` velhas: corrigir (não criar outra). Critério de aceite novo = teste novo citado na spec. Se um passo se repetiu 3 vezes, propor skill nova.
   Decisão tomada pelo Caio: linha curta em `00` e sai de `01`. Handoffs antigos não são lidos; não resumir histórico neles.
   `npm run peso` precisa passar (orçamento T-12); passou do limite → enxugar, não aumentar o limite.
   Sem o vault (magalu/CI): pendência e decisão vão para `docs/vault-patch.md`, sem dizer que salvou no vault.
4. `git -C ~/Idiomas/Idiomas add -A && git -C ~/Idiomas/Idiomas commit -m "<tarefa>"`.
