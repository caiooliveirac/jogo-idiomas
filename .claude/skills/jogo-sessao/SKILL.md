---
name: jogo-sessao
description: Abrir e fechar uma sessão de trabalho no jogo de idiomas. Use no início de QUALQUER tarefa neste repo e ao terminá-la (handoff curto no vault).
---
# Sessão: abrir e fechar

**Abrir (antes de tocar em código):**
1. Ler só três notas do vault `~/Idiomas/Idiomas`: `00-decisoes.md`, `01-pendentes.md` e o handoff mais recente (`ls ~/Idiomas/Idiomas/handoffs | grep -v _modelo | sort | tail -1`).
2. Abrir [`docs/constituicao.md`](docs/constituicao.md) e carregar **apenas** o(s) contrato(s) pertinente(s) da tarefa (`docs/pedagogia.md` ou `docs/contratos/*.md`), mais a spec/nota de `codigo/` do vault via `inicio.md`. Sem spec: criar pelo `specs/_modelo.md` antes de codar. Não carregar todos os contratos de uma vez nem inventar regra fora deles (dúvida de design → `01-pendentes.md`).
3. Memória informal de agentes (Claude Mem ou chat) auxilia continuidade, mas **nunca** é fonte de verdade.
4. Devolver o plano em 3–5 linhas citando a regra/contrato e os critérios de aceite observáveis que vai provar.

**Durante:** uma tarefa por sessão; decisão sentida pelo jogador (ritmo, personagem, recompensa, voz, dificuldade) não se trava — vira linha em `01-pendentes.md` com a proposta usada.

**Fechar:**
1. Rodar `jogo-verificar` (`npm run check && npm run build`). **Não** rodar `jogo-publicar` automaticamente (PRs respeitam `sem-merge`; publicação exige aprovação deliberada).
2. No resumo/PR, registrar explicitamente **cada regra/contrato aplicado + evidência observável** (comandos, testes, números) e o que exige prova no jogo.
3. Escrever `handoffs/AAAA-MM-DD-N-<tarefa>.md` (5 linhas pelo `_modelo.md`), atualizar spec/`codigo/` velhas e registrar decisões no Obsidian e Claude Mem. `npm run peso` precisa passar sem aumentar tetos.
4. Sem acesso ao vault (magalu/CI): gravar pendências, decisões e handoff em `docs/vault-patch.md`, explicitando que o vault real não foi sincronizado. Com vault local: `git -C ~/Idiomas/Idiomas add -A && git -C ~/Idiomas/Idiomas commit -m "<tarefa>"`.
