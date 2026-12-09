# Evidências — Issue #909 (Motor das 5 fases, molde neutro, postura A1/A2/B1 e modo local)

## Escopo e fronteiras
- Zona verificada (`npm run zonas -- --base origin/mission/844 --zona motor`): **dentro da zona `motor` (8 arquivos em `src/core/`)** + evidência em `livre`.
- Fronteira estática (`validateModuleBoundary('src/core/conversa/tarefa.ts', ..., 'core')`): **0 violações** (sem DOM, rede, APIs pagas ou referências a cidades reais).

## Arquivos entregues
- `src/core/conversa/tarefa.ts`: tipos neutros, catálogo `MOLDES_TAREFA` (`padaria-troco-a1`), funções puras das 5 fases (`iniciarGancho`, `registrarEnsaioMentor`, `avancarParaExecucao`, `avaliarTurnoTarefa`, `concluirSemNotar`, `gerarFechamentoTarefa`, `gravarFechamentoNoVocab`, `agendarReencontros`, `reencontroAtivoParaNpc`, `consumirReencontro`), normalização retrocompatível (`normalizarProgressoTarefas`) e validador puro `validarInstanciaTarefa`.
- `src/core/conversa/prompt.ts`: `REGRAS_VERSAO = 'conversa-2026.12.14'`, `POSTURA_NIVEL` (`A1`, `A2`, `B1`), regra explícita de nunca dizer "errado" e renderização do bloco `c.tarefa` (execução e reencontro) no `contextoCurto`.
- `src/core/conversa/tipos.ts`: `Unidade.tarefaId?` e blocos opcionais `tarefa` em `PedidoTurno`, `Contexto` e `ResultadoTurno`.
- `src/core/conversa/local.ts`: suporte orientado a dados para qualquer `InstanciaTarefa` (3 rotas, preço, reclamação de troco, hesitação com escolha sem dizer "errado" e reencontro), sem hardcoding de cidade ou NPC.
- `src/core/conversa/turno.ts`: integração de `contexto.tarefa` e `resultado.tarefa` nos modos online e local, separando evidência autônoma (`sozinho`) de assistida (`comAjuda` / rota mínima / escolha / sugestão).
- `src/core/types.ts` e `src/core/pacote-cidade.ts`: `CityContent.tarefas?: InstanciaTarefa[]` e `PacoteCidade.tarefas`.
- `src/core/conversa/tarefa.test.ts`: 18 testes com fixture neutra (sem importar nenhuma cidade).

## Comandos executados e resultados

### 1. Suíte dedicada da tarefa (`tarefa.test.ts`)
```bash
npx tsc -p . && npx vitest run src/core/conversa/tarefa.test.ts
```
- `tsc -p .`: **0 erros**
- `src/core/conversa/tarefa.test.ts`: **18 passed (18)** em 96 ms
- Cobertura comprovada:
  - pureza e ausência de referências a cidades em `tarefa.ts`;
  - serialização/retrocompatibilidade de `ProgressoTarefas`;
  - ciclo completo das 5 fases (Gancho → Mentor assistido → Fazer nas 3 rotas sem modelo → Fechamento + `vocab.ts` → Reencontro nas 3 missões seguintes);
  - anti-travamento (A1 oferece escolha na 1ª hesitação; A2/B1 reformula na 1ª e oferece escolha na 2ª, sem dizer "errado");
  - prêmios distintos e ordenados (`sozinho` > `comAjuda` > `semNotar`);
  - evidência separando produção autônoma de assistida (sugestão, escolha, apontar, ensaio);
  - `REGRAS_VERSAO = 'conversa-2026.12.14'`, postura A1/A2/B1 e bloco `c.tarefa` no prompt;
  - provas negativas do validador (`moldeId`, 3 rotas, `apontar: true`, 6–10 expressões, reencontro >= 2 distintos do obstáculo, `alvosLista` vazio/fora da lista-alvo/`objetosLocais`, ids inexistentes, prêmios não distintos/invertidos, fala com "errado").

### 2. Verificação completa (`npm run check && npm run build`)
```bash
npm run check && npm run build
```
- `vozes.mjs --juntar`: 7797 clipes de 6 cidades → `public/voz/manifest.json`
- `assets-mobile.mjs --indice`: 160 ativos → `public/perfis-assets.json`
- `tsc -p .`: **OK (0 erros)**
- `vitest run`: **294 test files passed (294)** · **5042 passed | 1 expected fail | 1 skipped (5044)** (incluindo `src/core/conversa/tarefa.test.ts`: 18/18 em 80 ms)
- `scripts/peso.mjs`: `7253 B ≈ 2072 tokens` (**OK**)
- `scripts/curriculo.mjs --checar`: **OK**
- `scripts/lista-alvo.mjs de --checar` e `--nivel A2 --checar`: **em dia**
- `scripts/validar-entrega.mjs` e `scripts/escala.mjs`: **OK**
- `vite build`: **built in 1.55s**
- `vite build -c server/vite.config.ts`: `dist-server/conversa.mjs` **built in 502ms**
