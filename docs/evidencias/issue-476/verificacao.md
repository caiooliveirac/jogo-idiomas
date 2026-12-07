# Verificação — issue #476 (Kyoto · conversa livre 3 → 6)

Sem navegador, sem capturas de tela, zero API paga em `src/`. Tudo por código, testes determinísticos e números.

## Aceite
- `npm run metas -- kyoto --eixo conversa --minimo 6` → **exit 0**, `6 / 6 ✓ bateu, pare aqui` (`metas.txt`).
- `npx vitest run src/core/conversa src/core/curriculo.test.ts server` → **6 arquivos / 166 testes, exit 0** (`testes-alvo.txt`).
- `npm run check` → **exit 0**: `tsc -p .` limpo, **121 arquivos / 1591 testes**, `peso`, `curriculo --checar` (matriz em dia), `validar-entrega`, `escala` (`check-build.txt`).
- `npm run build` → **exit 0** (cliente + servidor) (`check-build.txt`).

## O que foi provado por teste (`src/core/conversa/kyoto.test.ts`, 26 testes)
- 6 fichas em `FICHAS.kyoto`, todas moradoras existentes em `kyoto.npcs` com `modelo`, sem `if` e sem `capitulos`; cadências 2/2/2 (`fumiko` perguntador, `kazuo` contador, `kosei` lacônico).
- `HARUTO`/`TANAKA`/`MEI` e as 10 unidades originais intactos (objetos, encontros, oferta da Tanaka, alvos conferidos um a um).
- `unidadeAtual` A1 começa em `ja-a1-01`, A2 em `ja-a2-01`; ordens A1 `[1..10]`, A2 `[101..106]`; 6 unidades novas depois das 10.
- Encontros simétricos nos dois triângulos; originais não se encontram com os novos.
- Todo `can`/`requer`/`alvos`/`fonte` existe em `curriculoDe('ja')`; **cada alvo das 6 unidades novas casa por `acharItens` em escrita nativa E romaji**; cada unidade nova é concluível (`unidadeConcluida`).
- Cada objeto dos 3 novos tem item `ja.lex.*` (fonte `jogo-kyoto`) que casa o `orig` e o `rom`.
- Prompt estável > 2500 chars, idempotente, diz japonês/Kyoto, sem dado dinâmico, sem árabe; os 3 novos sem vazamento de alemão/mandarim/árabe.
- Modo local: saudação, retorno, obrigado, não entendi, despedida, nome (`watashi wa`/`わたしは`), ensino de cada objeto em kana/romaji/português (turnos 0–3) e kanji→hiragana (朝ご飯/部屋/掲示板/予定); **nenhum falso positivo** em `いいえ`, `こんにちは`, `ありがとう`, `わかりません`, `さようなら`; **nenhuma venda** (`oferece` ausente, `validarAcao` null).
- Boatos dentro do mundo antes/depois da hora do encontro (Fumiko→Kōsei 8h, Fumiko→Kazuo 11h, Kazuo→Kōsei 16h), lembrança privada respeitada.
- Gatilho: `substituiCena` true para os 6 moradores de Kyoto.
- Pureza de `src/content/conversa/kyoto.ts` (`validateContentPurity` → `[]`).

## Currículo (`src/core/curriculo.test.ts`)
- `ja-2026.12.3`; 11 novos `ja.lex.*` com fonte `jogo-kyoto`; 36 itens lex no total (25 anteriores intactos); 36 lições do Irodori intactas.
- Kanji comum de 2+ caracteres com forma kana e romanização: 朝ご飯/あさごはん, 部屋/へや, 掲示板/けいじばん, 予定/よてい, そうじ/掃除 (casam kanji, hiragana e romaji).

## API (`server/app.test.ts`)
- `/conversa/turno` com `fumiko`, `kazuo`, `kosei`: turno local sem erro 500, sem venda; objeto citado gera evidência `ja.lex.*`.
- `/conta/caderno?lang=ja` registra `ja.lex.さかな`, `ja.lex.トイレ`, `ja.lex.そうじ`.

## Diff protegido (zero alteração)
`git diff` confirma que `src/content/kyoto.ts`, `kyoto-mapa.ts`, `kyoto-licoes/*.ts`, `rpg.ts`, `conversa/{freiburg,xian,cairo}.ts` e `docs/vault-patch.md` não mudaram. Em `conversa/kyoto.ts` a única linha removida é o registro `FICHAS_KYOTO` (substituído pelo de 6 chaves); HARUTO/TANAKA/MEI e as 10 unidades originais são byte-idênticos. Em `curriculo/ja.ts` só mudaram o comentário, o tipo do tuple (campo extra opcional), a `versao` e a linha do `map` — nenhum dado de lição ou item anterior.

## Rota para o Caio avaliar jogando (sem navegador do agente)
Preview: `idiomas.mnrs.com.br/jogo-preview/<nome>/` (ou produção após merge). Entrar em **Kyoto** (`?city=kyoto`) e conversar livre com:
- **Fumiko** — fileira oeste de machiya, `(-21, -10.5)`: perguntar do peixe/arroz/wasabi, recusar com「わさびはちょっと…」, café da manhã.
- **Kazuo-san** — boca da Yasaka-dōri, `(-6, 8.5)`: tour pelo quarto vago (部屋/つくえ/トイレ),「トイレはありますか」, casa antiga × apartamento.
- **Kōsei** — pátio oeste do templo, `(-11.5, -12)`: rotina (5h/6h–7h/9h), quadro de avisos (掲示板), escala (予定), convidar para a limpeza (そうじ) de domingo às 6h.
Julgar: naturalidade do japonês です/ます, coerência das fichas com as lições 5/7/9, e se o modo local (sem API) conversa bem. O julgamento visual é do dono.
