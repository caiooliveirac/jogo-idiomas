// Conversa local: quando a API não responde (sem rede, teto de gasto, erro), o morador continua conversando
// com falas da ficha e regras simples. Mais pobre, mas utilizável, e registra evidência do mesmo jeito.
import type { ItemCurriculo } from '../curriculo.ts'
import { normalizar, parecePortuguesBr } from './escrita.ts'
import type { Fala, Ficha, MemoriaNpc, RespostaNpc } from './tipos.ts'

const tem = (t: string, ...xs: string[]) => xs.some(x => t.includes(x))
const sorteio = <T>(xs: T[], semente: number) => xs[Math.abs(semente) % xs.length]

function base(over: Partial<RespostaNpc>): RespostaNpc {
  return { fala: [], sentido: '', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: '', acao: 'nenhuma', item: '', ...over }
}

export interface EntradaLocal { ficha: Ficha; memoria: MemoriaNpc; entrada: string; turno: number; sugestoes: Fala[]; itens: readonly ItemCurriculo[] }

/** Resposta sem modelo. `sugestoes` vem da unidade em foco (itens do currículo). */
export function respostaLocal(e: EntradaLocal): RespostaNpc {
  const { ficha: f, memoria: m } = e
  const lang = f.lang
  const crua = e.entrada.toLowerCase()
  const t = normalizar(lang, e.entrada)
  const L = f.local
  const pt = parecePortuguesBr(e.entrada)
  const sug = e.sugestoes.slice(0, 3)
  const kana = (...xs: string[]) => xs.map(x => normalizar(lang, x))

  if (tem(crua, 'tchau', 'até logo', 'ate logo') || tem(t, ...kana('さようなら', 'またね', 'じゃあね', '再见', 'مع السلامة'))) {
    return base({ fala: [sorteio(L.despedida, e.turno)], sentido: 'despedida', assunto: 'despedida', acao: 'despedir', sugestoes: sug })
  }
  if (tem(crua, 'obrigad') || tem(t, ...kana('ありがとう', '谢谢', 'شكرا'))) {
    return base({ fala: [sorteio(L.obrigado, e.turno)], sentido: 'agradeceu', assunto: m.assuntos[0] ?? '', sugestoes: sug })
  }
  if (tem(crua, 'não entendi', 'nao entendi', '?') && crua.trim().length <= 3 || tem(crua, 'não entendi', 'nao entendi') || tem(t, ...kana('わかりません', '听不懂', 'مش فاهم'))) {
    return base({ fala: [sorteio(L.naoEntendi, e.turno)], sentido: 'não entendeu', assunto: m.assuntos[0] ?? '', sugestoes: sug })
  }
  // "Como se diz X?" / "o que é X?": procura entre os objetos à vista.
  const obj = f.objetos.find(o => crua.includes(o.pt.toLowerCase().split(/[ ,(]/)[0]) || t.includes(normalizar(lang, o.orig)) || t.includes(normalizar(lang, o.rom)))
  if (obj || tem(t, ...kana('なんですか', '什么', 'ايه')) || tem(crua, 'o que é', 'o que e', 'como se diz')) {
    const o = obj ?? sorteio(f.objetos, e.turno)
    const fala: Fala = lang === 'ja' ? { orig: `${o.orig}です。`, rom: `${o.rom} desu.`, pt: `É ${o.pt}.` }
      : lang === 'zh' ? { orig: `这是${o.orig}。`, rom: `Zhè shì ${o.rom}.`, pt: `Isto é ${o.pt}.` }
        : { orig: `ده ${o.orig}.`, rom: `Da ${o.rom}.`, pt: `Isto é ${o.pt}.` }
    return base({ fala: [fala], ensino: [{ ...fala, nota: o.nota }], sentido: `perguntou sobre ${o.pt}`, assunto: o.pt, sugestoes: sug })
  }
  const nome = e.entrada.match(/(?:watashi wa|わたしは|私は|meu nome é|me chamo|我叫|اسمي)\s*([^\s、。.!]+)/i)?.[1]?.replace(/(desu|です)$/i, '')
  if (nome) {
    const f2: Fala = lang === 'ja' ? { orig: `${nome}さん！よろしくおねがいします。`, rom: `${nome}-san! Yoroshiku onegai shimasu.`, pt: `${nome}! Muito prazer.` }
      : { orig: `${nome}！`, rom: `${nome}!`, pt: `${nome}!` }
    return base({ fala: [f2], lembrar: [{ tipo: 'contou', texto: `o jogador se chama ${nome}`, importancia: 3, privada: false, quem: '', corrige: '' }], sentido: 'disse o nome', assunto: 'apresentação', sugestoes: sug })
  }
  if (f.oferece?.length && tem(t, ...kana('ください', 'おねがいします', '要', 'عايز'))) {
    return base({ fala: [sorteio(L.obrigado, e.turno)], sentido: 'pediu algo', assunto: 'pedido', acao: 'oferecer_item', item: f.oferece[0].item, sugestoes: sug })
  }
  if (tem(t, ...kana('こんにちは', 'おはよう', 'こんばんは', '你好', 'اهلا', 'السلام')) || tem(crua, 'oi', 'olá', 'ola', 'bom dia')) {
    return base({ fala: [sorteio(m.visitas > 1 && L.retorno.length ? L.retorno : L.saudacao, e.turno)], sentido: 'cumprimentou', assunto: 'cumprimento', sugestoes: sug })
  }
  return base({
    fala: [sorteio(L.outro, e.turno), sorteio(L.pergunta, e.turno + 1)],
    entendeu: !pt, sentido: pt ? 'escreveu em português' : 'algo que o modo local não entende', assunto: m.assuntos[0] ?? '', sugestoes: sug,
  })
}

/** Sugestões locais: frases prontas dos itens-alvo (escrita nativa + romanização + português). */
export function sugestoesDosItens(itens: readonly ItemCurriculo[], ids: readonly string[]): Fala[] {
  return ids.map(id => itens.find(i => i.id === id)).filter((i): i is ItemCurriculo => Boolean(i?.formas?.length))
    .map(i => ({ orig: i.formas![0], rom: i.romanizacao?.[0] ?? '', pt: i.pt ?? i.titulo })).slice(0, 3)
}
