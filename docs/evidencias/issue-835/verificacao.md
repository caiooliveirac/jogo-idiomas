# Evidências de verificação — Issue #835 (parte t2 da missão #819)

Data: 2026-12-08 · Branch: `agente/835-reescrever-prompt-enriquecer-ficha-deriv`

## 1. Verificação completa (`npm run check && npm run build`)

- **Exit code:** `0`
- **TypeScript (`tsc -p .`):** 0 erros
- **Vitest (`vitest run`):** `272 passed (272)` arquivos de teste · `4387 passed | 1 expected fail | 1 skipped (4389)`
- **Validações estáticas e de conteúdo:**
  - `peso.mjs`: OK (`peso fixo por sessão: 7253 B ≈ 2072 tokens`)
  - `curriculo.mjs --checar`: `matriz do currículo em dia`
  - `lista-alvo.mjs de --checar` / `--nivel A2`: `em dia`
  - `validar-entrega.mjs`: `PASS` nas 6 cidades (`freiburg`, `strasbourg`, `kyoto`, `cairo`, `xian`, `dublin`), 0 referências a APIs pagas em `src/` (569 arquivos), 42 links relativos verificados
  - `escala.mjs`: todas as checagens `OK`
- **Build (`npm run build`):**
  - Cliente (`vite build`): `✓ built in 2.32s` (`dist/assets/main-*.js`, `dist/assets/main-*.css`)
  - Servidor (`vite build -c server/vite.config.ts`): `✓ built in 579ms` (`dist-server/conversa.mjs`)

## 2. Testes direcionados da entrega

- `src/core/conversa/ficha-derivada.test.ts`: 20 testes passando (piso derivado puro via `fichasDaCidade(city, {}, CANONICAL_KNOWLEDGE.npcs)`, `cenaPrimeiro`, enriquecimento de perfil, `cadencia`, zero cópia de cena em `local`, rotação offline nos 6 idiomas)
- `src/core/conversa/conversa.test.ts`: 30 testes passando (`REGRAS_VERSAO = 'conversa-2026.12.14'`, regras de conversa primeiro / anti-repetição / `ensino` opcional / 2 a 4 balões, `lerResposta` aceitando até 4 balões)
- `src/core/conversa/cena.test.ts`: 8 testes passando (filtro `!FICHAS[cidade]?.[n.id]?.cenaPrimeiro`)
- `src/core/conversa/morador.test.ts`: 6 testes passando
- `src/ui/conversa-livre.test.ts`: 19 testes passando (selo `.cl-offline` no modo local/fallback do servidor e ocultação ao voltar para `api`; `cl.derivada()` respeitando `cenaPrimeiro` e `derivada`)
- Suítes das 6 cidades (`dublin`, `freiburg`, `strasbourg`, `strasbourg-revisao`, `kyoto`, `cairo`, `cairo-revisao`, `cairo-revisao-541`, `xian`, `xian-revisao-524`) + `server/modelo.test.ts`: todas passando sem regressão

## 3. Métricas observadas do motor após a mudança

- **`REGRAS_VERSAO`:** `conversa-2026.12.14`
- **Piso derivado puro (`fichasDaCidade(city, {}, CANONICAL_KNOWLEDGE.npcs)`):** **84 moradores** cobertos nas 6 cidades; todos com `derivada: true`, `cenaPrimeiro: true` e 0 cópias de falas da cena em `local`.
- **Cadência `lacônico`:** apenas **6 moradores** cujo campo `tone` do perfil indica explicitamente (`sommer`, `lenz`, `bastien`, `karim`, `tarek`, `laobai`). Em Dublin, `ronan` e `aisling` passaram de `lacônico` para `perguntador`.

### Amostra do fallback local honesto (pergunta livre desconhecida, turnos 0 e 1)

| Cidade | Idioma | Piso derivado | Turno 0 | Turno 1 |
| --- | --- | ---: | --- | --- |
| Freiburg | `de` | 20 | `Entschuldigung, ich habe gerade viel zu tun. Sprechen wir später weiter!` | `Tut mir leid, im Moment habe ich leider keine Zeit. Komm später gern wieder vorbei!` |
| Strasbourg | `fr` | 12 | `Désolé, je suis un peu occupé là. On en reparle un peu plus tard !` | `Pardon, je n’ai pas trop le temps en ce moment. Revenez me voir tout à l’heure !` |
| Kyoto | `ja` | 18 | `すみません、今ちょっと手が離せません。またあとで話しましょう。` | `ごめんなさい、今少しバタバタしています。あとでゆっくり話しましょう。` |
| Cairo | `arz` | 10 | `معلش، أنا مشغول شوية دلوقتي. نتكلم بعدين على رواقة!` | `آسف، معنديش وقت دلوقتي خالص. ارجعلي كمان شوية نتكلم!` |
| Xi'an | `zh` | 10 | `不好意思，我现在有点儿忙，等会儿再聊吧。` | `抱歉，这会儿手头有点事，回头咱们慢慢聊。` |
| Dublin | `en` | 14 | `Sorry, I’m a bit tied up right now. Catch me in a minute!` | `Apologies, I haven’t a second at the moment. Let’s have a proper chat later!` |
