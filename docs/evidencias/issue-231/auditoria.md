# Auditoria adversarial da #231 (t3 da missão #200)

## Metas (`npm run lexico -- --mapa freiburg --nivel X`)
| Nível | antes da missão (06/12) | depois de t2 | depois desta revisão | meta |
|---|---|---|---|---|
| A1 | semente 36 · firme 10 | semente 0 · broto 39 · firme 39 | semente 0 · broto 40 · firme 38 | semente ≤ 12 · firme ≥ 25 |
| A2 | semente 35 · firme 14 | semente 0 · broto 38 · firme 47 | semente 0 · broto 39 · firme 46 | semente ≤ 12 · firme ≥ 28 |
| B1 | semente 29 · firme 19 | semente 0 · broto 39 · firme 47 | semente 0 · broto 39 · firme 47 | semente ≤ 12 · firme ≥ 30 |

A queda de 1 no firme de A1/A2 vem das correções (placa sem salada de palavras, "Kurve" tirada do A1, onde só aparecia uma vez).
Uma voz só: 0 · prontas para pedir: 0 · `rev:` 90/90 do lexicon (78/85/86 por nível) · palavra com 1 encontro: 0.

## Falas visíveis ao abrir os rituais diários
Medição: 14 dias × 3 horários, sem flags de história e com todas elas, 0 ou 2 `rev:` sorteadas.
- Antes da missão, dia comum: 2–3 falas (Hug 3). Agora, dia comum: 3–4 falas, e no máximo +2 quando há `rev:`.
- Paredão encontrado: `seidel_abend` (A2/B1) mostrava **3 ecos novos ao mesmo tempo** numa semana par com `boot:fertig` e `lena:verdade`.
  Corrigido: os ecos passaram para `semana:0` e `semana:2`, e o máximo agora é 2 ecos por visita (travado em teste).
- `hug_dia` com toda a história feita mostra até 15 falas (13 antes da missão). O excesso vem das falas de história que já existiam, não do que t1/t2 acrescentaram (+1 novidade e +até 2 `rev:`).

## Frases coladas (varredura de frases com 4+ palavras, base × depois)
Novas colagens encontradas e reescritas:
- passante A1 "Das Schild am Kanal ist lustig!" = eco do Lenz no A2
- passante A1 "Welches Boot ist meins?" = escolha da Lena
- lousa e nota da Weinstube "(Oben) am Berg hat es geschneit" = Nico (cap6)
- mural do Lenz repetia o bordão "Quellen zuerst, Gerüchte später" do balcão dele
- cardápio da Hug e mural da pensão: "tschüss und bis morgen" duas vezes

Mantidas de propósito:
- "Wo ist die Weinstube?": é a pergunta-bloco do jogador na placa, ecoando o Nico.
- "Schlüssel, Buch und Traube": é a lista canônica dos mosaicos.

## Alemão, tradução e enredo (corrigidos)
Ver o commit "corrige alemão, traduções e coerência de enredo". Principais:
- Enredo:
  - "Mein Mann, Opa Vogt" (Hug não é casada com o Vogt).
  - Truque do Vogt em 3 versões diferentes (o canônico é "para a curva").
  - Nico entregava "Pakete" (eram Brezeln).
  - "mein Vorgänger Herr Vogt".
  - Cachorro inventado na Weinstube.
  - Laugenstange "doce".
  - Nusszopf a 2,20 € (no balcão custa 2,30 €).
  - Bilhete da Mia trocava as cores dos barcos.
- Gramática:
  - "ein Euro zwanzig" → "einen".
  - "geöffnet/begonnen" → "eröffnet".
  - "am Café gefahren".
  - "das links ist meins".
  - "wenn ich irre".
  - "dass sich entschuldigen Mut braucht".
  - "zusammen sitzt".
  - "gut gemacht" (= reparar culpa).
  - "Boot gemalt" → "angemalt".
  - "beißt keinen Zahn weit".
  - "ziehen aus der Hitze".
  - "von Herr Meier".
- Placas com salada de palavras ("Das Archiv putzen und Bilder malen!", "Schlüssel und Oma!") e respostas que não respondiam à pergunta.
- Tradução que só servia ao B1 na novidade da Hug (A1/A2 diziam outra coisa).

## Integridade
- `git diff 5863307 -- src/core src/render src/ui src/content/freiburg-ao-passar.ts`: só arquivos `*.test.ts`.
- As 4 placas da praça exigem `padaria`, então não abrem na rota de abertura Lena/Hug. `moradores.test.ts`, `turista.test.ts` e `krokodil.test.ts` seguem verdes.
- `public/voz/manifest.json` regenerado com `node scripts/vozes.mjs` (sem API). Os 6 clipes com áudio foram preservados; faltam 1722 clipes, ~85,8 mil caracteres, que só serão gerados com aprovação de custo.
