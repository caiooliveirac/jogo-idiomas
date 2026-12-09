# Spec: Produção visual (25 cidades)

Skill: `.claude/skills/jogo-cidade-visual/SKILL.md` · Resumo: `docs/oficina-visual.md`.

## 1. Preflight (antes de abrir/executar)
- Provar acesso efetivo ao Tripo/executor autorizado (sem expor segredos).
- Conferir saldo e teto aprovado; sem geração paga em série nem compra extra.

## 2. Fluxo obrigatório
1. **Foto real licenciada:** `arte/cidades/<cidade>/rua.json`, ≥12 refs Commons (autor/licença, idioma local).
2. **Curadoria de acervo fiel:** reaproveitar modelos licenciados antes de gastar créditos.
3. **Conceito diorama:** estilo Freiburg; letreiros em branco (o jogo escreve o texto).
4. **Tripo controlado:** ≤ teto aprovado; checar `rua.json.tripo` antes de repetir.
5. **Otimização mobile:** meta ≤10k triângulos/marco (ou exceção medida), texturas ≤1024 px, LOD/preload.
6. **Integração em cena:** `public/modelos/<cidade>-*.glb`, preservando âncoras, interiores e gameplay.
7. **Validação humana:** `npm run validar` e `npm run check` + preview para o Caio (sem loop de screenshots por IA).

## 3. Bloqueio artístico explícito
- Sem acesso ao Tripo/executor ou sem modelo fiel = **bloqueio artístico explícito**.
- **Nunca** aceitar entrega visual só porque testes/build passaram com placeholders procedurais.

## 4. Rastreabilidade (25 cidades)
- `public/modelos/<cidade>-*.glb` e `arte/cidades/<cidade>/rua.json`.
- `public/modelos/CREDITOS.md`: origem, autor, licença, task/model ID, créditos reais e SHA256.
- Gate: `scripts/validar-entrega.mjs` e `src/core/pipeline-visual.test.ts`.
