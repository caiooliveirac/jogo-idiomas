# #1041 — Kyoto · conversa 18/18 (lote final)

## Medida do eixo

Comando: `npm run metas -- kyoto --eixo conversa --minimo 18`
Resultado: `Kyoto · rua do templo · moradores com ficha rica na conversa livre: 18 / 18 ✓ bateu, pare aqui`

Comando: `npm run metas -- kyoto`
Resultado (resumo): 9/13 metas batidas; `moradores com ficha rica na conversa livre 18 / 18`
com a lista já existe: haruto, tanaka, mei, sakura, yuki, fumiko, daiki, kazuo, kosei, ren, aoi, sora,
sota, naoko, sato, kenji, yamada, mika.

## Régua de ficha rica

`faltasFichaRica` de `src/core/conversa/ficha-rica.ts`:
- kenji: `[]`
- yamada: `[]`
- mika: `[]`
- total de fichas ricas: 18 / 18 (antes 15 / 18; faltava `oportunidades` nos 3)

## Testes focados

Comando: `npx vitest run src/core/conversa/kyoto-ficha-rica.test.ts src/core/conversa/kyoto.test.ts`
Resultado: 2 arquivos, 53 testes, todos verdes (7 em `kyoto-ficha-rica` cobrindo os 18:
régua, integridade curricular + não-vazamento da expressão-alvo, fluxo fechada→resolvida→aberta
e alternativas com variante `x:ja:*`; 46 em `kyoto.test.ts` sem regressão).

## Zona

Comando: `npm run zonas -- --base origin/main --zona cidade:kyoto`
Resultado: `dentro da zona cidade:kyoto (0 arquivos)` — sem tocar em motor (`src/core/`,
`src/render/`, `src/ui/`, `server/`) nem em arquivo comum; só dados da cidade e teste da cidade.

## Conservação do cânone

- Kenji (`ja.can.responder-no-caixa`, `ja.can.ler-desconto` + `ja.can.perguntar-preco`):
  konbini da Ninenzaka, marmita 500 ienes, dango 200 ienes → 100 ienes com 半額,
  as três perguntas do caixa (ふくろ, あたためますか, おはし); sem novo preço nem nova venda
  (segue sem `oferece`, como os outros 17).
- Yamada-san (`ja.can.entender-previsao-do-tempo`, `ja.can.dizer-o-que-fez`):
  zelador do templo, entrada 100 ienes (adulto) / grátis (criança), previsão na TV,
  relato curto do fim de semana; nada muda nos 6 fatos existentes.
- Mika (`ja.can.contar-viagem`, `ja.can.falar-de-planos`):
  onsen perto de Kyoto, primeira vez no ano passado, plano da semana que vem,
  relatos e etiqueta de onsen; nada muda nos 6 fatos existentes.
Todos os `objetivo` são `ja.can.*` existentes no currículo e todas as `expressoes` são ids
reais (`src/content/curriculo/index.ts`, `curriculoDe('ja')`), verificados por
`acharItens` e pelo teste de integridade curricular da suíte.

## Verificação completa

Comando: `npm run check`
Resultado: saída 0 (verde) — `tsc -p .`, `vitest run`, `peso`, `curriculo --checar`,
`lista-alvo de`, `lista-alvo de --nivel A2`, `validar-entrega`, `escala`; sem falha.

Comando: `npm run build`
Resultado: saída 0 (verde) — `vite build` e build SSR do servidor (`dist-server/conversa.mjs`)
em 473 ms, além do bundle principal; só avisos pré-existentes de tamanho de chunk
(>900 kB) e `INEFFECTIVE_DYNAMIC_IMPORT`, sem erro.

## O que o dono deve olhar jogando (sem navegador nesta rodada)

- Kenji (konbini, Ninenzaka): responder às três perguntas do caixa e ler o adesivo de desconto.
- Yamada-san (templo): entender a previsão 晴れ/雨/でしょう e contar o fim de semana.
- Mika (amiga do Yamada): contar a primeira viagem às termas e falar do plano da próxima folga.
