// Revisão adversarial (#526) da conversa livre do Cairo (#517: Salma, Nadia, Karim). Cada bloco reproduz um defeito
// achado na revisão e trava a correção. Sem navegador, sem API paga.
import { describe, expect, it } from 'vitest'
import { FICHAS_CAIRO as F, PERCURSO_ARZ, UNIDADES_ARZ } from '../../content/conversa/cairo.ts'
import { FICHAS_FREIBURG } from '../../content/conversa/freiburg.ts'
import { FICHAS_KYOTO } from '../../content/conversa/kyoto.ts'
import { FICHAS_XIAN } from '../../content/conversa/xian.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { respostaLocal } from './local.ts'
import { sistemaEstavel } from './prompt.ts'
import { acharItens, lembrancasPertinentes, memoriaVazia, registroVazio, unidadeAtual } from './motor.ts'
import type { Ficha, Lembranca } from './tipos.ts'

const ITENS = curriculoDe('arz')!.itens
const local = (npc: string, entrada: string, ficha: Ficha = F[npc]) =>
  respostaLocal({ ficha, memoria: memoriaVazia(), entrada, turno: 0, sugestoes: [], itens: ITENS })
const sentido = (npc: string, entrada: string) => local(npc, entrada).sentido

describe('#526 modo local arz: cumprimento × despedida', () => {
  it('"salam alaikum" e variantes latinas são cumprimento, nunca despedida', () => {
    for (const e of ['salam alaikum', 'Salam Alaikum!', 'el salam alaikum', 'salamu alaikum', 'assalamu alaikum', 'issalamu aleku', 'asalamu alaykum', 'salam 3alaykum']) {
      expect(sentido('salma', e), e).toBe('cumprimentou')
    }
  })
  it('em escrita árabe: السلام عليكم / سلام عليكم / سلامات são cumprimento; سلام e مع السلامة são despedida', () => {
    for (const e of ['السلام عليكم', 'السَّلامُ عَلَيْكُم', 'سلام عليكم', 'سلامات', 'وعليكم السلام']) expect(sentido('nadia', e), e).toBe('cumprimentou')
    for (const e of ['سلام', 'سلام يا نادية', 'مع السلامة', 'مع السلامه', 'باي']) expect(sentido('nadia', e), e).toBe('despedida')
  })
  it('"سلام" dentro de outra palavra não é tchau: o nome إسلام/Islam vira nome, e "ismi Salam" também', () => {
    const r = local('karim', 'اسمي إسلام')
    expect(r.sentido).toBe('disse o nome')
    expect(r.fala[0].orig).toBe('أهلا يا إسلام!')
    expect(sentido('karim', 'ismi Salam')).toBe('disse o nome')
    expect(sentido('karim', 'اسمي سلام')).toBe('disse o nome')
  })
  it('tchau em latim realista: ma3a el salama, ma3 elsalama, maasalama, bye', () => {
    for (const e of ['ma3a el salama', 'ma3 elsalama', 'maasalama', 'ma3a salama', 'salam', 'bye']) expect(sentido('karim', e), e).toBe('despedida')
  })
  it('cumprimentos cairotas comuns: ازيك، صباح الخير, ezzayek, izzayyik, sabah el kheir', () => {
    for (const e of ['إزيك', 'ازيك يا كريم', 'صباح الخير', 'ezzayek', 'izzayyik', 'sabah el kheir', 'ahlan']) expect(sentido('karim', e), e).toBe('cumprimentou')
  })
})

describe('#526 modo local arz: não entendi e obrigado', () => {
  it('as frases de ajuda que o próprio prompt ensina (مش فاهم / تاني لو سمحت / شوية شوية) viram "não entendeu"', () => {
    for (const e of ['مش فاهم', 'مش فاهمة', 'تاني لو سمحت', 'تاني', 'شوية شوية', 'شويه شويه', 'مفهمتش', '؟',
      'mish fahim', 'mesh fahem', 'msh fahma', 'mafhemtesh', 'tani', 'tani law samaht', 'shwaya shwaya', 'shwayya shwayya']) {
      expect(sentido('salma', e), e).toBe('não entendeu')
    }
  })
  it('"تاني" numa frase de pedido (outro quilo) não é "não entendi"', () => {
    expect(sentido('nadia', 'عايز كيلو موز تاني')).not.toBe('não entendeu')
  })
  it('obrigado egípcio: متشكر/متشكرة e motashakker, além de شكرا/shukran', () => {
    for (const e of ['متشكر', 'متشكرة', 'شكرًا', 'shukran', 'motashakkir', 'mutashakkera']) expect(sentido('nadia', e), e).toBe('agradeceu')
  })
})

describe('#526 modo local arz: objeto só por palavra inteira', () => {
  it('"ايه" dentro de "حكاية" ou atravessando "شاي هنا" não é pergunta de objeto', () => {
    expect(sentido('salma', 'دي حكاية حلوة')).not.toMatch(/^perguntou/)
    expect(sentido('salma', 'عايز شاي هنا')).not.toMatch(/^perguntou/)
  })
  it('"دكة" não casa atravessando "عندك هنا"; casa com artigo (الدكة) e sufixo de posse (شنطتي → شنطة)', () => {
    expect(sentido('salma', 'عندك هنا')).not.toBe('perguntou sobre banco (de madeira)')
    expect(sentido('salma', 'الدكة دي قديمة')).toBe('perguntou sobre banco (de madeira)')
    expect(sentido('salma', 'إيه معنى شنطتي؟')).toBe('perguntou sobre bolsa')
    // A forma possessiva é reconhecida no vocabulário, mas nomear a bolsa não
    // responde à pergunta de localização "onde está minha bolsa?".
    expect(local('salma', 'فين شنطتي؟')).toMatchObject({ limiteLocal: true, entendeu: false, acao: 'nenhuma' })
  })
  it('gênero do demonstrativo: دي para ة (شنطة، كراسة، دكة، ساعة), ده para o resto', () => {
    for (const [npc, e, d] of [['salma', 'إيه الشنطة؟', 'دي'], ['salma', 'الكراسة؟', 'دي'], ['karim', 'الساعة؟', 'دي'], ['karim', 'التليفون؟', 'ده'], ['nadia', 'بكام الموز؟', 'ده'], ['nadia', 'جنيه؟', 'ده']] as const) {
      expect(local(npc, e).fala[0].orig.split(' ')[0], `${npc}: ${e}`).toBe(d)
    }
  })
  it('isolamento: as heurísticas arz não disparam em ja/zh/de/fr', () => {
    const outras = { ...FICHAS_KYOTO, ...FICHAS_XIAN, ...FICHAS_FREIBURG }
    for (const f of Object.values(outras)) {
      for (const e of ['salam', 'tani', 'shwaya shwaya', 'ismi Caio', 'motashakkir', 'ezzayek', 'bye']) {
        const r = respostaLocal({ ficha: f, memoria: memoriaVazia(), entrada: e, turno: 0, sugestoes: [], itens: [] })
        expect(['despedida', 'não entendeu', 'disse o nome', 'agradeceu', 'cumprimentou'], `${f.id}: ${e} → ${r.sentido}`).not.toContain(r.sentido)
      }
    }
  })
})

describe('#526 evidência do currículo arz: forma árabe não atravessa palavras', () => {
  it('"عندك هنا" / "ايدك هي" não dão evidência de دكة; "الدكة" e "على الدكة" dão', () => {
    for (const e of ['عندك هنا إيه', 'ايدك هي', 'معاك هنا']) expect(acharItens('arz', ITENS, e), e).not.toContain('arz.lex.دكة')
    for (const e of ['الدكة', 'لقيتها على الدكّة']) expect(acharItens('arz', ITENS, e), e).toContain('arz.lex.دكة')
  })
  it('forma de várias palavras ainda casa (الساعة كام / بتاع مين), com harakat e ة/ه', () => {
    expect(acharItens('arz', ITENS, 'الساعَه كام دلوقتي؟')).toContain('arz.can.marcar-horario')
    expect(acharItens('arz', ITENS, 'الكتاب ده بتاع مين؟')).toContain('arz.can.falar-de-pertences')
  })
  it('percurso avança até null com frases inteiras, harakat, hamza trocada e ة digitada ه', () => {
    const FRASES: Record<string, string[]> = {
      'arz-a1-01': ['السَّلامُ عَلَيْكُم!', 'اسمى كايو، انا من البرازيل'],
      'arz-a1-02': ['ايه ده؟ ده كِتاب قديم', 'الشنطه دي حلوه'],
      'arz-a1-03': ['الكراسه دي بتاع مين؟', 'لقيتها على الدكه'],
      'arz-a1-04': ['رقم تليفونى واحد اتنين تلاته'],
      'arz-a1-05': ['الساعه كام؟ الساعه تلاته ونص'],
      'arz-a1-06': ['بكام الكيلو؟ بعشرين جنيه؟'],
      'arz-a1-07': ['عايزه كيلو موز وشوية بلح لو سمحتي'],
      // #544: unidades do Ḥasan (08/09) e do Dr. Tarek (10/11), com harakat, hamza trocada e ة digitada ه
      'arz-a1-08': ['المحطه فين؟', 'الشارع فين يا حسن'],
      'arz-a1-09': ['على طول، الجامع يمين'],
      'arz-a1-10': ['فيه صيدليه هنا؟ عايز دوا'],
      'arz-a1-11': ['بتشتغل ايه؟ عندك روشتة وميه'],
    }
    const reg = registroVazio()
    for (const u of UNIDADES_ARZ) {
      expect(unidadeAtual(PERCURSO_ARZ, reg, 'A1')?.id, `foco antes de ${u.id}`).toBe(u.id)
      for (const f of FRASES[u.id]) for (const id of acharItens('arz', ITENS, f))
        reg.evidencias.push({ item: id, nivel: 'recuperado', iniciativa: 'jogador', apoios: [], t: 1, onde: 'conversa:x', npc: u.npc, modo: 'autonoma', trecho: f, conversa: '' })
    }
    expect(unidadeAtual(PERCURSO_ARZ, reg, 'A1')).toBeNull()
  })
  it('zero arz.lex.* em frases comuns em português', () => {
    for (const e of ['tem um banco aqui', 'o quilo está caro', 'sabia que isso é bom', 'a balada foi boa', 'meu celular quebrou', 'santa catarina', 'que horas são?', 'quero banana']) {
      expect(acharItens('arz', ITENS, e).filter(i => i.startsWith('arz.lex.')), e).toEqual([])
    }
  })
})

describe('#526 lembranças em árabe', () => {
  const lem = (id: string, texto: string): Lembranca => ({ id, tipo: 'contou', texto, importancia: 1, privada: false, t: 0, tJogo: 0, mencionadaEm: 0 })
  it('artigo ال não separa a lembrança (الموز = موز) e يا/ده não puxam lembrança qualquer', () => {
    const ls = [lem('m1', 'o jogador gosta de الموز'), lem('m2', 'o jogador chamou يا سلمى'), lem('m3', 'ده foi o que ele disse')]
    expect(lembrancasPertinentes(ls, 'عايز موز يا ستي، ده كويس', '', 5, 1, 'arz').map(l => l.id)).toEqual(['m1'])
    expect(lembrancasPertinentes([lem('a', 'perdeu a شنطة'), lem('b', 'gosta de بلح')], 'فين الشنطة؟', '', 5, 1, 'arz').map(l => l.id)).toEqual(['a'])
  })
})

describe('#526 prompt estável do Cairo', () => {
  it('sem alemão, mandarim, japonês nem moeda alheia nas 6 fichas; o outro de Salma/Nadia é egípcio (متشكرة, sem شاكرة)', () => {
    for (const f of Object.values(F)) {
      const s = sistemaEstavel(f)
      expect(s, f.id).not.toMatch(/Ich verstehe|Brezel|Bitte|pinyin|hanzi|[぀-ヿ一-鿿]|ienes|euros?\b/u)
    }
    for (const id of ['salma', 'nadia']) expect(JSON.stringify(F[id]), id).not.toMatch(/شاكرة/)
  })
})
