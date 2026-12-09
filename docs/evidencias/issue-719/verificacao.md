# Evidências de verificação — issue #719 (parte t1 da #718)

Data: 2026-12-08  
Branch: `agente/719-criar-nucleo-do-tradutor-das-seis-ajudas`

## 1. Arquivos entregues
- `src/core/conversa/assistente.ts` — 198 KB (202.005 bytes, 3.426 linhas), módulo puro sem DOM, sem rede e sem API paga.
- `src/core/conversa/assistente.test.ts` — 43 KB (43.278 bytes, 871 linhas), 24 testes unitários determinísticos.
- `src/core/conversa/tipos.ts` — preservado intacto (zero edições, conforme contrato da frente paralela).

## 2. Verificação de pureza (`src/core/`)
Comando:
```bash
rg -n "\b(window|document|fetch|localStorage|sessionStorage|navigator|Anthropic)\b" src/core/conversa/assistente.ts || echo "PURE_OK"
```
Resultado: `PURE_OK` (zero referências a DOM, rede ou cliente de API paga).

## 3. Testes unitários focados e tipagem
Comando:
```bash
npx vitest run src/core/conversa/assistente.test.ts && npm run typecheck
```
Resultado:
- `src/core/conversa/assistente.test.ts`: **24 passed (24)** em 67 ms.
- `tsc -p .`: **0 erros** (código de saída 0).

## 4. Verificação completa e build de produção
Comando:
```bash
npm run check && npm run build
```
Resultado (código de saída 0):
- `node scripts/vozes.mjs --juntar`: 6.425 clipes de 5 cidades.
- `node scripts/assets-mobile.mjs --indice`: 147 ativos.
- `tsc -p .`: 0 erros.
- `vitest run`: **247 passed (247)** arquivos de teste; **3.895 passed | 1 skipped (3.896)** testes (`assistente.test.ts`: 24/24 em 70 ms).
- `node scripts/peso.mjs`: `peso fixo por sessão: 7253 B ≈ 2072 tokens`.
- `node scripts/curriculo.mjs --checar`: `matriz do currículo em dia`.
- `node scripts/lista-alvo.mjs de --checar` e `--nivel A2 --checar`: em dia.
- `node scripts/validar-entrega.mjs` e `node scripts/escala.mjs`: OK.
- `vite build`: concluído em `1.98s`.
- `vite build -c server/vite.config.ts`: concluído em `386ms` (`dist-server/conversa.mjs`).

## 5. Cobertura verificada pelos testes unitários

| Eixo | O que foi validado | Idiomas / Referência |
|---|---|---|
| Apoio de escrita (`apoioEscritaIdioma`) | `orig`/`rom`/`pt`, direção `rtl`/`ltr`, `temTons`, `rom: ""` em latinos | `zh`, `ja`, `de`, `fr`, `arz`, `ar`, `en` |
| Detecção de idioma (`detectarIdiomaOrigem`) | Auto (`pt`, `zh` hanzi/pinyin tonal/sem tom/com dígitos, `ja` kana/romaji, `arz` árabe/franco, `ar`, `en`, `es`, `de`, `fr`), flag `misto` e override manual | 9 idiomas de origem + override explícito |
| Tradutor + Simplificação (`traduzirLocal`) | Preserva `textoOriginal`, `idiomaOrigemDetectado`, `idiomaOrigemEfetivo`; "Mais fácil de falar" encurta mantendo intenção, tom e detalhes (`晚上`, `鼓楼`) | Caso Xi'an (Torre do Tambor à noite) + 7 idiomas |
| Ação 1 — `entender` | Diferencia `pergunta`, `convite`, `brincadeira`, `comentario`, `pedido`, `ambiguo` + `leiturasPlausiveis` | Xiǎo Yún mostrando foto (`ambiguo`, 3 leituras) |
| Ação 2 — `ideias` | 3 intenções distintas em PT sem frase-alvo pronta + convite para 4ª ideia autoral | Xiǎo Yún / Torre do Tambor (ponto da foto, por que à noite, própria cidade) + Lǎo Mǎ |
| Ação 3 — `falta_palavra` | `extrairAlvoLacuna` (`[...]`, `___`, seleção, misto, pinyin/romaji, múltiplas lacunas) + `inserirNaLacuna` com `{ texto, cursor }` exato | `"我也喜欢 [tirar fotos]"` → `拍照 · pāizhào` → `"我也喜欢 拍照"`, `cursor: 7` |
| Ação 4 — `comeco` | 3 níveis progressivos (`comeco`, `pistaExtra`, `fraseInteira`) escalados por `A1`/`A2`/`B1` | `"我们一起… · Wǒmen yìqǐ…"` + 7 idiomas |
| Ação 5 — `parecido` | `buscarMemoriaReal` em `registro`, `livro`, `vocab`, `relacoes`; isolamento entre idiomas; histórico vazio ou sem afinidade devolve `encontrou: false` + `aprenderNova` | Estação (`火车站在哪儿？`) → local da foto (`拍照的地方在哪儿？`) vs histórico vazio sem alucinação |
| Ação 6 — `ensaiar` | Estado privado imutável, velocidade `normal`/`devagar`, ocultar texto, microfone negado preservando fala/edição/áudio, envio explícito e `avaliarTranscricaoEnsaio` tolerante | 7 idiomas (hanzi/pinyin/dígitos, kanji/hiragana/romaji, árabe sem harakat, trema/ß, acentos FR, contrações/US-UK EN) |
| Naturalidade e tom (`naturalidade`) | Veredito (`natural`/`compreensivel`/`ajustar`), registro com Xiǎo Yún (`您` → `你`), 3 tons (`casual`, `educado`, `direto`) | 7 idiomas |
| Classificador (`classificarRascunho`) | `vazio` → `ideias`; `parcial_misto` → `falta_palavra`; `pronto_alvo` → `naturalidade` (incluindo transição logo após preencher lacuna) | 7 idiomas |
| LLM servidor (`montarPromptAssistente`, `ESQUEMA_ASSISTENTE`, `lerRespostaAssistente`) | Esquemas JSON estritos (`additionalProperties: false`), validação/saneamento de JSON, cursor determinístico e bloqueio anti-alucinação em `parecido` | Todas as 7 ações LLM + fallback local `executarAssistenteLocal` nos 7 idiomas |
