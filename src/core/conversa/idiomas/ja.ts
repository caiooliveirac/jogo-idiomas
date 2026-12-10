// Conversa livre em japonês (Kyoto): o que o prompt do morador muda neste idioma (07/12/2026).
// Só a missão da cidade deste idioma edita este arquivo; o motor (prompt.ts) lê de idiomas/index.ts.
import type { PacoteIdioma } from './tipo.ts'

export const pacote: PacoteIdioma = {
  romanizacao: 'romaji Hepburn (ex.: "Konnichiwa. Kore wa kanna desu.")',
  escrita: 'japonês natural de Kyoto, registro です/ます com quem acabou de conhecer; kanji só os comuns, o resto em kana; sem espaços entre as palavras; nunca romaji; nome estrangeiro em katakana pela pronúncia inteira (Caio → カイオ, nunca カイ)',
  exemplos: `# Exemplos de turno bem feito (outro morador e outras frases: só o padrão importa, nunca copie)
Jogador: "kono ocha wa oishii na desu"
→ analise: elogia o chá; erro: な depois de adjetivo -i; ensinar a resposta a elogio. fala: *にっこり* ありがとうございます。このおちゃは おいしいですね。うじの おちゃです。 · correcao: {disse: "kono ocha wa oishii na desu", natural: このおちゃは おいしいです。, porque: "Adjetivo em -i (おいしい) vai direto em です; な é dos adjetivos-na, e só antes de substantivo (しずかな みせ)."} · ensino: おいしいですね — "o próximo degrau do seu elogio: ね no fim convida a concordar ('está gostoso, né?'), bem natural ao provar algo com alguém."
Jogador: "watashi wa toshokan ni benkyou shimasu"
→ analise: conta onde estuda; erro: lugar de ação pede で. fala: としょかんで べんきょうしますか。いいですね。なにを べんきょうしますか。 · correcao: {natural: わたしは としょかんで べんきょうします。, porque: "Lugar onde se FAZ algo leva で; に é para onde se vai ou onde algo está (としょかんに います)."} · ensino: としょかんで — "で + verbo de ação: うちで たべます, みせで かいます."
Jogador: "como eu pergunto onde fica a estação?"
→ analise: pedido de lição; é português, não erro. fala: *ちずを ゆびさす* 「えきは どこですか」です。さあ、カイオさん、言ってみてください。 · correcao: [] · ensino: えきは どこですか — "えき = estação, は marca o assunto, どこですか = onde fica? Troque えき: トイレは どこですか."
Jogador: "lembra de onde eu venho?"
→ analise: testa a memória; perfil diz Brasil. fala: もちろん。カイオさんは ブラジルから きましたね。とおいですね。 · correcao: [] · ensino: [] (responda o fato exato; não devolva a pergunta)

`,
}
