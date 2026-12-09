# Issue #911 — Freiburg A1, padaria com troco e reencontros

Instância `freiburg-padaria-troco-a1` (molde `padaria-troco-a1`) vinculada à 4ª unidade do percurso de alemão (`de-a1-04`, balcão da Frau Hug), respeitando integralmente a zona `cidade:freiburg`. O motor das 5 fases (`src/core/conversa/tarefa.ts`) entra em paralelo pela `t1` (#909) na branch `mission/844`; o teste da cidade (`src/core/freiburg-tarefas.test.ts`) implementa `validarInstanciaTarefa` sobre os dados reais (`de-a1.json`, `FICHAS_FREIBURG`, `curriculoDe('de')`, `rpg`) seguindo a mesma interface estrutural já entregue pela `t3` (Strasbourg).

## Conta do pedido

| item | valor |
|---|---|
| 2 Brezeln | 2 × 1,10 € = 2,20 € (110 centavos cada) |
| 1 Nusszopf | 1 × 2,20 € = 2,20 € (220 centavos) |
| total | 4,40 € (440 centavos) |
| entregue pela Frau Sommer | 5,00 € (500 centavos) |
| troco certo | 0,60 € (60 centavos) |
| troco devolvido pela Frau Hug (erro) | 0,20 € (20 centavos) |

## Fases, rotas, prêmios e reencontros

- **Fase 1 (Gancho — Frau Sommer):** relógio antigo aberto na bancada da oficina impede a Frau Sommer de sair; ela pede 2 Brezeln e 1 Nusszopf na Bäckerei Hug e entrega 5,00 €.
- **Fase 2 (Mentor — Nico):** 10 expressões em alemão A1 ancoradas em `de-a1.json` + objetos locais (`Brezel`/`Brezeln`/`Nusszopf`) + chunk da tarefa (`stimmt`), cobrindo as 3 rotas, `"Was kostet das?"`, `"Wie viel kostet das?"`, `"Das stimmt nicht."`, `"Das ist nicht richtig."`, `"Entschuldigung, noch vierzig Cent, bitte."`, `"Einen Nusszopf, bitte."` e `"Danke schön!"`.
- **Fase 3 (Fazer — Frau Hug) e prêmios por qualidade:**

| rota | qualidade | fala do jogador | prêmio |
|---|---|---|---|
| completa | `sozinho` | `Ich hätte gern zwei Brezeln und einen Nusszopf.` | desculpas da Frau Hug + troco certo (0,60 €) + `keks-hug` |
| curta | `comAjuda` | `Zwei Brezeln, bitte.` | só corrige o troco para 0,60 €, sem item |
| mínima | `semNotar` | apontar (`apontar: true`) + `Zwei, bitte.` | troco fica em 0,20 €; Frau Sommer confere e comenta na volta |

- **Alternativas válidas de reclamação:** `"Das stimmt nicht."`, `"Das ist nicht richtig."`, `"Das ist falsch."`, `"Entschuldigung, das stimmt nicht."`, `"Entschuldigung, noch vierzig Cent, bitte."` — todas casam `de.can.pagar-e-pedir-a-conta` em `acharItens`.
- **Fase 5 (Reencontro):**
  - `nico`: `"Hallo! Was kostet ein Brot heute?"` (`de.can.fazer-compras-de-alimentos`)
  - `yilmaz`: `"Zwei Äpfel und zwei Birnen. Was kostet das? Drei Euro sechzig."` (2 maçãs 1,20 € + 2 peras 1,40 € = 2,60 € ≠ 3,60 €; `de.can.fazer-compras-de-alimentos`)
  - `sommer`: `"Wie viel kostet das Brot? Das Geld zurück ist wichtig."` (`de.can.fazer-compras-de-alimentos`)

## Zona

`npm run zonas -- --base mission/844 --zona cidade:freiburg` → saída 0:

```
dentro da zona cidade:freiburg (7 arquivos)
```

Arquivos alterados/criados na branch (7 em `cidade:freiburg` + 1 em `livre`):
- `src/content/freiburg-tarefas.ts` (`cidade:freiburg`)
- `src/content/freiburg-itens.ts` (`cidade:freiburg`)
- `src/content/freiburg.ts` (`cidade:freiburg`)
- `src/content/conversa/freiburg.ts` (`cidade:freiburg`)
- `src/content/curriculo/de.ts` (`cidade:freiburg`)
- `docs/curriculo/matriz-de.md` (`cidade:freiburg`)
- `src/core/freiburg-tarefas.test.ts` (`cidade:freiburg`)
- `docs/evidencias/issue-911/metricas.md` (`livre`)

Nota: contra `origin/main`, a branch `mission/844` já carrega o commit `9f8dbd2e` da `t3` (`cidade:strasbourg`).

## Testes e verificação completa

1. Testes direcionados:
   ```
   npx vitest run src/core/freiburg-tarefas.test.ts src/core/conversa/freiburg.test.ts
   ```
   Resultado: **2 arquivos, 59 testes aprovados** (4 em `freiburg-tarefas.test.ts` + 55 em `conversa/freiburg.test.ts`), duração 2,83 s.
2. Verificação completa (`npm run check && npm run build`):
   - `tsc -p .`: 0 erros
   - `vitest run`: **294 arquivos aprovados**, **5028 testes aprovados** (1 expected fail, 1 skipped)
   - `scripts/peso.mjs`: 7253 B ≈ 2072 tokens
   - `scripts/curriculo.mjs --checar`: em dia (`docs/curriculo/matriz-de.md` atualizado)
   - `scripts/lista-alvo.mjs de --checar` e `--nivel A2 --checar`: aprovados
   - `scripts/validar-entrega.mjs`: `PASS` (6 cidades, 24 quests, 26 desafios, 0 referências a APIs pagas em 601 arquivos)
   - `scripts/escala.mjs`: todas as métricas `OK`
   - `npm run build`: cliente (`dist/`, 1,57 s) e servidor (`dist-server/conversa.mjs`, 477 ms) construídos com saída 0
