# Revisão adversarial #492 — Kyoto conversa livre 3 → 6 (entrega #476)

Auditoria por código, CLI e testes determinísticos (sem navegador, sem API paga). Cada defeito corrigido tem teste
de regressão; os 9 testes de correção **falham** com o código da #476 e passam com a revisão (conferido com
`git stash` das correções: `9 failed | 66 passed`).

## Achados

| # | Ponto | Defeito | Correção | Teste |
|---|---|---|---|---|
| 1 | Modo local (todas as fichas ja) | `tem(crua, 'oi', …)` por substring: romaji com "oi" virava cumprimento — `oishii desu` (alvo da ja-a1-05 com a Tanaka), `toire wa doko desu ka`, `omoshiroi`, `koi`. Pré-existente, agravado pelo objeto トイレ do Kazuo-san. | `OI_PT`: "oi/oii/olá/ola/bom dia" só como palavra inteira (`local.ts`). | `kyoto.test.ts` › romaji com "oi" não vira cumprimento |
| 2 | Modo local | Objeto em kana não casava pelo kanji que as próprias lições usam (`魚` na fala da Fumiko, `朝ごはん` do Kōsei, `ご飯`, `掃除`, `机`, `町家`), nem `soji` sem mácron: "魚はなんですか" ensinava um objeto sorteado (わさび/朝ご飯…). | `citaObjetoNativo`: casa `orig` + formas do item `ja.lex.<orig>` (1 caractere no texto cru) + romaji sem mácron por palavra (só ja). Fichas sem item lex com formas extras: comportamento idêntico. | › o kanji que as lições usam acha o objeto certo |
| 3 | Modo local × cânone | "tem café?" / "quero café" fazia a Fumiko (lição 5: コーヒーはありません) e o Kōsei ensinarem 朝ご飯 ("café da manhã" casava pela 1ª palavra). | `NUCLEO_AMBIGUO = {café}`: nome composto "café da manhã" só casa inteiro (com ou sem acento). Freiburg ("o café") inalterado. | › "café" sozinho é a bebida |
| 4 | Modo local | `まちや` com pt "casa antiga de madeira": "minha casa é pequena" (resposta à pergunta do próprio Kazuo) virava まちや. | pt do objeto → "machiya (casa antiga de madeira)". | idem |
| 5 | Motor `acharItens` + currículo | `ja.lex.さかな`, `ごはん`, `つくえ`, `まちや` só em kana e `朝ご飯` sem `朝ごはん`: "魚が好きです" (eco da fala da Fumiko) não gerava o alvo da ja-a1-08; "朝ごはん" (grafia do Kōsei) só dava `ja.lex.ごはん`. E a regra `curta` só valia para item de forma única. | Formas 魚, ご飯, 朝ごはん, 机, 町家; `curta` passa a valer para qualquer forma de 1 caractere do item lex (nenhum item existente de qualquer idioma tinha forma de 1 caractere entre várias — conferido). | `curriculo.test.ts` › #492 (2 testes) · `server/app.test.ts` › #492 · `kyoto.test.ts` › evidência |
| 6 | Currículo | `ja.lex.予定` com título "escala da limpeza": 予定 é "plano, programação". | Item: "plano, programação"; objeto do Kōsei: "programação (a escala da limpeza)". | `curriculo.test.ts` |
| 7 | Cânone (Fumiko) | Relação: "cruza com o Kōsei às 8h, **a caminho da limpeza**" — a limpeza é das 6h às 7h (lição 9). | "às 8h, depois da limpeza (6h–7h) e do café da manhã coletivo". | › cânone |
| 8 | Cânone (Fumiko) | "água **gelada**" inventado (lição: 水); "um toque de dialeto de Kyoto" copiado da Tanaka (a Fumiko da lição fala padrão). | Removidos. | › cânone |
| 9 | Japonês/pt | Kazuo-san e Kōsei respondiam ao "obrigado" com いえいえ、ありがとう (agradecendo de volta sem motivo); Fumiko "ごはん、食べていく？" traduzido "Vai comer um arroz?" (ごはん = refeição; e fora do です/ます do jeito de falar); "アパートですか、マンションですか" = "apartamento ou prédio?". | こちらこそ ("eu que agradeço"); "ごはん、食べますか？ — Vai comer alguma coisa?"; "prédio pequeno (apāto) ou prédio grande (manshon)". | › japonês/pt das falas locais |
| 10 | Percurso | ja-a2-06 tinha alvo `ja.gram.ta-koto-ga-aru` sem nenhuma oportunidade para 〜たことがあります. | Oportunidade: "お寺のそうじをしたことがありますか？". | › percurso |

Cobertura nova sem defeito encontrado: boatos nos **dois sentidos** dos 3 pares (antes/depois do encontro, privado não
passa, nada vaza para Haruto/Tanaka/Mei, e o triângulo original não vaza para os novos); frases comuns de A1
(いいえ, はい, こんにちは, ありがとう, わかりません, さようなら, おちゃください, すみません, iie, hai) sem sequestro de
objeto nos 6 moradores, em 4 turnos.

## Conferido e sem defeito
- Escopo (`escopo.txt`): arquivos protegidos intocados desde b712b01; HARUTO/TANAKA/MEI e as 10 unidades originais
  byte-idênticos; única linha removida em `conversa/kyoto.ts` é o registro `FICHAS_KYOTO`.
- `FICHAS.kyoto` com 6 chaves, todas com corpo, sem `if`/`capitulos`; nenhum dos três novos tem `oferece`;
  `validarAcao` devolve `null` mesmo com `oferecer_item` do modelo.
- Romaji Hepburn das falas (mácrons, partículas wa/o/e, `n'`), `unidadeAtual` (A1 em ja-a1-01, A2 em ja-a2-01),
  conclusão das 6 unidades, API `/conversa/turno` e `/conta/caderno?lang=ja` sem 500.
- `curriculoJa.versao` = `ja-2026.12.3` (mantida: a versão ainda não saiu da branch da missão); matriz regenerada.

## Não corrigido (registrado)
- "o que é X?" com X que **não** é objeto à vista (ex.: "o que é peixe?" ao Kazuo-san) ensina um objeto sorteado:
  desenho antigo do modo local em todas as cidades ("o que é?" apontando); mexer muda Freiburg/Xi'an/Cairo, fica fora
  desta revisão.
- "asagohan"/"あさごはん" também gera `ja.lex.ごはん` (a palavra contém ごはん). Aceitável: é exposição real.

## Comandos
- `npm run metas -- kyoto --eixo conversa --minimo 6` → `6 / 6`, exit 0 (`metas.txt`).
- `npx vitest run src/core/conversa src/core/curriculo.test.ts server` → 6 arquivos / 178 testes (`testes-alvo.txt`).
- `npm run check` e `npm run build` → ver `check-build.txt`.
