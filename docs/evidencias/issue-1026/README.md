# #1026 — Strasbourg · Place de la Cathédrale: conversa 5 → 10 (fichas ricas)

Completa apenas `oportunidades` nas 5 fichas que faltavam (etienne, henri, joris,
mathis, marguerite) e atualiza o teste de ficha rica para 10/10. Nenhuma outra
ficha, currículo ou motor foi alterado.

## Estado antes

`npm run metas -- strasbourg` → `moradores com ficha rica na conversa livre 5 / 10`
(já existe: roux, lucie, bastien, odile, colette). `faltasFichaRica` nas 5 restantes:
`['oportunidades 0/1']`.

## Estado depois

`npm run metas -- strasbourg --eixo conversa --minimo 10` → sai 0:
`10 / 10 ✓ bateu, pare aqui`.
`npm run metas -- strasbourg` → `9/13 metas batidas`, eixo conversa
`10 / 10` (já existe: roux, henri, joris, mathis, lucie, bastien, odile, colette,
etienne, marguerite).
`npm run zonas -- --base origin/main --zona cidade:strasbourg` → exit 0,
`dentro da zona cidade:strasbourg (2 arquivos)`.

## O que mudou

- `src/content/conversa/strasbourg.ts`: 1 oportunidade por ficha em etienne
  (fr.can.apresentar-se; expressoes fr.gram.venir-de, fr.lex.université, fr.lex.quai;
  tu), henri (fr.can.descrever; fr.gram.adjetivos, fr.lex.cathédrale, fr.lex.histoire;
  tu), joris (fr.can.falar-do-trabalho; fr.gram.etre, fr.gram.venir-de; tu), mathis
  (fr.can.escolher-prato; fr.lex.tarte-flambée, fr.lex.four, fr.lex.table; vous) e
  marguerite (fr.can.cinema-artes; fr.lex.rivière, fr.lex.histoire; tu). Fechada sem
  entregar expressão-alvo nem alternativa, alternativas sem expressão-alvo
  (resolvem a intenção como variante), rom vazio, pt preenchido.
- `src/core/conversa/strasbourg-ficha-rica.test.ts`: 10/10 ricos, camille/theo
  seguem não-ricas (sem modelo), contrato de oportunidades nos 10 (ids reais,
  objetivo tipo can, tratamento vous↔tu) e fluxos fechada→aberta e
  alternativa→aberta nos 10.

## Testes

- `npx vitest run src/core/conversa/strasbourg-ficha-rica.test.ts src/core/conversa/strasbourg.test.ts src/core/conversa/strasbourg-revisao.test.ts src/core/strasbourg-curriculo.test.ts` → 4 arquivos, 122 testes, todos passam.
- `npm run check` → ver `check.log` nesta pasta (tail).
- `npm run build` → ver `build.log` nesta pasta (tail).

Sem navegador (regra do Caio, 05/12/2026): nada de captura; verificação por
código, testes e números. Preview para o Caio: produção
https://idiomas.mnrs.com.br/jogo/ — conversar em Strasbourg com Étienne no Quai
de l’Ill, Henri diante da Maison Kammerzell, Joris diante da catedral, Mathis na
winstub e Marguerite na rua do chevet. O que olhar: a pergunta fechada que cada
um puxa na abertura, a resposta com a expressão-alvo (vira evidência autônoma) e
a troca para a pergunta aberta no turno seguinte.
