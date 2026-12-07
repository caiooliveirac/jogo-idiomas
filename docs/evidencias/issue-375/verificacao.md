# Verificação — issue #375 (t2 revisão adversarial de Freiburg · conversa livre)

Revisão independente do diff de t1 (#364 / PR #373, commit `1c2affb`). Auditoria ponto a ponto dos 6 itens
da spec, com correção direta dos defeitos reais e teste de regressão para cada um. Sem navegador, sem API paga.

## Gates (saída 0)

| Comando | Resultado |
|---|---|
| `npm run metas -- freiburg --eixo conversa --minimo 3` | `3 / 3 ✓ bateu, pare aqui` · exit **0** |
| `npx vitest run src/core/conversa server src/core/curriculo.test.ts src/core/metas.test.ts src/ui/trilha.test.ts src/ui/conversa-livre.test.ts` | **8 arquivos · 121/121** (t1: 108) |
| `npm run check` | tsc · **980/980 testes** (t1: 967) · peso · `curriculo --checar` "matriz em dia" · validar-entrega · escala · exit **0** |
| `npm run build` | 370 módulos · exit **0** |
| `npm run curriculo -- --checar` | exit **0** |

## Escopo (item 1) — conferido, intacto

- `git diff origin/main...HEAD -- src/content/freiburg*.ts docs/vault-patch.md src/content/conversa/{kyoto,xian,cairo}.ts` → **vazio**.
- `FICHAS.freiburg` = exatamente `hug`, `nico`, `sommer`; todos em `world.cities.freiburg.content.npcs` com `modelo` (teste).
- `NORTE_COBRADO` = `['kyoto', 'xian']` (teste). Prompts de ja/zh/arz byte a byte (o exemplo `wakarimasen` e os parênteses de romanização seguem; teste de não-regressão).

## Cânone (item 2) — `npm run fatia -- hug|sommer|nico` confere

- Hug: `Das Maß stimmt! Herr Doktor hatte recht.` [pao:gemessen] + `Das war Dr. Lenz` ✓ medida da Brezel; `Ihre Brezeln sind kleiner.` (erro) ✓ orgulho; `Wer hat meine alte Form gemacht? → Herr Vogt.` ✓; Stammtisch `Am Donnerstag` ✓; Karte/Stempel ✓; Sie→du (`Sagen wir doch du?`) ✓; Brezel `Ein Euro zehn` = 110 ✓.
- Sommer: `Ohne Kaffee arbeite ich nicht!` ✓; `Ohne Nagel, wie Haruto!` ✓ caixinha sem prego; `Am Sonntag säge ich nicht.` ✓; `Die Kette und Kiste von Nico sind gut!` ✓; `Opa Vogt war heute kurz da.` ✓; `Erst messen, dann markieren.` ✓.
- Nico: `Mit Milch oder ohne?` · `custa 150` ✓; `Früher musste ich immer Brezeln liefern.` ✓ (sem atribuir à Hug); `Frau Sommer kann alles reparieren!` / `Die Kette läuft wieder ganz leicht!` ✓; `Die Kiste von Herrn Vogt hält!` ✓; `Ich habe jetzt immer Werkzeug dabei.` ✓; du ✓.
- Haruto (`src/content/conversa/kyoto.ts`): `Frau Sommer (Freiburg): com ela fez uma caixinha sem prego` ✓ simétrico, sem contradição.
- Preços/ids de `oferece` batem com `freiburg-cap3.ts` (110/220), `freiburg-cap6.ts` (150) e `rpg.ts` (teste). Pureza `validateContentPurity` sem avisos (teste). Cadências `contador`/`lacônico`/`perguntador` ✓. Encontros simétricos hug↔nico 7h, nico↔sommer 15h, hug↔sommer 18h ✓.

## Defeitos reais encontrados e corrigidos (com regressão)

1. **Objeto citado pelo substantivo, não pelo nominativo com artigo** (`local.ts`). `diz(o.orig)` exigia `die Brezel`;
   `Was ist eine Brezel?` / `o que é brezel?` não achavam objeto e o `sorteio(turno)` respondia **outro** objeto
   (confirmado: turno 1 → `Das ist der Nusszopf.`). Correção: casar o substantivo (`o.orig.split(' ').at(-1)`).
   Regressão: os 4 turnos respondem o objeto certo.
2. **Pedido em português não vendia** (`local.ts`). `crua.includes(o.pt.toLowerCase())` comparava com `'um pretzel (brezel)'`
   (com parênteses), que nunca ocorre na fala. `quero um pretzel` / `uma trança de nozes, por favor` → `acao: nenhuma`.
   Correção: `citaEmPortugues(crua, o.pt)` (palavra de conteúdo, inteira). Regressão: Hug vende o item citado.
3. **Pedido no plural alemão não vendia no modo local** (`local.ts`). `Zwei Brezeln, bitte` / `Ich möchte zwei Kaffees`
   não casavam o singular; o motor com API já aceitava (`de.lex.Brezel` tem a forma no plural). Correção: `casaItem`
   (singular + plural `-n/-en/-e/-s`). Regressão: plural vende o item certo.
4. **Nome próprio real terminado em -er/-e descartado** (`local.ts`). A heurística `/(?:er|erin|ent|entin|e)$/`
   rejeitava `Ich bin Peter` (confirmado: `lembrar: []`). Correção: lista curada de profissões/origens/estados
   (sem trema/ß, minúscula) no lugar do sufixo. Regressão: Peter/Walter/Jennifer/Erin/Renate/Marie aceitos;
   Brasilianer/Lehrerin/Deutsche/Student/Ärztin/Maler/Koch/Zimmermann rejeitados.
5. **`contemPalavras` escapava com texto cru de espaço inicial** (`escrita.ts`). `texto.startsWith(' ') ? texto : …`
   tratava `" Ich möchte…"` como já normalizado (confirmado: `false`). Correção: normalizar sempre (idempotente).
6. **Alemão curto com substantivo da ficha virava português** (`escrita.ts`). `Kette da?` / `Werkzeug da?` →
   `fracaoNativa` 0 (confirmado), `parecePortuguesBr` true. Correção: `PALAVRAS_DE` ganha os substantivos das fichas
   e palavras curtas inequivocamente alemãs. Regressão: essas frases não são português; português real continua.
7. **Acerto parcial de correção alemã de várias frases não reconhecido** (`erros.ts`). `acertouOQueErrou` usava
   `natural.rom` (vazio em alemão) → sempre `false` (confirmado). Correção: ramo latino que parte do `orig`,
   por palavra inteira. Regressão: dizer certa uma das frases conta como acerto; correção válida não é descartada.
8. **Placeholder quebrado em árabe** (`conversa-livre.ts`). `Escreva em no idioma, romanização…` (erro de português,
   travado por teste de t1). Correção: entradas `arz`/`ar` e fallback gramatical (`outro idioma`). Teste atualizado.
9. **Rótulo do original em árabe era kana** (`conversa-livre.ts`). `ROTULO_ORIG.arz = 'あ'` (herdado). Correção: `'ع'`
   para `arz`/`ar`. ja/zh inalterados.
10. **Prompt de alemão citava japonês e parênteses vazios** (`prompt.ts`). `"wakarimasen"` fixo no template e
    `- die Brezel (): …` (rom vazio). Correção: exemplo de "se perder" por idioma (`Ich verstehe nicht` em de;
    ja/zh/arz seguem `wakarimasen`) e parênteses só quando há romanização. Regressão: de sem `wakarimasen`/`()`;
    ja com o exemplo e os parênteses originais.

## Itens conferidos sem defeito

- Casamento lexical: `Ein Brot, bitte` ≠ `Rot, bitte`; `Morgen spielen` ≠ `morgens`; `möchte/mochte/moechte`,
  `heisse/heiße`, `Tschuss/Tschüss` casam (testes de t1 + novos).
- `local.ts` nunca cai no ramo árabe (`ده`) nem sequestra por `rom: ''` (teste).
- `sistemaEstavel` > 2500 chars nas 3 fichas, sem `árabe`/`ienes`/kana (teste).
- `turno.ts` confirma venda `em alemão` (teste).
- Servidor: `POST /conversa/turno` para hug/nico/sommer (teste novo de sommer) e `GET /conta/caderno?lang=de` sem 500.
- UI: `de-DE` no TTS, `DE` no rótulo, sem `.cl-rom` vazio, ja/zh/arz intactos (testes).
- Currículo: fontes/`interpretacao` honestas, nenhum id de `PERCURSO_DE`/`oferece.exige` ausente (testes).

## Observação (não corrigida, sem defeito vivo)

`curriculo.ts` (`normalizarPalavras`/cobertura) compara a ortografia exata da cena (sem dobrar ß/trema), enquanto
o motor dobra a entrada do jogador. As cenas de Freiburg usam a ortografia correta, igual à das formas, e
`conferirNorte` não roda para Freiburg (`NORTE_COBRADO`), então não há subcontagem viva. Mexer nisso alteraria a
matriz e o caminho de ja/zh/arz sem necessidade; fica como nota para quando o norte de Freiburg for cobrado.
