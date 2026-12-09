# Arte e movimento

O procedimento detalhado e o ponto de retomada vivem no vault Obsidian **Idiomas** (`caiooliveirac/jogo-idiomas-vault`). No Mac, abra `~/Idiomas/Idiomas/inicio.md` e siga a linha de arte e movimento. Em outros ambientes, consulte [a spec de produção visual](https://github.com/caiooliveirac/jogo-idiomas-vault/blob/main/specs/producao-visual.md), [o handoff mais recente](https://github.com/caiooliveirac/jogo-idiomas-vault/tree/main/handoffs) e a skill [jogo-cidade-visual](../.claude/skills/jogo-cidade-visual/SKILL.md). A [conversa de origem](https://github.com/caiooliveirac/jogo-idiomas-vault/blob/main/conversas/2026-12-06-arte-e-movimento.md) segue disponível para consulta histórica.

## Checklist pré-distribuição (preflight)
Antes de abrir, delegar ou executar qualquer tarefa visual:
1. Provar acesso efetivo ao Tripo ou ao executor autorizado (MCP/cliente da VPS, sem expor segredos).
2. Conferir saldo disponível e teto de orçamento aprovado (nunca estourar gerações pagas nem gerar em série sem autorização).

## Fluxo obrigatório de fidelidade
1. **Foto real licenciada:** coletar referências reais (Wikimedia Commons ou fonte autorizada com autor e licença, ≥ 12 referências por cidade, incluindo buscas no idioma local) em `arte/cidades/<cidade>/`.
2. **Curadoria de acervo fiel:** priorizar modelos licenciados de qualidade já existentes antes de gastar créditos novos.
3. **Conceito diorama:** preparar conceitos coerentes com o estilo diorama pintado de Freiburg (letreiros em branco; o jogo escreve o texto).
4. **Geração Tripo controlada:** respeitar o teto aprovado (ex.: no máximo uma geração por marco autorizado), registrando task/model ID antes de repetir.
5. **Otimização mobile:** meta de ≤ 10k triângulos por marco (ou exceção medida e justificada), texturas ≤ 1024 px, LOD e preload (`npm run assets:mobile`).
6. **Integração em cena:** publicar em `public/modelos/<cidade>-*.glb`, declarar no mapa (`boxes[].modelo`, `kitCasas`, `enfeites` ou `ESTACOES_VISUAIS[id].modelo`) preservando âncoras, colisão, interiores e gameplay.
7. **Validação humana no preview:** `npm run validar` e `npm run check` verdes + entrega do link de preview para julgamento artístico do dono (sem loops de screenshots por IA).

## Regra de bloqueio artístico explícito
- Ausência de acesso ao Tripo/executor autorizado ou ausência de modelo 3D fiel configura **bloqueio artístico explícito**.
- **Nunca** aceitar nem encerrar entrega visual apenas porque testes e build passaram com placeholders procedurais (`casca*` ou geometria procedural servem apenas como apoio, colisão ou fallback explícito).

## Rastreabilidade para 25 cidades
Toda cidade segue a mesma convenção verificável automaticamente:
- **Modelos 3D:** `public/modelos/<cidade>-*.glb` (e `public/modelos/interior/` para peças internas).
- **Créditos e integridade:** [public/modelos/CREDITOS.md](../public/modelos/CREDITOS.md) registra origem, autor, licença, task/model ID, créditos reais consumidos e **SHA256** de cada `.glb`.
- **Fonte do roteiro visual:** `arte/cidades/<cidade>/rua.json` no vault (peças, referências, tarefas Tripo e desvios).
- **Gate automático:** `scripts/validar-entrega.mjs` (em `npm run validar` e `npm run check`) valida a existência de cada `.glb` declarado e seu SHA256 em `CREDITOS.md`.
