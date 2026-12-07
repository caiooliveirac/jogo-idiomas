# Currículo versionado por idioma

O que o jogo se compromete a ensinar em cada cidade, com fonte, edição e seção. Dados em `src/content/curriculo/<idioma>.ts`, tipos e regras em `src/core/curriculo.ts`, matriz gerada em [`matriz.md`](matriz.md) (`npm run curriculo`). O `npm run check` falha se a matriz estiver desatualizada ou se um item perder fonte ou seção.

| Idioma | Cidade | Sequência principal | Exame / referência | Versão |
|---|---|---|---|---|
| `de` | Freiburg | Netzwerk neu A1 (1. Auflage 2019, ISBN 978-3-12-607156-7) + A2 (1. Auflage 2020, ISBN 978-3-12-607164-2), Ernst Klett Sprachen | Goethe-Zertifikat A1: Start Deutsch 1 e A2 (Wortlisten e Durchführungsbestimmungen, Stand 01/09/2025) | de-2026.12.4 |
| `ja` | Kyoto | Irodori Starter (A1, 第1版 2020) + Elementary 1 (A2, 第1版 2020), Japan Foundation | JLPT N5 (認定の目安; seções e tempos JEES dez/2026) | ja-2026.12.4 |
| `zh` | Xi'an (planejada) | 体验汉语·生活篇 (Higher Education Press, ISBN 978-7-04-049526-3) | GF0025-2021 nível 1 + HSK 3.0 (syllabus nov/2025, HSK1 = 300 palavras) | zh-2026.12.4 |
| `arz` | Cairo (planejada) | Kallimni 'Arabi Bishweesh (AUC Press, 2011) | ACTFL Proficiency Guidelines 2024, Speaking | arz-2026.12.2 |
| `ar` | Cairo (percurso) | Alif Baa 3ª ed. (2010) → Al-Kitaab Parte 1, 3ª ed. (2021), Georgetown | ACTFL 2024 | ar-2026.12.1 |
| `fr` | Strasbourg | Le français pour tous (CLE International, 2024, ISBN 9782090395044; índice público de recursos das 10 unidades) | DELF A1 (FEI, manual do candidato jul/2026) + Niveau A1 pour le français (Didier, 2007) | fr-2026.12.2 |

## Regras
- **Id estável** `<idioma>.<tipo>.<slug>` (tipos `can`, `gram`, `voc`, `esc`, `pron`, `hab`, `lex`). Nunca renomear nem reaproveitar; item retirado fica `obsoleto: true`. A conversa livre grava evidência por esse id.
- **Fonte em todo item**: `fonte` + `secao` como a obra nomeia ("Lesson 5 · Can-do 2", "Módulo 3 · tópico 1", "Unidade 4"). Quando o desdobramento é nosso (objetivo tirado do título da lição), a seção diz isso.
- **Exame**: `interpretacao: true` sempre que o exame não lista o item. JLPT não publica listas desde 2010, então toda ligação item ↔ seção do N5 é nossa. HSK 3.0 tem listas oficiais de palavras; a ligação lição ↔ nível é nossa. ACTFL descreve desempenho, não conteúdo; o subnível por tópico é nosso.
- **Conteúdo original**: títulos em português e exemplos são nossos. Das fontes vêm só a sequência, nomes de padrões gramaticais e listas de escrita.
- **Versão** sobe (hoje `ja-2026.12.4`) a cada mudança de dados.

## Leitura rápida da matriz (07/12/2026)
- **Freiburg** declara norte curricular em todas as 81 cenas e 16 moradores (`NORTE_COBRADO`), ligando 104 itens distintos às 24 lições do Netzwerk neu A1–A2 e ao bloco local (`jogo-freiburg`). Por texto, cobre 72 dos 77 itens do A1 (68 ouve e diz, 4 só ouve, 5 sem forma), 44 dos 49 do A2 (36 ouve e diz, 8 só ouve, 5 em falta) e os 25 de `jogo-freiburg` (4 locais + 21 `de.lex.*` da conversa livre: 9 de Hug, Sommer e Nico + 12 de Yilmaz, Seidel e Lenz, #420); as 7 referências oficiais do Goethe-Institut (`de.hab.*` e `de.voc.wortliste-*`) ficam fora do chat.
- **Kyoto** tem conversa livre com 6 moradores (Haruto, Tanaka-san, Mei + Fumiko, Kazuo-san e Kōsei, #476) e percurso de 16 unidades A1/A2 (as 10 originais intactas + 6 novas, uma A1 e uma A2 por morador novo). O bloco local `jogo-kyoto` soma 34 itens `ja.lex.*`: 13 anteriores + 10 das lições 13/14 + 11 dos objetos das 3 fichas novas (4 da Fumiko, 4 do Kazuo-san, 3 do Kōsei — 朝ご飯 é compartilhada), com o kanji comum ganhando a forma kana (朝ご飯/あさごはん, 部屋/へや, 掲示板/けいじばん, 予定/よてい, そうじ/掃除) e, na revisão #492, o kana ganhando o kanji que as lições usam (さかな/魚, ごはん/ご飯, 朝ご飯/朝ごはん, つくえ/机, まちや/町家; kanji de 1 caractere casa só na escrita nativa). A cobertura por texto do Irodori A1/A2 e o que falta estão na matriz; as 4 habilidades de prova/viagem (`ja.hab.*`) ficam fora do chat.
- **Strasbourg** tem conversa livre com 3 moradores (Madame Roux, Lucie e Bastien, #555) e percurso de 10 unidades A1/A2 (7 A1 + 3 A2, distribuídas entre os três). O bloco local `jogo-strasbourg` soma 19 itens: 7 dos percursos locais 1–3 (dedicatória, bis, banca) + 12 `fr.lex.*` dos objetos à vista das fichas (4 da Roux — croissant, pain, café, four; 4 da Lucie — tarte flambée, jus de pomme, dîner, table; 4 do Bastien — horloge, tram, cathédrale, apôtres), todos numa lição só (`fr.licao.jogo-strasbourg-00`), sem tocar as 10 unidades editoriais de Le français pour tous. Para `café` e `croissant` as formas levam marcador francês (un/le/des), para o português "quero um café" não gerar evidência falsa. As 4 provas DELF e as habilidades de viagem (`fr.hab.*`) ficam fora do chat.
- **Xi'an e Cairo** não existem ainda: todo item está em "falta". O currículo já diz por onde começar (pronúncia e tons; Bishweesh módulos 1–2 e Alif Baa unidades 1–4).
- **Sem forma**: itens que o texto não mede (escrever crachá, preencher ficha, ler placa real, escuta sem legenda). Vão para o painel de preparação, não para o chat.
