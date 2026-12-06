---
name: jogo-sessao
description: Abrir e fechar uma sessão de trabalho no jogo de idiomas. Use no início de QUALQUER tarefa neste repo e ao terminá-la (handoff curto no vault).
---
# Sessão: abrir e fechar

**Abrir (antes de tocar em código):**
1. Ler do vault (repo `caiooliveirac/jogo-idiomas-vault`, `main`; no Mac `~/Idiomas/Idiomas`) só `inicio.md`, `00-decisoes.md`, `01-pendentes.md` e o último handoff **do mesmo tema** (`ls handoffs | grep <tema>`), não o último de todos. Sem clonar: `gh api -H 'Accept: application/vnd.github.raw+json' repos/caiooliveirac/jogo-idiomas-vault/contents/<nota>`.
2. Abrir [`docs/constituicao.md`](docs/constituicao.md) e carregar **apenas** o(s) contrato(s) pertinente(s) da tarefa (`docs/pedagogia.md` ou `docs/contratos/*.md`), mais a spec/nota de `codigo/` do vault via `inicio.md`. Sem spec: criar pelo `specs/_modelo.md` antes de codar. Não carregar todos os contratos de uma vez nem inventar regra fora deles (dúvida de design → `01-pendentes.md`).
3. Memória informal de agentes (Claude Mem ou chat) auxilia continuidade, mas **nunca** é fonte de verdade.
4. Devolver o plano em 3–5 linhas citando a regra/contrato e os critérios de aceite observáveis que vai provar.

**Durante:** uma tarefa por sessão; decisão sentida pelo jogador (ritmo, personagem, recompensa, voz, dificuldade) não se trava — vira linha em `01-pendentes.md` com a proposta usada.

**Fechar:**
1. Rodar `jogo-verificar` (`npm run check && npm run build`). Verde → merge na `main`; a publicação é automática (`AGENTS.md` §3).
2. No resumo/PR, registrar explicitamente **cada regra/contrato aplicado + evidência observável** (comandos, testes, números) e o que exige prova no jogo.
3. Atualizar spec/`codigo/` velhas; decisão nova vira linha datada em `00-decisoes.md`. `npm run peso` precisa passar sem aumentar tetos.
4. Handoff `handoffs/AAAA-MM-DD-<agente>-<tema>.md` (5 linhas, `_modelo.md`) direto na `main` do vault (clone isolado, `pull --rebase`, push, conferir no GitHub). Sem escrita no vault: conteúdo no PR (`AGENTS.md` §4).
