# Currículo versionado por idioma

O que o jogo se compromete a ensinar em cada cidade, com fonte, edição e seção. Dados em `src/content/curriculo/<idioma>.ts`, tipos e regras em `src/core/curriculo.ts`, matriz gerada em [`matriz.md`](matriz.md) e um arquivo por idioma, `matriz-<idioma>.md` (`npm run curriculo`). O `npm run check` falha se a matriz estiver desatualizada ou se um item perder fonte ou seção.

| Idioma | Cidade | Sequência principal | Exame / referência | Matriz e notas |
|---|---|---|---|---|
| `de` | Freiburg | Netzwerk neu A1 (1. Auflage 2019, ISBN 978-3-12-607156-7) + A2 (1. Auflage 2020, ISBN 978-3-12-607164-2), Ernst Klett Sprachen | Goethe-Zertifikat A1: Start Deutsch 1 e A2 (Wortlisten e Durchführungsbestimmungen, Stand 01/09/2025) | [matriz-de.md](matriz-de.md) · [leitura-de.md](leitura-de.md) |
| `ja` | Kyoto | Irodori Starter (A1, 第1版 2020) + Elementary 1 (A2, 第1版 2020), Japan Foundation | JLPT N5 (認定の目安; seções e tempos JEES dez/2026) | [matriz-ja.md](matriz-ja.md) · [leitura-ja.md](leitura-ja.md) |
| `zh` | Xi'an (planejada) | 体验汉语·生活篇 (Higher Education Press, ISBN 978-7-04-049526-3) | GF0025-2021 nível 1 + HSK 3.0 (syllabus nov/2025, HSK1 = 300 palavras) | [matriz-zh.md](matriz-zh.md) · [leitura-zh.md](leitura-zh.md) |
| `arz` | Cairo (planejada) | Kallimni 'Arabi Bishweesh (AUC Press, 2011) | ACTFL Proficiency Guidelines 2024, Speaking | [matriz-arz.md](matriz-arz.md) · [leitura-arz.md](leitura-arz.md) |
| `ar` | Cairo (percurso) | Alif Baa 3ª ed. (2010) → Al-Kitaab Parte 1, 3ª ed. (2021), Georgetown | ACTFL 2024 | [matriz-ar.md](matriz-ar.md) · [leitura-ar.md](leitura-ar.md) |
| `fr` | Strasbourg | Le français pour tous (CLE International, 2024, ISBN 9782090395044; índice público de recursos das 10 unidades) | DELF A1 (FEI, manual do candidato jul/2026) + Niveau A1 pour le français (Didier, 2007) | [matriz-fr.md](matriz-fr.md) · [leitura-fr.md](leitura-fr.md) |

## Regras
- **Id estável** `<idioma>.<tipo>.<slug>` (tipos `can`, `gram`, `voc`, `esc`, `pron`, `hab`, `lex`). Nunca renomear nem reaproveitar; item retirado fica `obsoleto: true`. A conversa livre grava evidência por esse id.
- **Fonte em todo item**: `fonte` + `secao` como a obra nomeia ("Lesson 5 · Can-do 2", "Módulo 3 · tópico 1", "Unidade 4"). Quando o desdobramento é nosso (objetivo tirado do título da lição), a seção diz isso.
- **Exame**: `interpretacao: true` sempre que o exame não lista o item. JLPT não publica listas desde 2010, então toda ligação item ↔ seção do N5 é nossa. HSK 3.0 tem listas oficiais de palavras; a ligação lição ↔ nível é nossa. ACTFL descreve desempenho, não conteúdo; o subnível por tópico é nosso.
- **Conteúdo original**: títulos em português e exemplos são nossos. Das fontes vêm só a sequência, nomes de padrões gramaticais e listas de escrita.
- **Versão** sobe a cada mudança de dados; a atual fica no topo de `matriz-<idioma>.md` (não repita a versão neste README: era a linha que toda cidade editava).

## Leitura rápida da matriz
Uma nota por idioma em `leitura-<idioma>.md` (cada cidade só edita a sua; zonas, 07/12/2026).
- **Sem forma**: itens que o texto não mede (escrever crachá, preencher ficha, ler placa real, escuta sem legenda). Vão para o painel de preparação, não para o chat.
