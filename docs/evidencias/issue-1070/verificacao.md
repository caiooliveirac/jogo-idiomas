# Verificação consolidada — Missão #1070 (Conta da palavra · atualizada em `cor2xx` #1170)

Relatório final de verificação integral da fatia **Conta da palavra** em `jogo-idiomas` (`mission/1070`, PR #1131), consolidando paridade com `origin/main`, decisão formal `REQ-1 -> REQ-A3`, limpeza total de referências antigas, recibo criptográfico `lexico && check && build` válido na árvore final, suíte dedicada de 26 testes e medições/capturas automatizadas em `390×844` e `1280×800` sobre a UI inalterada em bytes.

---

## 1. SHA verificado e paridade com `origin/main` (`REQ-A2`)

- **Commit de código e documentação verificado no recibo:** `a8abac18225e49f1622b6491d65a4a813a840e13`
- **Impressão criptográfica da árvore (excluindo `docs/evidencias/`):** `sha256:47e5df715635b49b34d13ea511114bff27c067d22b2dffe457f0b602171c1587` (`1499` arquivos)
- **`origin/main` conferido:** `fd9d09462aa12431a74be91acd6af834506df67d`
- **Paridade `merge-tree`:** `git merge-tree --write-tree origin/main HEAD` coincide exatamente com `HEAD^{tree}` (`39231399cdc3035f8b42dbe503de3a50f9ff3518`, sem conteúdo faltante de `origin/main` nem conflitos; ver [`docs/evidencias/issue-1170/ancestralidade.txt`](../issue-1170/ancestralidade.txt)). *(Nota: `merge-base --is-ancestor origin/main HEAD` continua saindo `1` por efeito dos squash merges em `mission/1070`; a ancestralidade literal por SHA e o alinhamento remoto do PR #1131 cabem ao orquestrador.)*
- **Escopo preservado:** `src/core/metas.ts` e `docs/vault-patch.md` permanecem intocados em relação a `origin/main`.

---

## 2. Alteração formal `REQ-1 -> REQ-A3`

Por **decisão formal do orquestrador em 29/12/2026** (autonomia delegada pelo Caio), **`REQ-1` foi substituído por `REQ-A3`**, considerado **atendido** pelos dois conjuntos de propostas produzidos em partes e sessões independentes (`t1` #1076 em [`propostas-claude.md`](../../missoes/issue-1070/propostas-claude.md) e `t2` #1077 / reescrita Gemini `cor2x` #1158 em [`propostas-gemini.md`](../../missoes/issue-1070/propostas-gemini.md)) somados ao crivo independente por outra IA (`t3` #1089 em [`crivo-e-finalistas.md`](../../missoes/issue-1070/crivo-e-finalistas.md)), deixando de ser obrigatória a exigência literal *"Claude e Gemini"*.

O registro formal está documentado em:
- [`docs/missoes/issue-1070/crivo-e-finalistas.md`](../../missoes/issue-1070/crivo-e-finalistas.md) (nota de procedência e §5);
- [`docs/missoes/issue-1070/vault-ideias-pendentes.md`](../../missoes/issue-1070/vault-ideias-pendentes.md) (cabeçalho, bloco de conversa e handoff ≤ 1 KB).

---

## 3. Auditoria de referências antigas e links (`REQ-A1`)

- **Menções ao caminho antigo do dado de Freiburg (`git grep -inE 'freiburg[-_]contas'`):** **0 ocorrências** em todo o repositório (as 4 menções históricas em `docs/evidencias/issue-1154/{README.md,escopo-links.log}` e `docs/evidencias/issue-1158/{README.md,escopo-links.log}` foram reescritas de forma neutra).
- **Links markdown relativos em `docs/missoes/issue-1070/`:** todos os links apontam para arquivos existentes no repositório (**0 links quebrados**), com as evidências finais de `crivo-e-finalistas.md` §5 e `vault-ideias-pendentes.md` apontando para `docs/evidencias/issue-1070/`.

---

## 4. Verificação integral (`REQ-4`)

### Recibo criptográfico (`npm run integridade -- --saida docs/evidencias/issue-1070`)
- Recibo: [`integridade.json`](integridade.json) · Log integral: [`integridade.txt`](integridade.txt)
- Estado: **`VERDE` (`ok: true`, `exit: 0`, `limpoAntes: true`, `limpoDepois: true`)**
- Etapas:
  - `npm run lexico`: `exit 0` (`3.3 s`, `Nós novos: dentro da régua`)
  - `npm run check`: `exit 0` (`606.4 s`, `345` arquivos de teste, `6073` testes passaram, `0` falhas, `Roteiro roteiro-de-a1-b1 validado: 3 arcos · 12 semanas · régua do léxico estrita nas semanas jogáveis · erros: 0`, `VALIDAÇÃO DE ENTREGA: PASS`)
  - `npm run build`: `exit 0` (`23.2 s`, `2` builds: cliente `dist/` + servidor `dist-server/`)
- Validação pós-commit de evidências: `npm run integridade -- --conferir docs/evidencias/issue-1070/integridade.json` → `exit 0` (recibo vale para `HEAD` e sobrevive a squash merge).

### Suíte dedicada da fatia (`src/core/prototipo-pedagogia.test.ts`)
- Comando: `npx vitest run src/core/prototipo-pedagogia.test.ts --reporter=verbose --no-color`
- Resultado: **`26/26` testes passaram** (`exit 0`, log completo em [`alvo-testes.log`](alvo-testes.log)), cobrindo A1/A2/B1, evidência honesta (escrita sem ajuda vs exposição com ajuda), transferência Hug → Yilmaz, erros plausíveis (`Käse`/`Boot`/`Apfel`) sem travamento, ponte PT, teto 1/idioma, persistência retrocompatível `saveV`/`migrate`, manifesto/interruptor reversível, guarda de local inválido, contrato UI/CSS, idempotência de lousa quitada, reescrita de caminhos renomeados nos dois campos do aceite (`ativos_esperados` e `requisitos[].evidencias_esperadas`), filtragem de caminhos inseguros/cópias e comparação isolada de escopo por campo/ID (`compararEscopoAceite`).

---

## 5. Medições e capturas automatizadas em `390×844` e `1280×800` (`REQ-5`)

Executadas em Chromium headless (Playwright, `--disable-dev-shm-usage`, sob `flock /cache/navegador.lock`, WebGL por software sem GPU) servindo o build `dist/` em `/jogo/` sobre o commit `cfb1cf79`. Dados completos em [`metricas-ui.json`](metricas-ui.json). Desde `cfb1cf79` até o commit atual `a8abac18`, `src/ui/conta-palavra.ts` (blob `ea739e273282fd2f31f5c1c3f6f09146e3e6251c`, sha256 `ba9bff83cc7a324f0c5b04ed47f90581b544e220052a28bf8150fc8b7cced050`) e `src/ui/painel.css` (blob `706f31ba32baef1376711d22dd2f426c6580397c`) permaneceram **idênticos byte a byte** (travados no teste 25), preservando integralmente as medições e capturas sem reabrir navegador.

### Tabela de medições (antes × depois)

| Estado / Viewport | `docScrollW / ClientW` | `cardScrollW / ClientW` | `cardScreens` | `inputScreens` | `enviarScreens` | `minControl` (px) | `touch44` | `clipped` | `overlaps` |
|---|---:|---:|---:|---:|---:|---:|:---:|---:|---:|
| `antes-390x844-inativa` (A1) | `390 / 390` | `0 / 0` | `0.00` | — | — | — | `true` | `0` | `0` |
| `depois-390x844-aberta` (A1) | `390 / 390` | `374 / 374` | `0.44` | `0` | `0` | `44×44` | `true` | `0` | `0` |
| `depois-390x844-erro-humor` (A1) | `390 / 390` | `374 / 374` | `0.77` | `0` | `0` | `44×44` | `true` | `0` | `0` |
| `depois-390x844-quitada-transferida` (A1) | `390 / 390` | `374 / 374` | `0.56` | — | — | `44×44` | `true` | `0` | `0` |
| `depois-390x844-aberta-A2` | `390 / 390` | `374 / 374` | `0.44` | `0` | `0` | `44×44` | `true` | `0` | `0` |
| `depois-390x844-aberta-B1` | `390 / 390` | `374 / 374` | `0.44` | `0` | `0` | `44×44` | `true` | `0` | `0` |
| `antes-1280x800-inativa` (A1) | `1280 / 1280` | `0 / 0` | `0.00` | — | — | — | `true` | `0` | `0` |
| `depois-1280x800-aberta` (A1) | `1280 / 1280` | `516 / 516` | `0.48` | `0` | `0` | `44×44` | `true` | `0` | `0` |
| `depois-1280x800-erro-humor` (A1) | `1280 / 1280` | `516 / 516` | `0.78` | `0` | `0` | `44×44` | `true` | `0` | `0` |
| `depois-1280x800-quitada-transferida` (A1) | `1280 / 1280` | `516 / 516` | `0.54` | — | — | `44×44` | `true` | `0` | `0` |
| `depois-1280x800-aberta-A2` | `1280 / 1280` | `516 / 516` | `0.45` | `0` | `0` | `44×44` | `true` | `0` | `0` |
| `depois-1280x800-aberta-B1` | `1280 / 1280` | `516 / 516` | `0.48` | `0` | `0` | `44×44` | `true` | `0` | `0` |

- **Erros de runtime:** `pageErrors: []`, `contaPalavraFailedUrls: []`. *(Nota: o 404 em `/jogo/api/conta` é esperado no servidor estático local de `dist/`, pois o endpoint de sincronização de conta roda no servidor de produção.)*
- **Anti-vazamento no DOM renderizado:** `Tüte` não aparece antes da ajuda em A1, A2 nem B1 nos dois viewports; placeholder neutro (`Escreva aqui em alemão`).
- **Ajustes de CSS/UI necessários:** nenhum (todas as metas de contenção horizontal/vertical, dobra e alvos táteis `>= 44×44 px` passaram na primeira medição).

### Capturas finais (JPG < 300 KB)
- [`conta-390-aberta.jpg`](conta-390-aberta.jpg) — `390×844`, `60.734 B` (~59 KB)
- [`conta-390-humor.jpg`](conta-390-humor.jpg) — `390×844`, `69.289 B` (~68 KB)
- [`conta-1280-aberta.jpg`](conta-1280-aberta.jpg) — `1280×800`, `140.439 B` (~137 KB)
- [`conta-1280-quitada.jpg`](conta-1280-quitada.jpg) — `1280×800`, `150.705 B` (~147 KB)

---

## 6. Checklist curto para julgamento humano do Caio

O julgamento estético, pedagógico e de produto cabe ao Caio no preview jogável (`?conta=freiburg-conta-tuete&nivel=A1`, `A2` e `B1`), usando o checklist em [`docs/missoes/issue-1070/crivo-e-finalistas.md`](../../missoes/issue-1070/crivo-e-finalistas.md) (§5):
- Conferir progressão i+1 em `A1`, `A2` e `B1` sem vazamento de `Tüte` antes da ajuda;
- Testar `Käse` (humor gentil sem punição), `Ver ajuda / glosa` (só exposição) e transferência para `Frau Yilmaz`;
- Conferir nota discreta na margem do Caderno e ergonomia no celular antes de aprovar qualquer expansão nas 6 cidades ou eixo em `src/core/metas.ts`.
