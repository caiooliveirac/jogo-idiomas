# Verificação — Issue #978 (Kyoto · rua do templo: desafios pedagógicos com situação 4 → 6)

## Alterações
- `src/content/kyoto-desafios.ts`: preservados `kyoto-michi`, `kyoto-shiki`, `kyoto-aji` e `kyoto-omiyage`; adicionados `kyoto-shigoto` (*Imprevisto no trabalho*, modalidade `fala-livre`, `exigeProducao: true`, ancorado em `ren_shigoto` / `sora_shigoto` / `yamada_shigoto`) e `kyoto-genki` (*Cuidar da saúde*, modalidade `leitura-identificar`, `exigeProducao: false`, ancorado em `sakura_genki` / `naoko_genki` / `mika_genki`), ambos com `CHALLENGE_SCHEMA`, `lang: 'ja'`, `porNivel` distinto em A1/A2/B1, `bloqueadaPorNivel: false`, `oportunidades.escuta === 0` e entradas correspondentes em `QUEST_INFO`.
- `src/content/kyoto-storylets.json`: preservados os 4 storylets existentes; adicionados `ren-shigoto` (`ifFlags: ['ren:kanna', 'michi:ren']`, `notFlags: ['shigoto:ren', 'shigoto:yamada']`, `challengeId: 'kyoto-shigoto'`) e `sakura-genki` (`ifFlags: ['sakura:l02', 'kara:sakura']`, `notFlags: ['genki:sakura', 'genki:mika']`, `challengeId: 'kyoto-genki'`).
- `src/core/kyoto-desafios.test.ts`: suíte atualizada de 4 para 6 desafios/storylets, cobrindo `medir(kyotoMapa, kyoto).desafios === 6`, honestidade de modalidade (zero `escuta`), currículo `ja`, `vocabAlvo` no lexicon, validadores globais, preservação de prioridades (`sakura_oi`, `sakura_kara`, `ren_michi`, `sora_matsuri`, `daiki_matsuri`, `sato_michi`), ativação de `ren-shigoto` e `sakura-genki`, `activeChallenge` nos 18 nós em A1/A2/B1, `sayFree` com evidência `producaoPropria` em `ja` e fechamento dos 6 fios via `choose`.

## Comandos executados e resultados
- `npm run metas -- kyoto --eixo desafios --minimo 6` → **exit 0** (`Kyoto · rua do templo · desafios pedagógicos com situação: 6 / 6 ✓ bateu, pare aqui`)
- `npm run metas -- kyoto` → **exit 0** (`desafios pedagógicos com situação: 6 / 8`, lista `kyoto-michi, kyoto-shiki, kyoto-aji, kyoto-omiyage, kyoto-shigoto, kyoto-genki`; próximo lote: `kyoto-desafios-8`)
- `npx vitest run src/core/kyoto-desafios.test.ts src/core/kyoto-shigoto.test.ts src/core/kyoto-genki.test.ts src/core/kyoto-kara.test.ts src/core/kyoto-matsuri.test.ts src/core/kyoto-michi.test.ts src/core/kyoto-fios-8-revisao.test.ts` → **exit 0** (`7 passed (7)`, `181 passed (181)`)
- `npm run check` → **exit 0** (`tsc -p .`, `vitest run` com `307 passed (307)` / `5375 passed | 1 expected fail | 1 skipped (5377)`, `peso.mjs`, `curriculo.mjs --checar`, `lista-alvo.mjs`, `validar-entrega.mjs`, `escala.mjs`)
- `npm run build` → **exit 0** (cliente `built in 1.91s`, servidor `built in 473ms`)
- `npm run zonas -- --base origin/main --zona cidade:kyoto` → **exit 0** (apenas arquivos em `cidade:kyoto` e `livre`)

## Rota para conferência humana
1. Entrar em **Kyoto · rua do templo** e abrir o painel de desafios/caderno: conferir os 6 desafios listados com previsão por habilidade (sem `escuta` marcada) e sem bloqueio por nível em A1/A2/B1.
2. Falar com **Ren** na loja de ferramentas após concluir `michi:ren` para ativar o storylet `ren-shigoto` (*Imprevisto no trabalho*), seguir até o **Sora** e o **Yamada-san**.
3. Falar com **Sakura** no café em frente ao templo após concluir `kara:sakura` para ativar o storylet `sakura-genki` (*Cuidar da saúde*), seguir até a **Naoko** na Ninenzaka (bula `食後 · 一日三回`) e a **Mika** perto do templo.
