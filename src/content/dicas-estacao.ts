// Dicas de estação para a tela de transição (#595): frase útil no idioma do destino, por nível CEFR.
// Só dados. Frases curtas de uso real em estação (bilheteria, plataforma, atraso, conexão); a romanização
// segue a da cidade (Hepburn no japonês, pinyin com tons no mandarim, transliteração simples no árabe egípcio).
// Exposição apenas: salvar a palavra põe na revisão, nunca vira evidência (ver core/dicas-estacao.ts).
import type { DicaEstacao } from '../core/dicas-estacao.ts'

/** Estação de cada cidade, como aparece na placa (nome local + leitura em português). */
export const ESTACOES: Record<string, { local: string; pt: string }> = {
  freiburg: { local: 'Freiburg (Breisgau) Hauptbahnhof', pt: 'estação central de Freiburg' },
  strasbourg: { local: 'Gare de Strasbourg', pt: 'estação de Strasbourg' },
  kyoto: { local: '京都駅', pt: 'estação de Kyoto (Kyōto-eki)' },
  cairo: { local: 'محطة مصر', pt: 'estação Ramsés (Maḥaṭṭet Maṣr)' },
  xian: { local: '西安站', pt: "estação de Xi'an (Xī'ān zhàn)" },
}

export const DICAS_ESTACAO: readonly DicaEstacao[] = [
  // alemão
  { id: 'de-gleis', lang: 'de', nivel: 'A1', frase: 'Wo ist Gleis drei?', pt: 'Onde fica a plataforma três?',
    nota: 'Na Alemanha a plataforma é „Gleis“ (trilho); o número vem depois.', vocab: { termo: 'das Gleis', pt: 'a plataforma (o trilho)' } },
  { id: 'de-fahrkarte', lang: 'de', nivel: 'A1', frase: 'Eine Fahrkarte nach Straßburg, bitte.', pt: 'Uma passagem para Strasbourg, por favor.',
    nota: '„nach“ + cidade = para onde você vai.', vocab: { termo: 'die Fahrkarte', pt: 'a passagem' } },
  { id: 'de-verspaetung', lang: 'de', nivel: 'A2', frase: 'Hat der Zug Verspätung?', pt: 'O trem está atrasado?',
    nota: 'No painel aparece „+5“: cinco minutos de atraso.', vocab: { termo: 'die Verspätung', pt: 'o atraso' } },
  { id: 'de-anschluss', lang: 'de', nivel: 'B1', frase: 'Falls ich den Anschluss verpasse, gilt mein Ticket dann für den nächsten Zug?', pt: 'Se eu perder a conexão, minha passagem vale para o próximo trem?',
    nota: '„falls“ abre uma condição, como „wenn“, só que mais hipotética.', vocab: { termo: 'der Anschluss', pt: 'a conexão (baldeação)' } },
  // francês
  { id: 'fr-quai', lang: 'fr', nivel: 'A1', frase: 'Où est le quai numéro deux ?', pt: 'Onde fica a plataforma número dois?',
    nota: 'Plataforma é „quai“; a voz da estação diz „voie“ para o trilho.', vocab: { termo: 'le quai', pt: 'a plataforma' } },
  { id: 'fr-billet', lang: 'fr', nivel: 'A1', frase: "Un billet pour Fribourg, s'il vous plaît.", pt: 'Uma passagem para Freiburg, por favor.',
    nota: 'Em francês, Freiburg vira „Fribourg-en-Brisgau“.', vocab: { termo: 'le billet', pt: 'a passagem' } },
  { id: 'fr-retard', lang: 'fr', nivel: 'A2', frase: 'Le train a du retard ?', pt: 'O trem está atrasado?',
    nota: '„du retard“: atraso é algo que o trem „tem“.', vocab: { termo: 'le retard', pt: 'o atraso' } },
  { id: 'fr-correspondance', lang: 'fr', nivel: 'B1', frase: 'Si je rate ma correspondance, est-ce que mon billet reste valable ?', pt: 'Se eu perder a conexão, minha passagem continua valendo?',
    nota: '„rater“ é perder (o trem, a hora) no francês do dia a dia.', vocab: { termo: 'la correspondance', pt: 'a conexão (baldeação)' } },
  // japonês
  { id: 'ja-kippu', lang: 'ja', nivel: 'A1', frase: 'きっぷうりばはどこですか。', leitura: 'Kippu uriba wa doko desu ka.', pt: 'Onde fica a bilheteria?',
    nota: 'うりば (uriba) é „lugar de venda“; は (wa) marca o assunto.', vocab: { termo: 'きっぷ', pt: 'bilhete (kippu)' } },
  { id: 'ja-bansen', lang: 'ja', nivel: 'A1', frase: '何番線ですか。', leitura: 'Nanban-sen desu ka.', pt: 'Qual é a plataforma?',
    nota: '番線 (bansen) é a plataforma numerada: 3番線 = plataforma 3.', vocab: { termo: '番線', pt: 'plataforma nº (bansen)' } },
  { id: 'ja-tomaru', lang: 'ja', nivel: 'A2', frase: 'この電車は京都駅に止まりますか。', leitura: 'Kono densha wa Kyōto-eki ni tomarimasu ka.', pt: 'Este trem para na estação de Kyoto?',
    nota: '止まります (tomarimasu): o trem para; に marca onde.', vocab: { termo: '電車', pt: 'trem (densha)' } },
  { id: 'ja-noriokure', lang: 'ja', nivel: 'B1', frase: '乗り遅れたら、次の電車に乗れますか。', leitura: 'Noriokuretara, tsugi no densha ni noremasu ka.', pt: 'Se eu perder o trem, posso pegar o próximo?',
    nota: '〜たら (-tara) abre a condição: „se/quando acontecer“.', vocab: { termo: '乗り遅れる', pt: 'perder o trem (noriokureru)' } },
  // mandarim
  { id: 'zh-shoupiao', lang: 'zh', nivel: 'A1', frase: '售票处在哪儿？', leitura: 'Shòupiàochù zài nǎr?', pt: 'Onde fica a bilheteria?',
    nota: '在 (zài) + lugar: „estar em“; 哪儿 (nǎr) é „onde“ no norte.', vocab: { termo: '售票处', pt: 'bilheteria (shòupiàochù)' } },
  { id: 'zh-piao', lang: 'zh', nivel: 'A1', frase: '我要一张去北京的票。', leitura: 'Wǒ yào yì zhāng qù Běijīng de piào.', pt: 'Quero uma passagem para Pequim.',
    nota: '张 (zhāng) é o classificador de coisas planas, como bilhetes.', vocab: { termo: '票', pt: 'passagem (piào)' } },
  { id: 'zh-wandian', lang: 'zh', nivel: 'A2', frase: '火车晚点了吗？', leitura: 'Huǒchē wǎndiǎn le ma?', pt: 'O trem atrasou?',
    nota: '吗 (ma) no fim transforma a frase em pergunta de sim/não.', vocab: { termo: '晚点', pt: 'atrasar (wǎndiǎn)' } },
  { id: 'zh-gaiqian', lang: 'zh', nivel: 'B1', frase: '如果错过了这趟车，可以改签吗？', leitura: 'Rúguǒ cuòguòle zhè tàng chē, kěyǐ gǎiqiān ma?', pt: 'Se eu perder este trem, posso remarcar a passagem?',
    nota: '改签 (gǎiqiān) é a palavra do guichê para trocar o horário do bilhete.', vocab: { termo: '改签', pt: 'remarcar a passagem (gǎiqiān)' } },
  // árabe egípcio
  { id: 'arz-shibbak', lang: 'arz', nivel: 'A1', frase: 'فين شباك التذاكر؟', leitura: 'fēn shibbāk it-tazākir?', pt: 'Onde fica a bilheteria?',
    nota: 'فين (fēn) é „onde“ no Cairo; no árabe padrão seria أين (ayna).', vocab: { termo: 'شباك التذاكر', pt: 'bilheteria (shibbāk it-tazākir)' } },
  { id: 'arz-tazkara', lang: 'arz', nivel: 'A1', frase: 'عايز تذكرة لإسكندرية، لو سمحت.', leitura: 'ʿāyiz tazkara l-iskindiriyya, law samaḥt.', pt: 'Quero uma passagem para Alexandria, por favor.',
    nota: 'Mulher diz عايزة (ʿayza). لو سمحت (law samaḥt) = por favor.', vocab: { termo: 'تذكرة', pt: 'passagem (tazkara)' } },
  { id: 'arz-atr', lang: 'arz', nivel: 'A2', frase: 'القطر اتأخر؟', leitura: 'il-ʾaṭr itʾakhkhar?', pt: 'O trem atrasou?',
    nota: 'No Cairo o ق vira pausa: قطر soa „ʾaṭr“.', vocab: { termo: 'القطر', pt: 'o trem (il-ʾaṭr)' } },
  { id: 'arz-fatni', lang: 'arz', nivel: 'B1', frase: 'لو القطر فاتني، أعمل إيه؟', leitura: 'law il-ʾaṭr fātni, aʿmil ēh?', pt: 'Se eu perder o trem, o que eu faço?',
    nota: 'Literalmente „se o trem me passar“: فاتني (fātni).', vocab: { termo: 'فات', pt: 'passar, escapar (fāt)' } },
]
