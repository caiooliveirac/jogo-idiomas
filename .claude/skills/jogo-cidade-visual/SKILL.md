---
name: jogo-cidade-visual
description: Produção visual de cidades (preflight Tripo/orçamento → foto real → acervo/conceito → Tripo → mobile → integração → preview humano). Use ao criar ou melhorar arte de cidade.
---
# Motor visual de cidade (25 cidades)
Pipeline validado em Freiburg (`scripts/visual/`). Vault: `arte/cidades/<cidade>/` (`rua.json`, `refs/`, `pranchas/`, `prompts/`, `conceitos/`, `tripo/`, `jogo/`) e `codigo/cidade-nova.md`.

0. **Preflight (antes de abrir/executar tarefa visual)**: provar acesso efetivo ao Tripo/executor autorizado (sem expor segredos) e verificar saldo/teto de orçamento aprovado.
1. **Bloqueio artístico explícito**: sem acesso ao Tripo/executor ou sem modelo fiel, declarar **bloqueio artístico** (encaminhar ao executor autorizado ou travar). **Nunca** aceitar entrega visual só porque testes/build ficaram verdes com placeholders procedurais (procedural é só apoio, colisão ou fallback explícito).
2. **Fluxo obrigatório**:
   - **Foto real licenciada** (`rua.json`, 3 traços/peça, desvios): `referencias.mjs` (Commons, autor/licença, ≥12 refs + idioma local) → `prancha.py`.
   - **Curadoria de acervo fiel**: reaproveitar modelos licenciados de qualidade antes de gastar créditos.
   - **Conceito diorama**: `prompts.py` → `conceitos.mjs` (estilo Freiburg; letreiros em branco).
   - **Tripo controlado (≤ teto aprovado)**: checar `rua.json.tripo` antes de gerar; sem regeneração paga em série. Marco: `vistas.py` → `subir.sh` → multivista HD v3.5. Kit/móveis: `grade.py` → imagem única HD v3.1.
   - **Otimização mobile**: meta ≤10k triângulos/marco (ou exceção medida e justificada), texturas ≤1024 px, LOD e preload (`assets:mobile`).
   - **Integração em cena**: `integrar.mjs <glb> <nome> "<origem, autor, licença>" "<task → modelo | créditos>"` → `modelo: { nome, giro }` (+x), `kitCasas`, `enfeites`, `map.interiors`.
   - **Validação humana**: `npm run check` e `npm run validar` verdes + link de preview para julgamento artístico do Caio (sem loop de screenshots por IA).
3. **Rastreabilidade (25 cidades)**:
   - GLB padronizado: `public/modelos/<cidade>-*.glb` (ou `interior/`).
   - `public/modelos/CREDITOS.md`: arquivo, origem, autor, licença, task/model ID, créditos reais e SHA256.
   - `arte/cidades/<cidade>/rua.json`: peças, referências, tarefas Tripo e desvios.
   - Gate automático em `scripts/validar-entrega.mjs` exige `.glb` e SHA256 válido para todo modelo declarado.
