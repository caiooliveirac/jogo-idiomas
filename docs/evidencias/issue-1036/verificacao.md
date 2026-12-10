# Evidências — Issue #1036 (Kyoto · fichas ricas na conversa livre: 10 → 15)

Data: 2026-12-10
Branch: `agente/1036-agente-kyoto-rua-do-templo-moradores-com`
Zona: `cidade:kyoto` (`zonas.json`) + `livre` (`docs/evidencias/issue-1036/verificacao.md`)

## 1. Estado das metas (`npm run metas -- kyoto`)

Antes:
- `moradores com ficha rica na conversa livre`: `10 / 18` (`haruto, tanaka, mei, sakura, yuki, fumiko, daiki, kazuo, kosei, ren`)

Depois:
- `moradores com ficha rica na conversa livre`: `15 / 18` (`haruto, tanaka, mei, sakura, yuki, fumiko, daiki, kazuo, kosei, ren, aoi, sora, sota, naoko, sato`)
- Aceite `npm run metas -- kyoto --eixo conversa --minimo 15`:
  ```
  Kyoto · rua do templo · moradores com ficha rica na conversa livre: 15 / 15 ✓ bateu, pare aqui
  ```
- Próximo lote sugerido automaticamente: `kyoto-conversa-18 [mission, grupo kyoto:gente]`

## 2. Cobertura `faltasFichaRica` nos 18 moradores de Kyoto

| Morador | Lote | `faltasFichaRica` | `oportunidades` |
|---|---|---|---|
| `haruto` | Lote 1 (#1016, intocado) | `[]` | 2 (`ja.can.perguntar-sobre-foto`, `ja.can.falar-do-trabalho`) |
| `tanaka` | Lote 1 (#1016, intocado) | `[]` | 2 (`ja.can.pedir-comida`, `ja.can.falar-de-gostos`) |
| `fumiko` | Lote 1 (#1016, intocado) | `[]` | 2 (`ja.can.gostos-comida-japonesa`, `ja.can.falar-do-cafe-da-manha`) |
| `kazuo` | Lote 1 (#1016, intocado) | `[]` | 2 (`ja.can.perguntar-o-que-a-casa-tem`, `ja.can.descrever-casa`) |
| `kosei` | Lote 1 (#1016, intocado) | `[]` | 2 (`ja.can.combinar-dia`, `ja.can.convidar-por-experiencia`) |
| `mei` | Lote 2 (#1028, intocado) | `[]` | 2 (`ja.can.perguntar-onde-alguem-esta`, `ja.can.falar-do-dia-de-folga`) |
| `sakura` | Lote 2 (#1028, intocado) | `[]` | 2 (`ja.can.pedir-para-repetir`, `ja.can.perguntar-origem`) |
| `yuki` | Lote 2 (#1028, intocado) | `[]` | 2 (`ja.can.dizer-onde-mora-e-idade`, `ja.can.perguntar-sobre-foto`) |
| `daiki` | Lote 2 (#1028, intocado) | `[]` | 2 (`ja.can.pedir-em-lanchonete`, `ja.can.escolher-prato`) |
| `ren` | Lote 2 (#1028, intocado) | `[]` | 2 (`ja.can.pedir-emprestado`, `ja.can.pedir-ajuda-com-japones`) |
| `aoi` | **Lote 3 (#1036)** | `[]` | 2 (`ja.can.falar-de-hobbies`, `ja.can.conversar-sobre-preferidos`) |
| `sora` | **Lote 3 (#1036)** | `[]` | 2 (`ja.can.convidar-e-combinar`, `ja.can.marcar-encontro`) |
| `sota` | **Lote 3 (#1036)** | `[]` | 2 (`ja.can.perguntar-se-o-trem-vai`, `ja.can.dizer-como-vai-e-quanto-demora`) |
| `naoko` | **Lote 3 (#1036)** | `[]` | 2 (`ja.can.perguntar-onde-fica-o-banheiro`, `ja.can.dizer-onde-esta-ao-telefone`) |
| `sato` | **Lote 3 (#1036)** | `[]` | 2 (`ja.can.perguntar-andar-do-produto`, `ja.can.pedir-direcoes-a-pe`) |
| `kenji`, `yamada`, `mika` | Lote final futuro (intocados) | `["oportunidades 0/1"]` | 0 |

## 3. Verificações executadas

- `npx vitest run src/core/conversa/kyoto-ficha-rica.test.ts src/core/conversa/kyoto.test.ts src/core/conversa/ficha-rica.test.ts`: **3 arquivos, 56 testes aprovados**.
- `npm run metas -- kyoto --eixo conversa --minimo 15`: **exit 0** (`15 / 15 ✓ bateu, pare aqui`).
- `npm run check && npm run build`: **verde (exit 0)** — `tsc -p .`, **326 arquivos / 5777 testes aprovados** (1 expected fail, 3 skipped), `peso`, `curriculo`, `lista-alvo`, `validar-entrega`, `escala`, `vite build` (cliente + servidor) e geração dos manifestos.
- `npm run zonas -- --base origin/main --zona cidade:kyoto`: **exit 0** (todas as alterações dentro da zona `cidade:kyoto` e `livre`).

## 4. Rota para verificação jogando (sem navegador no agente)

Entrar em **Kyoto · rua do templo** (`https://idiomas.mnrs.com.br/jogo/` após publicação ou no preview do PR) e abrir conversa livre com os 5 novos moradores ricos:
1. **Aoi** (banco perto do templo): testar a pergunta fechada sobre livros/música, responder com `趣味は本を読むことです` / `どんな音楽が好きですか？` e conferir a transição para pergunta aberta.
2. **Sora** (a leste do torii, junto à Ninenzaka): testar convite para o festival de 8 de maio (`いっしょに行きませんか？` / `行きましょう`) e combinação de horário/portão (`1時はどうですか？`).
3. **Sota** (estação `京都駅`): testar confirmação de trem/plataforma para Arashiyama (`この電車は嵐山に行きますか？何番線ですか？`) e meio de transporte/tempo (`電車で来ます。一時間ぐらいかかります`).
4. **Naoko** (alameda da Ninenzaka): testar localização do banheiro/ATM (`トイレはどこですか？ATMは駅の横にありますか？`) e treino de telefonema (`もしもし、いま、駅の前にいます`).
5. **Sato-san** (loja tradicional de três andares na rua do templo): testar pergunta de andar/compra (`かばんがほしいんですが、どこで買えますか？本は何階ですか？`) e direção a pé até o ponto de ônibus (`バス停はどこですか？まっすぐ行って左ですか？`), conferindo que apenas a Tanaka-san continua vendendo na conversa livre.
