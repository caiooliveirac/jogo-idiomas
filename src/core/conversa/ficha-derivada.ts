// Ficha derivada: todo morador com cena própria conversa, mesmo sem ficha escrita à mão (sem DOM).
// O motor monta a ficha com o que a cidade já declara: nome, papel, resumo, base de conhecimento e as falas
// da PRIMEIRA cena dele. Ficha autoral sempre vence; a derivada é o piso. Não há "objetos à vista": o motor
// não sabe o que está na mão dele. Capítulos seguintes ficam de fora (podem não ter acontecido com este
// jogador): o que já foi vivido chega por turno, em `enredo`. Sem rede, nunca copia fala da cena: usa falas
// curtas e honestas de quem está ocupado no idioma da cidade.
import { npcProfileFromMap, type NpcKnowledgeProfile } from '../conhecimento.ts'
import type { CityContent, Line, NpcDef } from '../types.ts'
import { falasOcupado } from './local.ts'
import type { Cadencia, Fala, FalasLocais, Ficha } from './tipos.ts'

const TETO_FALAS = 10
/**
 * Fala de cena como fala da conversa. Kyoto, Cairo e Xi'an escrevem a romanização dentro da tradução do A1
 * («romaji» tradução): aqui ela vai para `rom`, para as camadas da conversa (original/romanização/português)
 * ligarem e desligarem cada parte.
 */
function fala(l: { de: string; pt: string }): Fala {
  const m = /^«([^»]+)»\s*(.+)$/s.exec(l.pt.trim())
  return m ? { orig: l.de, rom: m[1].trim(), pt: m[2].trim() } : { orig: l.de, rom: '', pt: l.pt }
}
const curto = (t: string, n = 140) => (t.length > n ? `${t.slice(0, n - 1)}…` : t)
const limpar = (t: string) => t.trim().replace(/\.{2,}/g, '…')
const semPonto = (t: string) => limpar(t).replace(/[.。…]+$/, '')

const TOM_LACONICO = /lac[oô]nic[oa]|poucas palavras|\bcalad[oa]\b|\bsec[oa]\b/i
const TOM_CONTADOR = /\bcontador[a]?\b|hist[oó]rias|casos|expansiv[oa]|falante/i

const ASSUNTO_TOPICO: Record<string, string> = {
  lugar: 'lugares, ruas e cantos da cidade',
  preco: 'comércio local, preços e o movimento das bancas e lojas',
  pessoa: 'vizinhos, fregueses e histórias de quem passa por ali',
  profissao: 'o próprio ofício e o trabalho de quem vive no bairro',
  pista: 'novidades e detalhes do que anda acontecendo pela redondeza',
  viagem: 'caminhos, transporte e dicas para quem está visitando',
  costume: 'costumes, comida, festas e o jeito de viver na cidade',
}

/** Falas locais honestas para o piso derivado (6 idiomas): nunca repetem falas da cena. */
const LOCAL_DERIVADA: Record<string, Omit<FalasLocais, 'outro'>> = {
  en: {
    saudacao: [
      { orig: 'Hello! Sorry, I’m a bit busy just now — we can chat properly later.', rom: '', pt: 'Olá! Desculpe, estou um pouco ocupado agora — conversamos direito depois.' },
      { orig: 'Hi there! Bit tied up at the moment, catch me in a few minutes.', rom: '', pt: 'Oi! Estou um pouco enrolado no momento, fala comigo em alguns minutos.' },
    ],
    retorno: [
      { orig: 'Good to see you again! Still a bit busy right now, sorry.', rom: '', pt: 'Bom ver você de novo! Ainda estou um pouco ocupado agora, desculpe.' },
    ],
    obrigado: [{ orig: 'No bother at all!', rom: '', pt: 'Por nada!' }],
    naoEntendi: [{ orig: 'Sorry? Could you say that again, please?', rom: '', pt: 'Desculpe? Pode repetir, por favor?' }],
    despedida: [{ orig: 'See you later! Take care.', rom: '', pt: 'Até mais! Se cuida.' }],
    pergunta: [{ orig: 'Is it something quick, or shall we chat later?', rom: '', pt: 'É algo rápido, ou conversamos depois?' }],
  },
  de: {
    saudacao: [
      { orig: 'Hallo! Tut mir leid, ich habe gerade viel zu tun — sprechen wir später weiter.', rom: '', pt: 'Olá! Desculpe, estou bem ocupado agora — conversamos mais tarde.' },
      { orig: 'Guten Tag! Ich bin im Moment kurz angebunden, aber später gern.', rom: '', pt: 'Bom dia! Estou com pressa neste momento, mas depois com prazer.' },
    ],
    retorno: [
      { orig: 'Schön, Sie wiederzusehen! Leider bin ich gerade noch beschäftigt.', rom: '', pt: 'Bom ver você de novo! Infelizmente ainda estou ocupado agora.' },
    ],
    obrigado: [{ orig: 'Gern geschehen!', rom: '', pt: 'De nada!' }],
    naoEntendi: [{ orig: 'Wie bitte? Können Sie das noch einmal sagen?', rom: '', pt: 'Como? Pode dizer de novo?' }],
    despedida: [{ orig: 'Tschüss, bis später!', rom: '', pt: 'Tchau, até mais!' }],
    pergunta: [{ orig: 'Geht es ganz kurz, oder sprechen wir später?', rom: '', pt: 'É bem rapidinho, ou conversamos depois?' }],
  },
  fr: {
    saudacao: [
      { orig: 'Bonjour ! Désolé, je suis un peu occupé là — on en reparle plus tard.', rom: '', pt: 'Olá! Desculpe, estou um pouco ocupado agora — conversamos mais tarde.' },
      { orig: 'Salut ! Je n’ai pas trop le temps en ce moment, mais à tout à l’heure.', rom: '', pt: 'Oi! Não tenho muito tempo agora, mas até daqui a pouco.' },
    ],
    retorno: [
      { orig: 'Content de vous revoir ! Je suis encore un peu pris là, pardon.', rom: '', pt: 'Que bom ver você de novo! Ainda estou um pouco ocupado agora, perdão.' },
    ],
    obrigado: [{ orig: 'Avec plaisir !', rom: '', pt: 'De nada!' }],
    naoEntendi: [{ orig: 'Pardon ? Vous pouvez répéter, s’il vous plaît ?', rom: '', pt: 'Perdão? Pode repetir, por favor?' }],
    despedida: [{ orig: 'Au revoir, à plus tard !', rom: '', pt: 'Tchau, até mais!' }],
    pergunta: [{ orig: 'C’est rapide, ou on en discute plus tard ?', rom: '', pt: 'É rapidinho, ou conversamos depois?' }],
  },
  ja: {
    saudacao: [
      { orig: 'こんにちは！すみません、今ちょっと手が離せません。またあとで話しましょう。', rom: 'Konnichiwa! Sumimasen, ima chotto te ga hanasemasen. Mata ato de hanashimashō.', pt: 'Olá! Desculpe, agora estou sem tempo livre. Vamos conversar mais tarde.' },
      { orig: 'こんにちは！今少し急いでいます。またあとで声をかけてくださいね。', rom: 'Konnichiwa! Ima sukoshi isoide imasu. Mata ato de koe o kakete kudasai ne.', pt: 'Olá! Estou um pouco apressado agora. Pode falar comigo de novo depois.' },
    ],
    retorno: [
      { orig: 'また会いましたね！ごめんなさい、今もちょっとバタバタしています。', rom: 'Mata aimashita ne! Gomen nasai, ima mo chotto batabata shite imasu.', pt: 'Nos encontramos de novo! Desculpe, ainda estou um pouco na correria.' },
    ],
    obrigado: [{ orig: 'いいえ、どういたしまして。', rom: 'Īe, dō itashimashite.', pt: 'Imagina, de nada.' }],
    naoEntendi: [{ orig: 'すみません、もういちどおねがいします。', rom: 'Sumimasen, mō ichido onegai shimasu.', pt: 'Desculpe, pode repetir, por favor?' }],
    despedida: [{ orig: 'またあとでね！さようなら。', rom: 'Mata ato de ne! Sayōnara.', pt: 'Até mais! Tchau.' }],
    pergunta: [{ orig: '急ぎのことですか？それともあとで話しましょうか？', rom: 'Isogi no koto desu ka? Soretomo ato de hanashimashō ka?', pt: 'É algo urgente, ou conversamos mais tarde?' }],
  },
  zh: {
    saudacao: [
      { orig: '你好！不好意思，我现在有点儿忙，等会儿再聊吧。', rom: 'Nǐ hǎo! Bù hǎoyìsi, wǒ xiànzài yǒudiǎnr máng, děnghuìr zài liáo ba.', pt: 'Olá! Desculpe, estou um pouco ocupado agora, conversamos daqui a pouco.' },
      { orig: '你好！这会儿手头有点事，回头再慢慢聊。', rom: 'Nǐ hǎo! Zhèhuìr shǒutóu yǒudiǎn shì, huítóu zài mànmàn liáo.', pt: 'Olá! Estou resolvendo umas coisas agora, depois conversamos com calma.' },
    ],
    retorno: [
      { orig: '又见面啦！抱歉，我现在还是有点儿忙。', rom: 'Yòu jiànmiàn la! Bàoqiàn, wǒ xiànzài háishì yǒudiǎnr máng.', pt: 'Nos encontramos de novo! Desculpe, ainda estou um pouco ocupado agora.' },
    ],
    obrigado: [{ orig: '不客气！', rom: 'Bú kèqi!', pt: 'De nada!' }],
    naoEntendi: [{ orig: '对不起，请再说一次。', rom: 'Duìbuqǐ, qǐng zài shuō yí cì.', pt: 'Desculpe, diga de novo, por favor.' }],
    despedida: [{ orig: '回头见！再见！', rom: 'Huítóu jiàn! Zàijiàn!', pt: 'Até daqui a pouco! Tchau!' }],
    pergunta: [{ orig: '有急事吗？不然等会儿再聊吧？', rom: 'Yǒu jíshì ma? Bùrán děnghuìr zài liáo ba?', pt: 'É urgente? Senão conversamos daqui a pouco?' }],
  },
  arz: {
    saudacao: [
      { orig: 'أهلا! معلش، أنا مشغول شوية دلوقتي — نتكلم بعدين على رواقة.', rom: 'Ahlan! Maʿleš, ana mašġūl šwayya dilwaʾti — nitkallim baʿdēn ʿala rawāʾa.', pt: 'Olá! Desculpe, estou um pouco ocupado agora — conversamos depois com calma.' },
      { orig: 'أهلا بيك! آسف، معنديش وقت دلوقتي، ارجعلي كمان شوية.', rom: 'Ahlan bīk! Āsif, maʿandīš waʾt dilwaʾti, irgaʿli kamān šwayya.', pt: 'Bem-vindo! Desculpe, estou sem tempo agora, volta daqui a pouco.' },
    ],
    retorno: [
      { orig: 'أهلا تاني! معلش، لسه مشغول شوية دلوقتي.', rom: 'Ahlan tāni! Maʿleš, lissa mašġūl šwayya dilwaʾti.', pt: 'Olá de novo! Desculpe, ainda estou um pouco ocupado agora.' },
    ],
    obrigado: [{ orig: 'العفو، تحت أمرك!', rom: 'Il-ʿafw, taḥt amrak!', pt: 'De nada, às ordens!' }],
    naoEntendi: [{ orig: 'إيه؟ تاني، لو سمحت.', rom: 'Ēh? Tāni, law samaḥt.', pt: 'Hã? De novo, por favor.' }],
    despedida: [{ orig: 'مع السلامة، أشوفك بعدين!', rom: 'Maʿa is-salāma, ašūfak baʿdēn!', pt: 'Tchau, te vejo depois!' }],
    pergunta: [{ orig: 'حاجة سريعة، ولا نتكلم بعد شوية؟', rom: 'Ḥāga sarīʿa, walla nitkallim baʿd šwayya?', pt: 'É algo rápido, ou conversamos daqui a pouco?' }],
  },
}

function localDerivada(lang: string): FalasLocais {
  const b = LOCAL_DERIVADA[lang] ?? (lang === 'ar' ? LOCAL_DERIVADA.arz : LOCAL_DERIVADA.en)
  const copiar = (xs: Fala[]) => xs.map(x => ({ ...x }))
  return {
    saudacao: copiar(b.saudacao),
    retorno: copiar(b.retorno),
    obrigado: copiar(b.obrigado),
    naoEntendi: copiar(b.naoEntendi),
    outro: falasOcupado(lang),
    despedida: copiar(b.despedida),
    pergunta: copiar(b.pergunta),
  }
}

/**
 * Falas do próprio morador na primeira cena: as que todo jogador ouve (sem condição) e as respostas dele às
 * escolhas sem condição. Fala condicionada a flag é de outro fio e pode não ter acontecido; só entra se não
 * houver nenhuma incondicional.
 */
function falasDaCena(city: CityContent, n: NpcDef): Line[] {
  const cena = n.node ? city.dialog.A1[n.node] : undefined
  if (!cena) return []
  const dele = (ls: readonly Line[]) => ls.filter(l => l.who === n.who && l.de.trim())
  const linhas = dele(cena.lines)
  const livres = [...linhas.filter(l => !l.if), ...dele(cena.choices.filter(c => !c.if).flatMap(c => c.reply ?? []).filter(l => !l.if))]
  const todas = livres.length ? livres : linhas
  return todas.filter((l, i) => todas.findIndex(x => x.de === l.de) === i)
}

/**
 * Ficha montada pelo motor para um morador sem ficha autoral. null = este morador não conversa livre:
 * conduzido por atividade (ela decide quando ele fala) ou sem cena própria de onde tirar a voz.
 */
export function fichaDerivada(city: CityContent, n: NpcDef, perfil?: NpcKnowledgeProfile): Ficha | null {
  if (n.atividade || !n.node) return null
  const falas = falasDaCena(city, n)
  if (!falas.length) return null
  // Rótulo do falante pode trazer o papel depois de " · " ("Naoko · vizinha"): o nome é a primeira parte.
  const [nome, ...rotulo] = (city.speakers[n.who] ?? perfil?.name ?? n.id).split(' · ')
  const limites = (perfil?.limits ? [perfil.limits].flat() : []).map(semPonto).filter(Boolean).map(x => `${x}.`)
  const texto = falas.map(l => `${l.de} ${l.pt}`).join(' ')
  const outros = Object.entries(city.speakers)
    .filter(([who, r]) => who !== n.who && r && texto.includes(r.replace(/\s*[(（·].*$/, '').trim()))
    .map(([, r]) => r!)
  const nomeCidade = city.name.split(' · ')[0].trim()
  const prof = semPonto(perfil?.profession ?? n.role ?? rotulo.join(' · ') ?? '')
  const resumo = n.summary ? semPonto(n.summary) : ''
  const lugar = perfil?.place ? semPonto(perfil.place) : ''
  const tom = perfil?.tone ? semPonto(perfil.tone) : ''
  const estiloVozBruto = perfil?.voiceStyle ? semPonto(perfil.voiceStyle) : ''
  const estiloVoz = estiloVozBruto.replace(/^(?:lac[oô]nic[oa]|contador[a]?|perguntador[a]?)[,;:]\s*/i, '') || estiloVozBruto
  const topicos = (perfil?.knownTopics ?? []).map(t => ASSUNTO_TOPICO[t]).filter((x): x is string => Boolean(x))
  const partesQuem = [
    prof,
    resumo && resumo !== prof ? resumo : '',
    lugar && !`${prof} ${resumo}`.toLowerCase().includes(lugar.toLowerCase()) ? `Fica em ${lugar}, ${nomeCidade}` : '',
  ].filter(Boolean)
  const cadencia: Cadencia = tom && TOM_LACONICO.test(tom)
    ? 'lacônico'
    : (falas.length >= 6 || (tom && TOM_CONTADOR.test(tom)))
      ? 'contador'
      : 'perguntador'
  const gostos = [
    ...(prof ? [`O próprio trabalho e dia a dia (${curto(prof, 100)}).`] : []),
    ...(lugar ? [`O movimento e o ambiente de ${lugar}, em ${nomeCidade}.`] : []),
    ...(topicos.length ? [`Conversar sobre ${topicos.join(', ')}.`] : []),
    `A vida cotidiana, a comida, os costumes e os lugares de ${nomeCidade}.`,
  ]
  const opinioes = [
    `Tem opiniões próprias de quem vive de verdade em ${nomeCidade} (sobre o bairro, o clima, comida, rotina e visitantes), coerentes com seu ofício e seu temperamento.`,
    ...(lugar ? [`Conhece bem ${lugar} e sabe dizer o que vale a pena por perto ou o que evitar.`] : []),
    ...(resumo ? [`Mantém coerência com o que vive no dia a dia (${curto(resumo, 120)}) e com o que disse nas cenas.`] : []),
    'Quando forma uma opinião nova na conversa, mantém coerência com ela nos turnos seguintes.',
  ]
  const improvisavel = [
    `Detalhes reais do cotidiano em ${nomeCidade}: comida local, costumes, lugares por perto, estações do ano e histórias do bairro.`,
    `Rotina do próprio trabalho${lugar ? ` em ${lugar}` : ''}, movimento da rua e pequenas histórias do dia.`,
    'Preferências pessoais (comida, clima, horários, cantos favoritos da cidade) e dicas práticas para quem está visitando.',
    ...(topicos.length ? [`Assuntos que domina no dia a dia: ${topicos.join('; ')}.`] : []),
  ]
  const desconhece = [
    ...limites,
    ...(limites.some(x => /portugu[eê]s/i.test(x)) ? [] : ['Português: só entende o idioma da cidade.']),
    `Fatos do enredo, segredos de missões ou acontecimentos futuros do jogo que não estão nesta ficha nem no contexto (isso nunca inventa). Sobre o mundo real — cotidiano, cultura, comida, lugares e história local de ${nomeCidade} — sabe o que um morador real dessa cidade saberia e pode responder de verdade.`,
  ]
  const estiloEnsino = cadencia === 'lacônico'
    ? 'direto ao ponto, com exemplos curtos e práticos'
    : cadencia === 'contador'
      ? 'com pequenas histórias do dia a dia, comparações vivas e variações usadas na rua'
      : 'paciente e curioso, propondo variações úteis e convidando o visitante a experimentar a frase'
  const contextoEnsino = prof
    ? `partindo de situações reais do próprio ofício (${curto(prof, 90)})`
    : lugar
      ? `usando cenas reais de ${lugar}`
      : `usando situações do cotidiano de ${nomeCidade}`
  const jeitoDeEnsinar = `Ensina ${estiloEnsino}, ${contextoEnsino}${tom ? `, mantendo o tom ${tom.toLowerCase()}` : ''}; mostra como se fala de verdade em ${nomeCidade} e sugere jeitos alternativos de dizer a mesma coisa.`
  return {
    id: n.id, nome, cidade: city.id, lang: city.lang, derivada: true, cenaPrimeiro: true,
    quem: partesQuem.length ? `${partesQuem.join('. ')}.` : `Morador de ${nomeCidade}; o jogador conhece este morador da cena em que diz: ${curto(semPonto(fala(falas[0]).pt))}.`,
    personalidade: tom
      ? `${tom}; mantém esse temperamento e a atitude das cenas, respondendo com interesse genuíno.`
      : resumo
        ? `A que aparece no próprio perfil (${curto(resumo, 140)}) e nas cenas: mantém esse temperamento com naturalidade.`
        : 'A que aparece nas falas das cenas abaixo: mantém esse temperamento com naturalidade, sem caricatura.',
    jeitoDeFalar: estiloVoz
      ? `${estiloVoz}. Mantém o mesmo registro e tratamento (formal ou informal) das falas das cenas, falando com naturalidade e detalhes concretos.`
      : 'Mantém o mesmo registro, tratamento (formal ou informal) e expressões naturais das falas das cenas, respondendo com conteúdo útil e concreto.',
    jeitoDeEnsinar,
    cadencia,
    humor: tom ? `Natural e coerente com o temperamento (${tom}).` : 'Natural e coerente com as falas das cenas.',
    gostos,
    opinioes,
    relacoes: outros.length ? outros.map(o => `Conhece ${o} (fala dessa pessoa na própria cena).`) : ['Vizinhos e fregueses do lugar; sem parente declarado (não invente).'],
    fatos: [
      ...(lugar ? [`Fica em: ${lugar}.`] : []),
      ...falas.slice(0, TETO_FALAS).map(l => `Disse ao jogador na própria cena: «${curto(limpar(l.de))}» (${curto(limpar(fala(l).pt))})`),
    ],
    improvisavel,
    desconhece,
    curiosidades: ['De onde o jogador vem.', 'O que ele veio fazer na cidade.', 'O que ele já conheceu ou gostou por aqui.'],
    motivo: 'Já conversou com o jogador numa cena da cidade e gosta de conversar com quem se interessa pelo idioma e pela vida local.',
    rotina: { manha: `no ponto de sempre${lugar ? ` (${lugar})` : ''}, começando o dia`, tarde: 'no mesmo ponto, no movimento da tarde', noite: 'encerrando o dia, com mais tempo para conversar' },
    objetos: [],
    encontros: [],
    local: localDerivada(city.lang),
  }
}

/**
 * Todas as fichas de uma cidade: as autorais como estão, mais uma derivada para cada morador que ainda não
 * tem. É o registro único que jogo e servidor consultam (os dois precisam chegar à mesma ficha).
 */
export function fichasDaCidade(city: CityContent, autorais: Readonly<Record<string, Ficha>> = {}, perfis: Readonly<Record<string, NpcKnowledgeProfile>> = {}): Record<string, Ficha> {
  const out: Record<string, Ficha> = {}
  for (const n of city.npcs) {
    if (autorais[n.id] || out[n.id]) continue
    const perfil = npcProfileFromMap(perfis, city.id, n.id)
    const f = fichaDerivada(city, n, perfil)
    if (f) out[n.id] = f
  }
  return { ...out, ...autorais }
}
