// Conversa local: quando a API não responde (sem rede, teto de gasto, erro), o morador continua conversando
// com falas da ficha e regras simples. Mais pobre, mas utilizável, e registra evidência do mesmo jeito.
import type { ItemCurriculo } from '../curriculo.ts'
import { contemPalavras, ehFormaAr, ehLatino, grafiaAr, normalizar, palavrasAr, normalizarLatino, parecePortuguesBr, pinyinCompativel } from './escrita.ts'
import type { Adaptacao, Fala, Ficha, MemoriaNpc, Oportunidade, RespostaNpc } from './tipos.ts'

const tem = (t: string, ...xs: string[]) => xs.some(x => t.includes(x))
const sorteio = <T>(xs: T[], semente: number) => xs[Math.abs(semente) % xs.length]

/**
 * Falas curtas e honestas de quem está ocupado/sem tempo agora, para os 6 idiomas do jogo.
 * Usadas pelo fallback local quando o modo offline não entende uma pergunta livre (e pelo piso derivado),
 * alternadas por turno para nunca fingir conversa nem repetir a mesma frase em seguida.
 */
export const FALAS_OCUPADO: Record<string, readonly Fala[]> = {
  en: [
    { orig: 'Sorry, I can’t answer that properly right now. Ask me again in a moment!', rom: '', pt: 'Desculpe, não consigo responder a isso direito agora. Pergunte de novo daqui a pouco!' },
    { orig: 'Sorry, I’m a bit busy to explain that right now. Let’s talk properly in a minute!', rom: '', pt: 'Desculpe, estou ocupado demais para explicar isso agora. Conversamos direito daqui a pouco!' },
    { orig: 'Apologies, I can’t give you a proper answer just now. Catch me again in a minute!', rom: '', pt: 'Desculpe, não consigo te dar uma boa resposta agora. Fale comigo de novo daqui a pouco!' },
  ],
  de: [
    { orig: 'Entschuldigung, das kann ich gerade nicht richtig beantworten. Frag mich gleich noch einmal!', rom: '', pt: 'Desculpe, não consigo responder a isso direito agora. Me pergunte de novo daqui a pouco!' },
    { orig: 'Tut mir leid, im Moment habe ich leider keine Zeit dafür. Sprechen wir gleich in Ruhe weiter!', rom: '', pt: 'Sinto muito, no momento não tenho tempo para explicar isso. Conversamos com calma daqui a pouco!' },
    { orig: 'Gerade ist hier viel los — ich kann das jetzt nicht gut erklären. Komm gleich wieder vorbei!', rom: '', pt: 'Está bem corrido aqui agora — não consigo explicar isso bem no momento. Volta daqui a pouco!' },
  ],
  fr: [
    { orig: 'Désolé, je ne peux pas bien répondre à ça maintenant. Redemandez-moi tout à l’heure !', rom: '', pt: 'Desculpe, não consigo responder bem a isso agora. Pergunte de novo daqui a pouco!' },
    { orig: 'Pardon, je n’ai pas assez de temps pour expliquer ça maintenant. On en reparle vite !', rom: '', pt: 'Perdão, não tenho tempo suficiente para explicar isso agora. A gente conversa logo!' },
    { orig: 'Je suis un peu pris pour répondre en détail là — revenez me voir dans un instant !', rom: '', pt: 'Estou um pouco ocupado para responder em detalhes agora — fale comigo de novo num instante!' },
  ],
  ja: [
    { orig: 'すみません、今はうまく答えられません。またすぐ聞いてくださいね。', rom: 'Sumimasen, ima wa umaku kotaeraremasen. Mata sugu kiite kudasai ne.', pt: 'Desculpe, agora não consigo responder bem a isso. Pergunte de novo daqui a pouco.' },
    { orig: 'ごめんなさい、今ちょっと手が離せません。あとでゆっくり話しましょう。', rom: 'Gomen nasai, ima chotto te ga hanasemasen. Ato de yukkuri hanashimashō.', pt: 'Desculpe, agora estou sem tempo para explicar. Vamos conversar com calma depois.' },
    { orig: '今は詳しく話せません。少ししたらまた声をかけてくださいね。', rom: 'Ima wa kuwashiku hanasemasen. Sukoshi shitara mata koe o kakete kudasai ne.', pt: 'Agora não consigo falar com detalhes. Fale comigo de novo daqui a pouco.' },
  ],
  zh: [
    { orig: '不好意思，我现在没法好好回答这个问题，过一会儿再问我吧。', rom: 'Bù hǎoyìsi, wǒ xiànzài méifǎ hǎohāo huídá zhège wèntí, guò yíhuìr zài wèn wǒ ba.', pt: 'Desculpe, agora não consigo responder bem a essa pergunta, me pergunte de novo daqui a pouco.' },
    { orig: '抱歉，我现在有点儿忙，没空细说，等会儿咱们慢慢聊。', rom: 'Bàoqiàn, wǒ xiànzài yǒudiǎnr máng, méikòng xìshuō, děnghuìr zánmen mànmàn liáo.', pt: 'Desculpe, estou um pouco ocupado agora e sem tempo para explicar, depois conversamos com calma.' },
    { orig: '真对不起，这会儿说不清楚，过一会儿再来找我吧。', rom: 'Zhēn duìbuqǐ, zhèhuìr shuō bù qīngchu, guò yíhuìr zài lái zhǎo wǒ ba.', pt: 'Desculpe mesmo, agora não consigo explicar direito, fale comigo de novo daqui a pouco.' },
  ],
  arz: [
    { orig: 'معلش، مش هقدر أجاوبك كويس دلوقتي. اسألني تاني كمان شوية!', rom: 'Maʿleš, miš haʾdar agāwbak kuwayyis dilwaʾti. Isʾalni tāni kamān šwayya!', pt: 'Desculpe, não vou conseguir te responder bem agora. Me pergunte de novo daqui a pouco!' },
    { orig: 'آسف، أنا مشغول شوية ومش فاضي أشرح ده دلوقتي. نتكلم بعدين على رواقة!', rom: 'Āsif, ana mašġūl šwayya wi miš fāḍi ašraḥ da dilwaʾti. Nitkallim baʿdēn ʿala rawāʾa!', pt: 'Desculpe, estou um pouco ocupado e sem tempo para explicar isso agora. Conversamos depois com calma!' },
    { orig: 'معلش يا سيدي، مفيش وقت أرد بالتفصيل دلوقتي. ارجعلي كمان شوية!', rom: 'Maʿleš ya sīdi, mafīš waʾt arudd bit-tafṣīl dilwaʾti. Irgaʿli kamān šwayya!', pt: 'Desculpe, não tenho tempo para responder em detalhes agora. Fale comigo de novo daqui a pouco!' },
  ],
}

export function falasOcupado(lang: string): Fala[] {
  const xs = FALAS_OCUPADO[lang] ?? (lang === 'ar' ? FALAS_OCUPADO.arz : FALAS_OCUPADO.en)
  return xs.map(f => ({ ...f }))
}

function base(over: Partial<RespostaNpc>): RespostaNpc {
  return { fala: [], sentido: '', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: '', acao: 'nenhuma', item: '', resolveu: [], ...over }
}

export interface EntradaLocal {
  ficha: Ficha; memoria: MemoriaNpc; entrada: string; turno: number; sugestoes: Fala[]; itens: readonly ItemCurriculo[]
  /** Pergunta na medida do perfil do idioma (adaptacao.ts): a mesma regra do contexto do modelo. */
  pergunta?: { fala: Fala; simples: Fala }
  /** Contexto opcional para gerar sugestões vinculadas ao assunto atual. */
  adaptacao?: Adaptacao
  assuntosNpc?: readonly string[]
  unidadeAlvos?: readonly string[]
}

/** Resposta sem modelo. Sugestões são sempre vinculadas ao assunto/oportunidade/objetos do morador. */
export function respostaLocal(e: EntradaLocal): RespostaNpc {
  const { ficha: f, memoria: m } = e
  const lang = f.lang
  const crua = e.entrada.toLowerCase()
  const t = normalizar(lang, e.entrada)
  const L = f.local
  const latino = ehLatino(lang)
  const fr = lang === 'fr'
  const en = lang === 'en'
  const pt = parecePortuguesBr(e.entrada, lang)
  const finalizar = (over: Partial<RespostaNpc>): RespostaNpc => {
    const r = base(over)
    const existentes = e.sugestoes.filter(s => Boolean(s?.orig?.trim())).slice(0, 3)
    r.sugestoes = existentes.length >= 2
      ? existentes
      : sugestoesContextuais({
          ficha: f,
          memoria: m,
          itens: e.itens,
          assunto: r.assunto || m.assuntos[0] || '',
          entrada: e.entrada,
          falasRecentes: [...r.fala, ...m.ultimasFalas],
          adaptacao: e.adaptacao,
          assuntosNpc: e.assuntosNpc,
          unidadeAlvos: e.unidadeAlvos,
          turno: e.turno,
          existentes,
        })
    return r
  }
  const kana = (...xs: string[]) => xs.map(x => normalizar(lang, x)).filter(Boolean)
  // Alfabeto latino: palavra inteira, com ou sem trema/ß ("Tschuss" = "Tschüss", "heisse" = "heiße").
  const diz = (...xs: string[]) => latino && xs.some(x => contemPalavras(t, x))
  // #461: pinyin (sem tom, junto ou separado: "ni hao" = "nihao") só em mandarim; em outra língua "xiexie" não é nada.
  const pinyin = (...xs: string[]) => lang === 'zh' && xs.some(x => t.includes(x))
  // #517: árabe egípcio. A escrita árabe casa por `t` (normalizarAr, sem harakat/espaços); a transliteração
  // latina realista (shanta, kitab, bikam, sa3a…) casa por palavra inteira, estritamente isolada a `arz`.
  const arz = lang === 'arz'
  const dizAr = (...xs: string[]) => arz && xs.some(x => contemPalavras(e.entrada, x))
  // #526: palavras árabes inteiras (grafiaAr, sem harakat; ة = ه). `t` não tem espaço: "سلام" achava "إسلام"/"سلامات",
  // "ايه" achava "حكاية" e "شاي هنا" (شايهنا), "دكة" achava "عندك هنا" (عندكهنا). Aqui a palavra não atravessa o espaço.
  const arEsp = arz ? ` ${grafiaAr(e.entrada).split(/[^\u0621-\u064A0-9a-z]+/).filter(Boolean).join(' ')} ` : ''
  const palavraAr = (...xs: string[]) => arz && xs.some(x => arEsp.includes(` ${grafiaAr(x)} `))
  const lat = arz ? normalizarLatino(e.entrada) : ''
  const latRe = (re: RegExp) => arz && re.test(lat)
  // Objeto à vista citado em latim via romanização do item `arz.lex.<lema>` (shanta, mooz, gineh…).
  const casaLexArz = (o: Ficha['objetos'][number]) => arz && Boolean(e.itens.find(i => i.id === `arz.lex.${o.orig}`)?.romanizacao?.some(r => contemPalavras(e.entrada, r)))
  // Objeto em escrita árabe dentro de UMA palavra (com artigo/preposição: الشنطة، بالكيلو; com sufixo: شنطتي، كراستك).
  // #552: por palavra com clíticos (ehFormaAr), não por substring: "الجامعة" não é جامع, "أهمية"/"كمية" não são مية.
  const palavrasEntrada = arz ? palavrasAr(e.entrada) : []
  const citaObjetoAr = (o: Ficha['objetos'][number]) => {
    const g = grafiaAr(o.orig)
    if (g.includes(' ')) return arEsp.includes(` ${g} `)
    return palavrasEntrada.some(p => ehFormaAr(p, g))
  }
  // "Ismi Salam" / "اسمي سلام": nome próprio, não tchau.
  const nomeArDito = arz && /(?:^|\s)(?:ismi|esmi|اسمي)\s/i.test(e.entrada)
  // Saudação islâmica em latim, em qualquer grafia: (as/is/el) salam(u) + (wa) alaikum/aleikum/aleku/3alaykum…
  const latSalam = latRe(/ (?:[aei][ls]? ?)?s?sala+mu? /)
  const latAlaikum = latRe(/ (?:wa?|we)? ?a?3?a?l[aeiy]{1,3}k[uo]m? /)
  // Despedida: مع السلامة / سلام / باي (tchau), mas nunca السلام عليكم / سلام عليكم (saudação) nem "salam alaikum".
  const arTchau = arz && !nomeArDito && ((palavraAr('سلام', 'باي', 'باي باي') && !palavraAr('عليكم'))
    || latRe(/ ma(?:3a?|aa?)? ?(?:[eia][ls] ?)?s?salam[ae]h? /) || dizAr('bye', 'bye bye', 'yalla bye') || (latSalam && !latAlaikum))
  const arOi = arz && ((latSalam && latAlaikum) || palavraAr('عليكم', 'ازيك', 'ازيكي', 'ازيكو', 'صباح الخير', 'مساء الخير', 'سلامات', 'مرحبا', 'اهلين')
    || dizAr('ahlan', 'ahlan wa sahlan', 'marhaba', 'salamat', 'sabah el kheir', 'sabah el khair', 'sabah el kher', 'sabah il kheer', 'sabah elkheir', 'sabah al khair', 'masa el kheir', 'masa2 el kheir')
    || latRe(/ [ie]z+ay+[aeiu]?[kw]o?u? /))
  // Não entendi: مش فاهم(ة)، مفهمتش، شوية شوية، تاني (sozinho ou "تاني لو سمحت"; "عايز كيلو تاني" é outro quilo).
  const arNaoEntendi = arz && (palavraAr('مش فاهم', 'مش فاهمه', 'مش فاهمين', 'مفهمتش', 'مافهمتش', 'شويه شويه', 'بالراحه', 'تاني لو سمحت', 'قول تاني', 'قولي تاني', 'كمان مره', 'مره تانيه')
    || (palavraAr('تاني') && arEsp.trim().split(' ').length <= 2)
    || latRe(/ m[aeiou]?sh? fah?[aeiy]?m(?:a|ah|eh|een|in)? /) || latRe(/ ma? ?fh[ie]mt[ie]?sh /) || latRe(/ sh?o?w[ae]?y+[ae]h? sh?o?w[ae]?y+[ae]h? /)
    || latRe(/ (?:tani|tany) (?:law|lw) sama7?h?t /) || (latRe(/ (?:tani|tany) /) && lat.trim().split(' ').length <= 2))
  // Obrigado: شكرا (já abaixo) e o egípcio متشكر/متشكرة; em latim shukran/shokran, motashakker, merci.
  const arObrigado = arz && (t.includes('متشكر') || dizAr('shukran', 'shokran', 'shukraan', 'merci', 'mersi') || latRe(/ m[ueo]t?a?sh?akk?[ei]r(?:a|ah|een)? /))
  // "إيه ده؟" / "ده إيه؟" / "eh da?": pergunta pelo objeto (palavra inteira; "حكاية" não é "إيه").
  const arOque = arz && (palavraAr('ايه', 'ايش') || dizAr('eh da', 'eh de', 'ey da', 'eih da', 'eh di', 'da eh', 'di eh'))
  // #555: francês de Strasbourg, isolado a `fr` (não toca de/ja/zh/arz). "Pardon"/"Comment" só viram "não entendi"
  // quando curtos ou interrogativos — nunca sequestram "Pardon, je voudrais un croissant" nem "Comment dit-on…".
  // #563: só curtos ("Pardon ?", "Comment ?", "Comment ça ?"): "Comment vous appelez-vous ?", "Comment ça va ?" e
  // "Pardon, où est la gare ?" são perguntas de verdade, não pedido de repetição.
  const frNaoEntendi = fr && (diz('Je ne comprends pas', 'Je comprends pas', 'Encore une fois', 'Plus lentement', 'Répétez', 'Répète', 'Répéter')
    || ((diz('Pardon') || (diz('Comment') && !diz('Comment dit-on', 'Comment on dit', 'Comment allez'))) && t.trim().split(' ').filter(Boolean).length <= 2))
  const frOque = fr && diz("Qu'est-ce que c'est", "C'est quoi", 'Comment on dit', 'Comment dit-on')
  const frTchau = fr && diz('Au revoir', 'À bientôt', 'Bonne journée', 'Bonne soirée', 'Bonne nuit', 'À demain', 'À plus tard', 'À tout à l’heure', 'Adieu')
  // #563: "Un croissant, merci" / "Je voudrais un pain, merci" é pedido com cortesia: a venda passa na frente do "merci".
  const frPedido = fr && f.oferece?.length ? pedidoLocal(f, t, crua, latino, e.itens) : null
  const frOi = fr && diz('Bonsoir', 'Coucou')
  // #680/#683: inglês de Dublin, estritamente isolado a `en` (não toca de/fr/ja/zh/arz).
  // "Cheers" funciona como agradecimento sem pedido ativo e como despedida com marcador de saída ("Cheers, bye", "Cheers then").
  // "Sorry?" / "Pardon?" curtos (<= 2 palavras) viram "não entendi"; "Sorry, where's…?" / "Sorry, could I get…?" seguem adiante.
  const enPedido = en && f.oferece?.length ? pedidoLocal(f, t, crua, latino, e.itens) : null
  // Sem objeto citado na frase, só dispara "apontar objeto" para perguntas demonstrativas ("What's this?", "What are these?"):
  // evita que perguntas abertas ("What's good to eat?", "What is the history of these monks?") sejam respondidas com um objeto aleatório.
  const enOque = en && diz('What is this', 'What is that', "What's this", "What's that", 'Whats this', 'Whats that', 'What are these', 'What are those', 'How do you say this', 'How do you say that', 'What do you call this', 'What do you call that')
  const enTchau = en && (diz('Goodbye', 'Bye', 'Bye bye', 'See you', 'See you later', 'See you soon', 'See ya', 'Take care', 'Have a good day', 'Have a nice day', 'Have a lovely day', 'Good night', 'Goodnight', 'Slán')
    || (diz('Cheers') && diz('then', 'later', 'mate', 'folks', 'off', 'gotta go', 'leaving')))
  const enObrigado = en && diz('Thank you', 'Thanks', 'Thanks a million', 'Thanks so much', 'Thanks a lot', 'Cheers', 'Cheers for that', 'Go raibh maith agat')
  const enNaoEntendi = en && (diz("I don't understand", 'I dont understand', 'I do not understand', "Don't understand", 'Dont understand', "I don't get it", 'I dont get it',
    'Again please', 'Say that again', 'One more time', 'Slower please', 'Slowly please', 'More slowly', 'Speak slower', 'Could you repeat', 'Can you repeat', 'Repeat please', 'What does that mean')
    || (diz('Sorry', 'Pardon', 'Excuse me', 'Again', 'Slower', 'What') && !enOque && !diz('What is', "What's", 'Whats', 'What are') && !enPedido && t.trim().split(' ').filter(Boolean).length <= 2))
  const enOi = en && (diz('Hello', 'Hi', 'Hiya', 'Hey', 'Good morning', 'Good afternoon', 'Good evening', 'How are you', "How's it going", 'Hows it going', 'How is it going', 'How are things', 'Dia duit')
    || (diz('Morning') && t.trim().split(' ').filter(Boolean).length <= 2))

  if (tem(crua, 'tchau', 'até logo', 'ate logo') || tem(t, ...kana('さようなら', 'またね', 'じゃあね', '再见', 'مع السلامة')) || pinyin('zaijian') || arTchau || frTchau || enTchau || diz('Tschüss', 'Tschüs', 'Auf Wiedersehen', 'Bis morgen', 'Bis später', 'Bis bald', 'Ciao', 'Ade')) {
    return finalizar({ fala: [sorteio(L.despedida, e.turno)], sentido: 'despedida', assunto: 'despedida', acao: 'despedir' })
  }
  if ((tem(crua, 'obrigad') || tem(t, ...kana('ありがとう', '谢谢', 'شكرا')) || pinyin('xiexie') || arObrigado || enObrigado || diz('danke', 'Dankeschön', 'vielen Dank', 'merci')) && !frPedido && !enPedido) {
    return finalizar({ fala: [sorteio(L.obrigado, e.turno)], sentido: 'agradeceu', assunto: m.assuntos[0] ?? '' })
  }
  if (tem(crua, 'não entendi', 'nao entendi', '?', '؟') && crua.trim().length <= 3 || tem(crua, 'não entendi', 'nao entendi') || tem(t, ...kana('わかりません', '听不懂', '慢慢说', '再说一次', '请再说一遍')) || pinyin('tingbudong', 'manmanshuo', 'zaishuoyici')
    || arNaoEntendi || frNaoEntendi || enNaoEntendi || diz('Wie bitte', 'Ich verstehe nicht', 'Ich verstehe das nicht', 'Noch einmal', 'Nochmal', 'Langsamer', 'Was bedeutet')) {
    // Pediu para repetir a pergunta do morador: a MESMA ideia, mais simples (a pergunta fechada), sem assunto novo.
    const repetia = e.pergunta && m.ultimasFalas.some(x => x.orig === e.pergunta!.fala.orig || x.orig === e.pergunta!.simples.orig)
    return finalizar({ fala: [repetia ? e.pergunta!.simples : sorteio(L.naoEntendi, e.turno)], sentido: 'não entendeu', assunto: m.assuntos[0] ?? '' })
  }
  // "Como se diz X?" / "o que é X?": procura entre os objetos à vista. Romanização vazia (alemão) não casa com tudo.
  // Em alfabeto latino o objeto é citado pelo substantivo ("Was ist eine Brezel?", "o que é brezel?"), não pelo
  // nominativo com artigo ("die Brezel"): casar o orig inteiro deixava a pergunta sem objeto e o sorteio respondia outro.
  // #524: nome composto em português citado inteiro vence a palavra solta. "a torre do tambor" diante do Lǎo Zhōu
  // ensinava 大鼓 (pelo "tambor") ou 钟楼 (pela "torre"); é o 鼓楼. Sem objeto com esse nome, vale o item lex do
  // currículo com o nome composto inteiro (escrita não latina; o alemão cita o substantivo, não o português).
  const objInteiro = f.objetos.find(o => compostoCitado(crua, o.pt))
  const lexInteiro = objInteiro || latino ? undefined : e.itens.find(i => i.id.startsWith(`${lang}.lex.`) && !i.obsoleto && i.formas?.length && i.pt && compostoCitado(crua, i.pt))
  const objLex = lexInteiro && { orig: lexInteiro.formas![0], rom: lexInteiro.romanizacao?.[0] ?? '', pt: lexInteiro.pt!, nota: lexInteiro.titulo }
  const obj = objInteiro ?? objLex ?? f.objetos.find(o => citaEmPortugues(crua, o.pt)
    || (latino ? citaObjetoLatino(t, o, lang, e.itens) : arz ? citaObjetoAr(o) : citaObjetoNativo(t, e.entrada, o, lang, e.itens))
    || casaLexArz(o)
    || (o.rom && t.includes(normalizar(lang, o.rom)) && (lang !== 'zh' || pinyinCompativel(e.entrada, o.rom))))
  const pedido = f.oferece?.length ? pedidoLocal(f, t, crua, latino, e.itens) : null
  const o = obj ?? (f.objetos.length ? sorteio(f.objetos, e.turno) : undefined)
  if (!pedido && o && (obj || tem(t, ...kana('なんですか', '什么')) || pinyin('shenme') || arOque || frOque || enOque || tem(crua, 'o que é', 'o que e', 'como se diz') || diz('Was ist das', 'Was ist', 'Wie heißt das', 'Wie sagt man'))) {
    const fala: Fala = lang === 'ja' ? { orig: `${o.orig}です。`, rom: `${o.rom} desu.`, pt: `É ${o.pt}.` }
      : lang === 'zh' ? { orig: `这是${o.orig}。`, rom: `Zhè shì ${o.rom}.`, pt: `Isto é ${o.pt}.` }
        : lang === 'de' ? { orig: `Das ist ${o.orig}.`, rom: '', pt: `Isto é ${o.pt}.` }
          // #563: plural concorda ("Ce sont les apôtres." / "São os apóstolos."), nunca "C’est les …".
          : lang === 'fr' ? (/^les\s/i.test(o.orig) ? { orig: `Ce sont ${o.orig}.`, rom: '', pt: `São ${o.pt}.` } : { orig: `C’est ${o.orig}.`, rom: '', pt: `É ${o.pt}.` })
          // #680/#683: inglês: "This is the soda bread." (plural: "These are the vegetables.").
          : en ? (enPlural(o.orig, o.pt) ? { orig: `These are ${o.orig}.`, rom: '', pt: `São ${o.pt}.` } : { orig: `This is ${o.orig}.`, rom: '', pt: `É ${o.pt}.` })
          : latino ? { orig: `${o.orig}.`, rom: '', pt: `É ${o.pt}.` }
            // #517: demonstrativo concorda com o gênero: feminino (terminado em ة) leva دي/Di, masculino ده/Da.
            : { orig: `${o.orig.endsWith('ة') ? 'دي' : 'ده'} ${o.orig}.`, rom: `${o.orig.endsWith('ة') ? 'Di' : 'Da'} ${o.rom}.`, pt: `Isto é ${o.pt}.` }
    return finalizar({ fala: [fala], ensino: [{ ...fala, nota: o.nota }], sentido: `perguntou sobre ${o.pt}`, assunto: o.pt })
  }
  // "Ich bin Caio" só vale com nome próprio (maiúscula). Profissão/origem/estado capitalizado não é nome
  // ("Ich bin Brasilianer", "Ich bin Lehrerin"); a lista evita rejeitar nomes reais terminados em -er/-e (Peter, Walter, Jennifer).
  const nomeBin = latino ? e.entrada.match(/\b[Ii]ch bin ([A-ZÄÖÜ][\p{L}]+)/u)?.[1] : undefined
  // #461: "wo jiao Caio" (pinyin, com ou sem tom) só em mandarim; "我叫卡伊奥" já casa abaixo.
  // #469: também com número de tom ("wo3 jiao4 Caio"): tira o dígito da sílaba antes de casar, como o resto do motor.
  const nomeZh = lang === 'zh' ? e.entrada.replace(/([a-zü])[1-5]/gi, '$1').match(/\bw[oǒóòō] ?ji[aàáǎā]o\s+([^\s、。.,!?，！？]+)/i)?.[1] : undefined
  // #517: "ismi Caio" (transliteração de اسمي) só em árabe egípcio; "اسمي …" já casa na regex compartilhada.
  const nomeAr = arz ? e.entrada.match(/\b(?:ismi|esmi)\s+([^\s.,!?،؟]+)/i)?.[1] : undefined
  // #555: "je m'appelle" / "je m’appelle", "moi, c'est" / "moi c’est" e "je suis <Nome>" (nome próprio, não profissão).
  const nomeFr = fr ? (e.entrada.match(/je m[’']appelle\s+([^\s.,!?]+)/i)?.[1]
    ?? e.entrada.match(/moi,?\s+c[’']est\s+([^\s.,!?]+)/i)?.[1]
    ?? (() => { const m = e.entrada.match(/\b[Jj]e suis\s+([A-ZÀ-ÖØ-Þ][\p{L}]+)/u)?.[1]; return m && !NAO_NOME_FR.has(normalizarLatino(m).trim()) ? m : undefined })()) : undefined
  // #680/#683: "My name is ...", "My name's ...", "Call me ...", "I'm <Nome>", "I am <Nome>" (com NAO_NOME_EN barrando profissões/nacionalidades/estados).
  const nomeEn = en ? (e.entrada.match(/\bmy name(?:\s+is|[’']s|s)\s+([^\s.,!?]+)/i)?.[1]
    ?? e.entrada.match(/\bcall me\s+([^\s.,!?]+)/i)?.[1]
    ?? (() => { const m = e.entrada.match(/\b(?:[Ii][’']?m|[Ii]\s+am)\s+([A-ZÀ-ÖØ-Þ][\p{L}’'-]*)/u)?.[1]; return m && !NAO_NOME_EN.has(normalizarLatino(m).trim()) ? m : undefined })()) : undefined
  const nome = nomeZh ?? nomeAr ?? nomeFr ?? nomeEn ?? e.entrada.match(/(?:watashi wa|わたしは|私は|meu nome é|me chamo|我叫|اسمي|ich hei(?:ß|ss|s)e|mein name ist|je m'appelle)\s*([^\s、。.,!?]+)/i)?.[1]?.replace(/(desu|です)$/i, '')
    ?? (nomeBin && !NAO_NOME_DE.has(normalizarLatino(nomeBin).trim()) ? nomeBin : undefined)
  if (nome) {
    const f2: Fala = lang === 'ja' ? { orig: `${nome}さん！よろしくおねがいします。`, rom: `${nome}-san! Yoroshiku onegai shimasu.`, pt: `${nome}! Muito prazer.` }
      : lang === 'de' ? { orig: `Hallo ${nome}! Freut mich!`, rom: '', pt: `Oi, ${nome}! Prazer!` }
        // #517: saudação egípcia ao nome, sem o ！ fullwidth do padrão.
        : lang === 'arz' ? { orig: `أهلا يا ${nome}!`, rom: `Ahlan ya ${nome}!`, pt: `Olá, ${nome}!` }
          // #555: saudação francesa ao nome, sem o ！ fullwidth do padrão.
          : lang === 'fr' ? { orig: `Bonjour ${nome} !`, rom: '', pt: `Olá, ${nome}!` }
          // #680/#683: saudação em inglês ao nome.
          : en ? { orig: `Nice to meet you, ${nome}!`, rom: '', pt: `Prazer em conhecer você, ${nome}!` }
          : { orig: `${nome}！`, rom: latino ? '' : `${nome}!`, pt: `${nome}!` }
    return finalizar({ fala: [f2], lembrar: [{ tipo: 'contou', texto: `o jogador se chama ${nome}`, importancia: 3, privada: false, quem: '', corrige: '' }], sentido: 'disse o nome', assunto: 'apresentação' })
  }
  if (pedido) {
    const fala: Fala = lang === 'de' ? { orig: `Gern! Hier, ${pedido.nome}. Bitte schön!`, rom: '', pt: `Claro! Aqui, ${pedido.pt}. Pronto!` }
      : lang === 'fr' ? { orig: `Avec plaisir ! Voilà ${pedido.nome}.`, rom: '', pt: `Com prazer! Aqui, ${pedido.pt}.` }
        : en ? { orig: `Here you go: ${pedido.nome}. Enjoy!`, rom: '', pt: `Aqui está: ${pedido.pt}. Aproveite!` }
        : sorteio(L.obrigado, e.turno)
    return finalizar({ fala: [fala], sentido: `pediu ${pedido.pt}`, assunto: 'pedido', acao: 'oferecer_item', item: pedido.item })
  }
  if (f.oferece?.length && tem(t, ...kana('ください', 'おねがいします', '要', 'عايز'))) {
    return finalizar({ fala: [sorteio(L.obrigado, e.turno)], sentido: 'pediu algo', assunto: 'pedido', acao: 'oferecer_item', item: f.oferece[0].item })
  }
  if (tem(t, ...kana('こんにちは', 'おはよう', 'こんばんは', '你好', '您好', '早上好', 'اهلا', 'السلام')) || pinyin('nihao', 'ninhao', 'zaoshanghao') || arOi || frOi || enOi || OI_PT.test(crua)
    || diz('Hallo', 'Guten Morgen', 'Guten Tag', 'Guten Abend', 'Grüß Gott', 'Moin', 'Servus', 'Hi', 'Bonjour', 'Salut')) {
    return finalizar({ fala: [sorteio(m.visitas > 1 && L.retorno.length ? L.retorno : L.saudacao, e.turno), ...(e.pergunta ? [e.pergunta.fala] : [])], sentido: 'cumprimentou', assunto: 'cumprimento' })
  }
  // Queda livre: qualquer morador (autoral ou derivado) reconhece honestamente o limite do modo local,
  // nunca finge que entendeu e nunca repete literalmente falas do último turno nem L.outro + pergunta em loop.
  const ocupadas = FALAS_OCUPADO[lang] ?? (lang === 'ar' ? FALAS_OCUPADO.arz : FALAS_OCUPADO.en)
  const anteriores = new Set(m.ultimasFalas.map(x => normalizar(lang, x.orig) || x.orig.trim().toLowerCase()).filter(Boolean))
  const disponiveis = ocupadas.filter(x => !anteriores.has(normalizar(lang, x.orig) || x.orig.trim().toLowerCase()))
  const pool = disponiveis.length ? disponiveis : ocupadas
  return finalizar({
    fala: [{ ...sorteio([...pool], e.turno) }],
    entendeu: false,
    limiteLocal: true,
    sentido: pt ? 'escreveu em português' : 'algo que o modo local não entende',
    assunto: m.assuntos[0] ?? '',
  })
}

/** Profissões, nacionalidades e estados que aparecem capitalizados depois de "Ich bin" e não são nome próprio.
 *  Comparada já normalizada (sem trema/ß, minúscula): "Ärztin" = "Arztin". Nomes reais (Peter, Walter, Jennifer) ficam de fora. */
const NAO_NOME_DE = new Set(('Lehrer Lehrerin Bäcker Bäckerin Schreiner Zimmermann Arzt Ärztin Student Studentin Schüler Schülerin '
  + 'Kellner Kellnerin Verkäufer Verkäuferin Ingenieur Ingenieurin Handwerker Handwerkerin Rentner Rentnerin Polizist Polizistin '
  + 'Fahrer Fahrerin Mechaniker Mechanikerin Uhrmacher Uhrmacherin Maler Malerin Tischler Tischlerin Schneider Schneiderin Gärtner Gärtnerin '
  + 'Koch Köchin Musiker Musikerin Künstler Künstlerin Arbeiter Arbeiterin Angestellter Angestellte Beamter Beamtin Professor Professorin '
  + 'Doktor Berater Beraterin Dozent Dozentin Assistent Assistentin Patient Patientin Absolvent Absolventin Präsident Präsidentin '
  + 'Brasilianer Brasilianerin Deutsche Deutscher Japaner Japanerin Franzose Französin Engländer Engländerin Amerikaner Amerikanerin Ausländer Ausländerin '
  + 'Müde Krank Hungrig Durstig Froh Traurig Böse Nett Neu Hier Da Zurück Fertig Bereit Spät Früh Allein Verheiratet Ledig Arbeitslos Beschäftigt').split(' ').map(w => normalizarLatino(w).trim()))

/** "oi", "olá", "bom dia" em português, como palavra inteira. #492: por substring, romaji com "oi" virava cumprimento
 *  ("oishii desu" para a Tanaka, "toire wa doko desu ka" para o Kazuo-san, "omoshiroi", "koi"). */
const OI_PT = /(?:^|[^\p{L}])(?:oi+|olá|ola|bom dia)(?![\p{L}])/u

/** Objeto citado em escrita não latina (ja, zh, ar): o `orig` OU qualquer forma do item `<lang>.lex.<orig>`, e (ja) o
 *  romaji sem mácron como palavra inteira. #492: "魚はなんですか" (a Fumiko escreve 魚), "掃除", "机", "町家", "ご飯" e
 *  "朝ごはん" (grafia do Kōsei) não achavam o objeto, e o sorteio ensinava outro; "soji" (sōji sem mácron) idem.
 *  Forma de um caractere (魚, 机) compara com o texto cru; as demais, normalizadas. */
function citaObjetoNativo(t: string, cru: string, o: Ficha['objetos'][number], lang: string, itens: readonly ItemCurriculo[]): boolean {
  const lex = itens.find(i => i.id === `${lang}.lex.${o.orig}`)
  const formas = [o.orig, ...(lex?.formas ?? [])]
  if (formas.some(x => [...x].length === 1 ? cru.includes(x) : Boolean(normalizar(lang, x)) && t.includes(normalizar(lang, x)))) return true
  if (lang !== 'ja') return false
  const lat = ` ${latimJa(cru)} `
  return [o.rom, ...(lex?.romanizacao ?? [])].some(r => r && latimJa(r) && lat.includes(` ${latimJa(r)} `))
}
/** Romaji comparável por palavra, sem mácron ("sōji" = "soji"). */
const latimJa = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim()

/** Núcleo que, sozinho, nomeia outra coisa: "café" é a bebida, "café da manhã" é a refeição. #492: "tem café?" fazia a
 *  Fumiko (que não tem café, lição 5) ensinar 朝ご飯. Com esse núcleo, o nome composto só casa inteiro. */
const NUCLEO_AMBIGUO = new Set(['café'])
const semAcento = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '')

// Artigos e quantidades ("duas maçãs da feira" → maçã): não são a palavra que nomeia o objeto.
const ARTIGOS_PT = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'dois', 'duas'])
/** O jogador citou o objeto em português? Primeira palavra de conteúdo do nome ("o pretzel" → pretzel), palavra inteira.
 *  Plural vira o radical ("maçãs" → "maçã"), para "quero uma maçã" e "quero duas maçãs" casarem o mesmo item. */
function citaEmPortugues(crua: string, pt: string): boolean {
  const palavras = pt.toLowerCase().split(/[ ,(]/).filter(Boolean)
  const k = palavras.findIndex(w => !ARTIGOS_PT.has(w))
  const palavra = palavras[k]
  if (palavra && NUCLEO_AMBIGUO.has(palavra) && /^d[aeo]s?$/.test(palavras[k + 1] ?? '') && palavras[k + 2]) {
    return semAcento(crua).includes(semAcento(palavras.slice(k, k + 3).join(' ')))
  }
  const chave0 = palavra && palavra.length > 4 && palavra.endsWith('s') ? palavra.slice(0, -1) : palavra
  if (!chave0) return false
  // #552: brasileiro digita sem acento ("farmacia", "remedio", "estacao", "agua"): compara sem acento dos dois lados.
  // A troca é 1 por 1 (NFD sem a marca, depois NFC), então os índices de letra continuam alinhados.
  const sem = (x: string) => semAcento(x).normalize('NFC')
  const chave = sem(chave0), cr = sem(crua)
  const i = cr.indexOf(chave)
  return i >= 0 && !/\p{L}/u.test(cr[i - 1] ?? '') && (chave.length >= 4 || !/\p{L}/u.test(cr[i + chave.length] ?? ''))
}

/** O nome composto em português ("Torre do Tambor", "água quente") aparece inteiro, como palavras inteiras, sem acento? */
function compostoCitado(crua: string, pt: string): boolean {
  const n = semAcento(pt.toLowerCase()).replace(/\s*\(.*\)\s*/g, ' ').trim()
  if (!/^[a-z]+(?: [a-z]+)+$/.test(n)) return false
  return new RegExp(`(?:^|[^a-z])${n}(?![a-z])`).test(semAcento(crua))
}

/** Pedido em alfabeto latino ("Eine Brezel, bitte", "Ich möchte einen Kaffee", "um café, por favor"): qual item ele citou.
 *  #555: em francês ("Un croissant, s’il vous plaît", "Je voudrais une tarte flambée", "Donnez-moi un jus de pomme").
 *  #680: em inglês ("Could I have...", "Could I get...", "I'd like...", "Can I have...", "... please"). */
function pedidoLocal(f: Ficha, t: string, crua: string, latino: boolean, itens: readonly ItemCurriculo[]): { item: string; nome: string; pt: string } | null {
  if (!latino || !f.oferece?.length) return null
  const fr = f.lang === 'fr'
  const en = f.lang === 'en'
  const ptPede = /por favor|quero|me (?:vê|ve|dá|da)/.test(crua)
  const pede = en
    ? (['please', 'could i have', 'could i get', 'can i have', 'can i get', 'may i have', "i'd like", 'id like', 'i would like', "i'll have", 'ill have', 'i will have', 'i want', 'give me', "i'll take", 'ill take', 'i will take'].some(x => contemPalavras(t, x)) || ptPede
      // "A tea, thanks" / "Two postcards, cheers": quantidade + item + obrigado é pedido.
      || (/^ (?:a|an|one|two|three|four|some) /.test(t) && ['thanks', 'thank you', 'cheers'].some(x => contemPalavras(t, x))))
    : fr
      ? (contemPalavras(t, "s'il vous plaît") || contemPalavras(t, "s'il te plaît")
        || ['je voudrais', 'je veux', 'je prends', 'je vais prendre', 'donnez-moi', 'vous avez'].some(x => contemPalavras(t, x)) || ptPede
        // #563: "Un croissant, merci" / "Deux pains, merci": quantidade + item + merci é pedido ("Merci pour le pain" não é).
        || (/^ (?:un|une|deux|trois|quatre|des|du) /.test(t) && contemPalavras(t, 'merci')))
      : (contemPalavras(t, 'bitte') || ['möchte', 'hätte gern', 'nehme', 'kaufen', 'ich will', 'gibt es', 'haben Sie', 'hast du'].some(x => contemPalavras(t, x)) || ptPede)
  if (!pede) return null
  // Formas do item lex exigido ("Äpfel" casa também "Aepfel": o plural com trema não é nome + sufixo).
  const citado = f.oferece.find(o => casaItem(t, o.item) || casaItem(t, nomeDoItem(f, o.item)) || formasLex(o, itens).some(x => contemPalavras(t, x)) || citaEmPortugues(crua, o.pt))
  const o = citado ?? (f.oferece.length === 1 ? f.oferece[0] : null)
  if (!o) return null
  // Oferta vendida aos pares ("duas maçãs da feira (Äpfel)", como na cena: "Zwei Äpfel, bitte"): entrega no plural.
  const plural = /^(dois|duas) /.test(o.pt) ? formasLex(o, itens)[1] : undefined
  const nome = fr ? umDoItemFr(f, o) : en ? umDoItemEn(f, o) : (plural ? `zwei ${plural}` : umDoItem(f, o.item))
  return { item: o.item, nome, pt: o.pt }
}

/** #555: nome de entrega em francês com artigo indefinido ("un croissant", "une tarte flambée", "un jus de pomme").
 *  Casa o objeto da oferta pelo id lex exigido (fr.lex.<núcleo com hífen>), inclusive elisão e núcleo multi-palavra. */
const ARTIGO_INDEF_FR: Record<string, string> = { le: 'un', la: 'une', les: 'des', un: 'un', une: 'une', des: 'des' }
function umDoItemFr(f: Ficha, o: NonNullable<Ficha['oferece']>[number]): string {
  const ob = f.objetos.find(x => o.exige.includes(`fr.lex.${frSlug(frCore(x.orig))}`))
  if (!ob) return o.item
  const art = ob.orig.match(/^(le|la|les|un|une|des)\b/i)?.[1]?.toLowerCase()
  return `${ARTIGO_INDEF_FR[art ?? ''] ?? 'un'} ${frCore(ob.orig)}`
}

/** #680/#683: núcleo do objeto inglês sem artigo ("the soda bread" → "soda bread"; "a cup of tea" → "cup of tea"). */
export function enCore(orig: string): string {
  return orig.replace(/^(?:the|a|an|some)\s+/i, '').trim()
}
/** #680/#683: núcleo no plural ("vegetables", "the postcards"); singular com a/an, nome próprio ou "X of Y" ("Book of Kells") não conta. */
function enPlural(orig: string, pt = ''): boolean {
  if (/^(?:a|an)\s+/i.test(orig)) return false
  const core = enCore(orig)
  if (/ of /i.test(core)) return false
  const ultima = core.trim().split(/\s+/).at(-1)?.toLowerCase() ?? ''
  if (/s$/.test(ultima) && !/(?:ss|us|is|news|kells)$/.test(ultima)) return true
  return /^(?:os|as|uns|umas)\s+/i.test(pt.trim())
}
/** #680/#683: slug do id lex inglês: núcleo em minúsculas com hífen ("soda bread" → "soda-bread"). */
export const enSlug = (s: string) => enCore(s).toLowerCase().replace(/\s+/g, '-')
/** #680/#683: nome de entrega com artigo indefinido ("a tea", "an Irish stew", "some vegetables"); casa o objeto pelo id lex exigido. */
function umDoItemEn(f: Ficha, o: NonNullable<Ficha['oferece']>[number]): string {
  const ob = f.objetos.find(x => {
    const slug = enSlug(x.orig)
    return o.exige.includes(`en.lex.${slug}`) || slug === o.item.toLowerCase()
  })
  if (!ob) return o.item
  if (/^(?:a|an|some)\s+/i.test(ob.orig)) return ob.orig
  const core = enCore(ob.orig)
  if (enPlural(core, o.pt)) return `some ${core}`
  return `${/^[aeiou]/i.test(core) ? 'an' : 'a'} ${core}`
}
/** #680/#683: profissões, nacionalidades e estados que aparecem capitalizados depois de "I'm" / "I am" e não são nome próprio. */
const NAO_NOME_EN = new Set(('brazilian irish english british american portuguese european french german japanese chinese spanish italian scottish welsh egyptian canadian australian '
  + 'student teacher professor lecturer doctor nurse engineer musician artist writer tourist visitor traveller traveler friend neighbour neighbor customer vendor librarian conductor driver chef cook waiter waitress baker lawyer manager guide guard clerk '
  + 'tired hungry thirsty lost sorry grand fine good great okay ok happy sad ready busy late early here there new back alone sure glad pleased excited interested confused cold warm hot wet sick ill well free '
  + 'from looking going trying learning studying visiting staying working waiting just not very really so also too in at on a an the').split(' '))

/** #555: profissões, nacionalidades e estados que aparecem capitalizados depois de "je suis" e não são nome próprio.
 *  Comparada já normalizada (sem acento, minúscula). Nomes reais (Caio, Marie, Pierre) ficam de fora. */
const NAO_NOME_FR = new Set(('professeur professeure maitre maitresse boulanger boulangere patissier patissiere cuisinier cuisiniere serveur serveuse vendeur vendeuse medecin docteur avocat avocate ingenieur etudiant etudiante eleve elevee '
  + 'bresilien bresilienne francais francaise allemand allemande anglais anglaise americain americaine italien italienne espagnol espagnole suisse belge canadien canadienne japonais japonaise chinois chinoise '
  + 'fatigue fatiguee malade content contente triste heureux heureuse fache fachee seul seule perdu perdue nouveau nouvelle petit petite grand grande vieux vieille jeune '
  + 'ici la bas maintenant pret prete desole desolee '
  // #563: "Je suis Portugais", "Je suis En retard", "Je suis Ravi": nacionalidade, palavra-função ou estado, não nome.
  + 'portugais portugaise mexicain mexicaine argentin argentine russe africain africaine europeen europeenne alsacien alsacienne '
  + 'en au aux a de du des un une le les chez dans avec sur sous tres pas bien ravi ravie enchante enchantee occupe occupee '
  + 'touriste voyageur voyageuse ami amie client cliente voisin voisine celibataire').split(' ').map(w => normalizarLatino(w).trim()))

/** Formas (singular, plural) do item `<lang>.lex.*` que a oferta exige. */
function formasLex(o: NonNullable<Ficha['oferece']>[number], itens: readonly ItemCurriculo[]): string[] {
  return itens.find(i => i.id.includes('.lex.') && o.exige.includes(i.id))?.formas ?? []
}

/** #555: núcleo do objeto francês sem o artigo (le/la/les/un/une/des e a elisão l’/l').
 *  "la tarte flambée" → "tarte flambée"; "l’horloge" → "horloge"; "le jus de pomme" → "jus de pomme". */
function frCore(orig: string): string {
  return orig.replace(/^(?:le|la|les|un|une|des)\s+/i, '').replace(/^l[’']/i, '').trim()
}
/** Slug do id lex francês: o núcleo com espaços virados em hífen ("tarte flambée" → "tarte-flambée"). */
const frSlug = (s: string) => s.replace(/\s+/g, '-')

/** Objeto citado em alfabeto latino: o substantivo no singular OU em qualquer forma do item `de.lex.<Lema>`
 *  (plural com trema/ß/ae). #426: só o singular deixava "Archive da?", "Maße da?", "Stammtische da?", "Bücher da?"
 *  sem objeto — o sorteio respondia outra coisa. Sem item lex (Form, Kette), vale só o singular, como antes.
 *  #555: em francês o núcleo é multi-palavra e sem artigo ("tarte flambée", "jus de pomme"), e o id lex usa hífen. */
function citaObjetoLatino(t: string, o: Ficha['objetos'][number], lang: string, itens: readonly ItemCurriculo[]): boolean {
  if (lang === 'fr') {
    const core = frCore(o.orig)
    if (contemPalavras(t, core)) return true
    const lex = itens.find(i => i.id === `fr.lex.${frSlug(core)}`)
    return Boolean(lex?.formas?.some(forma => contemPalavras(t, forma)))
  }
  if (lang === 'en') {
    const core = enCore(o.orig)
    if (contemPalavras(t, core)) return true
    const slug = enSlug(core)
    const lex = itens.find(i => i.id === `en.lex.${slug}` || (i.id.startsWith('en.lex.') && i.formas?.some(f => normalizarLatino(f) === normalizarLatino(core))))
    if (lex?.formas?.some(forma => contemPalavras(t, forma))) return true
    const last = core.split(' ').at(-1)
    if (last && last !== core) {
      const lexLast = itens.find(i => i.id === `en.lex.${enSlug(last)}`)
      if (lexLast?.formas?.some(forma => contemPalavras(t, forma))) return true
    }
    return false
  }
  const noun = o.orig.split(' ').at(-1) ?? o.orig
  if (contemPalavras(t, noun)) return true
  const lex = itens.find(i => i.id === `${lang}.lex.${noun}`)
  return Boolean(lex?.formas?.some(forma => contemPalavras(t, forma)))
}

/** O nome do item como palavra inteira, no singular ou no plural alemão (Brezel/Brezeln, Nusszopf/Nusszöpfe, Kaffee/Kaffees).
 *  O plural importa: "Zwei Brezeln, bitte" é pedido A1 e o motor com API já o aceita (de.lex.Brezel tem a forma no plural). */
function casaItem(t: string, nome: string): boolean {
  if (contemPalavras(t, nome)) return true
  const n = normalizarLatino(nome).trim()
  return Boolean(n) && new RegExp(` ${n}(n|en|e|s) `).test(t)
}

const ARTIGO_INDEF: Record<string, string> = { der: 'ein', die: 'eine', das: 'ein' }
/** Objeto à vista com o mesmo id do item ("die Brezel" para `brezel`). */
const objetoDoItem = (f: Ficha, item: string) => f.objetos.find(o => normalizar(f.lang, o.orig.split(' ').at(-1) ?? '') === normalizar(f.lang, item))
/** Nome do item no idioma, sem artigo ("Brezel"); sem objeto, o id com maiúscula. */
const nomeDoItem = (f: Ficha, item: string) => objetoDoItem(f, item)?.orig.split(' ').at(-1) ?? item[0].toUpperCase() + item.slice(1)
/** "eine Brezel", "ein Kaffee" (nominativo, para entregar: "Hier, eine Brezel."). */
function umDoItem(f: Ficha, item: string): string {
  const [art, ...resto] = objetoDoItem(f, item)?.orig.split(' ') ?? []
  return art && ARTIGO_INDEF[art.toLowerCase()] && resto.length ? `${ARTIGO_INDEF[art.toLowerCase()]} ${resto.join(' ')}` : nomeDoItem(f, item)
}

/** Sugestões locais: frases prontas dos itens-alvo (escrita nativa + romanização + português). */
export function sugestoesDosItens(itens: readonly ItemCurriculo[], ids: readonly string[]): Fala[] {
  return ids.map(id => itens.find(i => i.id === id)).filter((i): i is ItemCurriculo => Boolean(i?.formas?.length))
    .map(i => ({ orig: i.formas![0], rom: i.romanizacao?.[0] ?? '', pt: i.pt ?? i.titulo })).slice(0, 3)
}

export interface ContextoSugestoes {
  ficha: Ficha
  memoria: MemoriaNpc
  itens: readonly ItemCurriculo[]
  assunto?: string
  entrada?: string
  falasRecentes?: readonly Fala[]
  adaptacao?: Adaptacao
  assuntosNpc?: readonly string[]
  unidadeAlvos?: readonly string[]
  turno?: number
  existentes?: readonly Fala[]
}

const ID_APRESENTACAO = /\.(?:cumprimentar|apresentar-se|nacionalidade|falar-de-paises-e-linguas|despedir-se)$/
const ARTIGO_ACC_DE: Record<string, string> = { der: 'einen', die: 'eine', das: 'ein' }

const SUGESTOES_GERAIS: Record<string, readonly Fala[]> = {
  en: [
    { orig: 'Could you say that again, please?', rom: '', pt: 'Você pode repetir isso, por favor?' },
    { orig: 'Tell me more about this place.', rom: '', pt: 'Me fale mais sobre este lugar.' },
    { orig: 'Thank you very much!', rom: '', pt: 'Muito obrigado!' },
  ],
  de: [
    { orig: 'Können Sie das bitte wiederholen?', rom: '', pt: 'Pode repetir isso, por favor?' },
    { orig: 'Erzähl mir mehr über diesen Ort.', rom: '', pt: 'Me fale mais sobre este lugar.' },
    { orig: 'Vielen Dank!', rom: '', pt: 'Muito obrigado!' },
  ],
  fr: [
    { orig: 'Pouvez-vous répéter, s’il vous plaît ?', rom: '', pt: 'Pode repetir, por favor?' },
    { orig: 'Parlez-moi un peu de cet endroit.', rom: '', pt: 'Me fale um pouco sobre este lugar.' },
    { orig: 'Merci beaucoup !', rom: '', pt: 'Muito obrigado!' },
  ],
  ja: [
    { orig: 'もういちどおねがいします。', rom: 'Mō ichido onegai shimasu.', pt: 'Mais uma vez, por favor.' },
    { orig: 'この場所について教えてください。', rom: 'Kono basho ni tsuite oshiete kudasai.', pt: 'Me fale sobre este lugar, por favor.' },
    { orig: 'ありがとうございます！', rom: 'Arigatō gozaimasu!', pt: 'Muito obrigado!' },
  ],
  zh: [
    { orig: '请再说一遍。', rom: 'Qǐng zài shuō yí biàn.', pt: 'Diga mais uma vez, por favor.' },
    { orig: '能讲讲这个地方吗？', rom: 'Néng jiǎngjiang zhège dìfang ma?', pt: 'Pode falar sobre este lugar?' },
    { orig: '非常感谢！', rom: 'Fēicháng gǎnxiè!', pt: 'Muito obrigado!' },
  ],
  arz: [
    { orig: 'تاني لو سمحت.', rom: 'Tāni law samaḥt.', pt: 'De novo, por favor.' },
    { orig: 'احكيلي عن المكان ده.', rom: 'Iḥkīli ʿan il-makān da.', pt: 'Me fale sobre este lugar.' },
    { orig: 'شكرا جزيلا!', rom: 'Šukran gazīlan!', pt: 'Muito obrigado!' },
  ],
}

const limparPtObjeto = (pt: string): string => pt.replace(/\s*\([^)]*\)/g, '').split(',')[0].trim() || pt.trim()
const ptPlural = (pt: string): boolean => /^(?:os|as|uns|umas)\s+/i.test(pt.trim())
const cap = (s: string): string => (s ? s[0].toUpperCase() + s.slice(1) : s)

function dePt(pt: string): string {
  const p = limparPtObjeto(pt)
  if (/^os\s/i.test(p)) return `dos ${p.slice(3)}`
  if (/^as\s/i.test(p)) return `das ${p.slice(3)}`
  if (/^o\s/i.test(p)) return `do ${p.slice(2)}`
  if (/^a\s/i.test(p)) return `da ${p.slice(2)}`
  return `de ${p}`
}

function accDe(orig: string): string {
  return /^der\s+/i.test(orig) ? `den ${orig.slice(4)}` : orig
}

function deFr(orig: string): string {
  if (/^le\s+/i.test(orig)) return `du ${orig.slice(3)}`
  if (/^les\s+/i.test(orig)) return `des ${orig.slice(4)}`
  if (/^[aeiouyàâäéèêëîïôöùûüœæ]/i.test(orig)) return `d’${orig}`
  return `de ${orig}`
}

function umDoItemAccDe(f: Ficha, o: NonNullable<Ficha['oferece']>[number], itens: readonly ItemCurriculo[]): string {
  const plural = /^(dois|duas) /.test(o.pt) ? formasLex(o, itens)[1] : undefined
  if (plural) return `zwei ${plural}`
  const [art, ...resto] = objetoDoItem(f, o.item)?.orig.split(' ') ?? []
  const indef = art && ARTIGO_ACC_DE[art.toLowerCase()]
  return indef && resto.length ? `${indef} ${resto.join(' ')}` : nomeDoItem(f, o.item)
}

function ofertaDoObjeto(f: Ficha, o: Ficha['objetos'][number]): NonNullable<Ficha['oferece']>[number] | undefined {
  if (!f.oferece?.length) return undefined
  if (f.lang === 'en') {
    const slug = enSlug(o.orig)
    return f.oferece.find(of => of.exige.includes(`en.lex.${slug}`) || slug === of.item.toLowerCase())
  }
  if (f.lang === 'fr') {
    const slug = frSlug(frCore(o.orig))
    return f.oferece.find(of => of.exige.includes(`fr.lex.${slug}`) || slug === of.item.toLowerCase())
  }
  if (f.lang === 'de') {
    const noun = normalizar('de', o.orig.split(' ').at(-1) ?? '').trim()
    return f.oferece.find(of => normalizar('de', of.item).trim() === noun || of.exige.some(id => normalizar('de', id.split('.').at(-1) ?? '').trim() === noun))
  }
  const romNorm = o.rom ? normalizarLatino(o.rom).replace(/\s+/g, '') : ''
  return f.oferece.find(of =>
    of.exige.includes(`${f.lang}.lex.${o.orig}`)
    || of.pt.includes(o.orig)
    || (romNorm.length >= 3 && normalizarLatino(of.item).replace(/\s+/g, '') === romNorm),
  )
}

function objetoCasaExpressao(f: Ficha, o: Ficha['objetos'][number], expressoes: readonly string[]): boolean {
  if (!expressoes.length) return false
  if (f.lang === 'en') return expressoes.includes(`en.lex.${enSlug(o.orig)}`)
  if (f.lang === 'fr') return expressoes.includes(`fr.lex.${frSlug(frCore(o.orig))}`)
  if (f.lang === 'de') {
    const noun = normalizar('de', o.orig.split(' ').at(-1) ?? '')
    return expressoes.some(id => id.startsWith('de.lex.') && normalizar('de', id.slice('de.lex.'.length)) === noun)
  }
  return expressoes.includes(`${f.lang}.lex.${o.orig}`)
}

function falaSobreObjeto(lang: string, o: Ficha['objetos'][number]): Fala | null {
  const pt = limparPtObjeto(o.pt)
  if (!o.orig || !pt) return null
  if (!ehLatino(lang) && !(o.rom ?? '').trim()) return null
  if (lang === 'en') return { orig: `Tell me about ${o.orig}.`, rom: '', pt: `Me fale sobre ${pt}.` }
  if (lang === 'de') return { orig: `Erzähl mir mehr über ${accDe(o.orig)}.`, rom: '', pt: `Me fale mais sobre ${pt}.` }
  if (lang === 'fr') return { orig: `Parlez-moi ${deFr(o.orig)}.`, rom: '', pt: `Me fale sobre ${pt}.` }
  if (lang === 'ja') return { orig: `${o.orig}について教えてください。`, rom: `${o.rom} ni tsuite oshiete kudasai.`, pt: `Me fale sobre ${pt}, por favor.` }
  if (lang === 'zh') return { orig: `能讲讲${o.orig}吗？`, rom: `Néng jiǎngjiang ${o.rom} ma?`, pt: `Pode falar sobre ${pt}?` }
  return { orig: `احكيلي عن ${o.orig}.`, rom: `Iḥkīli ʿan ${o.rom}.`, pt: `Me fale sobre ${pt}.` }
}

function falaOqueObjeto(lang: string, o: Ficha['objetos'][number]): Fala | null {
  const pt = limparPtObjeto(o.pt)
  if (!o.orig || !pt) return null
  if (!ehLatino(lang) && !(o.rom ?? '').trim()) return null
  const pl = lang === 'en' ? enPlural(o.orig, o.pt) : ptPlural(pt)
  const ptPerg = `${pl ? 'O que são' : 'O que é'} ${pt}?`
  if (lang === 'en') return { orig: `${pl ? 'What are' : 'What is'} ${o.orig}?`, rom: '', pt: ptPerg }
  if (lang === 'de') return { orig: `${pl ? 'Was sind' : 'Was ist'} ${o.orig}?`, rom: '', pt: ptPerg }
  if (lang === 'fr') return { orig: `C’est quoi, ${o.orig} ?`, rom: '', pt: ptPerg }
  if (lang === 'ja') return { orig: `${o.orig}は何ですか？`, rom: `${o.rom} wa nan desu ka?`, pt: ptPerg }
  if (lang === 'zh') return { orig: `${o.orig}是什么？`, rom: `${o.rom} shì shénme?`, pt: ptPerg }
  return { orig: `يعني إيه ${o.orig}؟`, rom: `Yaʿni ēh ${o.rom}?`, pt: ptPerg }
}

function falaReacaoOuPedidoObjeto(f: Ficha, o: Ficha['objetos'][number], itens: readonly ItemCurriculo[]): Fala | null {
  const lang = f.lang
  const pt = limparPtObjeto(o.pt)
  if (!o.orig || !pt) return null
  if (!ehLatino(lang) && !(o.rom ?? '').trim()) return null
  const of = ofertaDoObjeto(f, o)
  if (of) {
    const ptOf = limparPtObjeto(of.pt)
    if (lang === 'en') return { orig: `Could I have ${umDoItemEn(f, of)}, please?`, rom: '', pt: `Eu poderia pedir ${ptOf}, por favor?` }
    if (lang === 'de') return { orig: `${cap(umDoItemAccDe(f, of, itens))}, bitte.`, rom: '', pt: `${cap(ptOf)}, por favor.` }
    if (lang === 'fr') return { orig: `Je voudrais ${umDoItemFr(f, of)}, s’il vous plaît.`, rom: '', pt: `Eu gostaria de ${ptOf}, por favor.` }
    if (lang === 'ja') return { orig: `${o.orig}をください。`, rom: `${o.rom} o kudasai.`, pt: `${cap(ptOf)}, por favor.` }
    if (lang === 'zh') return { orig: `我要${o.orig}。`, rom: `Wǒ yào ${o.rom}.`, pt: `Eu quero ${ptOf}.` }
    return { orig: `عايز ${o.orig}، لو سمحت.`, rom: `ʿĀyiz ${o.rom}, law samaḥt.`, pt: `Quero ${ptOf}, por favor.` }
  }
  if (lang === 'en') return { orig: `I like ${o.orig}!`, rom: '', pt: `Eu gosto ${dePt(pt)}!` }
  if (lang === 'de') return { orig: `Ich mag ${accDe(o.orig)}!`, rom: '', pt: `Eu gosto ${dePt(pt)}!` }
  if (lang === 'fr') return { orig: `J’aime bien ${o.orig} !`, rom: '', pt: `Eu gosto ${dePt(pt)}!` }
  if (lang === 'ja') return { orig: `${o.orig}が好きです！`, rom: `${o.rom} ga suki desu!`, pt: `Eu gosto ${dePt(pt)}!` }
  if (lang === 'zh') return { orig: `我喜欢${o.orig}！`, rom: `Wǒ xǐhuan ${o.rom}!`, pt: `Eu gosto ${dePt(pt)}!` }
  return { orig: `بحب ${o.orig}!`, rom: `Baḥibb ${o.rom}!`, pt: `Eu gosto ${dePt(pt)}!` }
}

function pontuarObjeto(
  f: Ficha,
  o: Ficha['objetos'][number],
  opAtiva: Oportunidade | undefined,
  textoRecente: string,
  textoRecenteNorm: string,
  textoRecentePt: string,
): number {
  let pts = 0
  const lang = f.lang
  const core = lang === 'en' ? enCore(o.orig) : lang === 'fr' ? frCore(o.orig) : lang === 'de' ? o.orig.replace(/^(?:der|die|das)\s+/i, '').trim() : o.orig
  const origNorm = normalizar(lang, core).trim()
  const ptBase = semAcento(limparPtObjeto(o.pt).toLowerCase()).replace(/^(?:o|a|os|as|um|uma)\s+/, '').trim()
  if (origNorm && textoRecenteNorm.includes(origNorm)) pts += 4
  if (ptBase.length >= 3 && textoRecentePt.includes(ptBase)) pts += 4
  if (opAtiva) {
    if (objetoCasaExpressao(f, o, opAtiva.expressoes)) pts += 3
    const opTexto = normalizar(lang, `${opAtiva.fechada.orig} ${opAtiva.aberta.orig}`)
    if (origNorm && opTexto.includes(origNorm)) pts += 2
  }
  const notaPt = semAcento((o.nota ?? '').toLowerCase())
  const palavrasTexto = textoRecente.toLowerCase().match(/\p{L}{5,}/gu) ?? []
  if (palavrasTexto.some(w => notaPt.includes(semAcento(w)))) pts += 1
  return pts
}

function sugestoesDosObjetivos(itens: readonly ItemCurriculo[], ids: readonly string[], lang: string): Fala[] {
  const latino = ehLatino(lang)
  const vistos = new Set<string>()
  const out: Fala[] = []
  const empurrar = (i: ItemCurriculo) => {
    if (vistos.has(i.id) || i.obsoleto || !i.formas?.length) return
    if (i.tipo === 'esc' || i.tipo === 'hab' || i.tipo === 'pron') return
    const orig = i.formas[0].trim()
    const rom = latino ? '' : (i.romanizacao?.[0]?.trim() ?? '')
    const pt = (i.pt ?? i.titulo).trim()
    if (!orig || !pt || (!latino && !rom)) return
    vistos.add(i.id)
    out.push({ orig, rom, pt })
  }
  for (const id of ids) {
    const direto = itens.find(i => i.id === id)
    if (direto) empurrar(direto)
    for (const i of itens) {
      if (i.serve?.includes(id) && i.tipo !== 'lex') empurrar(i)
    }
  }
  return out
}

/**
 * Seleciona 2 a 3 sugestões vinculadas ao assunto atual da conversa, nesta ordem:
 * 1) Alternativas e expressões da oportunidade ativa da ficha;
 * 2) Perguntas/reações naturais construídas a partir dos `f.objetos` (e `f.oferece`) ranqueados pelo assunto/falas recentes;
 * 3) Itens do currículo associados aos objetivos/assuntos deste morador (evitando apresentação solta em outro tema);
 * 4) `unidadeAtual` apenas quando o tema for de apresentação/cumprimento ou sem alternativa contextual, e frases gerais por último.
 */
export function sugestoesContextuais(ctx: ContextoSugestoes): Fala[] {
  const { ficha: f, memoria: m, itens } = ctx
  const lang = f.lang
  const latino = ehLatino(lang)
  const out: Fala[] = []
  const vistos = new Set<string>()

  const chaveDe = (orig: string) => normalizar(lang, orig) || orig.trim().toLowerCase()
  const add = (s: Fala | null | undefined, preservarRomVazia = false) => {
    if (!s || out.length >= 3) return
    const orig = (s.orig ?? '').trim()
    const pt = (s.pt ?? '').trim()
    const rom = latino ? '' : (s.rom ?? '').trim()
    if (!orig || (!preservarRomVazia && (!pt || (!latino && !rom)))) return
    const k = chaveDe(orig)
    if (vistos.has(k)) return
    vistos.add(k)
    out.push({ orig, rom, pt })
  }

  for (const s of ctx.existentes ?? []) add(s, true)
  if (out.length >= 3) return out

  const assuntoAtual = (ctx.assunto || m.assuntos[0] || '').trim().toLowerCase()
  const falas = [...(ctx.falasRecentes ?? []), ...m.ultimasFalas]
  const textoRecente = [
    assuntoAtual,
    ctx.entrada ?? '',
    ...falas.map(x => `${x.orig} ${x.pt}`),
    ...m.recentes.slice(-4).map(x => x.texto),
  ].join(' ')
  const textoRecenteNorm = normalizar(lang, textoRecente)
  const textoRecentePt = semAcento(textoRecente.toLowerCase())

  const ops = f.oportunidades ?? []
  const opAtiva = (ctx.adaptacao?.pergunta?.objetivo ? ops.find(o => o.objetivo === ctx.adaptacao!.pergunta!.objetivo) : undefined)
    ?? ops.find(o => falas.some(x => x.orig === o.fechada.orig || x.orig === o.aberta.orig))
    ?? ops[0]

  // 1) Alternativas da oportunidade ativa (e demais oportunidades da ficha)
  if (opAtiva) for (const alt of opAtiva.alternativas) add(alt)
  for (const op of ops) if (op !== opAtiva) for (const alt of op.alternativas) add(alt)

  // 2) Perguntas/reações curtas construídas a partir dos `f.objetos` ranqueados pelo contexto atual
  if (out.length < 3 && f.objetos.length) {
    const turno = Math.abs(ctx.turno ?? m.turnos ?? 0)
    const ranqueados = f.objetos
      .map((o, idx) => ({ o, idx, pts: pontuarObjeto(f, o, opAtiva, textoRecente, textoRecenteNorm, textoRecentePt) }))
      .sort((a, b) => b.pts - a.pts || a.idx - b.idx)
    const temRelevante = ranqueados[0].pts > 0
    const ordenados = temRelevante
      ? ranqueados.map(x => x.o)
      : ranqueados.map((_, i) => ranqueados[(i + turno) % ranqueados.length].o)

    const [o0, o1, o2] = ordenados
    if (o0) {
      if (ofertaDoObjeto(f, o0)) add(falaReacaoOuPedidoObjeto(f, o0, itens))
      else add(falaSobreObjeto(lang, o0))
    }
    if (o1) add(falaOqueObjeto(lang, o1))
    else if (o0) add(falaOqueObjeto(lang, o0))
    if (o2) add(falaReacaoOuPedidoObjeto(f, o2, itens))
    else if (o0) add(falaReacaoOuPedidoObjeto(f, o0, itens))
    // Caso ainda falte (ex.: objeto sem rom ou duplicado com existente), percorre os demais formatos
    for (const o of ordenados) {
      if (out.length >= 3) break
      add(falaSobreObjeto(lang, o))
      add(falaOqueObjeto(lang, o))
      add(falaReacaoOuPedidoObjeto(f, o, itens))
    }
  }

  // 3) Expressões não-lex da oportunidade ativa e itens do currículo dos objetivos/assuntos DESTE morador
  const cansNpc = [...new Set([
    ...(opAtiva ? [opAtiva.objetivo] : []),
    ...ops.map(o => o.objetivo),
    ...(ctx.assuntosNpc ?? []),
    ...(ctx.adaptacao?.objetivos.map(o => o.id) ?? []),
  ])]
  const cansContextuais = cansNpc.filter(id => !ID_APRESENTACAO.test(id))
  const cansApresentacao = cansNpc.filter(id => ID_APRESENTACAO.test(id))
  const ehApresentacao = /^(?:cumprimento|apresenta[çc][ãa]o|sauda[çc][ãa]o|despedida)$/.test(assuntoAtual)

  if (out.length < 3 && opAtiva) {
    const expsNaoLex = opAtiva.expressoes.filter(id => !id.includes('.lex.'))
    for (const s of sugestoesDosObjetivos(itens, expsNaoLex, lang)) {
      if (s.orig.split(/\s+/).length >= 2 || !latino) add(s)
    }
  }
  if (out.length < 3 && cansContextuais.length) {
    for (const s of sugestoesDosObjetivos(itens, cansContextuais, lang)) add(s)
  }

  // 4) unidadeAtual / apresentação só quando o tema é efetivamente apresentação/cumprimento ou não há alternativa contextual
  const semAlternativaContextual = out.length === 0
  if (out.length < 2 && (ehApresentacao || semAlternativaContextual)) {
    if (cansApresentacao.length) {
      for (const s of sugestoesDosObjetivos(itens, cansApresentacao, lang)) add(s)
    }
    if (out.length < 2 && ctx.unidadeAlvos?.length) {
      for (const s of sugestoesDosObjetivos(itens, ctx.unidadeAlvos, lang)) add(s)
    }
  }

  // Garante sempre 2–3 sugestões válidas no idioma (ex.: ficha derivada sem objetos nem unidade)
  if (out.length < 2) {
    const gerais = SUGESTOES_GERAIS[lang] ?? (lang === 'ar' ? SUGESTOES_GERAIS.arz : SUGESTOES_GERAIS.en)
    for (const s of gerais) add(s)
  }

  return out.slice(0, 3)
}
