# Diagnóstico — O turista do primeiro botão (issue #49 / #50)

Simulação determinística, 100% local e sem rede/IA construída sobre o núcleo real de `jogo-idiomas` (`src/core/game.ts`, `src/core/pedagogia.ts`, `src/core/turista.ts`).

**Referências:** `docs/direcao.md` (regras **2**, **3** e **11**), `docs/pedagogia.md` (seções **1–2**: exposição/assistência ≠ proficiência demonstrada; seção **3**: suporte e vocabulário), issue **#21** e **PR #46** (`origin/mission/21`, commit `cfc8893`).

---

## Comando único para reproduzir

```bash
npm run turista
```

Para executar outra encomenda externa em dados JSON (sem alterar o motor — regra 2):

```bash
npm run turista -- --dados src/content/data/turista-prova.json
npm run turista -- --json
```

Saída completa salva em [`saida-turista.txt`](saida-turista.txt). Exit code `0` quando não há `regressao` automática (mesmo com `observacao-editorial`) e `1` se qualquer grupo contrastante declarado falhar.

---

## Amostra da saída (1 linha por encontro)

```text
cidade | nivel | npc | estrategia | resultado | evidencia | erros | classificacao
freiburg | B1 | lena | primeiro-botao | iniciou-objetivo | exposicao-assistida (0 dem, 3 assist) | 0 | ok
freiburg | B1 | lena | segue-pista | cumpriu-objetivo | demonstrada (leitura:1) | 0 | ok
freiburg | B1 | hug | primeiro-botao | cumpriu-objetivo | exposicao-assistida (0 dem, 3 assist) | 0 | observacao-editorial
freiburg | B1 | hug | segue-pista | cumpriu-objetivo | demonstrada (escrita:2) | 0 | ok
strasbourg | B1 | roux | primeiro-botao | cumpriu-objetivo | exposicao-assistida (0 dem, 2 assist) | 0 | observacao-editorial
prova-dados | B1 | kiosk_maca | primeiro-botao | cumpriu-objetivo | exposicao-assistida (0 dem, 1 assist) | 0 | ok
prova-dados | B1 | kiosk_maca | segue-pista | cumpriu-objetivo | demonstrada (escrita:1) | 0 | ok
prova-dados | B1 | kiosk_laranja | primeiro-botao | errou-sem-concluir | exposicao-assistida (0 dem, 1 exp) | 1 | ok
prova-dados | B1 | kiosk_laranja | segue-pista | cumpriu-objetivo | demonstrada (escrita:1) | 0 | ok
prova-dados | B1 | vizinho_cortesia | primeiro-botao | terminou-conversa | nenhuma (0 dem) | 0 | ok
```

- O visitante `segue-pista` decide exclusivamente sobre `VisaoJogador` (falas visíveis, textos/índices de `visibleChoices(g)`, posição, placas do mapa e barcos visíveis sem identidade interna, `decoy`/`owner`), sem jamais acessar `ok`, `effect`, `next`, `set` ou `producoes`.
- O resultado no mundo é validado também contra o save real (`saveV` + `migrate` + `sanitizeCityProgress`): em Freiburg · Lena com `primeiro-botao`, as flags `ajudando`/`falou_lena` são transitórias e **não** persistem como objetivo concluído (`iniciou-objetivo`, `persistiuNoSave: false`); já `devolvido`, `padaria` e `roux` persistem (`cumpriu-objetivo`, `persistiuNoSave: true`).

---

## Comparativo pontual: `main` (`686cae1`) vs PR #46 (`origin/mission/21`, `cfc8893`)

A amostra do PR #46 foi conferida em worktree temporário isolado, removido logo após a medição. A revisão #57 reproduziu a mesma estratégia de primeira visita (save novo, caminhada real via `setNpcFocus` + `step`, de acordo com a API de foco do PR, e cliques em `visibleChoices(g)[0]`). A conferência usa os storylets e a ponte de save daquele commit, sem portar sua expansão para a main. A main atual (`3646251`) também foi medida em worktree com os arquivos da ferramenta sobrepostos: a saída foi idêntica à amostra acima e ao diagnóstico original. Veja [revisão](revisao.md) e [comparativo reproduzível do PR #46](../issue-57/comparativo-pr46.mjs.txt).

| Base | Cidade | Encontros (por nível) | 1º botão cumpriu com 0 erros | 1º botão só iniciou objetivo | Evidência demonstrada (1º botão) |
|---|---|---:|---:|---:|---:|
| `main` (`686cae1`) | Freiburg | 2 (`lena`, `hug`) | 1/2 (`hug`) nos 3 níveis | 1/2 (`lena`) nos 3 níveis | 0 em todos |
| `main` (`686cae1`) | Strasbourg | 1 (`roux`) | 1/1 (`roux`) nos 3 níveis | 0/1 | 0 em todos |
| **PR #46** (`cfc8893`) | Freiburg | 8 (`lena`, `hug`, `jonas`, `hanna`, `opa`, `klara`, `lukas`, `weber`) | **7/8** nos 3 níveis (`hug`, `jonas`, `hanna`, `opa`, `klara`, `lukas`, `weber`) | 1/8 (`lena`) nos 3 níveis | 0 em todos |
| **PR #46** (`cfc8893`) | Strasbourg | 4 (`roux`, `henri`, `camille`, `theo`) | **4/4** nos 3 níveis (`roux`, `henri`, `camille`, `theo`) | 0/4 | 0 em todos |

**Leitura do comparativo:**
- Tanto na `main` quanto no PR #46, a regra pedagógica **3** (`src/core/pedagogia.ts`) já protege o perfil de proficiência: o turista do primeiro botão nunca ganha `demonstrado > 0` (fica em `exposicao-assistida` porque `escolha-guiada` zera demonstração).
- Porém, no mundo narrativo (flags, storylets concluídos, itens e XP de RPG), **7 de 8** encontros em Freiburg e **4 de 4** em Strasbourg no PR #46 (33/36 execuções) se concluem com `0` erros clicando cegamente no índice `0` — repetindo o padrão já visível em `hug` e `roux` na `main`. Apenas `lena` exige sair do diálogo e agir fisicamente na praça.

---

## Caso vulnerável a palpite (exemplo concreto)

### Na `main`: Frau Hug (B1) e Madame Roux (B1)
- Em `hug_oi` (B1), Frau Hug avisa explicitamente a pista de estoque: *"Die Brezeln sind leider schon aus, aber ich hätte noch Laugenstangen..."*.
- Em `roux_oi` (B1), Madame Roux avisa: *"Les croissants sortent du four, mais il ne reste plus de pains au chocolat."*.
- Nos dois casos, a opção válida (`Dann nehme ich eine Laugenstange.` / `Alors je prends un croissant.`) já ocupa o **índice 0** de `visibleChoices(g)`. O turista do primeiro botão cumpre `padaria` e `roux` com `0` erros sem ler uma única palavra da pista — enquanto o visitante `segue-pista`, lendo a fala e respondendo com produção própria via `sayFree`, demonstra `escrita:2` em A2/B1 na Frau Hug.

### No PR #46: Klara (`klara-kaufhaus`, B1)
- Em `klara_oi` (B1), a fala está marcada com `pista: true` citando a placa histórica (*"Erbaut ab 1520 als städtisches Zoll- und Handelshaus am Münsterplatz"*).
- Ainda assim, a opção correta ocupa o **índice 0** tanto em `klara_oi` quanto em `klara_placa`. Dois cliques cegos no primeiro botão concluem o storylet `klara-kaufhaus` com `0` erros, concedem `20 XP`, o item `mapa-praca`, amizade com Klara e 2 pistas (`klara-weber`, `kornhaus-lukas`) — com `0` evidência demonstrada.

> Na ferramenta, cenas existentes que não declaram contrato contrastante são reportadas como **`observacao-editorial`** (não quebram o gate). Quando uma cena futura declarar `dependeDePista: true` junto a um par contrastante (`>= 2` variantes espelhadas no mesmo `grupoContrastante`), o mesmo defeito passa a disparar **`regressao`** automática (como comprovado no teste positivo de mutação em `src/core/turista.test.ts`).

---

## Caso legitimamente livre (sem falso positivo)

### Prova por dados: despedida de cortesia (`vizinho_cortesia`, `dependeDePista: false`)
- Em `src/content/data/turista-prova.json`, o morador deseja *"Schönen Tag noch in Freiburg!"* e oferece duas despedidas educadas (`Danke, ebenfalls! Tschüss!` e `Auf Wiedersehen!`), ambas com `effect: 'fechar'` e sem objetivo de pista.
- O turista do primeiro botão encerra a conversa no primeiro clique: `resultado = terminou-conversa`, `erros = 0`, `evidencia = nenhuma (0 dem)` e `classificacao = ok`.
- O mesmo vale para conversas livres e cumprimentos onde não há promessa de decisão baseada em pista: a ferramenta **não** gera falso positivo nem exige erro artificial em despedidas.

---

## O que a simulação mede — e o que pertence ao playtest

**O que esta simulação mede (determinístico, local, sem rede/IA):**
1. **Vulnerabilidade a clique cego no 1º botão:** se um encontro termina conversa (`terminou-conversa`), inicia objetivo pendente (`iniciou-objetivo`), cumpre objetivo persistível no save (`cumpriu-objetivo`) ou barra o palpite (`errou-sem-concluir`).
2. **Alinhamento com a regra pedagógica 3:** distingue `nenhuma`, `exposicao-assistida` (`demonstrado = 0`) e `demonstrada` (`demonstrado > 0`), garantindo que conclusão por clique guiado nunca infle proficiência.
3. **Proteção contra regressões por dados (regras 2 e 11):** garante que cenas declaradas como dependentes de pista com exemplos contrastantes (`>= 2` variantes espelhadas) continuem resolvíveis por quem lê a pista (`segue-pista`, 0 erros) e barrem quem ignora a pista (`primeiro-botao`, erro em ao menos uma variante).

**O que esta simulação NÃO mede (pertence ao playtest humano):**
- Se um encontro é divertido, acolhedor, bem escrito ou tem bom ritmo na praça.
- Se a carga cognitiva, o humor das falas ou a naturalidade da conversa agradam jogadores reais de A1, A2 ou B1.
- O diagnóstico orienta a revisão editorial e protege contratos de pista, mas **o julgamento sobre diversão pertence sempre ao playtest humano**.
