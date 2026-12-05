# Patch do Vault (`~/Idiomas/Idiomas`)

> **Aviso de sincronização:** o vault `~/Idiomas/Idiomas` (Mac do Caio) **não está acessível** neste servidor. Nada foi escrito nele. Aplique manualmente os trechos abaixo no Mac e rode `npm run peso` (no repo) após sincronizar.
>
> **Regra de verdade:** memória de agentes não é fonte de verdade; o estado travado mora no vault e em [`docs/pedagogia.md`](pedagogia.md).

---

## 1. Aplicar em `~/Idiomas/Idiomas/00-decisoes.md`
*(Orçamento em `scripts/peso.mjs`: ≤ 2,6 KB. Adicionar como nova linha travada.)*

```markdown
- **Núcleo pedagógico (missão #1):** escolha de missão por interesse ou habilidade; progressão RPG ≠ proficiência; recompensa pedagógica só por evidência; não bloquear por CEFR; fonte única em `docs/pedagogia.md` (sem SRS paralelo).
```

---

## 2. Aplicar em `~/Idiomas/Idiomas/01-pendentes.md`
*(Orçamento em `scripts/peso.mjs`: ≤ 3,0 KB. Decisões sentidas pelo jogador que ficaram como proposta na missão #1.)*

```markdown
- **P-26 (Pedagogia — pesos de assistência):** proposta inicial separa recuperação genuína (1,0: sem tradução/ajuda na 1ª tentativa ou produção livre) de reconhecimento assistido (0,5: múltipla escolha com glosa/dica ou "mais devagar"; 0,25: tradução aberta/tentativa repetida). Aprovar ou ajustar os pesos.
- **P-27 (Pedagogia — intervalos de revisão espaçada):** proposta inicial usa fila única por idioma em `src/core/vocab.ts` (intervalo progressivo / parâmetros FSRS padrão, teto sugerido de revisões por sessão). Confirmar curva de intervalos e teto diário (ou reaproveitar parâmetros do repo antigo `idiomas` após auditoria).
- **P-28 (Pedagogia — rótulos da ficha e previsão):** proposta separa visualmente "Personagem (RPG: nível, XP, profissão)" de "Idioma (<código>: escuta, leitura, fala, escrita, gramática, vocabulário)" e mostra chips de previsão antes da missão. Validar nomes, ordem e tom em português.
```

---

## 3. Criar `~/Idiomas/Idiomas/specs/pedagogia.md`
*(Orçamento em `scripts/peso.mjs`: **≤ 1,6 KB / 1.638 B**. O bloco abaixo tem ~1,4 KB. Nota: `scripts/peso.mjs` confere se todo teste `` `arquivo.test.ts › nome` `` existe em `src/core/`; aplicar após o merge de t1/t2 na `mission/1` ou conferir os nomes finais em `src/core/pedagogia.test.ts`.)*

```markdown
# Spec — Núcleo pedagógico

## Objetivo
Permitir escolher missões por interesse narrativo ou por habilidade linguística em atraso, separando nível/XP de RPG da proficiência demonstrada por idioma, com serviço único de vocabulário e sem bloquear aventuras por CEFR.

## Entradas e contrato
- Contrato versionado em `src/core/pedagogia.ts` (modalidade, habilidade, nível/idioma, mecanismo, contexto narrativo, evidência observável, assistência) e catálogo em `src/content/desafios.ts`.
- Vocabulário único em `src/core/vocab.ts` (evolução de `src/core/lexicon.ts`), com deduplicação, áudio local já disponível e fila espaçada por idioma.
- Referência normativa: `docs/pedagogia.md`.

## Regras
1. Toda quest declara previsão de oportunidades antes de começar e exibe evidências reais ao terminar.
2. Recompensa pedagógica depende de evidência observável; reconhecimento assistido e recuperação genuína têm pesos distintos (P-26).
3. A1/A2/B1 adaptam suporte e complexidade sem triplicar a cena e sem bloquear conteúdo por CEFR.
4. Perfil linguístico por idioma (`escuta`, `leitura`, `fala`, `escrita`, `gramática`, `vocabulário`) é separado de nível/XP RPG (P-28).
5. Proibido criar SRS paralelo divergente ou chamar API paga de áudio.

## Aceite
- `pedagogia.test.ts › percurso: dois desafios, previsão antes, evidência depois, vocabulário salvo`
- `game.test.ts › registra separado o que ouviu, entendeu e disse`
- `rpg.test.ts › a aventura em A2 dá XP, paga a Brezel, guarda o Schiffle e a amizade da Lena`
```

---

## 4. Linha opcional no roteador `~/Idiomas/Idiomas/inicio.md`
*(Orçamento em `scripts/peso.mjs`: ≤ 2,0 KB.)*

```markdown
- Núcleo pedagógico, contrato de desafios e vocabulário único → `specs/pedagogia.md` · `docs/pedagogia.md`
```
