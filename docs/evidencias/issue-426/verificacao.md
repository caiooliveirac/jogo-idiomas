# #426 — Revisão adversarial (t2) da entrega #420 · Freiburg conversa livre 3 → 6

Auditoria independente do diff de `t1` (commit `b9ebb28`, PR #425). Parte **revisao** da missão #415.
Sem navegador, sem captura de tela, sem API paga em `src/`. Julgamento visual é do dono, pelo preview.

## 1. Escopo e preservação (ponto 1 do pedido)

`git diff b9ebb28^..b9ebb28 --name-only` toca só: `docs/curriculo/{README,matriz}.md`,
`docs/evidencias/issue-420/verificacao.md`, `server/app.test.ts`, `src/content/conversa/freiburg.ts`,
`src/content/curriculo/de.ts`, `src/core/conversa/{escrita,local,freiburg.test}.ts`, `src/core/curriculo.test.ts`.

- **Intocados** (diff vazio, t1 + correções da revisão): `src/content/freiburg*.ts`, `src/content/rpg.ts`,
  `src/content/conversa/{kyoto,xian,cairo}.ts`, `docs/vault-patch.md`.
- `HUG`, `SOMMER`, `NICO` e as 10 unidades originais de `UNIDADES_DE`: as únicas linhas removidas por t1 em
  `freiburg.ts` foram o comentário de cabeçalho e a linha `FICHAS_FREIBURG` (reescrita para acrescentar os 3).
  Corpos e unidades originais sem alteração.
- `FICHAS.freiburg` = exatamente 6 (`hug, lenz, nico, seidel, sommer, yilmaz`) — teste
  `exatamente 6 moradores que já existem na cidade, com corpo, e cadências 2/2/2`.
- Correções da revisão (#426) tocam só: `LENZ` (ficha nova), `escrita.ts`, `local.ts` e testes. Nenhum arquivo proibido.

## 2. Cânone e alemão (ponto 2)

Confrontado com `npm run fatia -- seidel|lenz|yilmaz`, `src/content/freiburg-{moradores,cap2,cap3,cap8,cap9,placas}.ts`
e `src/content/interiores.ts` (`weinstube-seidel`, `stadtarchiv`).

| Fato da ficha | Fonte canônica | OK |
|---|---|---|
| Seidel: Saft 2,00 € | `seidel_oi`/`seidel_abend`: `Einen Saft, bitte. … custa 200` | ✓ |
| Seidel: Stammtisch quinta a partir das 19h | `interiores.ts` wein-stammtisch: `jeden Donnerstag ab sieben` | ✓ |
| Seidel: adivinha do pente / Bierdeckel / du na mesa | `seidel_qui` + wein-stammtisch variant `semana:2` | ✓ |
| Seidel: palpite eins zu eins / vinho de Baden / suco de maçã | `seidel_qui`, `seidel_abend`, subtitle `Badischer Wein` | ✓ |
| Lenz: Maße de pão > 700 anos | `cap2`/`cap9`: `Über 700 Jahre` | ✓ |
| Lenz: forma de 1317, fundação 1120, Schlossberg domingo, crocodilo `nicht füttern!` | `lenz_oi`, `lenz_c2`, `lenz_sonntag`, `stadtarchiv` | ✓ |
| Lenz: mediu a Brezel e estava certa; Meier passou a defender | `cap2`: `Der Doktor hat gemessen. Sie sind richtig.` | ✓ |
| Lenz: compra maçãs vermelhas da feira | `cap3` (Hug): `Der Doktor mag die roten Äpfel sehr.` | ✓ |
| Yilmaz: 2 maçãs 1,20 € / 2 peras 1,40 €; ter/qui/sab peras | `yilmaz_oi`, `yilmaz_dia`, `cap8` | ✓ |
| Yilmaz: Herr Meier nebenan não ouve bem; Nusszopf sábado; levanta 4h30 | `yilmaz_oi`, `yilmaz_c2`, `yilmaz_dia` | ✓ |
| Yilmaz: feira segunda a sábado; nunca acreditou no boato | `freiburg-placas.ts`, `yilmaz_c2` | ✓ |

**Defeito de cânone encontrado e corrigido:** `LENZ.desconhece` dizia *"quem fez a forma de 1317 (ainda está
procurando nas fontes)"*, mas `lenz_c2` (`freiburg-cap3.ts`) responde **"Herr Vogt! Für die Oma von Frau Hug."** —
ele sabe. Removida a entrada de `desconhece` e acrescentado o fato com o autor. Teste:
`cânone do Dr. Lenz — ele sabe quem fez a forma de 1317`.

Ortografia alemã conferida nas fichas novas: substantivos com maiúscula, `ä/ö/ü/ß`, artigos `der/die/das`,
acusativo (`Einen Saft`, `Einen Apfel`), dativo (`auf dem Schild`, `im Archiv`), `Sie` nos três (Seidel abre
para `du` só no Stammtisch, como no interior). `rom: ''` em todos os objetos e falas; `sistemaEstavel` sem `()`
vazio (teste #375 segue verde). Tradução pt natural.

## 3. Matcher latino e PALAVRAS_DE (ponto 3) — defeitos corrigidos

`fracaoNativa` casa por **palavra inteira** (Set), então não há falso positivo por pedaço de palavra.
Medido antes da correção (sonda temporária, já removida):

```
Stammtische da?    frac=0.00 pt=true   ← alemão curto virava português
Maß da?            frac=0.00 pt=true
Maße da?           frac=0.00 pt=true
Archive da?        frac=0.00 pt=true
```

Causa: `PALAVRAS_DE` ganhou os plurais `markte/safte/ratsel/kamme/bucher` mas **não** `mass`/`masse`
(ß→ss de Maß/Maße), nem `archive` (plural de Archiv), nem `stammtische`.
**Correção** (`escrita.ts`): acrescentadas `mass masse archive stammtische`. Depois:

```
Maß da? / Maße da? / Archive da? / Stammtische da? / Bücher da?   frac=0.50 pt=false
```

- Nenhuma palavra acrescentada existe em português: `massa`, `arquivo`, `mercado`, `livro`, `placa`, `suco`,
  `pente`, `medida`, `adivinha`, `feira`, `maçã`, `pera`, `uva`, `vinho` → `fracaoNativa('de', …) = 0` e
  `parecePortuguesBr = true`. `mas` sozinho **não** entrou (é português).
- Sem falso positivo dentro de outra palavra alemã: `Weintraube`, `Apfelsaft`, `Buchstabe`, `Marktplatz`,
  `Schildkröte`, `Kammer`, `Saftschorle` → `fracaoNativa = 0` e não casam os itens `de.lex.*`.
- Frases curtas com os novos objetos não viram português (singular e plural, com/sem trema e `ae`): 31 formas
  cobertas no teste `todas as formas dos 12 itens de.lex novos`.

**Segundo defeito (objeto no plural):** a citação de objeto em latim casava só o singular
(`diz(o.orig.split(' ').at(-1))`). Mesmo com a classificação corrigida, `Archive da?`, `Maße da?`,
`Stammtische da?`, `Bücher da?` não achavam o objeto e caíam na fala genérica.
**Correção** (`local.ts`): `citaObjetoLatino` casa o substantivo **ou qualquer forma do item `de.lex.<Lema>`**
(plural com trema/ß/ae). Sem item lex (Form, Kette), vale só o singular, como antes. Hug/Nico preservados
(teste `o singular segue certo e Hug/Nico não regrediram`; `Brezeln da?` agora ensina a Brezel).

## 4. Modo local, vendas e boatos (ponto 4)

Modo local (`respostaLocal`), todos os caminhos de borda da Yilmaz — item certo e entrega no plural:

| Entrada | item | fala |
|---|---|---|
| `Einen Apfel, bitte` / `Zwei Äpfel, bitte` / `Zwei Aepfel, bitte` | apfel | `Gern! Hier, zwei Äpfel. Bitte schön!` |
| `Eine Birne, bitte` / `Zwei Birnen, bitte` | birne | `Gern! Hier, zwei Birnen. Bitte schön!` |
| `quero uma maçã` / `quero duas maçãs` | apfel | idem |
| `quero duas peras` / `uma pera, por favor` | birne | idem |
| `Käse, bitte` (sem item) | — | `acao: nenhuma` (dois itens, não adivinha) |

`seidel` e `lenz` **nunca vendem** (`oferece` ausente; `saft` não existe em `rpg.ts`), mesmo se o modelo propuser.
`Was ist ein Apfel? / eine Birne? / ein Stammtisch? / das Archiv? / das Maß?` ensinam o objeto certo em
múltiplos turnos (0–3), determinístico.

**Turno completo (`processarTurno`):**
- Alemão vende: `Einen Apfel`/`Zwei Äpfel`/`Zwei Aepfel` → apfel 120; `Eine Birne`/`Zwei Birnen` → birne 140.
  Dinheiro insuficiente (100) → `venda null`. Pedido sem item (`Käse, bitte`) → `acao nenhuma`, `venda null`.
- **Achado documentado (não corrigido — comportamento do motor, anterior a t1):** pedido **em português puro**
  (`quero uma maçã`, `quero duas peras`) escolhe o item no modo local e o morador oferece na fala, mas
  `validarAcao` exige que a entrada produza um item do currículo (`exige`); português puro não produz nenhum
  (`acharItens = []`) → `venda null`. Vale para **todos** os moradores (Hug/Nico idem), não é regressão de t1.
  Mudar `validarAcao` afetaria todas as cidades — fora do escopo desta revisão. Pinado no teste
  `pedido em português escolhe o item no modo local, mas a venda só sai com forma alemã`. A UI só mostra
  "na bolsa (−preço)" quando `venda` é não-nula, então **não há item entregue sem pagamento**.
- **Boatos simétricos entre os novos** (antes/depois da hora, privado respeitado): Yilmaz→Lenz 8h,
  Yilmaz→Seidel 14h (teste de t1) + Lenz→Seidel 20h e Seidel→Yilmaz 14h (teste novo #426). Os 3 originais
  não se encontram com os novos: não ouvem.

## 5. Gatilho, percurso, currículo e API (ponto 5)

- `gatilho.ts`: `seidel_oi`, `lenz_oi`, `yilmaz_oi` não são engolidos; depois do 1º capítulo (`<id>:c1`) a
  conversa livre abre (teste de t1, verde).
- `PERCURSO_DE` continua começando em `de-a1-01` (A1) e `de-a2-01` (A2) via `unidadeAtual`/`dispensarPorNivel`;
  ordens A1 `[1..10]`, A2 `[101..106]` — as novas não furam a fila (teste novo #426).
- `docs/curriculo/matriz.md` e `README.md` sincronizados com `de.ts` (versão `de-2026.12.4`, `jogo-freiburg`
  13 → 25 = 4 locais + 21 `de.lex.*`): `node scripts/curriculo.mjs --checar` → **"matriz do currículo em dia"**, exit 0.
- `server/app.test.ts`: turno + caderno para os 3 novos sem erro 500. Acrescentado teste #426 que faz turno com
  Yilmaz/Seidel/Lenz e confere `GET /conta/caderno?lang=de` (200) com `de.lex.Apfel`, `de.lex.Stammtisch`, `de.lex.Archiv`.

## 6. Comandos e saídas (aceite)

```
$ npm run metas -- freiburg --eixo conversa --minimo 6
Freiburg · Münsterplatz · moradores na conversa livre: 6 / 6 ✓ bateu, pare aqui      # exit 0

$ npm run check
tsc -p . && vitest run && peso && curriculo --checar && validar-entrega && escala
 Test Files  97 passed (97)
      Tests  1238 passed (1238)
matriz do currículo em dia                                                          # exit 0

$ npm run build                                                                      # exit 0

$ npx vitest run src/core/conversa server src/core/curriculo.test.ts \
    src/core/metas.test.ts src/ui/trilha.test.ts src/ui/conversa-livre.test.ts
 Test Files  8 passed (8)
      Tests  147 passed (147)                                                        # t1: 135 → +12 regressões
```

## 7. Achados — resumo

| # | Achado | Severidade | Ação |
|---|---|---|---|
| 1 | `PALAVRAS_DE` sem `mass/masse/archive/stammtische`: alemão curto (`Maß da?`, `Maße da?`, `Archive da?`, `Stammtische da?`) virava português | real | **corrigido** + teste |
| 2 | Citação de objeto em latim só no singular: plural (`Archive/Maße/Stammtische/Bücher da?`) não ensinava o objeto | real | **corrigido** + teste |
| 3 | `LENZ.desconhece` contradizia `lenz_c2` (ele sabe que Herr Vogt fez a forma de 1317) | real (cânone) | **corrigido** + teste |
| 4 | Pedido em português puro não registra venda no `processarTurno` (gate `validarAcao` exige forma alemã) | pré-existente, todos os NPCs | **documentado** + teste pinando; fora do escopo mudar o motor |
| 5 | Yilmaz vende só aos pares (`Einen Apfel` entrega `zwei Äpfel` por 1,20 €) | decisão de t1, bate com a cena | documentado (sem mudança) |
| 6 | `HUG.relacoes` diz "Wirt Seidel" (masculino); a dona é Martina Seidel | pré-existente, HUG intocável | pendência para próxima missão (sem mudança) |
| 7 | `Maße` e `Masse` colidem após ß→ss (homógrafos) | inerente à normalização | documentado; baixo impacto (Masse fora do A1) |

## 8. Rota para o dono julgar jogando (preview)

Preview: https://idiomas.mnrs.com.br/jogo/ (versão publicada depois do merge).
1. **Münstermarkt · Frau Yilmaz** — depois de `yilmaz_oi`, pedir `Zwei Birnen, bitte`, `Zwei Aepfel, bitte` e
   `quero duas maçãs`; conferir preço 1,20/1,40 € e a entrega no plural. Perguntar `Birnen da?` (agora ensina a pera).
2. **Stadtarchiv / Münster · Dr. Lenz** — depois de `lenz_oi`, perguntar `Was steht auf dem Schild?`,
   `Seit wann gibt es Freiburg?` e `Maße da?` / `Archive da?` (agora respondem o objeto, não português).
   Conferir que ele conta que Herr Vogt fez a forma de 1317.
3. **Weinstube am Bächle · Martina Seidel** — depois de `seidel_oi`, pedir uma adivinha, `Einen Saft, bitte`
   (pela conversa ela não vende, só fala do suco) e `Stammtische da?`.
4. Tom dos três: contador (Seidel), lacônico (Lenz), perguntador (Yilmaz) — soam naturais e distintos?

Sem navegador/screenshots nesta revisão. O que só o dono julga: naturalidade do alemão falado, tom dos
personagens e ergonomia da conversa no preview.
