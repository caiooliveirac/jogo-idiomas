# Evidências — Issue #876 (parte r3r3t3 da missão #819)

Data: 2026-12-09
Branch: `agente/876-rastrear-motivo-do-modo-local-blindar-fa`

## 1. Validação de zonas
```text
$ npm run zonas -- --base origin/mission/819 --zona motor
dentro da zona motor (9 arquivos)
```
Arquivos alterados no código (estritamente zona `motor`):
- `src/core/conversa/tipos.ts`
- `src/core/conversa/local.ts`
- `src/core/conversa/turno.ts`
- `src/core/conversa/prompt.ts`
- `src/core/conversa/conversa.test.ts`
- `server/modelo.ts`
- `server/conversa.ts`
- `server/app.ts`
- `server/modelo.test.ts`

(E este relatório em `docs/evidencias/issue-876/verificacao.md`, zona `livre`.)

## 2. Caso real da Maeve O'Sullivan (regressão em modo local)
Turno anterior em `memoria.ultimasFalas`:
1. `"Brilliant! The monks wrote it by hand, you know."`
2. `"Do you like the manuscript?"`

Entrada do jogador: `"Yes, I love it! What can you tell me about these monks?"`

Saída obtida em modo local (`processarTurno` / `POST /conversa/turno` com falha `teto-diario` do provedor):
- `resposta.fala`: `[{ orig: "Sorry, I can’t answer that properly right now. Ask me again in a moment!", rom: "", pt: "Desculpe, não consigo responder a isso direito agora. Pergunte de novo daqui a pouco!" }]`
- `resposta.limiteLocal`: `true`
- `resposta.entendeu`: `false`
- `resposta.sugestoes`:
  1. `"It’s beautiful!"` — `"É lindo!"`
  2. `"Tell me about the manuscript."` — `"Me fale sobre o manuscrito."`
  3. `"What is the Book of Kells?"` — `"O que é o Livro de Kells?"`
- `metricas`: `{ origem: "local", motivoLocal: "provedor", detalheLocal: "teto-diario", ... }`
- Repetição de balões anteriores: **0**
- Ocorrências de `my name is` / `i am from`: **0**

## 3. Testes direcionados (novas suítes + regressões)
```text
$ npx vitest run src/core/conversa/conversa.test.ts server/modelo.test.ts
 ✓ src/core/conversa/conversa.test.ts (36 tests)
 ✓ server/modelo.test.ts (11 tests)
 Test Files  2 passed (2)
      Tests  47 passed (47)
```

Cobertura específica adicionada:
- Regressão Maeve (`respostaLocal`, `processarTurno` e turno aberto consecutivo sem repetição);
- Complemento de sugestões em `processarTurno` quando a API devolve `< 2` sugestões;
- Sugestões contextuais válidas nos 6 idiomas (`en`, `de`, `fr`, `ja`, `zh`, `arz`) com `orig`, `rom` (vazio em latinos, preenchido em não latinos) e `pt`;
- Uso de `unidadeAtual` restrito a apresentação/cumprimento ou ausência de alternativa contextual;
- Preservação dos ramos determinísticos (cumprimento, agradecimento, despedida, não entendi, objeto citado, nome e venda) sem `limiteLocal`;
- Propagação de `motivoLocal: 'provedor'` e `detalheLocal` (`sem-chave`, `teto-diario`, `erro-api`, `resposta-invalida`, `abortado`) em `criarModelo` e em `POST /conversa/turno`, sem vazamento de chaves no JSON de resposta nem nos logs, mantendo retrocompatibilidade com mocks `modelo: async () => null`.

## 4. Verificação completa (`npm run check && npm run build`)
```text
EXIT=0
- scripts/vozes.mjs --juntar: ok
- scripts/assets-mobile.mjs --indice: ok
- tsc -p .: 0 erros
- vitest run: 273 passed (273) · 4419 passed | 1 expected fail | 1 skipped (4421)
- scripts/peso.mjs: ok
- scripts/curriculo.mjs --checar: ok
- scripts/lista-alvo.mjs de --checar & --nivel A2 --checar: ok
- scripts/validar-entrega.mjs: ok
- scripts/escala.mjs: ok
- vite build (cliente): ✓ built in 2.37s
- vite build -c server/vite.config.ts (servidor): ✓ built in 1.23s
```
