// Revisão adversarial da conversa livre de Strasbourg (#563, parte t2 da #553). Cada bloco trava um defeito real
// achado na entrega da t1 (#555) e falharia na versão anterior; os blocos de cobertura (boatos nos 6 sentidos,
// gatilho por horário, isolamento) fecham o que a t1 só testou em parte. Sem navegador e sem API paga.
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { FICHAS_DUBLIN } from '../../content/conversa/dublin.ts'
import { FICHAS_CAIRO } from '../../content/conversa/cairo.ts'
import { FICHAS_FREIBURG } from '../../content/conversa/freiburg.ts'
import { FICHAS_KYOTO } from '../../content/conversa/kyoto.ts'
import { FICHAS, PERCURSOS } from '../../content/conversa/index.ts'
import { FICHAS_STRASBOURG, UNIDADES_FR } from '../../content/conversa/strasbourg.ts'
import { FICHAS_XIAN } from '../../content/conversa/xian.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { rpg } from '../../content/rpg.ts'
import { strasbourg } from '../../content/strasbourg.ts'
import { strasbourgMapa } from '../../content/strasbourg-mapa.ts'
import { capituloAtual, newGame } from '../game.ts'
import { medir } from '../metas.ts'
import { fracaoNativa, parecePortuguesBr } from './escrita.ts'
import { cenaPendente, fecharCenaPelaConversa } from './cena.ts'
import { fichasDaCidade } from './ficha-derivada.ts'
import { askNpc, CANONICAL_KNOWLEDGE } from '../conhecimento.ts'
import { moradorParaConversaLivre, substituiCena } from './gatilho.ts'
import { respostaLocal } from './local.ts'
import { acharItens, aplicarMemoria, memoriaVazia } from './motor.ts'
import { sistemaEstavel } from './prompt.ts'
import type { Ficha, PedidoTurno, RespostaNpc } from './tipos.ts'
import { montarContexto, partidaVazia, processarTurno, relacao } from './turno.ts'

const ITENS = curriculoDe('fr')!.itens
const F = FICHAS_STRASBOURG
const local = (npc: string, entrada: string, turno = 0) => respostaLocal({ ficha: F[npc], memoria: memoriaVazia(), entrada, turno, sugestoes: [], itens: ITENS })
const resp = (over: Partial<RespostaNpc> = {}): RespostaNpc => ({ fala: [{ orig: 'Bonjour !', rom: '', pt: 'Bom dia!' }], sentido: '', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: '', acao: 'nenhuma', item: '', ...over })
const ped = (turno: string, entrada: string, over: Partial<PedidoTurno> = {}): PedidoTurno => ({ turno, cidade: 'strasbourg', npc: 'roux', entrada, nivel: 'A1', hora: 9, tJogo: Date.UTC(2026, 11, 7, 9), dinheiro: 2000, missao: '', revisar: [], camadas: { rom: false, pt: true }, sugestoesMostradas: [], ...over })
const deps = () => ({ fichas: F, percurso: PERCURSOS.fr, itens: ITENS, agora: 1_800_000_000_000, modelo: async () => null })

describe('#563 · português que escreve igual ao francês sem acento continua português', () => {
  // Antes: PALAVRAS_FR tinha ta (tá), ai (aí), dois, nos (nós), tres (três), va (vá), vais, mes (mês), es (és), meme —
  // e "tá bom, obrigado" deixava de ser português na conversa em francês (a ponte não ajudava o jogador).
  it('frases em português com tá/aí/dois/três/mês não viram francês', () => {
    for (const s of ['tá bom, obrigado', 'ta bom obrigado', 'aí eu quero um pão', 'eu quero dois pães, por favor', 'é o meu mês de férias', 'o que é isso?', 'como eu peço um croissant?', 'não entendi nada'])
      expect(parecePortuguesBr(s, 'fr'), s).toBe(true)
    for (const w of ['ta', 'ai', 'dois', 'nos', 'tres', 'va', 'vais', 'mes', 'es', 'meme']) expect(fracaoNativa('fr', w), w).toBe(0)
  })
  it('francês curto segue francês', () => {
    for (const s of ["Est-ce que c'est loin ?", "Qu'est-ce que c'est ?", 'Il a un livre.', 'Je viens de Fribourg.', 'Où est la gare ?', 'Mais oui !', 'Je vais à la gare.', 'Ça va très bien, merci.', 'Tu es brésilien ?', 'Je dois partir.', 'Nos amis viennent à table.'])
      expect(parecePortuguesBr(s, 'fr'), s).toBe(false)
  })
})

describe('#563 · Pardon/Comment só viram "não entendi" quando curtos', () => {
  // Antes: qualquer frase com "Comment"/"Pardon" e "?" era "não entendeu" — inclusive perguntas de verdade.
  it('perguntas de verdade não viram pedido de repetição', () => {
    for (const s of ['Comment vous appelez-vous ?', 'Comment ça va ?', 'Pardon, où est la gare ?', 'Comment allez-vous ?'])
      expect(local('roux', s).sentido, s).not.toBe('não entendeu')
  })
  it('pedido de repetição curto continua "não entendi"; cortesia + pedido continua venda', () => {
    for (const s of ['Pardon ?', 'Comment ?', 'Comment ça ?', 'Pardon, madame ?', 'Vous pouvez répéter ?', 'Je ne comprends pas', 'Encore une fois, s’il vous plaît'])
      expect(local('roux', s).sentido, s).toBe('não entendeu')
    expect(local('roux', 'Pardon, je voudrais un croissant').item).toBe('croissant')
    expect(local('roux', 'Comment dit-on pain ?').fala[0].orig).toBe('C’est le pain.')
  })
})

describe('#563 · "Un croissant, merci" é pedido, não agradecimento', () => {
  // Antes: o "merci" vinha antes do pedido e o modo local só agradecia, sem vender.
  it('quantidade + item + merci vende o item certo; merci sozinho ou "Merci pour…" agradece', () => {
    expect(local('roux', 'Un croissant, merci')).toMatchObject({ acao: 'oferecer_item', item: 'croissant' })
    expect(local('roux', 'Deux pains, merci')).toMatchObject({ acao: 'oferecer_item', item: 'pain' })
    expect(local('roux', 'Je voudrais un café, merci')).toMatchObject({ acao: 'oferecer_item', item: 'cafe-fr' })
    expect(local('lucie', 'Une tarte flambée, merci')).toMatchObject({ acao: 'oferecer_item', item: 'tarte-flambee' })
    expect(local('roux', 'quero um pão, obrigado')).toMatchObject({ acao: 'oferecer_item', item: 'pain' })
    for (const [npc, s] of [['roux', 'Merci'], ['roux', 'Merci beaucoup'], ['roux', 'Merci pour le pain'], ['lucie', 'Un croissant, merci'], ['bastien', 'Un croissant, merci']] as const) {
      const r = local(npc, s)
      expect(r.sentido, `${npc}: ${s}`).toBe('agradeceu')
      expect(r.acao, `${npc}: ${s}`).not.toBe('oferecer_item')
    }
  })
  it('pelo turno completo: "Un croissant, merci" vende a 120', async () => {
    const r = await processarTurno(partidaVazia(), ped('t-rev-merci', 'Un croissant, merci'), deps())
    expect(r.venda).toEqual({ item: 'croissant', preco: 120, pt: 'um croissant da Boulangerie Roux' })
  })
})

describe('#563 · ensino de objeto no plural concorda', () => {
  // Antes: "C’est les apôtres." / "É os apóstolos." (erro de gramática ensinado ao jogador).
  it('les apôtres → "Ce sont les apôtres." / "São os apóstolos."; singular segue C’est', () => {
    for (const s of ['o que são os apóstolos?', 'apôtre ?', 'Les apôtres, c’est quoi ?']) {
      expect(local('bastien', s).fala[0], s).toEqual({ orig: 'Ce sont les apôtres.', rom: '', pt: 'São os apóstolos.' })
    }
    expect(local('bastien', 'o que é o relógio?').fala[0]).toEqual({ orig: 'C’est l’horloge.', rom: '', pt: 'É o relógio.' })
    expect(local('lucie', 'o que é o suco de maçã?').fala[0].orig).toBe('C’est le jus de pomme.')
    expect(local('roux', 'o que é o forno?').fala[0].orig).toBe('C’est le four.')
    // nenhuma fala de ensino, em nenhum turno, diz "C’est les"
    for (const f of Object.values(F)) for (let turno = 0; turno < 8; turno++) {
      expect(respostaLocal({ ficha: f, memoria: memoriaVazia(), entrada: 'Qu’est-ce que c’est ?', turno, sugestoes: [], itens: ITENS }).fala[0].orig).not.toMatch(/C’est les/)
    }
  })
})

describe('#563 · "je suis" + palavra capitalizada que não é nome', () => {
  // Antes: "Je suis Portugais" e "Je suis En retard" viravam "Bonjour Portugais !" / "Bonjour En !".
  it('nacionalidade/palavra-função capitalizada não vira nome; nome real vira', () => {
    for (const s of ['Je suis Portugais', 'Je suis En retard', 'Je suis Ravi', 'Je suis Touriste', 'Je suis brésilien', 'Je suis étudiant', 'Je suis fatigué', 'Je suis en retard'])
      expect(local('roux', s).sentido, s).not.toBe('disse o nome')
    for (const [s, nome] of [["Je m'appelle Caio", 'Caio'], ['Je m’appelle Ana', 'Ana'], ["Moi, c'est Lucas", 'Lucas'], ['Je suis Caio', 'Caio'], ['Je suis Marie', 'Marie']])
      expect(local('roux', s).fala[0].orig, s).toBe(`Bonjour ${nome} !`)
  })
})

describe('#563 · despedidas francesas completas', () => {
  it('Bonne nuit e À tout à l’heure são despedida', () => {
    for (const s of ['Bonne nuit', 'À tout à l’heure', "A tout a l'heure", 'Au revoir', 'Bonne journée'])
      expect(local('bastien', s).sentido, s).toBe('despedida')
    for (const s of ['Bonjour', 'Bonsoir']) expect(local('bastien', s).sentido, s).toBe('cumprimentou')
  })
})

describe('#563 · léxico no plural gera evidência (sem falso positivo em português)', () => {
  // Antes: "deux pains", "les croissants", "deux cafés", "tartes flambées" não geravam fr.lex.*.
  it('plurais naturais casam o item lex certo', () => {
    const casos: [string, string][] = [['Deux pains, s’il vous plaît', 'fr.lex.pain'], ['Les croissants sont chauds ?', 'fr.lex.croissant'], ['Trois croissants !', 'fr.lex.croissant'],
      ['Deux cafés, s’il vous plaît', 'fr.lex.café'], ['Les tartes flambées sont prêtes ?', 'fr.lex.tarte-flambée'], ['Il y a deux trams', 'fr.lex.tram'], ['Les tables sont prêtes', 'fr.lex.table']]
    for (const [s, id] of casos) expect(acharItens('fr', ITENS, s), s).toContain(id)
  })
  it('português comum não gera fr.lex', () => {
    for (const s of ['como eu peço um café?', 'o que é isso?', 'quero ir à mesa', 'a ponte é bonita', 'eu quero um pão', 'quero dois croissants', 'dois cafés, por favor'])
      expect(acharItens('fr', ITENS, s).filter(x => x.startsWith('fr.lex.')), s).toEqual([])
  })
})

describe('#563 · prompt de francês coerente', () => {
  it('o exemplo não corrige acento omitido (naoErros diz que não é erro) e não cita a Lucie no prompt dos outros', () => {
    for (const f of Object.values(F)) {
      const s = sistemaEstavel(f)
      expect(s).not.toContain('combien ca coute')
      expect(s).not.toMatch(/sem o sinal a palavra muda/)
      expect(s).toContain('"flambee" sem acento não é erro')
      expect(s).not.toContain('suco da Lucie')
      expect(s).not.toMatch(/[぀-ヿ一-鿿؀-ۿ]|円|ienes|wakarimasen|Ich verstehe|bitte/)
    }
  })
})

describe('#563 · boatos nos 6 sentidos, com horário e privacidade', () => {
  const pares = [['roux', 'bastien'], ['roux', 'lucie'], ['lucie', 'bastien'], ['odile', 'colette'], ['colette', 'etienne'], ['etienne', 'odile']] as const
  for (const [a, b] of pares) for (const [de, para] of [[a, b], [b, a]]) {
    it(`${de} → ${para}: chega só depois do encontro; o privado nunca`, () => {
      const hora = F[de].encontros.find(e => e.com === para)!.hora
      expect(F[para].encontros.find(e => e.com === de)?.hora).toBe(hora)
      const p = partidaVazia()
      const antes = Date.UTC(2026, 11, 7, hora - 2)
      aplicarMemoria(relacao(p, 'strasbourg', de), resp({ lembrar: [
        { tipo: 'contou', texto: 'o jogador vem de Salvador', importancia: 3, privada: false, quem: '', corrige: '' },
        { tipo: 'contou', texto: 'o jogador perdeu o emprego', importancia: 3, privada: true, quem: '', corrige: '' },
      ] }), { t: 1, tJogo: antes })
      const cedo = montarContexto(p, F[para], ped('t-c', 'Bonjour', { npc: para, hora: hora - 1, tJogo: antes + 3_600_000 }), deps())
      expect(cedo.lembrancas.some(l => l.tipo === 'ouviu')).toBe(false)
      const tarde = montarContexto(p, F[para], ped('t-t', 'Bonjour', { npc: para, hora: hora + 1, tJogo: antes + 3 * 3_600_000 }), deps())
      expect(tarde.lembrancas.some(l => l.tipo === 'ouviu' && l.texto === 'o jogador vem de Salvador')).toBe(true)
      expect(tarde.lembrancas.some(l => l.texto.includes('emprego'))).toBe(false)
      if (['odile', 'colette', 'etienne'].includes(de)) for (const antigo of ['roux', 'lucie', 'bastien']) {
        const ctx = montarContexto(p, F[antigo], ped('t-isolado', 'Bonjour', { npc: antigo, hora: 23, tJogo: Date.UTC(2026, 11, 7, 23) }), deps())
        expect(ctx.lembrancas).toEqual([])
      }
    })
  }
})

describe('#563 · gatilho: a conversa livre nunca engole um capítulo pendente na rua', () => {
  const temFicha = (id: string) => Boolean(F[id])
  const flagsPossiveis = ['roux', 'lucie:c1', 'bastien:c1', 'lucie:commande-roux', 'horloge:placa', 'lucie:repas', 'bastien:quartiers', 'roux:four', 'lucie:dia', 'bastien:dia', 'roux:dia']
  it('para cada hora (dia e noite) e combinação de flags: abriu ⇒ sem capítulo pendente; closedNear bloqueia', () => {
    let abriu = 0
    for (const h of [7, 10, 13, 18, 22]) for (let mask = 0; mask < 64; mask++) for (const id of ['roux', 'lucie', 'bastien'] as const) {
      const g = newGame(strasbourg, strasbourgMapa, 'A1', { now: 1000, relogio: Date.UTC(2026, 11, 7, h) }, rpg)
      const n = strasbourg.npcs.find(x => x.id === id)!
      g.state.player = { x: n.at.x + 1, z: n.at.z }
      g.state.flags.push(...flagsPossiveis.filter((_, i) => (mask * 37 + i * 11) % 3 !== 0 && (mask >> (i % 6)) & 1))
      const quem = moradorParaConversaLivre(g, temFicha)
      if (quem === id) {
        abriu++
        const cap = capituloAtual(g.state, n)
        expect(cap === null || cap.node !== n.node, `${id} ${h}h ${g.state.flags.join(',')}`).toBe(true)
        if (cap) expect(g.map.interiors?.some(i => i.npcs.some(x => x.id === id)), `${id} ${h}h capítulo ${cap.node}`).toBe(true)
        g.state.closedNear = id
        expect(moradorParaConversaLivre(g, temFicha)).not.toBe(id)
      }
      if (!g.state.flags.includes(({ roux: 'roux', lucie: 'lucie:c1', bastien: 'bastien:c1' } as Record<string, string>)[id])) expect(quem).not.toBe(id)
    }
    expect(abriu).toBeGreaterThan(0)
  })
})

describe('#563 · isolamento e escopo', () => {
  it('as respostas locais de de/ja/zh/arz/en não mudam com as heurísticas de fr', () => {
    const outros: [Record<string, Ficha>, string, string[]][] = [
      [FICHAS_FREIBURG, 'de', ['Eine Brezel, danke', 'Wie bitte?', 'Ich bin Caio', 'tá bom, obrigado', 'Pardon ?', 'Comment ?', 'Bonne nuit', 'Merci', 'Ich bin En']],
      [FICHAS_KYOTO, 'ja', ['Pardon ?', 'Bonne nuit', 'ありがとう', 'Comment vous appelez-vous ?']],
      [FICHAS_XIAN, 'zh', ['Pardon ?', 'Bonne nuit', '谢谢']],
      [FICHAS_CAIRO, 'arz', ['Pardon ?', 'Bonne nuit', 'شكرا', 'merci']],
      [FICHAS_DUBLIN, 'en', ['Bonne nuit', 'Comment acheter ?', 'Thank you', 'Hello']],
    ]
    for (const [fichas, lang, frases] of outros) {
      const itens = curriculoDe(lang)!.itens
      for (const f of Object.values(fichas)) for (const s of frases) {
        const r = respostaLocal({ ficha: f, memoria: memoriaVazia(), entrada: s, turno: 0, sugestoes: [], itens })
        expect(r.fala[0].orig, `${lang}/${f.id}: ${s}`).not.toMatch(/C’est|Ce sont|Avec plaisir|Bonjour .* !/)
        if (s === 'Pardon ?' || s === 'Bonne nuit') expect(r.sentido, `${lang}/${f.id}: ${s}`).not.toMatch(/despedida|não entendeu/)
      }
    }
    // alemão: "Eine Brezel, danke" continua o comportamento anterior (agradece, sem venda nova)
    const hug = Object.values(FICHAS_FREIBURG).find(f => f.oferece?.length)!
    expect(respostaLocal({ ficha: hug, memoria: memoriaVazia(), entrada: 'Danke', turno: 0, sugestoes: [], itens: curriculoDe('de')!.itens }).sentido).toBe('agradeceu')
    expect(parecePortuguesBr('tá bom, obrigado', 'de')).toBe(true)
  })
  it('exatamente 12 moradores autorais na conversa de Strasbourg (0 derivados), preservando os campos anteriores de roux/lucie/bastien', () => {
    expect(Object.keys(FICHAS.strasbourg).sort()).toEqual(['bastien', 'camille', 'colette', 'etienne', 'henri', 'joris', 'lucie', 'marguerite', 'mathis', 'odile', 'roux', 'theo'])
    expect(medir(strasbourgMapa, strasbourg, Object.keys(FICHAS.strasbourg).length).conversa).toBe(12)
    // Marguerite agora é autoral (0 derivados com F); o piso derivado segue funcionando quando chamado sem autorais.
    const comAutorais = fichasDaCidade(strasbourg, F, CANONICAL_KNOWLEDGE.npcs)
    expect(comAutorais.marguerite.derivada).toBeUndefined()
    expect(Object.values(comAutorais).filter(f => f.derivada)).toEqual([])
    expect(fichasDaCidade(strasbourg, {}, CANONICAL_KNOWLEDGE.npcs).marguerite.derivada).toBe(true)
    // Todas as 12 fichas têm jeitoDeEnsinar próprio e distinto.
    const estilos = Object.values(F).map(f => f.jeitoDeEnsinar?.trim() ?? '')
    for (const f of Object.values(F)) expect(f.jeitoDeEnsinar?.trim().length ?? 0, f.id).toBeGreaterThan(40)
    expect(new Set(estilos).size).toBe(12)
    // Roux, Lucie e Bastien preservam todos os campos anteriores (só ganharam jeitoDeEnsinar, genero e oportunidades) + tarefaId em fr-a1-03 (#913).
    const semNovos = ({ jeitoDeEnsinar: _j, genero: _g, oportunidades: _o, ...resto }: Ficha) => resto
    const hash = createHash('sha256').update(JSON.stringify([{ roux: semNovos(F.roux), lucie: semNovos(F.lucie), bastien: semNovos(F.bastien) }, UNIDADES_FR.slice(0, 10)])).digest('hex')
    expect(hash).toBe('9496aeb99ca970f80858158c3434364b8e77bb3e3e56f9610c8fb3bdc7f7b09b')
  })
})

describe('#777 · regressões dos três novos moradores', () => {
  const casos = [
    ['odile', 'pharmacie', 'Des pharmacies ?', 'la pharmacie', 'onde fica a farmácia?'],
    ['odile', 'médicament', 'Des medicaments ?', 'le médicament', 'quero um medicamento'],
    ['odile', 'croix-verte', 'Des croix vertes ?', 'la croix verte', 'onde está a cruz verde?'],
    ['odile', 'eau', "De l'eau ?", 'l’eau', 'quero um copo de água'],
    ['colette', 'pomme', 'Des pommes ?', 'la pomme', 'quero um quilo de maçãs'],
    ['colette', 'kilo', 'Des kilos ?', 'le kilo', 'quero dois kilos de frutas'],
    ['colette', 'marché', 'Des marches ?', 'le marché', 'que marche bem'],
    ['colette', 'fruits', 'Les fruits ?', 'les fruits', 'quero comer frutas'],
    ['etienne', 'université', "Qu’est-ce que c’est, l'universite ?", 'l’université', 'onde fica a universidade?'],
    ['etienne', 'quai', 'Des quais ?', 'le quai', 'quais são as ruas?'],
    ['etienne', 'rivière', 'Des rivieres ?', 'la rivière', 'onde fica o rio?'],
    ['etienne', 'histoire', "Des histoires ?", 'l’histoire', 'gosto de história'],
  ] as const
  it.each(casos)('%s · %s: citação, forma e português', async (npc, slug, frase, objeto, pt) => {
    const id = 'fr.lex.' + slug
    expect(acharItens('fr', ITENS, frase)).toContain(id)
    expect(acharItens('fr', ITENS, pt)).not.toContain(id)
    expect(parecePortuguesBr(pt, 'fr')).toBe(true)
    const r = await processarTurno(partidaVazia(), ped('t-777-pt-' + slug, pt, { npc }), deps())
    expect(r.evidencias.filter(e => e.iniciativa === 'jogador' && e.item === id)).toEqual([])
    expect(local(npc, frase, 1).fala[0].orig).toBe(objeto.startsWith('les ') ? 'Ce sont ' + objeto + '.' : 'C’est ' + objeto + '.')
  })
  it('perguntas curtas de verdade não pedem repetição', () => {
    for (const s of ['Comment acheter ?', 'Comment étudier ?', 'Comment, pharmacie ?'])
      expect(local('odile', s).sentido).not.toBe('não entendeu')
    for (const s of ['marche', 'marches']) expect(fracaoNativa('fr', s)).toBe(0)
    expect(parecePortuguesBr('que marche bem', 'fr')).toBe(true)
  })
  it.each([['odile', 'Un médicament, s’il vous plaît'], ['colette', 'Je voudrais un kilo de pommes'], ['etienne', 'Je voudrais un café']])('sem venda: %s', async (npc, entrada) => {
    expect(local(npc, entrada).acao).not.toBe('oferecer_item')
    const r = await processarTurno(partidaVazia(), ped('t-777-' + npc, entrada, { npc }), {
      ...deps(), modelo: async () => ({ r: resp({ acao: 'oferecer_item', item: 'cafe-fr' }), m: { modelo: 'x', latenciaMs: 1, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' } }),
    })
    expect(r.venda).toBeNull()
  })
  it.each([['odile', 'odile:conseil'], ['colette', 'colette:pommes'], ['etienne', 'etienne:rencontre']])('fecha %s uma única vez por frase ou intenção', (npc, flag) => {
    for (const intencao of [false, true]) {
      const g = newGame(strasbourg, strasbourgMapa, 'A1', { now: 1000, freeExplore: true }, rpg)
      expect(substituiCena(g, npc)).toBe(true)
      const p = cenaPendente(g, npc)!
      expect(p.certas).toHaveLength(1)
      const entrada = { texto: intencao ? 'outras palavras' : p.certas[0].de, entrada: 'escrita' as const, objetivosResolvidos: intencao ? p.objetivos : [] }
      expect(fecharCenaPelaConversa(g, npc, entrada)).toMatchObject({ terminou: true, porIntencao: intencao })
      expect(g.state.flags.filter(f => f === flag)).toHaveLength(1)
      const antes = JSON.stringify(g.state)
      expect(fecharCenaPelaConversa(g, npc, entrada)).toBeNull()
      expect(JSON.stringify(g.state)).toBe(antes)
      for (const antigo of ['roux', 'lucie', 'bastien']) expect(substituiCena(g, antigo)).toBe(false)
    }
  })
  it('preserva piso derivado e os dados autorais anteriores (hash da versão anterior + tarefaId #913)', () => {
    expect(fichasDaCidade(strasbourg, {}, CANONICAL_KNOWLEDGE.npcs).marguerite.derivada).toBe(true)
    const semNovos = ({ jeitoDeEnsinar: _j, genero: _g, oportunidades: _o, ...resto }: Ficha) => resto
    const hash = createHash('sha256').update(JSON.stringify([{ roux: semNovos(F.roux), lucie: semNovos(F.lucie), bastien: semNovos(F.bastien) }, UNIDADES_FR.slice(0, 10)])).digest('hex')
    expect(hash).toBe('9496aeb99ca970f80858158c3434364b8e77bb3e3e56f9610c8fb3bdc7f7b09b')
  })
})

describe('#777 · cânone das cenas e conhecimento', () => {
  it('a família de Étienne não muda com o nível do jogador', () => {
    for (const nivel of ['A1', 'A2', 'B1'] as const) {
      const texto = strasbourg.dialog[nivel].etienne_quai.lines.map(l => l.de).join(' ')
      expect(texto).toMatch(/(?:Mon frère est à Colmar|mon frère et mes parents sont restés à Colmar)/)
      expect(texto).not.toContain('Mon frère aussi')
    }
    expect(strasbourg.npcs.find(n => n.id === 'etienne')!.summary).toContain('irmão em Colmar')
    expect(F.etienne.fatos.join(' ')).toContain('O irmão e os pais dele ficaram em Colmar.')
    expect(F.etienne.fatos.join(' ')).toContain('história da universidade de Strasbourg começa em 1538')
  })
  it('conhecimento mantém o fato, o encaminhamento e o registro de cada morador', () => {
    const base = CANONICAL_KNOWLEDGE
    expect(base.npcs.odile.profession).toContain('atrás da Maison Kammerzell')
    for (const npc of ['odile', 'colette', 'etienne']) {
      const perfil = base.npcs[npc]
      for (const intentId of perfil.knownIntents) {
        const i = base.intents.find(x => x.intentId === intentId)!
        expect(i.city).toBe('strasbourg')
        expect(i.owners).toContain(npc)
        for (const nivel of ['A1', 'A2', 'B1'] as const) {
          const a = askNpc(base, 'strasbourg', npc, i.suggestedQuestion.pt, nivel)
          expect(a).toMatchObject({ known: true, intentId, factId: i.fact.id })
          if (npc !== 'etienne') expect(a.reply.target).not.toMatch(/\b(?:tu|toi|ton|ta|tes|dis|utilise|touche)\b/i)
          expect(a.reply.target).not.toMatch(/mots surlignés|profil de français|touche les mots/)
        }
      }
      const a = askNpc(base, 'strasbourg', npc, 'Où est Henri ?', 'A2')
      if (npc !== 'odile') expect(a).toMatchObject({ known: false, referral: { npcId: 'henri' } })
      else expect(a).toMatchObject({ known: true, intentId: 'strasbourg:henri-kammerzell' })
      for (const falas of Object.values(F[npc].local)) for (const f of falas) {
        expect(f.rom).toBe('')
        expect(f.orig).not.toMatch(npc === 'etienne' ? /\b(?:vous|votre|vos)\b/i : /(?<!\p{L})(?:tu|toi|te|ton|ta|tes)(?!\p{L})/iu)
      }
    }
  })
})
