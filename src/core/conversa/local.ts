// Conversa local: quando a API não responde (sem rede, teto de gasto, erro), o morador continua conversando
// com falas da ficha e regras simples. Mais pobre, mas utilizável, e registra evidência do mesmo jeito.
import type { ItemCurriculo } from '../curriculo.ts'
import { contemPalavras, ehFormaAr, ehLatino, grafiaAr, normalizar, palavrasAr, normalizarLatino, parecePortuguesBr, pinyinCompativel, temTomPinyin } from './escrita.ts'
import {
  avaliarTurnoTarefa,
  falaDeItem,
  progressoTarefasVazio,
  reencontroAtivoParaNpc,
  selecionarAparteTarefa,
  temPalavraErrado,
  type AvaliacaoTurnoTarefa,
  type InstanciaTarefa,
  type ProgressoTarefas,
  type ReencontroAgendado,
  type ReencontroTarefa,
} from './tarefa.ts'
import type { Adaptacao, Fala, Ficha, MemoriaNpc, RespostaNpc } from './tipos.ts'

const tem = (t: string, ...xs: string[]) => xs.some(x => t.includes(x))
const sorteio = <T>(xs: T[], semente: number) => xs[Math.abs(semente) % xs.length]

/**
 * Três variantes curtas, nos 6 idiomas: o morador não consegue responder bem àquilo agora
 * e convida a perguntar de novo em um momento. O ramo final do modo local escolhe uma
 * que ainda não esteja em `ultimasFalas` (a lista cheia só volta se todas já foram ditas).
 * `rom` fica vazio nos latinos e preenchido em ja/zh/arz.
 */
export const FALAS_OCUPADO: Record<string, readonly Fala[]> = {
  en: [
    { orig: 'Sorry, I can’t answer that well just now. Ask me again in a minute!', rom: '', pt: 'Desculpe, não consigo responder bem a isso agora. Pergunta de novo daqui a um minuto!' },
    { orig: 'I haven’t a good answer for that at the moment. Ask me again in a bit!', rom: '', pt: 'Não consigo responder bem a isso neste momento. Pergunta de novo daqui a pouco!' },
    { orig: 'I can’t answer that properly right now. Come back and ask me again shortly!', rom: '', pt: 'Não consigo responder bem a isso agora. Volta e pergunta de novo daqui a pouco!' },
  ],
  de: [
    { orig: 'Entschuldigung, das kann ich gerade nicht gut beantworten. Frag mich gleich noch einmal!', rom: '', pt: 'Desculpe, não consigo responder bem a isso agora. Pergunta de novo daqui a pouco!' },
    { orig: 'Tut mir leid, darauf kann ich im Moment nicht gut antworten. Frag mich später noch einmal!', rom: '', pt: 'Sinto muito, não consigo responder bem a isso neste momento. Pergunta de novo mais tarde!' },
    { orig: 'Das beantworte ich gerade nicht gut. Frag mich in einem Moment noch einmal!', rom: '', pt: 'Não consigo responder bem a isso agora. Pergunta de novo daqui a um momento!' },
  ],
  fr: [
    { orig: 'Désolé, je ne peux pas bien répondre à ça maintenant. Redemandez-moi dans un moment !', rom: '', pt: 'Desculpe, não consigo responder bem a isso agora. Pergunta de novo daqui a um momento!' },
    { orig: 'Pardon, je n’ai pas une bonne réponse pour ça en ce moment. Reposez-moi la question tout à l’heure !', rom: '', pt: 'Perdão, não consigo responder bem a isso neste momento. Pergunta de novo daqui a pouco!' },
    { orig: 'Je ne saurais pas bien répondre à ça maintenant. Redemandez-moi un peu plus tard !', rom: '', pt: 'Não consigo responder bem a isso agora. Pergunta de novo um pouco mais tarde!' },
  ],
  ja: [
    { orig: 'すみません、今それにはうまく答えられません。またあとで聞いてください。', rom: 'Sumimasen, ima sore ni wa umaku kotaeraremasen. Mata ato de kiite kudasai.', pt: 'Desculpe, agora não consigo responder bem a isso. Pergunte de novo mais tarde.' },
    { orig: 'ごめんなさい、今はうまく答えられません。少ししたらもう一度聞いてください。', rom: 'Gomen nasai, ima wa umaku kotaeraremasen. Sukoshi shitara mō ichido kiite kudasai.', pt: 'Desculpe, agora não consigo responder bem. Daqui a pouco pergunte de novo.' },
    { orig: '今それにはうまく答えられないんです。またあとで聞いてくれますか。', rom: 'Ima sore ni wa umaku kotaerarenai n desu. Mata ato de kiite kuremasu ka.', pt: 'Agora não consigo responder bem a isso. Pode perguntar de novo mais tarde?' },
  ],
  zh: [
    { orig: '不好意思，这个我现在答不好。过一会儿再问我吧。', rom: 'Bù hǎoyìsi, zhège wǒ xiànzài dá bù hǎo. Guò yíhuìr zài wèn wǒ ba.', pt: 'Desculpe, isso eu não consigo responder bem agora. Pergunta de novo daqui a pouco.' },
    { orig: '抱歉，这会儿我答不好这个。等一下再问我一次吧。', rom: 'Bàoqiàn, zhèhuìr wǒ dá bù hǎo zhège. Děng yíxià zài wèn wǒ yí cì ba.', pt: 'Desculpe, agora não consigo responder bem a isso. Daqui a pouco pergunta de novo.' },
    { orig: '真对不起，这个我现在说不好。过一会儿再来问我吧。', rom: 'Zhēn duìbuqǐ, zhège wǒ xiànzài shuō bù hǎo. Guò yíhuìr zài lái wèn wǒ ba.', pt: 'Desculpe mesmo, isso eu não consigo responder bem agora. Volta daqui a pouco e pergunta de novo.' },
  ],
  arz: [
    { orig: 'معلش، مش قادر أجاوب على ده كويس دلوقتي. اسألني تاني كمان شوية!', rom: 'Maʿleš, miš ʾādir aǧāwib ʿala da kuwayyis dilwaʾti. Isʾalni tāni kamān šwayya!', pt: 'Desculpe, não consigo responder bem a isso agora. Pergunta de novo daqui a pouco!' },
    { orig: 'آسف، دلوقتي مش هعرف أرد على ده كويس. ارجعلي بعد شوية واسأل تاني!', rom: 'Āsif, dilwaʾti miš haʿraf arudd ʿala da kuwayyis. Irgaʿli baʿd šwayya w-isʾal tāni!', pt: 'Desculpe, agora não consigo responder bem a isso. Volta daqui a pouco e pergunta de novo!' },
    { orig: 'معلش، الإجابة دي مش هتطلع كويسة دلوقتي. اسألني تاني بعد شوية.', rom: 'Maʿleš, il-igāba di miš hatṭlaʿ kuwayyisa dilwaʾti. Isʾalni tāni baʿd šwayya.', pt: 'Desculpe, não consigo responder bem a isso agora. Pergunta de novo daqui a pouco.' },
  ],
}

export function falasOcupado(lang: string): Fala[] {
  const xs = FALAS_OCUPADO[lang] ?? (lang === 'ar' ? FALAS_OCUPADO.arz : FALAS_OCUPADO.en)
  return xs.map(f => ({ ...f }))
}

/** Chaves da fala dita (orig e rom). O pt é só glosa e não entra: em ja ele viraria kana e colidiria à toa. */
function chavesFala(lang: string, f: Fala): string[] {
  return [f.orig, f.rom].map(s => normalizar(lang, s)).filter(Boolean)
}

/**
 * Variantes de ocupado que ainda não aparecem em `ultimasFalas`.
 * Se todas já foram ditas, volta a lista cheia (sempre há uma fala para devolver).
 */
function poolOcupado(lang: string, ultimas: readonly Fala[]): readonly Fala[] {
  const todas = FALAS_OCUPADO[lang] ?? (lang === 'ar' ? FALAS_OCUPADO.arz : FALAS_OCUPADO.en)
  const ditas = new Set(ultimas.flatMap(f => chavesFala(lang, f)))
  const livres = todas.filter(f => chavesFala(lang, f).every(n => !ditas.has(n)))
  return livres.length ? livres : todas
}

function marcarLimite(r: RespostaNpc): RespostaNpc & { limiteLocal: true } {
  return { ...r, limiteLocal: true }
}

function base(over: Partial<RespostaNpc>): RespostaNpc {
  return { fala: [], sentido: '', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: '', acao: 'nenhuma', item: '', resolveu: [], ...over }
}

export interface EntradaTarefaLocal {
  modo: 'execucao' | 'fechamento' | 'reencontro'
  instancia: InstanciaTarefa
  progresso?: ProgressoTarefas
  /** True quando o jogador apenas abriu a conversa (sem fala enviada). */
  abrir?: boolean
  /** Gesto de apontar usado na rota mínima. */
  apontou?: boolean
  /** O jogador selecionou uma escolha guiada. */
  usouEscolha?: boolean
  /** O jogador recorreu a ajuda antes deste turno. */
  usouAjuda?: boolean
  /** O jogador encerrou sem notar o troco errado. */
  semNotar?: boolean
  /** Encerramento voluntário da conversa depois do problema no fechamento. */
  encerrarFechamento?: boolean
  /** Sugestões efetivamente abertas pelo jogador antes de escrever. */
  sugestoesMostradas?: readonly Fala[]
  /** Reencontro ativo (Fase 5), quando já resolvido. */
  reencontro?: ReencontroAgendado | ReencontroTarefa | null
  /** Avaliação da Fase 3/4 já computada pelo chamador (`turno.ts`), evitando recomputar. */
  avaliacao?: AvaliacaoTurnoTarefa
}

export interface EntradaLocal {
  ficha: Ficha; memoria: MemoriaNpc; entrada: string; turno: number; sugestoes: Fala[]; itens: readonly ItemCurriculo[]
  /** Pergunta na medida do perfil do idioma (adaptacao.ts): a mesma regra do contexto do modelo. */
  pergunta?: { fala: Fala; simples: Fala }
  adaptacao?: Adaptacao
  assuntosNpc?: readonly string[]
  unidadeAlvos?: readonly string[]
  /** Missão-tarefa comunicativa orientada a dados (Fase 3 execução ou Fase 5 reencontro). */
  tarefa?: EntradaTarefaLocal
}

export interface ContextoSugestoes {
  ficha: Ficha
  itens: readonly ItemCurriculo[]
  ultimasFalas?: readonly Fala[]
  assunto?: string
  entrada?: string
  adaptacao?: Adaptacao
  assuntosNpc?: readonly string[]
  unidadeAlvos?: readonly string[]
  existentes?: readonly Fala[]
  abrir?: boolean
}

function sugestoesTarefa(inst: InstanciaTarefa, etapa: 'pedido' | 'troco' | 'variacao' | 'pos_problema', fallback: Fala[]): Fala[] {
  if (etapa === 'pedido') {
    return [inst.rotas.completa.fala, inst.rotas.curta.fala, inst.rotas.minima.fala]
  }
  const out: Fala[] = []
  const vistas = new Set<string>()
  const add = (fala: Fala) => {
    const k = normalizar(inst.lang, fala.orig)
    if (!k || vistas.has(k)) return
    vistas.add(k)
    out.push({ orig: fala.orig, rom: fala.rom, pt: fala.pt })
  }
  if (etapa === 'variacao') {
    for (const item of inst.variacao?.aceita ?? []) add(falaDeItem(item))
    return (out.length ? out : fallback).slice(0, 3)
  }
  if (etapa === 'pos_problema') {
    for (const item of inst.conversaPosProblema?.expressoesEsperadas ?? []) add(falaDeItem(item))
    return (out.length ? out : fallback).slice(0, 3)
  }
  for (const e of inst.expressoes) if (e.papel === 'troco') add(e)
  for (const a of inst.alternativasValidas) if (a.intencao === 'troco') add(a)
  for (const e of inst.expressoes) if (e.papel === 'preco') add(e)
  return (out.length ? out : fallback).slice(0, 3)
}

/** Resposta local orientada a dados para qualquer `InstanciaTarefa` (zero hardcoding de cidade ou NPC). */
function respostaLocalTarefa(e: EntradaLocal, t: EntradaTarefaLocal): RespostaNpc | null {
  const inst = t.instancia
  const L = e.ficha.local
  const fallbackSug = e.sugestoes.slice(0, 3)

  if (t.modo === 'reencontro') {
    const re = t.reencontro
      ?? (t.progresso ? reencontroAtivoParaNpc(t.progresso, e.ficha.id, { tarefaId: inst.id }) : null)
      ?? inst.reencontro.find(r => r.npc === e.ficha.id)
      ?? null
    if (!re) return null
    const sugRe = sugestoesTarefa(inst, 'troco', fallbackSug)
    const ensinoRe = selecionarAparteTarefa(inst, 'reencontro')
    const entradaLimpa = e.entrada.trim()
    if (t.abrir || !entradaLimpa) {
      const saud = sorteio(e.memoria.visitas > 1 && L.retorno.length ? L.retorno : L.saudacao, e.turno)
      return base({
        fala: saud && !temPalavraErrado(saud) ? [saud, re.fala] : [re.fala],
        ensino: ensinoRe,
        sentido: 'reencontro de tarefa',
        assunto: inst.titulo,
        sugestoes: sugRe,
      })
    }
    if (/^(?:[?.]+|hmm+|uh+|eh+|não entendi|nao entendi|ajuda|socorro)$/i.test(entradaLimpa)) {
      return base({
        fala: [re.fala],
        entendeu: false,
        ensino: ensinoRe,
        sentido: 'repetiu reencontro sem dizer errado',
        assunto: inst.titulo,
        sugestoes: sugRe,
      })
    }
    const resposta = re.respostaLocal ?? sorteio(L.outro, e.turno)
    return base({
      fala: [resposta && !temPalavraErrado(resposta) ? resposta : re.fala],
      ensino: ensinoRe,
      sentido: 'respondeu ao reencontro',
      assunto: inst.titulo,
      sugestoes: sugRe,
    })
  }

  const sugPedido = sugestoesTarefa(inst, 'pedido', fallbackSug)
  const sugTroco = sugestoesTarefa(inst, 'troco', fallbackSug)
  const sugVariacao = sugestoesTarefa(inst, 'variacao', fallbackSug)
  const sugPos = sugestoesTarefa(inst, 'pos_problema', fallbackSug)
  const estadoAtual = t.progresso?.tarefas[inst.id]
  const emFechamentoConversa = t.modo === 'fechamento'
    || (estadoAtual?.fase === 'fechamento' && estadoAtual?.fechamentoEtapa === 'conversa')

  if (t.abrir) {
    if (emFechamentoConversa && inst.conversaPosProblema) {
      return base({
        fala: [inst.conversaPosProblema.fala],
        ensino: selecionarAparteTarefa(inst, 'fechamento'),
        sentido: 'conversa pós-problema no fechamento',
        assunto: inst.conversaPosProblema.assunto,
        sugestoes: sugPos,
        acao: 'nenhuma',
      })
    }
    if ((estadoAtual?.execucao.emVariacao || estadoAtual?.execucao.etapa === 'variacao') && inst.variacao) {
      return base({
        fala: [inst.variacao.fala],
        ensino: selecionarAparteTarefa(inst, 'variacao'),
        sentido: `variação da tarefa (${inst.variacao.elemento})`,
        assunto: inst.titulo,
        sugestoes: sugVariacao,
        acao: 'nenhuma',
      })
    }
    if (estadoAtual?.execucao.etapa === 'troco') {
      return base({
        fala: [inst.falasObstaculo.entregaTrocoErrado], ensino: selecionarAparteTarefa(inst, 'troco'),
        sentido: 'conferência do troco', assunto: inst.titulo, sugestoes: sugTroco,
      })
    }
    return base({
      fala: [inst.falasObstaculo.abertura.orig ? inst.falasObstaculo.abertura : sorteio(L.saudacao, e.turno)],
      ensino: selecionarAparteTarefa(inst, 'pedido'),
      sentido: 'abertura da tarefa',
      assunto: inst.titulo,
      sugestoes: sugPedido,
    })
  }
  const av = t.avaliacao ?? avaliarTurnoTarefa(t.progresso ?? progressoTarefasVazio(), inst, {
    entrada: e.entrada,
    apontou: t.apontou,
    usouEscolha: t.usouEscolha,
    usouAjuda: t.usouAjuda,
    aceitarTroco: t.semNotar,
    encerrarFechamento: t.encerrarFechamento,
    sugestoesMostradas: t.sugestoesMostradas,
    itens: e.itens,
  })
  if (av.evento === 'variacao_iniciada') {
    return base({
      fala: [av.falaNpc],
      ensino: av.aparte ?? selecionarAparteTarefa(inst, 'variacao'),
      sentido: `iniciou variação (${inst.variacao?.elemento ?? 'mudança'})`,
      assunto: inst.titulo,
      sugestoes: sugVariacao,
      acao: 'nenhuma',
    })
  }
  if (av.evento === 'variacao_concluida') {
    if (av.estado.fase === 'fechamento' && av.estado.fechamentoEtapa === 'conversa') {
      return base({
        fala: inst.variacao?.respostaLocal ? [inst.variacao.respostaLocal, av.falaNpc] : [av.falaNpc],
        ensino: av.aparte ?? selecionarAparteTarefa(inst, 'fechamento'),
        sentido: 'concluiu variação e iniciou conversa pós-problema',
        assunto: inst.conversaPosProblema?.assunto ?? inst.titulo,
        sugestoes: sugPos,
        acao: 'nenhuma',
      })
    }
    if (av.estado.execucao.etapa === 'troco') {
      return base({
        fala: [av.falaNpc],
        ensino: av.aparte ?? selecionarAparteTarefa(inst, 'troco'),
        sentido: 'concluiu variação e seguiu para conferência',
        assunto: inst.titulo,
        sugestoes: sugTroco,
        acao: 'nenhuma',
      })
    }
    return base({
      fala: [av.falaNpc],
      ensino: av.aparte ?? selecionarAparteTarefa(inst, 'variacao'),
      sentido: `concluiu variação (${av.qualidade ?? 'comAjuda'})`,
      assunto: inst.titulo,
      sugestoes: fallbackSug,
      acao: 'nenhuma',
    })
  }
  if (av.evento === 'pos_problema_continuacao') {
    return base({
      fala: [av.falaNpc],
      ensino: av.aparte ?? selecionarAparteTarefa(inst, 'fechamento'),
      sentido: 'continuou conversa depois do problema',
      assunto: inst.conversaPosProblema?.assunto ?? inst.titulo,
      sugestoes: sugPos,
      acao: 'nenhuma',
    })
  }
  if (av.evento === 'fechamento_concluido') {
    return base({
      fala: [av.falaNpc],
      ensino: av.aparte ?? selecionarAparteTarefa(inst, 'fechamento'),
      sentido: 'recapitulação no personagem e fechamento concluído',
      assunto: inst.conversaPosProblema?.assunto ?? inst.titulo,
      sugestoes: fallbackSug,
      acao: 'nenhuma',
    })
  }
  if (av.evento === 'pedido_aceito') {
    if (av.estado.fase === 'fechamento' && av.estado.fechamentoEtapa === 'conversa') {
      return base({
        fala: [av.falaNpc],
        ensino: av.aparte ?? selecionarAparteTarefa(inst, 'fechamento'),
        sentido: `pediu (${av.rotaDetectada ?? 'curta'}) e seguiu para conversa pós-problema`,
        assunto: inst.conversaPosProblema?.assunto ?? inst.titulo,
        sugestoes: sugPos,
        acao: 'nenhuma',
      })
    }
    return base({
      fala: [av.falaNpc],
      ensino: av.aparte ?? selecionarAparteTarefa(inst, 'pedido'),
      sentido: `pediu (${av.rotaDetectada ?? 'curta'})`,
      assunto: inst.titulo,
      sugestoes: av.concluiu ? fallbackSug : sugTroco,
    })
  }
  if (av.evento === 'preco_respondido') {
    return base({
      fala: [av.falaNpc],
      ensino: selecionarAparteTarefa(inst, av.estado.execucao.pedidoFeito ? 'troco' : 'pedido'),
      sentido: 'perguntou o preço',
      assunto: inst.titulo,
      sugestoes: av.estado.execucao.pedidoFeito ? sugTroco : sugPedido,
    })
  }
  if (av.evento === 'sem_notar') {
    return base({
      fala: [av.falaNpc], ensino: av.aparte ?? [],
      sentido: 'aceitou o troco sem conferir', assunto: inst.titulo,
      sugestoes: av.concluiu ? fallbackSug : sugPos,
    })
  }
  if (av.evento === 'troco_corrigido') {
    if (av.estado.fase === 'fechamento' && av.estado.fechamentoEtapa === 'conversa') {
      return base({
        fala: av.premio?.fala ? [av.premio.fala, av.falaNpc] : [av.falaNpc],
        ensino: av.aparte ?? selecionarAparteTarefa(inst, 'fechamento'),
        sentido: `conferiu o troco (${av.qualidade ?? 'comAjuda'}) e iniciou conversa pós-problema`,
        assunto: inst.conversaPosProblema?.assunto ?? inst.titulo,
        sugestoes: sugPos,
        acao: 'nenhuma',
      })
    }
    return base({
      fala: [av.falaNpc],
      ensino: av.aparte ?? selecionarAparteTarefa(inst, 'troco'),
      sentido: `conferiu o troco (${av.qualidade ?? 'comAjuda'})`,
      assunto: inst.titulo,
      sugestoes: fallbackSug,
    })
  }
  if (av.evento === 'ja_concluida') {
    return base({
      fala: [av.falaNpc],
      ensino: av.aparte ?? selecionarAparteTarefa(inst, 'fechamento'),
      sentido: `tarefa concluída (${av.qualidade ?? 'comAjuda'})`,
      assunto: inst.titulo,
      sugestoes: fallbackSug,
    })
  }
  const emPos = av.estado.fase === 'fechamento' && av.estado.fechamentoEtapa === 'conversa'
  const emVar = Boolean(av.estado.execucao.emVariacao || av.estado.execucao.etapa === 'variacao')
  const etapaAtual = emPos ? 'fechamento' : emVar ? 'variacao' : av.estado.execucao.pedidoFeito ? 'troco' : 'pedido'
  const sugFallbackEtapa = emPos ? sugPos : emVar ? sugVariacao : av.estado.execucao.pedidoFeito ? sugTroco : sugPedido
  const escolhas = av.escolhas.length ? av.escolhas.map(x => x.fala).slice(0, 3) : sugFallbackEtapa
  return base({
    fala: [av.falaNpc],
    entendeu: false,
    ensino: av.aparte ?? selecionarAparteTarefa(inst, etapaAtual),
    sentido: 'hesitou; reformulou e ofereceu escolha',
    assunto: emPos ? (inst.conversaPosProblema?.assunto ?? inst.titulo) : inst.titulo,
    sugestoes: escolhas,
    acao: 'nenhuma',
  })
}

/** Resposta sem modelo. Preenche sugestões contextuais sempre que `e.sugestoes` tiver menos de 2 itens válidos. */
export function respostaLocal(e: EntradaLocal): RespostaNpc & { limiteLocal?: boolean } {
  if (e.tarefa) {
    const respTarefa = respostaLocalTarefa(e, e.tarefa)
    if (respTarefa) return respTarefa
  }
  const r = responderLocal(e)
  const ctx: ContextoSugestoes = {
    ficha: e.ficha,
    itens: e.itens,
    ultimasFalas: [...r.fala, ...e.memoria.ultimasFalas],
    assunto: r.assunto || e.memoria.assuntos[0] || '',
    entrada: e.entrada,
    adaptacao: e.adaptacao,
    assuntosNpc: e.assuntosNpc,
    unidadeAlvos: e.unidadeAlvos,
    existentes: e.sugestoes,
  }
  const permiteApres = ehTurnoApresentacao(ctx)
  const validas = filtrarSugestoesValidas(e.sugestoes, e.ficha.lang, permiteApres)
  if (validas.length >= 2) return { ...r, sugestoes: validas.slice(0, 3) }
  return { ...r, sugestoes: sugestoesContextuais({ ...ctx, existentes: validas }) }
}

function responderLocal(e: EntradaLocal): RespostaNpc & { limiteLocal?: boolean } {
  const { ficha: f, memoria: m } = e
  const lang = f.lang
  const crua = e.entrada.toLowerCase()
  const t = normalizar(lang, e.entrada)
  const L = f.local
  const latino = ehLatino(lang)
  const fr = lang === 'fr'
  const en = lang === 'en'
  const pt = parecePortuguesBr(e.entrada, lang)
  const sug = e.sugestoes.slice(0, 3)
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
  // Pedidos de informação (inclusive os chips que nós mesmos oferecemos) não são
  // identificação de objeto nem compra. Uma cortesia ("please", "ください") não muda a intenção.
  const perguntaNaoLexical = (en && /\b(?:tell me (?:more )?about|where is|where are|why|how long|since when)\b/.test(t))
    || (lang === 'de' && /\b(?:wo ist|wo sind|warum|wie lange|seit wann|wann wurde|erzahl mir|erzahlen sie|mehr uber)\b/.test(t))
    || (fr && /\b(?:ou est|ou sont|pourquoi|depuis quand|combien de temps|parlez moi|parle moi|dire plus sur)\b/.test(t))
    || (lang === 'ja' && (tem(t, ...kana('どこ', 'なぜ', 'どうして', 'いつから', 'について', 'もっと教えて', 'motto oshiete'))))
    || (lang === 'zh' && (/在哪[里儿]|在什么地方|为什么|多久|说说|介绍一下/.test(t)
      || pinyin('zainali', 'weishenme', 'duojiu', 'shuoshuo', 'jieshaoyixia')))
    || (arz && (palavraAr('فين', 'ليه', 'امتى', 'احكيلي', 'حكاية', 'أكتر عن') || dizAr('fein', 'feen', 'leh', 'emta', 'ihkili', 'hikayit', 'aktar an')))
    || /\b(?:onde fica|onde esta|onde estao|por que|quanto tempo|desde quando|me fale (?:mais )?sobre|me conte (?:mais )?sobre)\b/.test(normalizarLatino(crua))
  // Objeto à vista citado em latim via romanização do item `arz.lex.<lema>` (shanta, mooz, gineh…).
  // #790: piso de 4 letras (como `formasDe` no motor) evita que 'šāy' → 'say' case a palavra inglesa 'say'.
  const casaLexArz = (o: Ficha['objetos'][number]) => arz && Boolean(e.itens.find(i => i.id === `arz.lex.${o.orig}`)?.romanizacao?.some(r => normalizarLatino(r).trim().length >= 4 && contemPalavras(e.entrada, r)))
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
    || /^(?:pardon(?: madame| monsieur)?|comment(?: ca)?)$/.test(t.trim()))
  const frOque = fr && diz("Qu'est-ce que c'est", "C'est quoi", 'Comment on dit', 'Comment dit-on')
  const frTchau = fr && diz('Au revoir', 'À bientôt', 'Bonne journée', 'Bonne soirée', 'Bonne nuit', 'À demain', 'À plus tard', 'À tout à l’heure', 'Adieu')
  // #563, #680, #789, #922: pedido (latino e não latino) avaliado antes do agradecimento e do ramo de objetos,
  // sem capturar perguntas informacionais (`!perguntaNaoLexical`), para que pedidos com cortesia
  // ("Un croissant, merci", "我要一碗泡馍，谢谢", "عايز شاي، شكرا", "だんごをください、ありがとう")
  // e pedidos citando o item ("我要一碗泡馍", "عايز شاي", "だんごをください") proponham a venda.
  const pedido = f.oferece?.length && !arNaoEntendi && !perguntaNaoLexical ? pedidoLocal(f, t, crua, e.entrada, latino, e.itens) : null
  const frOi = fr && diz('Bonsoir', 'Coucou')
  // #680/#683: inglês de Dublin, estritamente isolado a `en` (não toca de/fr/ja/zh/arz).
  // "Cheers" funciona como agradecimento sem pedido ativo e como despedida com marcador de saída ("Cheers, bye", "Cheers then").
  // "Sorry?" / "Pardon?" curtos (<= 2 palavras) viram "não entendi"; "Sorry, where's…?" / "Sorry, could I get…?" seguem adiante.
  // #922: sem objeto citado, só demonstrativo aponta um objeto. "What's good to eat…?" e
  // "What are the monks famous for?" não são "What's this?". "What?" curto segue "não entendi";
  // "What is" / "What's" / "Whats" / "What are" (mesmo curtos) não caem nesse ramo.
  const enOque = en && /^(?:(?:what is|what s|whats) (?:this|that)|what are (?:these|those)|(?:how do you say|what do you call) (?:this|that))(?: please)?$/.test(t.trim())
  // Agradecimento/saudação como preâmbulo de uma pergunta não é a intenção inteira.
  const perguntaLivreEn = en && /\b(?:what|where|why|when|how|tell me|can you|could you|do you|did you|is it|are there)\b/.test(t)
    && !ehEntradaApresentacao(e.entrada, lang)
  const enOqueCurto = en && diz('What is', "What's", 'Whats', 'What are')
  const enTchau = en && (diz('Goodbye', 'Bye', 'Bye bye', 'See you', 'See you later', 'See you soon', 'See ya', 'Take care', 'Have a good day', 'Have a nice day', 'Have a lovely day', 'Good night', 'Goodnight', 'Slán')
    || (diz('Cheers') && diz('then', 'later', 'mate', 'folks', 'off', 'gotta go', 'leaving')))
  const enObrigado = en && diz('Thank you', 'Thanks', 'Thanks a million', 'Thanks so much', 'Thanks a lot', 'Cheers', 'Cheers for that', 'Go raibh maith agat')
  const enNaoEntendi = en && (diz("I don't understand", 'I dont understand', 'I do not understand', "Don't understand", 'Dont understand', "I don't get it", 'I dont get it',
    'Again please', 'Say that again', 'One more time', 'Slower please', 'Slowly please', 'More slowly', 'Speak slower', 'Could you repeat', 'Can you repeat', 'Repeat please', 'What does that mean')
    || (diz('Sorry', 'Pardon', 'Excuse me', 'Again', 'Slower', 'What') && !enOqueCurto && !pedido && t.trim().split(' ').filter(Boolean).length <= 2))
  const enOi = en && (diz('Hello', 'Hi', 'Hiya', 'Hey', 'Good morning', 'Good afternoon', 'Good evening', 'How are you', "How's it going", 'Hows it going', 'How is it going', 'How are things', 'Dia duit')
    || (diz('Morning') && t.trim().split(' ').filter(Boolean).length <= 2))

  if (tem(crua, 'tchau', 'até logo', 'ate logo') || tem(t, ...kana('さようなら', 'またね', 'じゃあね', '再见', 'مع السلامة')) || pinyin('zaijian') || arTchau || frTchau || enTchau || diz('Tschüss', 'Tschüs', 'Auf Wiedersehen', 'Bis morgen', 'Bis später', 'Bis bald', 'Ciao', 'Ade')) {
    return base({ fala: [sorteio(L.despedida, e.turno)], sentido: 'despedida', assunto: 'despedida', acao: 'despedir', sugestoes: sug })
  }
  if ((tem(crua, 'obrigad') || tem(t, ...kana('ありがとう', '谢谢', 'شكرا')) || pinyin('xiexie') || arObrigado || enObrigado || diz('danke', 'Dankeschön', 'vielen Dank', 'merci')) && !pedido && !perguntaLivreEn && !perguntaNaoLexical) {
    return base({ fala: [sorteio(L.obrigado, e.turno)], sentido: 'agradeceu', assunto: m.assuntos[0] ?? '', sugestoes: sug })
  }
  if (tem(crua, 'não entendi', 'nao entendi', '?', '؟') && crua.trim().length <= 3 || tem(crua, 'não entendi', 'nao entendi') || tem(t, ...kana('わかりません', '听不懂', '慢慢说', '再说一次', '请再说一遍')) || pinyin('tingbudong', 'manmanshuo', 'zaishuoyici')
    || arNaoEntendi || frNaoEntendi || enNaoEntendi || diz('Wie bitte', 'Ich verstehe nicht', 'Ich verstehe das nicht', 'Noch einmal', 'Nochmal', 'Langsamer', 'Was bedeutet')) {
    // Pediu para repetir a pergunta do morador: a MESMA ideia, mais simples (a pergunta fechada), sem assunto novo.
    const repetia = e.pergunta && m.ultimasFalas.some(x => x.orig === e.pergunta!.fala.orig || x.orig === e.pergunta!.simples.orig)
    return base({ fala: [repetia ? e.pergunta!.simples : sorteio(L.naoEntendi, e.turno)], sentido: 'não entendeu', assunto: m.assuntos[0] ?? '', sugestoes: sug })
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
  const o = obj ?? (f.objetos.length ? sorteio(f.objetos, e.turno) : undefined)
  // Em inglês, citar uma mala não é pedir seu nome ("Where is the suitcase?").
  // Só a identificação explícita ou o nome isolado é atendido por este repertório determinístico.
  const vocabEn = en && (enOque || (obj && nomeObjetoEn(
    t.trim().replace(/^(?:what (?:is|are) |what s |whats |how do you say |what do you call |o que e |como se diz )/, ''), obj, e.itens,
  )))
  if (!pedido && o && !perguntaNaoLexical && (en ? vocabEn : (obj || tem(t, ...kana('なんですか', '什么')) || pinyin('shenme') || arOque || frOque || tem(crua, 'o que é', 'o que e', 'como se diz') || diz('Was ist das', 'Was ist', 'Wie heißt das', 'Wie sagt man')))) {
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
    return base({ fala: [fala], ensino: [{ ...fala, nota: o.nota }], sentido: `perguntou sobre ${o.pt}`, assunto: o.pt, sugestoes: sug })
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
    return base({ fala: [f2], lembrar: [{ tipo: 'contou', texto: `o jogador se chama ${nome}`, importancia: 3, privada: false, quem: '', corrige: '' }], sentido: 'disse o nome', assunto: 'apresentação', sugestoes: sug })
  }
  if (pedido) {
    const fala: Fala = lang === 'de' ? { orig: `Gern! Hier, ${pedido.nome}. Bitte schön!`, rom: '', pt: `Claro! Aqui, ${pedido.pt}. Pronto!` }
      : lang === 'fr' ? { orig: `Avec plaisir ! Voilà ${pedido.nome}.`, rom: '', pt: `Com prazer! Aqui, ${pedido.pt}.` }
        : en ? { orig: `Here you go: ${pedido.nome}. Enjoy!`, rom: '', pt: `Aqui está: ${pedido.pt}. Aproveite!` }
        : sorteio(L.obrigado, e.turno)
    return base({ fala: [fala], sentido: `pediu ${pedido.pt}`, assunto: 'pedido', acao: 'oferecer_item', item: pedido.item, sugestoes: sug })
  }
  if (!perguntaLivreEn && !perguntaNaoLexical && (tem(t, ...kana('こんにちは', 'おはよう', 'こんばんは', '你好', '您好', '早上好', 'اهلا', 'السلام')) || pinyin('nihao', 'ninhao', 'zaoshanghao') || arOi || frOi || enOi || OI_PT.test(crua)
    || diz('Hallo', 'Guten Morgen', 'Guten Tag', 'Guten Abend', 'Grüß Gott', 'Moin', 'Servus', 'Hi', 'Bonjour', 'Salut'))) {
    return base({ fala: [sorteio(m.visitas > 1 && L.retorno.length ? L.retorno : L.saudacao, e.turno), ...(e.pergunta ? [e.pergunta.fala] : [])], sentido: 'cumprimentou', assunto: 'cumprimento', sugestoes: sug })
  }
  const falasRecentes = m.recentes.filter(x => x.quem === 'npc' && x.texto).slice(-2)
    .map(x => ({ orig: x.texto, rom: '', pt: '' }))
  const ocupadas = poolOcupado(lang, [...m.ultimasFalas, ...falasRecentes])
  return marcarLimite(base({
    fala: [{ ...sorteio([...ocupadas], e.turno) }],
    entendeu: false, sentido: pt ? 'escreveu em português' : 'algo que o modo local não entende', assunto: m.assuntos[0] ?? '', sugestoes: sug,
  }))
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

/** Pedido no modo local: cobre alfabeto latino (`de`, `fr`, `en`) e escritas não latinas (`zh`, `arz`, `ja`).
 *  #555: em francês ("Un croissant, s’il vous plaît", "Je voudrais une tarte flambée", "Donnez-moi un jus de pomme").
 *  #680: em inglês ("Could I have...", "Could I get...", "I'd like...", "Can I have...", "... please").
 *  #789: em mandarim, árabe egípcio e japonês, com guardas contra perguntas e negações e sem português puro. */
function pedidoLocal(f: Ficha, t: string, crua: string, entrada: string, latino: boolean, itens: readonly ItemCurriculo[]): { item: string; nome: string; pt: string } | null {
  if (!f.oferece?.length) return null
  if (!latino) return pedidoLocalNaoLatino(f, t, crua, entrada, itens)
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

/** Pinyin em palavras inteiras, sem tons nem dígitos 1–5 (v/ü → u), para não casar substrings acidentais. */
function zhPalavras(s: string): string {
  const n = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/([a-zü])[1-5]/g, '$1').replace(/ü|v/g, 'u')
    .replace(/[^a-z]+/g, ' ').trim()
  return n ? ` ${n} ` : ''
}

/** Transliteração cairotina sem diacríticos com `š → sh` ("šāy" → "shay"), para casar grafia usual em `arz`. */
const romArz = (r: string) => normalizarLatino(r.replace(/š/gi, 'sh')).trim()

const RECIPIENTE_PT = /^(?:a |o |uma |um )?(?:tigela|copo|x[ií]cara|prato)\b/i

/** Pedido em escrita não latina (`zh`, `arz`, `ja`): reconhece escrita nativa e romanização com guardas contra
 *  perguntas de identificação/preço e negações, sem aceitar português puro. */
export function pedidoLocalNaoLatino(f: Ficha, t: string, crua: string, entrada: string, itens: readonly ItemCurriculo[]): { item: string; nome: string; pt: string } | null {
  const lang = f.lang
  if ((lang !== 'zh' && lang !== 'arz' && lang !== 'ja') || !f.oferece?.length) return null
  if (tem(crua, 'o que é', 'o que e', 'como se diz')) return null

  const zhLat = lang === 'zh' ? zhPalavras(entrada) : ''
  const tonsZh = lang === 'zh' && temTomPinyin(entrada)
  const casaPinyin = (re: RegExp, rom: string) => re.test(zhLat) && (!tonsZh || pinyinCompativel(entrada, rom))

  const arEsp = lang === 'arz' ? ` ${grafiaAr(entrada).split(/[^\u0621-\u064A0-9a-z]+/).filter(Boolean).join(' ')} ` : ''
  const palavraAr = (...xs: string[]) => xs.some(x => arEsp.includes(` ${grafiaAr(x)} `))
  const arPalavras = lang === 'arz' ? palavrasAr(entrada) : []
  const arLat = lang === 'arz' ? normalizarLatino(entrada) : ''
  const arLatRe = (re: RegExp) => re.test(arLat)

  // Guardas explícitas: nunca transformar pergunta de identificação/preço ou negação em venda.
  if (lang === 'zh') {
    if (/[?？]/.test(entrada) || tem(t, '什么', '多少钱', '吗') || / (?:shen ?me|duo ?shao) /.test(zhLat)) return null
    if (tem(t, '不要', '不想', '不需要', '没要') || / bu ?(?:yao|xiang|xu ?yao) /.test(zhLat) || / ma $/.test(zhLat)) return null
  } else if (lang === 'arz') {
    if ((/[?؟]/.test(entrada) && !palavraAr('ممكن') && !arLatRe(/ m[ou]mk[ie]n /))
      || palavraAr('ايه', 'ايش', 'بكام', 'كام', 'فين', 'مين', 'ليه', 'امتى')
      || ['eh da', 'eh de', 'ey da', 'eih da', 'eh di', 'da eh', 'di eh', 'bikam', 'bekam', 'bkam', 'kam'].some(x => contemPalavras(entrada, x))
      || arLatRe(/ (?:b[ie]?kam|kam|f[ei]+n|m[ie]+n|leh) /)) return null
    if (palavraAr('مش', 'مفيش', 'بلاش', 'لا')
      || arLatRe(/ (?:m[aei]?sh?|maf[ie]+sh|balash|la2?) /)) return null
  } else {
    if (/[?？]/.test(entrada) || t.includes('なんですか') || t.includes('何ですか') || t.includes('ですか') || t.includes('いくら')) return null
    if (tem(t, 'ないで', 'なくて', 'ません', 'ほしくない', '欲しくない') || t.includes('いらない') || t.includes('要らない')
      || t.includes('だいじょうぶ') || t.includes('大丈夫') || t.includes('ごめんください') || t.includes('よろしく')) return null
  }

  const citaObjNoIdioma = (ob: Ficha['objetos'][number]): boolean => {
    if (lang === 'arz') {
      const g = grafiaAr(ob.orig)
      if (g.includes(' ') ? arEsp.includes(` ${g} `) : arPalavras.some(p => ehFormaAr(p, g))) return true
      // #790: piso de 4 letras (como `formasDe` no motor) evita que 'šāy' → 'say' case a palavra inglesa 'say'.
      if (itens.find(i => i.id === `arz.lex.${ob.orig}`)?.romanizacao?.some(r => normalizarLatino(r).trim().length >= 4 && contemPalavras(entrada, r))) return true
      return Boolean(ob.rom && ((normalizarLatino(ob.rom).trim().length >= 4 && contemPalavras(entrada, ob.rom))
        || (romArz(ob.rom).length >= 4 && contemPalavras(entrada, romArz(ob.rom)))))
    }
    if (lang === 'zh') {
      return citaObjetoNativo(t, entrada, ob, 'zh', itens)
        || Boolean(ob.rom && t.includes(normalizar('zh', ob.rom)) && (!tonsZh || pinyinCompativel(entrada, ob.rom)))
    }
    return citaObjetoNativo(t, entrada, ob, 'ja', itens)
  }

  const ehObjetoDaOferta = (o: NonNullable<Ficha['oferece']>[number], ob: Ficha['objetos'][number]): boolean => {
    if (o.exige.includes(`${lang}.lex.${ob.orig}`)) return true
    if (ob.rom && normalizar(lang, ob.rom) === normalizar(lang, o.item)) return true
    if (ob.rom && lang === 'arz' && romArz(ob.rom) === normalizarLatino(o.item).trim()) return true
    if (o.pt.includes(ob.orig)) return true
    return citaEmPortugues(o.pt.toLowerCase(), ob.pt) && !RECIPIENTE_PT.test(ob.pt)
  }
  const ehRecipienteDaOferta = (o: NonNullable<Ficha['oferece']>[number], ob: Ficha['objetos'][number]): boolean =>
    RECIPIENTE_PT.test(ob.pt) && citaEmPortugues(o.pt.toLowerCase(), ob.pt)

  const citaOferta = (o: NonNullable<Ficha['oferece']>[number]): boolean => {
    const obsDaOferta = f.objetos.filter(ob => ehObjetoDaOferta(o, ob))
    if (obsDaOferta.some(citaObjNoIdioma)) return true
    if (lang === 'arz'
      ? contemPalavras(entrada, o.item)
      : lang === 'zh'
        ? (t.includes(normalizar('zh', o.item)) && (!tonsZh || !obsDaOferta.some(ob => ob.rom) || obsDaOferta.some(ob => ob.rom && pinyinCompativel(entrada, ob.rom))))
        : t.includes(normalizar('ja', o.item))) return true
    for (const lx of itens.filter(i => i.id.includes('.lex.') && o.exige.includes(i.id))) {
      if (lang === 'arz') {
        if (lx.formas?.some(x => { const g = grafiaAr(x); return g.includes(' ') ? arEsp.includes(` ${g} `) : arPalavras.some(p => ehFormaAr(p, g)) })) return true
        if (lx.romanizacao?.some(r => normalizarLatino(r).trim().length >= 4 && contemPalavras(entrada, r))) return true
      } else if (lang === 'zh') {
        if (lx.formas?.some(x => [...x].length === 1 ? entrada.includes(x) : t.includes(normalizar('zh', x)))) return true
        if (lx.romanizacao?.some(r => t.includes(normalizar('zh', r)) && (!tonsZh || pinyinCompativel(entrada, r)))) return true
      } else {
        if (lx.formas?.some(x => [...x].length === 1 ? entrada.includes(x) : t.includes(normalizar('ja', x)))) return true
        if (lx.romanizacao?.some(r => t.includes(normalizar('ja', r)))) return true
      }
    }
    return false
  }

  const citado = f.oferece.find(citaOferta) ?? null
  const citouOutroObjeto = !citado && f.objetos.some(ob =>
    !f.oferece!.some(o => ehObjetoDaOferta(o, ob) || ehRecipienteDaOferta(o, ob))
    && citaObjNoIdioma(ob))

  let pedeDireto = false
  let pedeComItem = false
  if (lang === 'zh') {
    pedeDireto = t.includes('我要') || t.includes('来一个') || t.includes('来一碗') || t.includes('来一份')
      || t.includes('来两碗') || t.includes('来两个')
      || t.includes('要一碗') || t.includes('要一个') || t.includes('要一份') || t.includes('要这个')
      || (t.includes('给我') && (Boolean(citado) || /[一二两三四五][碗个份]|这个/.test(t)))
      || casaPinyin(/ wo ?yao /, 'wǒ yào')
      || casaPinyin(/ lai ?yi ?ge /, 'lái yí gè')
      || casaPinyin(/ lai ?yi ?wan /, 'lái yì wǎn')
      || casaPinyin(/ lai ?yi ?fen /, 'lái yí fèn')
      || casaPinyin(/ yao ?yi ?wan /, 'yào yì wǎn')
      || casaPinyin(/ yao ?yi ?ge /, 'yào yí gè')
      || casaPinyin(/ yao ?zhe ?ge /, 'yào zhège')
      || (casaPinyin(/ gei ?wo /, 'gěi wǒ') && (Boolean(citado) || / (?:yi ?(?:wan|ge|fen)|zhe ?ge) /.test(zhLat)))
    pedeComItem = /[一二两三四五][碗个份]/.test(t)
      || casaPinyin(/ yi ?wan /, 'yì wǎn')
      || casaPinyin(/ yi ?ge /, 'yí gè')
      || casaPinyin(/ yi ?fen /, 'yí fèn')
  } else if (lang === 'arz') {
    pedeDireto = palavraAr('عايز', 'عايزه', 'عاوز', 'عاوزه', 'لو سمحت', 'لو سمحتي', 'من فضلك', 'من فضلكي', 'هات', 'هاتلي', 'اديني')
      || arLatRe(/ 3?(?:a+y[ie]?z|aw[ie]?z)(?:a|ah|eh)? /)
      || arLatRe(/ l[ao]?w sama[7h]t[iy]? /)
      || arLatRe(/ m[ie]n fadl[aei]k /)
    pedeComItem = palavraAr('ممكن', 'واحد', 'واحده', 'اتنين', 'كوبايه')
      || arLatRe(/ (?:m[ou]mk[ie]n|wa[7h][ei]d[ae]?|[ei]tn[aei]+n|k[ou]b+a+y+(?:a|ah|et|at)) /)
  } else {
    pedeDireto = t.includes('ください') || t.includes('下さい')
      || t.includes('おねがいします') || t.includes('お願いします')
      || t.includes('にします') || t.includes('がほしい') || t.includes('が欲しい')
    pedeComItem = t.includes('ひとつ') || t.includes('一つ')
      || t.includes('ふたつ') || t.includes('二つ')
      || t.includes('みっつ') || t.includes('三つ')
  }

  // Sem produto citado, não converta outro prato desconhecido na oferta única.
  const generico = lang === 'zh'
    ? /^(?:服务员|老板)?(?:我要(?:这个|一个|一碗|一份)?|来(?:一个|一碗|一份)|要(?:这个|一个|一碗|一份))(?:谢谢)?$/.test(t)
      || /^(?:fuwuyuan|laoban)?(?:woyao(?:zhege|yige|yiwan|yifen)?|lai(?:yige|yiwan|yifen)|yao(?:zhege|yige|yiwan|yifen))(?:xiexie)?$/.test(t)
    : lang === 'arz'
      ? palavraAr('عايز', 'عايزه', 'عاوز', 'عاوزه') && arPalavras.length === 1
        || /^(?:عايز طبق كشري|ممكن كوبايه من فضلك|لو سمحت|من فضلك)$/.test(arEsp.trim())
      : /^(?:はい)?(?:これを?)?(?:ください|下さい|おねがいします|お願いします)$/.test(t)
  const o = citado ?? (pedeDireto && generico && !citouOutroObjeto && f.oferece.length === 1 ? f.oferece[0] : null)
  if (!o || (!pedeDireto && !(pedeComItem && citado))) return null
  return { item: o.item, nome: o.item, pt: o.pt }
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

// Identificação/vocabulário: o objeto inteiro (ou uma forma lexical/alias) sozinho.
function nomeObjetoEn(texto: string, o: Ficha['objetos'][number], itens: readonly ItemCurriculo[]): boolean {
  const limpar = (s: string) => normalizarLatino(s).trim().replace(/^(?:the|a|an|some|o|os|as|um|uma) /, '')
  const chave = limpar(texto)
  const lex = itens.find(i => i.id === `en.lex.${enSlug(o.orig)}`)
  return [o.orig, o.pt, ...(lex?.formas ?? [])].some(s => limpar(s) === chave)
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

const ASSUNTO_APRESENTACAO = /^(?:cumprimento|saudacao|apresentacao|despedida|boas[- ]vindas|oi|ola|nome|origem|nacionalidade)$/

const RE_ITEM_APRESENTACAO = /\.(?:can\.(?:cumprimentar|apresentar-se|nacionalidade|despedir-se|agradecer-despedir|perguntar-origem|falar-de-paises-e-linguas)|lex\.(?:こんにちは|おはようございます|おはよう|こんばんは|さようなら|hello|hallo|bonjour|你好|أهلا))$/

const RE_APRES_LATINO = /^(?:my name(?:\s+is|[’']s)|i(?:\s+am|[’']m)\s+from\b|i\s+live\s+in\b|i(?:\s+am|[’']m)\s+(?:brazilian|a\s+student)|hello\b|hi\b|hiya\b|hey\b|good\s+(?:morning|afternoon|evening|night)\b|how\s+are\s+you\b|how[’']?s\s+it\s+going\b|nice\s+to\s+meet\s+you|bye\b|goodbye\b|see\s+you\b|ich\s+(?:bin|hei(?:ß|ss|s)e)\b|mein\s+name\s+ist\b|ich\s+komme\s+aus\b|woher\s+kommst\b|woher\s+kommen\b|hallo\b|guten\s+(?:morgen|tag|abend)\b|tsch[üu]ss?\b|auf\s+wiedersehen\b|je\s+m[’']appelle\b|moi,?\s+c[’']est\b|je\s+suis\s+(?:br[ée]silien|henri|th[ée]o|[A-ZÀ-ÖØ-Þ])|je\s+viens\s+de\b|bonjour\b|bonsoir\b|salut\b|au\s+revoir\b)/i
const RE_APRES_JA = /^(?:はじめまして|わたしは|私は|こんにちは|おはようございます|おはよう|こんばんは|さようなら|じゃあね|ブラジルから来ました|ご出身は|どちらからですか)/
const RE_APRES_ZH = /^(?:我叫|我是巴西人|你叫什么名字|你好|您好|早上好|再见)/
const RE_APRES_ARZ = /^(?:اسمي|أنا من البرازيل|انا من البرازيل|أنا برازيلي|انا برازيلي|أنا برازيلية|انا برازيلية|السلام عليكم|صباح الخير|مساء الخير|أهلا|اهلا|إزيك|ازيك|مع السلامة)/

const SUGESTOES_GERAIS: Record<string, readonly Fala[]> = {
  en: [
    { orig: 'Tell me more about this place.', rom: '', pt: 'Me fale mais sobre este lugar.' },
    { orig: 'What do you recommend around here?', rom: '', pt: 'O que você recomenda por aqui?' },
    { orig: 'Can you explain that simply?', rom: '', pt: 'Pode explicar isso de um jeito simples?' },
  ],
  de: [
    { orig: 'Erzähl mir mehr über diesen Ort.', rom: '', pt: 'Me fale mais sobre este lugar.' },
    { orig: 'Was empfiehlst du hier in der Nähe?', rom: '', pt: 'O que você recomenda aqui por perto?' },
    { orig: 'Kannst du das einfach erklären?', rom: '', pt: 'Pode explicar isso de um jeito simples?' },
  ],
  fr: [
    { orig: 'Parlez-moi un peu plus de cet endroit.', rom: '', pt: 'Me fale um pouco mais sobre este lugar.' },
    { orig: 'Qu’est-ce que vous recommandez par ici ?', rom: '', pt: 'O que você recomenda por aqui?' },
    { orig: 'Pouvez-vous expliquer plus simplement ?', rom: '', pt: 'Pode explicar de um jeito mais simples?' },
  ],
  ja: [
    { orig: 'この場所について教えてください。', rom: 'Kono basho ni tsuite oshiete kudasai.', pt: 'Me fale sobre este lugar, por favor.' },
    { orig: 'このあたりのおすすめは何ですか？', rom: 'Kono atari no osusume wa nan desu ka?', pt: 'O que você recomenda por aqui?' },
    { orig: 'もう少し簡単に教えてください。', rom: 'Mō sukoshi kantan ni oshiete kudasai.', pt: 'Pode explicar um pouco mais simples?' },
  ],
  zh: [
    { orig: '请跟我说说这个地方。', rom: 'Qǐng gēn wǒ shuōshuo zhège dìfang.', pt: 'Me fale sobre este lugar, por favor.' },
    { orig: '这附近你推荐什么？', rom: 'Zhè fùjìn nǐ tuījiàn shénme?', pt: 'O que você recomenda aqui por perto?' },
    { orig: '能说得简单一点吗？', rom: 'Néng shuō de jiǎndān yìdiǎn ma?', pt: 'Pode falar de um jeito mais simples?' },
  ],
  arz: [
    { orig: 'احكيلي أكتر عن المكان ده.', rom: 'Iḥkīli aktar ʿan il-makān da.', pt: 'Me fale mais sobre este lugar.' },
    { orig: 'ترشحلي إيه هنا قريب؟', rom: 'Tiraššaḥli ēh hina ʾurayyib?', pt: 'O que você recomenda aqui por perto?' },
    { orig: 'ممكن تشرحلي ده ببساطة؟', rom: 'Mumkin tišraḥli da bi-basāṭa?', pt: 'Pode me explicar isso de um jeito simples?' },
  ],
}

const STOPWORDS_PT = new Set([
  'para', 'como', 'sobre', 'mais', 'muito', 'esse', 'essa', 'isso', 'este', 'esta', 'isto',
  'aqui', 'voce', 'você', 'comigo', 'onde', 'qual', 'quem', 'quando', 'porque', 'pela', 'pelo',
  'pelas', 'pelos', 'numa', 'neste', 'nesta', 'dele', 'dela', 'deles', 'delas', 'fala', 'dizer',
  'dar', 'uma', 'uns', 'umas', 'with', 'that', 'this', 'from', 'they', 'them', 'what', 'when',
  'where', 'have', 'your', 'about', 'like', 'know', 'just', 'some', 'very',
])

function ehSugestaoApresentacao(orig: string, lang: string): boolean {
  const s = orig.trim()
  if (!s) return false
  if (ehLatino(lang)) return RE_APRES_LATINO.test(s)
  if (lang === 'ja') return RE_APRES_JA.test(s)
  if (lang === 'zh') return RE_APRES_ZH.test(s)
  if (lang === 'arz' || lang === 'ar') return RE_APRES_ARZ.test(s)
  return RE_APRES_LATINO.test(s)
}

function ehItemApresentacao(id: string): boolean {
  return RE_ITEM_APRESENTACAO.test(id)
}

function ehEntradaApresentacao(entrada: string, lang: string): boolean {
  const crua = entrada.trim()
  if (!crua) return false
  const palavras = crua.split(/\s+/).filter(Boolean)
  if (ehSugestaoApresentacao(crua, lang) && palavras.length <= 6) {
    if (/\b(?:what|where|why|how much|tell me|can you|could you|was ist|wo ist|erzähl|qu['’]est-ce|où est|parlez-moi)\b/i.test(crua)
      && !/^(?:how are you|how['’]?s it going|wie heißt|woher kommst|woher kommen|comment vous appelez|comment tu t['’]appelles)/i.test(crua)) {
      return false
    }
    return true
  }
  const low = semAcento(crua.toLowerCase())
  return palavras.length <= 6 && /^(?:oi+|ola|bom dia|boa tarde|boa noite|tchau|ate logo|meu nome e|me chamo|sou do brasil|sou brasileiro|sou brasileira)\b/.test(low)
}

function ehTurnoApresentacao(ctx: ContextoSugestoes): boolean {
  const lang = ctx.ficha.lang
  const assuntoNorm = semAcento((ctx.assunto ?? '').trim().toLowerCase())
  const ent = (ctx.entrada ?? '').trim()
  if (ent) return ehEntradaApresentacao(ent, lang)
  if (assuntoNorm && ASSUNTO_APRESENTACAO.test(assuntoNorm)) return true
  if (assuntoNorm) return false
  if (ctx.abrir) return true
  const ultimas = ctx.ultimasFalas ?? []
  if (!ultimas.length) return true
  return ultimas.some(f => ehSugestaoApresentacao(f.orig, lang))
}

function normalizarSugestao(f: Fala | undefined, lang: string, permiteApres: boolean): Fala | null {
  if (!f) return null
  const orig = f.orig?.trim() ?? ''
  const pt = f.pt?.trim() ?? ''
  const latino = ehLatino(lang)
  const rom = latino ? '' : (f.rom?.trim() ?? '')
  if (!orig || !pt) return null
  if (!latino && !rom) return null
  if (!permiteApres && ehSugestaoApresentacao(orig, lang)) return null
  return { orig, rom, pt }
}

function filtrarSugestoesValidas(xs: readonly Fala[] | undefined, lang: string, permiteApres: boolean): Fala[] {
  const out: Fala[] = []
  const vistos = new Set<string>()
  for (const s of xs ?? []) {
    const n = normalizarSugestao(s, lang, permiteApres)
    if (!n) continue
    const chave = normalizar(lang, n.orig) || n.orig.toLowerCase()
    if (vistos.has(chave)) continue
    vistos.add(chave)
    out.push(n)
  }
  return out
}

function tokensConteudo(texto: string): string[] {
  return semAcento(texto.toLowerCase())
    .split(/[^\p{L}0-9]+/u)
    .filter(w => w.length >= 4 && !STOPWORDS_PT.has(w))
}

function citaObjetoNoTexto(
  lang: string,
  o: Ficha['objetos'][number],
  textoNativo: string,
  textoNativoNorm: string,
  textoPt: string,
  itens: readonly ItemCurriculo[],
): boolean {
  if (compostoCitado(textoPt, o.pt) || citaEmPortugues(textoPt, o.pt)) return true
  // Para sugestões, "bag" também retoma a mala da ficha (green bag no enredo),
  // sem transformar esse sinônimo genérico em evidência de domínio de "suitcase".
  if (lang === 'en' && enSlug(o.orig) === 'suitcase' && contemPalavras(textoNativoNorm, 'bag')) return true
  if (ehLatino(lang)) return citaObjetoLatino(textoNativoNorm, o, lang, itens)
  if (lang === 'arz') {
    const arEsp = ` ${grafiaAr(textoNativo).split(/[^\u0621-\u064A0-9a-z]+/).filter(Boolean).join(' ')} `
    const g = grafiaAr(o.orig)
    const arOk = g.includes(' ') ? arEsp.includes(` ${g} `) : palavrasAr(textoNativo).some(p => ehFormaAr(p, g))
    if (arOk) return true
    if (itens.find(i => i.id === `arz.lex.${o.orig}`)?.romanizacao?.some(r => contemPalavras(textoNativo, r))) return true
  } else if (citaObjetoNativo(textoNativoNorm, textoNativo, o, lang, itens)) {
    return true
  }
  return Boolean(o.rom && textoNativoNorm.includes(normalizar(lang, o.rom)) && (lang !== 'zh' || pinyinCompativel(textoNativo, o.rom)))
}

function ranquearOportunidades(
  ficha: Ficha,
  itens: readonly ItemCurriculo[],
  ultimas: readonly Fala[],
  textoNativo: string,
  textoNativoNorm: string,
  textoPt: string,
  adaptacao?: Adaptacao,
  assuntosNpc?: readonly string[],
): { op: NonNullable<Ficha['oportunidades']>[number]; score: number }[] {
  const ops = ficha.oportunidades ?? []
  if (!ops.length) return []
  const lang = ficha.lang
  const ultimasOrig = new Set(ultimas.map(f => normalizar(lang, f.orig)).filter(Boolean))
  return ops.map((op, idx) => {
    let score = 0
    const fechadaN = normalizar(lang, op.fechada.orig)
    const abertaN = normalizar(lang, op.aberta.orig)
    if ((fechadaN && ultimasOrig.has(fechadaN)) || (abertaN && ultimasOrig.has(abertaN))) score += 10
    if (adaptacao?.pergunta?.objetivo === op.objetivo) score += 6
    for (const id of op.expressoes) {
      const it = itens.find(i => i.id === id)
      if (it?.formas?.some(forma => {
        const nf = normalizar(lang, forma)
        return nf.length >= 2 && textoNativoNorm.includes(nf)
      })) {
        score += 5
        break
      }
    }
    const pistas = tokensConteudo(`${op.situacao} ${op.motivo} ${op.fechada.orig} ${op.fechada.pt} ${op.aberta.orig} ${op.aberta.pt}`)
    const bateu = pistas.some(tok => textoPt.includes(tok) || (ehLatino(lang) && contemPalavras(textoNativoNorm, tok)))
    if (bateu) score += 4
    if (assuntosNpc?.includes(op.objetivo) && textoNativo.trim()) score += 1
    return { op, score, idx }
  }).sort((a, b) => b.score - a.score || a.idx - b.idx)
    .map(({ op, score }) => ({ op, score }))
}

function ranquearObjetos(
  ficha: Ficha,
  itens: readonly ItemCurriculo[],
  textoNativo: string,
  textoNativoNorm: string,
  textoPt: string,
  opsDiretas: readonly NonNullable<Ficha['oportunidades']>[number][],
): { obj: Ficha['objetos'][number]; score: number }[] {
  const lang = ficha.lang
  const opsTextoNativo = opsDiretas.map(op => `${op.fechada.orig} ${op.aberta.orig}`).join(' ')
  const opsTextoNativoNorm = normalizar(lang, opsTextoNativo)
  const opsTextoPt = semAcento(opsDiretas.map(op => `${op.situacao} ${op.motivo} ${op.fechada.pt} ${op.aberta.pt}`).join(' ').toLowerCase())
  const opsExpressoes = new Set(opsDiretas.flatMap(op => op.expressoes))
  const todasOpsTexto = (ficha.oportunidades ?? []).map(op => `${op.fechada.orig} ${op.aberta.orig} ${op.motivo}`).join(' ')
  const todasOpsNorm = normalizar(lang, todasOpsTexto)
  const todasOpsPt = semAcento(todasOpsTexto.toLowerCase())
  const todasOpsExpressoes = new Set((ficha.oportunidades ?? []).flatMap(op => op.expressoes))
  const temaPedido = /pedido|comida|bebida|compra|cardapio|preco|menu|tea|coffee|bread|stew|croissant|pain|brezel|kaffee|dango|paomo|kushari/.test(textoPt)

  const idLexDoObj = (o: Ficha['objetos'][number]) => {
    if (lang === 'en') return `en.lex.${enSlug(o.orig)}`
    if (lang === 'fr') return `fr.lex.${frSlug(frCore(o.orig))}`
    if (lang === 'de') return `de.lex.${o.orig.split(' ').at(-1) ?? o.orig}`
    return `${lang}.lex.${o.orig}`
  }

  return ficha.objetos.map((obj, idx) => {
    let score = 0
    if (citaObjetoNoTexto(lang, obj, textoNativo, textoNativoNorm, textoPt, itens)) score += 10
    const lexId = idLexDoObj(obj)
    if (opsDiretas.length && (opsExpressoes.has(lexId) || citaObjetoNoTexto(lang, obj, opsTextoNativo, opsTextoNativoNorm, opsTextoPt, itens))) {
      score += 6
    }
    const tokensNota = tokensConteudo(`${obj.pt} ${obj.nota}`)
    if (tokensNota.some(tok => textoPt.includes(tok))) score += 4
    if (temaPedido && ofertaDoObjeto(ficha, obj)) score += 2
    if (todasOpsExpressoes.has(lexId) || (todasOpsTexto && citaObjetoNoTexto(lang, obj, todasOpsTexto, todasOpsNorm, todasOpsPt, itens))) {
      score += 1
    }
    return { obj, score, idx }
  }).sort((a, b) => b.score - a.score || a.idx - b.idx)
    .map(({ obj, score }) => ({ obj, score }))
}

function ofertaDoObjeto(f: Ficha, o: Ficha['objetos'][number]): NonNullable<Ficha['oferece']>[number] | undefined {
  if (!f.oferece?.length) return undefined
  const lang = f.lang
  return f.oferece.find(of => {
    if (lang === 'en') {
      const slug = enSlug(o.orig)
      return of.exige.includes(`en.lex.${slug}`) || slug === of.item.toLowerCase()
    }
    if (lang === 'fr') return of.exige.includes(`fr.lex.${frSlug(frCore(o.orig))}`)
    if (lang === 'de') return objetoDoItem(f, of.item) === o
    return of.exige.includes(`${lang}.lex.${o.orig}`)
  })
}

const cap = (s: string) => s ? s[0].toUpperCase() + s.slice(1) : s
const limparPtObj = (pt: string) => pt.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim() || pt.trim()
const deAkku = (orig: string) => orig.replace(/^der\s+/i, 'den ')
const deIndefAkku = (orig: string) => {
  const m = orig.match(/^(der|die|das)\s+(.+)$/i)
  if (!m) return orig
  const art = m[1].toLowerCase()
  return `${art === 'der' ? 'Einen' : art === 'die' ? 'Eine' : 'Ein'} ${m[2]}`
}
const frDe = (orig: string) => {
  if (/^le\s+/i.test(orig)) return `du ${orig.slice(3)}`
  if (/^les\s+/i.test(orig)) return `des ${orig.slice(4)}`
  if (/^la\s+/i.test(orig)) return `de la ${orig.slice(3)}`
  if (/^l[’']/i.test(orig)) return `de ${orig}`
  return `de ${orig}`
}

function fraseSobreObjeto(f: Ficha, o: Ficha['objetos'][number], variante: number, preferirPedido = false): Fala | undefined {
  const lang = f.lang
  const ptObj = limparPtObj(o.pt)
  const oferta = preferirPedido ? ofertaDoObjeto(f, o) : undefined
  const v = variante % 3

  if (lang === 'en') {
    if (oferta) return { orig: `Could I have ${umDoItemEn(f, oferta)}, please?`, rom: '', pt: `Posso pedir ${ptObj}, por favor?` }
    if (v === 0) return { orig: `Tell me about ${o.orig}.`, rom: '', pt: `Me fale sobre ${ptObj}.` }
    if (v === 1) {
      const plural = enPlural(o.orig, o.pt)
      return { orig: `${plural ? 'What are' : 'What is'} ${o.orig}?`, rom: '', pt: `${plural ? 'O que são' : 'O que é'} ${ptObj}?` }
    }
    return { orig: `Can you tell me more about ${o.orig}?`, rom: '', pt: `Pode me contar mais sobre ${ptObj}?` }
  }

  if (lang === 'de') {
    if (oferta) return { orig: `${deIndefAkku(o.orig)}, bitte.`, rom: '', pt: `Quero ${ptObj}, por favor.` }
    const plural = /^(?:os|as)\s/i.test(ptObj)
    if (v === 0) return { orig: `Erzähl mir über ${deAkku(o.orig)}.`, rom: '', pt: `Me fale sobre ${ptObj}.` }
    if (v === 1) return { orig: `${plural ? 'Was sind' : 'Was ist'} ${o.orig}?`, rom: '', pt: `${plural ? 'O que são' : 'O que é'} ${ptObj}?` }
    return { orig: `Kannst du mir mehr über ${deAkku(o.orig)} erzählen?`, rom: '', pt: `Pode me contar mais sobre ${ptObj}?` }
  }

  if (lang === 'fr') {
    if (oferta) return { orig: `${cap(umDoItemFr(f, oferta))}, s’il vous plaît.`, rom: '', pt: `Quero ${ptObj}, por favor.` }
    const plural = /^les\s/i.test(o.orig)
    if (v === 0) return { orig: `Parlez-moi ${frDe(o.orig)}.`, rom: '', pt: `Me fale sobre ${ptObj}.` }
    if (v === 1) return { orig: `Qu’est-ce que c’est, ${o.orig} ?`, rom: '', pt: `${plural ? 'O que são' : 'O que é'} ${ptObj}?` }
    return { orig: `Pouvez-vous m’en dire plus sur ${o.orig} ?`, rom: '', pt: `Pode me contar mais sobre ${ptObj}?` }
  }

  const rom = o.rom?.trim() ?? ''
  if (!rom) return undefined

  if (lang === 'ja') {
    if (oferta) return { orig: `${o.orig}をください。`, rom: `${cap(rom)} o kudasai.`, pt: `Quero ${ptObj}, por favor.` }
    if (v === 0) return { orig: `${o.orig}について教えてください。`, rom: `${cap(rom)} ni tsuite oshiete kudasai.`, pt: `Me fale sobre ${ptObj}, por favor.` }
    if (v === 1) return { orig: `${o.orig}は何ですか？`, rom: `${cap(rom)} wa nan desu ka?`, pt: `O que é ${ptObj}?` }
    return { orig: `${o.orig}をもっと教えてください。`, rom: `${cap(rom)} o motto oshiete kudasai.`, pt: `Pode me contar mais sobre ${ptObj}?` }
  }

  if (lang === 'zh') {
    if (oferta) return { orig: `我要${o.orig}。`, rom: `Wǒ yào ${rom}.`, pt: `Eu quero ${ptObj}.` }
    if (v === 0) return { orig: `请跟我说说${o.orig}。`, rom: `Qǐng gēn wǒ shuōshuo ${rom}.`, pt: `Me fale sobre ${ptObj}, por favor.` }
    if (v === 1) return { orig: `${o.orig}是什么？`, rom: `${cap(rom)} shì shénme?`, pt: `O que é ${ptObj}?` }
    return { orig: `你能多介绍一下${o.orig}吗？`, rom: `Nǐ néng duō jièshào yíxià ${rom} ma?`, pt: `Pode me contar mais sobre ${ptObj}?` }
  }

  if (lang === 'arz' || lang === 'ar') {
    if (oferta) return { orig: `عايز ${o.orig}، لو سمحت.`, rom: `ʿĀyiz ${rom}, law samaḥt.`, pt: `Quero ${ptObj}, por favor.` }
    if (v === 0) return { orig: `احكيلي عن ${o.orig}.`, rom: `Iḥkīli ʿan ${rom}.`, pt: `Me fale sobre ${ptObj}.` }
    if (v === 1) return { orig: `إيه حكاية ${o.orig}؟`, rom: `Ēh ḥikāyit ${rom}?`, pt: `Qual é a história de ${ptObj}?` }
    return { orig: `ممكن تقولي أكتر عن ${o.orig}؟`, rom: `Mumkin tiʾulli aktar ʿan ${rom}?`, pt: `Pode me contar mais sobre ${ptObj}?` }
  }

  return undefined
}

function sugestoesDeIds(itens: readonly ItemCurriculo[], ids: readonly string[], permiteApres: boolean): Fala[] {
  const filtrados = permiteApres ? ids : ids.filter(id => !ehItemApresentacao(id))
  return filtrados
    .map(id => itens.find(i => i.id === id))
    .filter((i): i is ItemCurriculo => Boolean(i?.formas?.length))
    .map(i => ({ orig: i.formas![0], rom: i.romanizacao?.[0] ?? '', pt: i.pt ?? i.titulo }))
}

function sugestoesGerais(lang: string): readonly Fala[] {
  return SUGESTOES_GERAIS[lang] ?? (lang === 'ar' ? SUGESTOES_GERAIS.arz : SUGESTOES_GERAIS.en)
}

/**
 * Gera 2 a 3 sugestões de resposta deduplicadas, válidas e ligadas ao assunto imediato da conversa
 * nos 6 idiomas (`en`, `de`, `fr`, `ja`, `zh`, `arz`), nunca devolvendo apresentação solta fora de
 * abertura/cumprimento.
 */
export function sugestoesContextuais(ctx: ContextoSugestoes): Fala[] {
  const { ficha, itens } = ctx
  const lang = ficha.lang
  const permiteApres = ehTurnoApresentacao(ctx)
  const out: Fala[] = []
  const vistos = new Set<string>()
  const entradaNorm = ctx.entrada?.trim() ? normalizar(lang, ctx.entrada) : ''

  const add = (f: Fala | undefined, aceitarApres = permiteApres) => {
    if (out.length >= 3) return
    const n = normalizarSugestao(f, lang, aceitarApres)
    if (!n) return
    const chave = normalizar(lang, n.orig) || n.orig.toLowerCase()
    if (vistos.has(chave)) return
    vistos.add(chave)
    out.push(n)
  }

  // (a) Sugestões já presentes, filtrando apresentação solta fora de abertura/cumprimento.
  for (const s of ctx.existentes ?? []) add(s)
  if (out.length >= 2) return out

  const ultimas = ctx.ultimasFalas ?? []
  const textoNativo = [ctx.entrada ?? '', ...ultimas.map(f => f.orig)].join(' ')
  const textoNativoNorm = normalizar(lang, textoNativo)
  const textoPt = semAcento([ctx.assunto ?? '', ctx.entrada ?? '', ...ultimas.map(f => f.pt), ...ultimas.map(f => f.orig)].join(' ').toLowerCase())

  // (b) Alternativas/respostas das oportunidades relacionadas ao assunto/turno recente.
  const opsRanqueadas = ranquearOportunidades(ficha, itens, ultimas, textoNativo, textoNativoNorm, textoPt, ctx.adaptacao, ctx.assuntosNpc)
  const opsDiretas = opsRanqueadas.filter(x => x.score >= 4).map(x => x.op)
  const entradaPt = semAcento((ctx.entrada ?? '').toLowerCase())
  const objetosDiretos = ficha.objetos.filter(o => entradaNorm && (
    citaObjetoNoTexto(lang, o, ctx.entrada ?? '', entradaNorm, entradaPt, itens)
    || tokensConteudo(o.nota).some(tok => contemPalavras(entradaPt, tok))
  ))
  // A pergunta nova tem prioridade sobre a unidade em estudo e os objetos mencionados na abertura.
  // Duas formas sobre o mesmo objeto evitam preencher os chips com assunto alheio.
  if (!permiteApres && objetosDiretos.length) {
    for (const o of objetosDiretos) add(fraseSobreObjeto(ficha, o, 0))
    for (const o of objetosDiretos) add(fraseSobreObjeto(ficha, o, 2))
    if (out.length >= 2) return out
  }
  for (const op of opsDiretas) {
    for (const alt of op.alternativas) {
      const altNorm = normalizar(lang, alt.orig)
      if (entradaNorm && altNorm && entradaNorm.includes(altNorm)) continue
      add(alt)
    }
  }

  // (c) Frases naturais sobre os objetos relevantes do morador nos 6 idiomas.
  const objsRanqueados = ranquearObjetos(ficha, itens, textoNativo, textoNativoNorm, textoPt, opsDiretas)
  let usouPedido = false

  if (permiteApres) {
    // Em cumprimento/apresentação: até 1 objeto diretamente citado na abertura, depois itens da unidadeAtual.
    const direto = objsRanqueados.find(x => x.score >= 6)
    if (direto) add(fraseSobreObjeto(ficha, direto.obj, 0))
    for (const s of sugestoesDeIds(itens, ctx.unidadeAlvos ?? [], true)) add(s, true)
    for (let i = 0; i < objsRanqueados.length; i++) {
      const querPedido = !usouPedido && Boolean(ofertaDoObjeto(ficha, objsRanqueados[i].obj))
      if (querPedido) usouPedido = true
      add(fraseSobreObjeto(ficha, objsRanqueados[i].obj, i, querPedido))
    }
  } else {
    for (let i = 0; i < objsRanqueados.length; i++) {
      const querPedido = !usouPedido && Boolean(ofertaDoObjeto(ficha, objsRanqueados[i].obj))
      if (querPedido) usouPedido = true
      add(fraseSobreObjeto(ficha, objsRanqueados[i].obj, i, querPedido))
    }
    for (const { op } of opsRanqueadas) {
      for (const alt of op.alternativas) add(alt, false)
    }
    // (d) Fora de cumprimento/apresentação: nunca itens de apresentação da unidadeAtual.
    for (const s of sugestoesDeIds(itens, ctx.unidadeAlvos ?? [], false)) add(s, false)
    for (const s of sugestoesDeIds(itens, ctx.assuntosNpc ?? [], false)) add(s, false)
  }

  // Fallback geral do lugar/conversa no idioma (nunca apresentação solta).
  for (const g of sugestoesGerais(lang)) add(g, false)

  return out.slice(0, 3)
}
