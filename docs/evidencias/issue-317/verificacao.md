# Issue #317: revisão adversarial do currículo de alemão (t3 da #259)

Revisão feita em 07/12/2026 sobre a branch de integração (#299 + #314). Sem navegador.

## 1. Limites e integridade do diff (base `046708e` → `6a1d805`)

- `git diff --word-diff` em `src/content/freiburg*.ts`: **toda** palavra acrescentada ou removida está dentro de `curriculo: [...]`.
  As linhas removidas de `freiburg.ts` são as 16 linhas de morador reescritas só para ganhar `curriculo`. Nenhum `.de`, `.pt`,
  `producoes`, flag ou recompensa mudou.
- `strasbourg*.ts`, `kyoto*.ts`, `opcoes-extras.ts`: zero linhas no diff. `provas-elo.ts`: só o parâmetro opcional `curriculo`
  em `prova(...)` e o uso em `hug`; `henri` (`PROVA_HENRI`) segue sem `curriculo`.
- `src/content/curriculo/de.ts`: só `import type` do core e `./_montar.ts`.

## 2. Fontes conferidas nesta revisão

| Fonte | Conferido em | Resultado |
|---|---|---|
| Netzwerk neu A1 | MARC do DNB `1186401486`: ISBN 978-3-12-607156-7, 1. Auflage, Stuttgart, Ernst Klett Sprachen, [2019]; autores Dengler, Rusch, Schmitz, Sieber | ok |
| Sumário A1 | `d-nb.info/1186401486/04` traz **só** Kapitel 1–6; Kapitel 7–12 estão em `d-nb.info/1183131631/04`, que é o **Teilband A1.2 Kurs- und Übungsbuch** (ISBN 978-3-12-607155-0) | `edicao` corrigida para dizer isso |
| Netzwerk neu A2 | MARC do DNB `1207098051`: ISBN 978-3-12-607164-2, 1. Auflage, [2020]; sumário `…/04` com os 12 Kapitel | ok |
| Títulos e gramática dos 24 Kapitel | comparados linha a linha com os PDFs de sumário (ex.: Kap. 4 A1 "Aussprache: Umlaute ä, ö, ü", Kap. 5 A2 "Präpositionen ohne + Akkusativ… Konjunktiv II: könnte") | ok |
| Goethe A1 Wortliste | PDF `VS_02_280312`, metadado de 2012; texto: publicação de 2004 com a WBT (hoje telc), ~650 palavras, 13 Wortgruppen | ok (nota afinada) |
| Goethe A1 Durchführungsbestimmungen | "Stand: 1. September 2025"; Hören ca. 20, Lesen 25, Schreiben 20 (65 min) + Sprechen 15; Teil 1–3 | ok |
| Goethe A2 Wortliste | Impressum: **"© 2016 Goethe-Institut 1. Auflage"**, extraído de *Prüfungsziele, Testbeschreibung*, Ismaning: Hueber, ISBN 978-3-19-051868-5. `A2_Wortliste_04_050526` = revisão do PDF (metadado de 05/05/2026) | **corrigido**: `ano` 2026 → 2016; "Hueber 2015" saiu (ano não impresso, marcado como não confirmado) |
| Goethe A2 Durchführungsbestimmungen | "Stand: 1. September 2025"; Lesen 30, Hören ca. 30, Schreiben 30 (90 min) + Sprechen 15 em dupla; Lesen/Hören Teil 1–4 | ok |
| Site da Klett | responde 503 a cliente automático; os ISBNs foram confirmados pelo DNB | URL mantida |

`interpretacao`: todo `RefExame` de item `can`/`gram` (capítulo do livro ou bloco local) é `true`; `false` só nos 7 itens
`hab`/`voc` `foraDoChat` que citam a estrutura oficial (Hören, Lesen, Schreiben, prova inteira, Wortliste). Agora coberto por teste.

## 3. Falsos positivos de `formas` (o achado principal)

O `normalizar` da t1 tira **todos os espaços**. Para o alemão isso fazia uma forma casar dentro de outra palavra ou atravessando
palavras. Auditoria (forma casada sem fronteira de palavra no texto de Freiburg) antes da correção, por exemplo:

| Item | Forma | Casava em |
|---|---|---|
| `de.can.nomear-cores` | `Rot, bitte` | "Ein **B·rot, bitte**" (seidel_oi, seidel_abend) |
| `de.can.falar-da-rotina-diaria` | `morgens` | "**Morgen s**pielen wir wieder" (15 falas) |
| `de.can.falar-da-rotina-diaria` | `abends` | "Guten **Abend! S**chön…" |
| `de.gram.genitivo-com-nome` | `Freiburgs` | "aus **Freiburg, s**agt man" (era a única "ocorrência") |
| `de.gram.preposicoes-duplas-dativo` | `im Bächle` | "be**im Bächle**" |
| `de.gram.verbo-posicao-2` | `Ich habe` | "ich **habe**n zusammen gearbeitet" |
| `de.can.falar-de-trabalho-e-profissao` | `Bäcker` | "**Bäcker**ei" (25 falas) |
| `de.pron.umlauts-e-eszett` | `Käse` | "Berg**käse**" |

Correção em `src/core/curriculo.ts`: fragmento em alfabeto latino só casa como **palavra inteira** (`normalizarPalavras`:
minúsculas, NFC, pontuação vira espaço). Japonês, chinês e árabe continuam com a comparação compacta: a matriz de `ja`, `zh`,
`arz` e `ar` ficou **idêntica** (diff só em linhas `de`). `conversa.test.ts` e os demais testes da conversa livre passam.

Com a regra nova, só uma cena perdeu a forma declarada: `hoffmann_dia` (compra) dependia do acaso; ganhou a forma real
`kleine Brezel, bitte`. Formas genéricas retiradas: `Das ist` (apresentar-se; casava "Das ist richtig") virou `Das ist meine Tochter`.

## 4. Marcações das 76 cenas e 16 moradores

Para cada cena×item foi listado qual forma justifica a marcação (`/tmp` script, saída resumida aqui). Distribuição variada:
nenhum abuso de `cumprimentar` (só `hug_oi` e `lena_volta`, ambas com saudação real). Achados:

- **Carimbo genérico:** as 9 cenas de revisão sem ajuda (`joris_ohne`, `mia_ohne`, `hug_ohne`, `selin_ohne`, `vogt_ohne`,
  `yilmaz_ohne`, `hoffmann_ohne`, `lenz_ohne`, `sommer_ohne`) declaravam `de.gram.preposicao-ohne-acusativo` só por causa do aviso
  fixo "Heute ohne Hilfe!". Retirado; a forma `ohne Hilfe` saiu do item (fica `Ohne Milch`, `Ohne Kaffee`, `Ohne Nagel`, usados de
  verdade em `nico_dia` e `sommer_c2`). `joris_ohne` ganhou `de.gram.verbo-posicao-2` ("Ich arbeite mit Holz").
- `Heute ohne Hilfe` saiu de `marcar-compromisso-e-desculpar-se` e `in der Weinstube` saiu de `falar-de-cultura-e-historia`
  (não ensinavam aquilo).
- Moradores: os 16 têm 3–4 itens coerentes com o papel; sem mudança.

## 5. Métricas finais (`de-2026.12.2`)

- 136 itens, 29 lições (24 Kapitel + bloco `jogo-freiburg` + 4 blocos de prova só `foraDoChat`; a trilha mostra 25).
- Cobertura no texto de Freiburg: **106 ouve e diz · 12 só ouve · 6 falta · 12 sem forma**
  (antes: 107 · 12 · 5 · 12; a única mudança é `genitivo-com-nome`, que só "existia" pelo falso positivo).
- Falta: `genitivo-com-nome`, `opinar-sobre-midia-e-filmes`, `perguntas-indiretas`, `konjunktiv-ii-sollte`, `deshalb-e-trotzdem`,
  `oracao-relativa-nom-akk`.
- Norte: **76/76 cenas** e **16/16 moradores** marcados; 103 itens distintos declarados; `conferirNorte` sem erro.

## 6. Comandos

- `npm run curriculo` (matriz regenerada; diff só em `de`)
- `npx vitest run src/core/curriculo.test.ts src/ui/trilha.test.ts src/core/conversa` → 4 arquivos, 62 testes ok
- `npm run check` → tsc ok; vitest **73 arquivos, 823 testes** ok; peso ok; `matriz do currículo em dia`; validar-entrega e escala ok
- `npm run build` → ok
