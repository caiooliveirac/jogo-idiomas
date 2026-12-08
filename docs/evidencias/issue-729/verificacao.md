# Evidências — issue #729 (parte t5 da #718)

## Comandos executados

1. Testes focados e checagem de tipos:
   - `npx vitest run src/ui/progresso-ajudas.test.ts src/ui/progresso.test.ts && npm run typecheck`
   - Resultado: **2 arquivos de teste verdes, 16/16 testes aprovados** (`progresso-ajudas.test.ts`: 4/4; `progresso.test.ts`: 12/12) e `tsc -p .` sem erros.

2. Verificação completa e build de produção (web + servidor):
   - `npm run check && npm run build`
   - Resultado: **código de saída 0**
   - `vitest run`: **249/249 arquivos de teste aprovados** (`3912 passed | 1 skipped`)
   - `scripts/peso.mjs`: `peso fixo por sessão: 7253 B ≈ 2072 tokens`
   - `scripts/curriculo.mjs --checar`, `scripts/lista-alvo.mjs`, `scripts/validar-entrega.mjs`, `scripts/escala.mjs`: todos verdes
   - `vite build`: `dist/assets/main-CsIC3Wne.js` (1.794,60 kB / gzip 523,39 kB) e `dist/assets/main-CHUbc2CH.css` (36,64 kB / gzip 8,78 kB)
   - `vite build -c server/vite.config.ts`: `dist-server/conversa.mjs` compilado em 326 ms

## Cenários cobertos em `src/ui/progresso-ajudas.test.ts`

- Recorte em dois níveis de mandarim (`zh` A1 e A2), alemão (`de`), japonês (`ja`) e recorte agregado (`Todos os idiomas`).
- Múltiplas ajudas no mesmo turno (`entender` + `falta_palavra` em `t-zh-a1-1`): conta `1` turno distinto em cada função e exatamente `1` turno assistido no total do recorte.
- Separação explícita de: aberturas do painel vs usos efetivos; falhas vs usos concluídos; descartes/abandonos vs envios; consultas de intenção vs exposições à forma vs produções assistidas vs recuperações independentes posteriores; nota explícita de que frase sugerida e enviada não comprova domínio.
- Breakdown por função (Tradutor + 6 ações + Naturalidade) e por subação com usos efetivos, turnos distintos e % sobre turnos elegíveis, além de filtro interativo por função na lista de ocorrências.
- Recarregamento real recriando instâncias novas de `conta` + `progresso` sobre o mesmo armazenamento persistido: totais exibidos permanecem idênticos em todos os recortes e a ocorrência específica abre corretamente em `{ t: 'ocorrencia-ajuda', id }`.
- Geração de prática relacionada em outro idioma/cidade (jogador em Freiburg `de`, ocorrência de Xi'an `zh` com `xiaoyun` na cena `xiaoyun_foto`): gera `Situacao` com interlocutor e cenário distintos, registra `recuperacao` (`modo: 'autonoma'`) ao responder sem revelar (atualizando o status da ocorrência para recuperação independente confirmada) e `apoio` (`modo: 'assistida'`) ao revelar antes de responder (sem marcar recuperação independente).
- Isolamento RTL (`lang="arz" dir="rtl"`) no detalhe de ocorrências em árabe egípcio.
