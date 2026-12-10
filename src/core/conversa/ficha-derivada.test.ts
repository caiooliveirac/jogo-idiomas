// Ficha derivada (07/12, enriquecida na #835): todo morador com cena própria conversa. O motor monta o piso
// derivado a partir do que a cidade já declara, sem restringir o morador às falas da cena e sem repetir falas
// da cena no modo offline. A cena roteirizada vem sempre primeiro (`cenaPrimeiro: true`) e a conversa livre
// entra por convite, tanto em fichas derivadas quanto em fichas autorais marcadas com `cenaPrimeiro: true`.
import { describe, expect, it } from 'vitest'
import { FICHAS } from '../../content/conversa/index.ts'
import { CURRICULOS } from '../../content/curriculo/index.ts'
import { rpg } from '../../content/rpg.ts'
import { world } from '../../content/world.ts'
import { CANONICAL_KNOWLEDGE } from '../conhecimento.ts'
import { aceitarConvite, choose, encerrarConversa, newGame, npcPos, openDialogNode, visibleChoices, type Game } from '../game.ts'
import { resolveNpcNode } from '../storylets.ts'
import { ehLatino } from './escrita.ts'
import { fichaDerivada, fichasDaCidade } from './ficha-derivada.ts'
import { conversaLivreAutoral, conversaLivreDerivada, moradorParaConversaLivre, substituiCena } from './gatilho.ts'
import { FALAS_OCUPADO, respostaLocal } from './local.ts'
import { memoriaVazia } from './motor.ts'
import { fichaDoMorador, regrasComuns, sistemaEstavel } from './prompt.ts'
import type { Metricas, PedidoTurno, RespostaNpc } from './tipos.ts'
import { partidaVazia, processarTurno, type ChamadaModelo } from './turno.ts'

const T0 = Date.UTC(2026, 11, 7, 12)
const CIDADES = Object.keys(world.cities)
const fichasDe = (cidade: string) => fichasDaCidade(world.cities[cidade].content, FICHAS[cidade], CANONICAL_KNOWLEDGE.npcs)
/** Piso derivado puro (sem fichas autorais): testa o motor diretamente, mesmo quando todas as cidades tiverem fichas autorais. */
const pisoDerivado = (cidade: string) => Object.values(fichasDaCidade(world.cities[cidade].content, {}, CANONICAL_KNOWLEDGE.npcs))
const jogo = (cidade: string): Game => newGame(world.cities[cidade].content, world.cities[cidade].map, 'A1', { now: T0, freeExplore: true }, rpg)
/**
 * Morador com cena que termina (`done`), avaliado pelo piso derivado; prefere sem capítulos, aceitando com
 * capítulos quando todos os derivados da cidade já os têm (#984/#997 deram capítulos a moradores do Cairo).
 */
function comCenaQueTermina(cidade: string) {
  const fs = fichasDaCidade(world.cities[cidade].content, {}, CANONICAL_KNOWLEDGE.npcs)
  const npcs = world.cities[cidade].content.npcs
  return npcs.find(n => fs[n.id]?.derivada && n.done && !n.capitulos?.length && !n.if)
    ?? npcs.find(n => fs[n.id]?.derivada && n.done && !n.if)!
}

describe('todo morador com cena própria tem ficha', () => {
  it('quem tem cena e não é conduzido por atividade conversa, em todas as cidades', () => {
    for (const cidade of CIDADES) {
      const fs = fichasDe(cidade)
      const city = world.cities[cidade].content
      for (const n of city.npcs) {
        const temCena = Boolean(n.node && !n.atividade && city.dialog.A1[n.node]?.lines.some(l => l.who === n.who))
        if (temCena) expect(fs[n.id], `${cidade}/${n.id}`).toBeTruthy()
      }
      // quem fica de fora não tem de onde tirar a voz: conduzido por atividade ou sem cena própria
      for (const n of city.npcs.filter(x => !fs[x.id])) expect(Boolean(n.atividade) || !n.node, `${cidade}/${n.id}`).toBe(true)
    }
    // O piso derivado puro cobre todos os moradores com cena de todas as 6 cidades.
    expect(CIDADES.reduce((t, c) => t + pisoDerivado(c).length, 0)).toBeGreaterThanOrEqual(50)
  })

  it('a ficha autoral vence: é o mesmo objeto, e nunca é marcada como derivada', () => {
    for (const cidade of CIDADES) {
      const fs = fichasDe(cidade)
      for (const [id, f] of Object.entries(FICHAS[cidade] ?? {})) {
        expect(fs[id]).toBe(f)
        expect(f.derivada).toBeUndefined()
      }
    }
  })

  it('a derivada é uma ficha inteira, marca cenaPrimeiro e aproveita o perfil sem engessar o morador', () => {
    for (const cidade of CIDADES) {
      const city = world.cities[cidade].content
      for (const f of pisoDerivado(cidade)) {
        const onde = `${cidade}/${f.id}`
        expect(f.derivada, onde).toBe(true)
        expect(f.cenaPrimeiro, onde).toBe(true)
        expect(f.lang, onde).toBe(city.lang)
        expect(f.cidade, onde).toBe(cidade)
        expect(f.nome.length, onde).toBeGreaterThan(0)
        for (const lista of [f.gostos, f.opinioes, f.relacoes, f.fatos, f.improvisavel, f.desconhece, f.curiosidades]) expect(lista.length, onde).toBeGreaterThan(0)
        for (const falas of Object.values(f.local)) {
          expect(falas.length, onde).toBeGreaterThan(0)
          for (const x of falas) {
            expect(x.orig.trim().length, onde).toBeGreaterThan(0)
            expect(x.pt.trim().length, onde).toBeGreaterThan(0)
            expect(x.pt.startsWith('«'), `${onde}: ${x.pt}`).toBe(false)
            if (ehLatino(city.lang)) expect(x.rom, onde).toBe('')
            else expect(x.rom.trim().length, onde).toBeGreaterThan(0)
          }
        }
        // Não engessa mais o morador às falas da cena e preenche jeitoDeEnsinar coerente
        expect(f.desconhece.join(' '), onde).not.toContain('O que não está nas cenas nem nesta ficha')
        expect(f.desconhece.join(' '), onde).toMatch(/morador real|cotidiano|história local/i)
        expect(f.opinioes.join(' '), onde).not.toContain('Só as que aparecem nas cenas')
        expect(f.jeitoDeFalar, onde).not.toContain('; frases curtas.')
        expect(f.jeitoDeEnsinar?.trim().length, onde).toBeGreaterThan(20)
        const texto = fichaDoMorador(f)
        expect(texto, onde).toContain(`Jeito de ensinar: ${f.jeitoDeEnsinar}`)
        expect(texto, onde).not.toMatch(/undefined|\[object|\.\./)
        expect(texto.length, onde).toBeLessThan(6000)
        // as regras são o mesmo bloco comum do idioma (cache compartilhado entre moradores); só a ficha muda
        expect(sistemaEstavel(f)).toBe(regrasComuns(city.lang) + texto)
      }
    }
  })

  it('aproveita summary, profession, tone, place, knownTopics e voiceStyle; cadência não vira lacônica por cena curta', () => {
    const dublin = world.cities.dublin.content
    const ronanDef = dublin.npcs.find(n => n.id === 'ronan')!
    const ronanPerfil = CANONICAL_KNOWLEDGE.npcs.ronan
    const ronan = fichaDerivada(dublin, ronanDef, ronanPerfil)!
    expect(ronan.derivada).toBe(true)
    expect(ronan.cenaPrimeiro).toBe(true)
    // Rónán tem cena curta (<= 2 falas) e tom "tranquilo e observador": NÃO vira lacônico
    expect(ronan.cadencia).toBe('perguntador')
    expect(ronan.quem).toContain("St Stephen's Green")
    expect(ronan.personalidade).toContain(ronanPerfil.tone)
    expect(ronan.jeitoDeFalar).toContain('fala do parque e dos patos')
    expect(ronan.gostos.join(' ')).toContain("St Stephen's Green")
    expect(ronan.gostos.join(' ')).toContain('lugares, ruas e cantos da cidade')
    expect(ronan.improvisavel.join(' ')).toContain('Dublin')
    expect(ronan.jeitoDeEnsinar).toContain('Dublin')
    expect(ronan.jeitoDeEnsinar).toContain(ronanPerfil.tone.toLowerCase())

    // Aisling também tem cena curta e tom não lacônico: não vira lacônica
    const aisling = fichaDerivada(dublin, dublin.npcs.find(n => n.id === 'aisling')!, CANONICAL_KNOWLEDGE.npcs.aisling)!
    expect(aisling.cadencia).toBe('perguntador')

    // Só vira lacônico quando o tom do perfil indica explicitamente (ex.: poucas palavras, calado, seco)
    const freiburg = world.cities.freiburg.content
    const sommer = fichaDerivada(freiburg, freiburg.npcs.find(n => n.id === 'sommer')!, CANONICAL_KNOWLEDGE.npcs.sommer)!
    expect(sommer.cadencia).toBe('lacônico')
    expect(sommer.jeitoDeEnsinar).toContain('direto ao ponto')

    // Morador sem perfil na base canônica aproveita n.role e n.summary
    const miaDef = freiburg.npcs.find(n => n.id === 'mia')!
    const mia = fichaDerivada(freiburg, miaDef)!
    expect(mia.quem).toContain(miaDef.role!)
    expect(mia.quem).toContain('barquinhos')
    expect(mia.opinioes.join(' ')).toContain('barquinhos')
  })

  it('a primeira cena entra como fato; capítulo seguinte e fala condicionada não vazam; local NUNCA copia fala da cena', () => {
    for (const cidade of CIDADES) {
      const city = world.cities[cidade].content
      for (const f of pisoDerivado(cidade)) {
        const n = city.npcs.find(x => x.id === f.id)!
        const cena = city.dialog.A1[n.node!]
        const daCena = new Set([...cena.lines, ...cena.choices.flatMap(c => c.reply ?? [])].filter(l => l.who === n.who).map(l => l.de))
        const primeira = cena.lines.find(l => l.who === n.who && !l.if && l.de.trim()) ?? cena.lines.find(l => l.who === n.who && l.de.trim())!
        expect(f.fatos.some(x => x.includes(`«${primeira.de.trim().replace(/\.{2,}/g, '…').slice(0, 40)}`)), `${cidade}/${f.id}`).toBe(true)
        // Nenhuma fala de local (saudação, retorno, outro, pergunta) copia fala da cena roteirizada
        for (const chave of ['saudacao', 'retorno', 'outro', 'pergunta'] as const) {
          for (const x of f.local[chave]) {
            expect(daCena.has(x.orig), `${cidade}/${f.id} local.${chave} copiou cena: ${x.orig}`).toBe(false)
          }
        }
        const textosDaCena = [...daCena]
        for (const cap of n.capitulos ?? []) {
          for (const l of (city.dialog.A1[cap.node]?.lines ?? []).filter(x => x.who === n.who && !textosDaCena.some(d => d.includes(x.de)) && x.de.length > 12)) {
            expect(fichaDoMorador(f).includes(l.de), `${cidade}/${f.id} vaza ${cap.node}`).toBe(false)
          }
        }
        const incondicionais = cena.lines.filter(l => l.who === n.who && !l.if)
        if (incondicionais.length) for (const l of cena.lines.filter(x => x.who === n.who && x.if && !incondicionais.some(y => y.de === x.de))) expect(fichaDoMorador(f).includes(`«${l.de}»`), `${cidade}/${f.id} condicional`).toBe(false)
      }
    }
  })

  it('morador de atividade ou sem cena não ganha ficha', () => {
    const city = world.cities.freiburg.content
    expect(fichaDerivada(city, city.npcs.find(n => n.id === 'lena')!)).toBeNull()
    expect(fichaDerivada(city, { ...city.npcs.find(n => n.id === 'hanna')!, node: undefined })).toBeNull()
    expect(fichaDerivada(city, city.npcs.find(n => n.id === 'hanna')!, CANONICAL_KNOWLEDGE.npcs.hanna)).toMatchObject({ id: 'hanna', derivada: true, cenaPrimeiro: true, personalidade: expect.stringContaining(CANONICAL_KNOWLEDGE.npcs.hanna.tone) })
  })

  it('funciona igualmente quando autorais cobre 100% dos moradores da cidade', () => {
    const city = world.cities.dublin.content
    const todasDerivadas = fichasDaCidade(city, {}, CANONICAL_KNOWLEDGE.npcs)
    // Simula cobertura autoral de 100% da cidade (sem marcar derivada)
    const autorais100 = Object.fromEntries(
      Object.entries(todasDerivadas).map(([id, f]) => [id, { ...f, derivada: undefined }]),
    )
    const resultado = fichasDaCidade(city, autorais100, CANONICAL_KNOWLEDGE.npcs)
    expect(Object.keys(resultado).sort()).toEqual(Object.keys(todasDerivadas).sort())
    expect(Object.values(resultado).every(f => f.derivada === undefined)).toBe(true)
    // E o piso derivado chamado com {} segue intacto
    expect(Object.values(todasDerivadas).every(f => f.derivada === true && f.cenaPrimeiro === true && Boolean(f.jeitoDeEnsinar))).toBe(true)
  })
})

// Registro único: o morador é descrito em mais de um arquivo (mundo, ficha, base de conhecimento). Todos têm de
// apontar para o mesmo morador; quem conversa consulta um lugar só (fichasDaCidade), no jogo e no servidor.
describe('registro único: as fontes do morador apontam para o mesmo morador', () => {
  it('toda ficha autoral é de um morador da cidade, com o id, a cidade e o idioma dele', () => {
    for (const [cidade, fs] of Object.entries(FICHAS)) {
      const city = world.cities[cidade].content
      for (const [id, f] of Object.entries(fs)) {
        expect(city.npcs.some(n => n.id === id), `${cidade}/${id}`).toBe(true)
        expect({ id: f.id, cidade: f.cidade, lang: f.lang }, `${cidade}/${id}`).toEqual({ id, cidade, lang: city.lang })
      }
    }
  })

  it('todo perfil da base de conhecimento é de um morador (ou ponto) da cidade que ele declara', () => {
    for (const p of Object.values(CANONICAL_KNOWLEDGE.npcs)) {
      const city = world.cities[p.city]?.content
      expect(Boolean(city?.npcs.some(n => n.id === p.id) || city?.spots?.some(x => x.id === p.id)), `${p.city}/${p.id}`).toBe(true)
    }
  })

  it('o perfil só entra na ficha derivada do morador da mesma cidade (ids repetidos entre cidades não se misturam)', () => {
    for (const cidade of CIDADES) {
      for (const f of pisoDerivado(cidade)) {
        const p = CANONICAL_KNOWLEDGE.npcs[f.id]
        if (p && p.city !== cidade) expect(f.personalidade.includes(p.tone), `${cidade}/${f.id}`).toBe(false)
      }
    }
  })
})

describe('a ficha derivada conversa pelo mesmo motor e tem fallback offline honesto', () => {
  const M: Metricas = { modelo: 'teste', latenciaMs: 1, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' }
  for (const cidade of CIDADES) {
    it(`${cidade}: um turno com o modelo e turnos sem rede (honestos, sem repetir cena nem frase seguida)`, async () => {
      const fichas = fichasDaCidade(world.cities[cidade].content, {}, CANONICAL_KNOWLEDGE.npcs)
      const f = Object.values(fichas)[0]
      const lang = f.lang
      const ped = (turno: string, entrada: string): PedidoTurno => ({ turno, cidade, npc: f.id, entrada, nivel: 'A1', hora: 10, tJogo: 1, dinheiro: 1000, missao: '', revisar: [], camadas: { rom: false, pt: true }, sugestoesMostradas: [] })
      const base = { fichas, percurso: { lang, unidades: [] }, itens: CURRICULOS[lang as keyof typeof CURRICULOS].itens, agora: T0 }
      // sem rede: saudação honesta de ocupado/sem tempo no idioma da cidade
      const local = await processarTurno(partidaVazia(), ped('t-der-00001', ''), { ...base, modelo: async () => null })
      expect(local.metricas.origem).toBe('local')
      expect(f.local.saudacao.map(x => x.orig)).toContain(local.resposta.fala[0].orig)
      expect(f.objetos).toEqual([])
      // pergunta livre desconhecida sem rede: resposta honesta de ocupado, nunca repete exatamente em turnos seguidos
      const ocupadas = FALAS_OCUPADO[lang].map(x => x.orig)
      const q0 = respostaLocal({ ficha: f, memoria: memoriaVazia(), entrada: "What's good to eat around here?", turno: 0, sugestoes: [], itens: base.itens })
      const q1 = respostaLocal({ ficha: f, memoria: memoriaVazia(), entrada: 'Where can I get lunch?', turno: 1, sugestoes: [], itens: base.itens })
      const q2 = respostaLocal({ ficha: f, memoria: memoriaVazia(), entrada: 'Conte sobre a cidade', turno: 2, sugestoes: [], itens: base.itens })
      expect(q0.fala).toHaveLength(1)
      expect(ocupadas).toContain(q0.fala[0].orig)
      expect(ocupadas).toContain(q1.fala[0].orig)
      expect(ocupadas).toContain(q2.fala[0].orig)
      expect(q0.fala[0].orig).not.toBe(q1.fala[0].orig)
      expect(q1.fala[0].orig).not.toBe(q2.fala[0].orig)
      // com o modelo: quem vai no pedido é a ficha derivada (o servidor a põe no prefixo estável, depois das regras comuns)
      const chamadas: ChamadaModelo[] = []
      const r: RespostaNpc = { ...local.resposta, fala: [{ orig: f.local.saudacao[0].orig, rom: '', pt: 'oi' }] }
      const api = await processarTurno(partidaVazia(), ped('t-der-00002', ''), { ...base, modelo: async c => { chamadas.push(c); return { r: structuredClone(r), m: M } } })
      expect(api.metricas.origem).toBe('api')
      expect(chamadas[0].ficha).toBe(fichas[f.id])
      expect(fichaDoMorador(chamadas[0].ficha).startsWith(`# Ficha de ${f.nome}`)).toBe(true)
    })
  }
})

describe('gatilho: a cena vem primeiro (`cenaPrimeiro` e derivada); a conversa livre convida', () => {
  const perto = (g: Game, id: string) => { g.state.player = { ...npcPos(g, id) }; g.state.target = null; g.state.route = [] }

  it('com cena pendente, nada de conversa livre; cena vivida, o morador convida (ou abre, se o jogador ia até ele)', () => {
    for (const cidade of ['strasbourg', 'cairo']) {
      const g = jogo(cidade)
      const n = comCenaQueTermina(cidade)
      const cenaPrimeiro = (id: string) => id === n.id
      perto(g, n.id)
      expect(resolveNpcNode(g.state, g.city, n.id), cidade).toBe(n.node)
      expect(conversaLivreDerivada(g, cenaPrimeiro), cidade).toBeNull()
      g.state.flags.push(n.done!, ...(n.capitulos?.map(c => c.done).filter((d): d is string => Boolean(d)) ?? []))
      expect(resolveNpcNode(g.state, g.city, n.id), cidade).toBeNull()
      // testes e robô (sem modo convite): abre direto
      expect(conversaLivreDerivada(g, cenaPrimeiro), cidade).toEqual({ npc: n.id, abrir: true })
      // jogo de verdade: só convida; indo até ele (toque no morador), abre
      g.state.modoConvite = true
      expect(conversaLivreDerivada(g, cenaPrimeiro), cidade).toEqual({ npc: n.id, abrir: false })
      g.state.target = { ...npcPos(g, n.id) }
      expect(conversaLivreDerivada(g, cenaPrimeiro), cidade).toEqual({ npc: n.id, abrir: true })
      // passando a caminho de outro lugar: ninguém é parado
      g.state.target = { x: npcPos(g, n.id).x + 30, z: npcPos(g, n.id).z + 30 }
      expect(conversaLivreDerivada(g, cenaPrimeiro), cidade).toBeNull()
      // quem acabou de fechar a conversa não é convidado de novo até se afastar
      g.state.target = null
      g.state.closedNear = n.id
      expect(conversaLivreDerivada(g, cenaPrimeiro), cidade).toBeNull()
      // a regra das fichas autorais sem cenaPrimeiro não muda: quem tem cenaPrimeiro nunca abre sozinho por ela
      g.state.closedNear = null
      expect(moradorParaConversaLivre(g, id => id === n.id && !cenaPrimeiro(id)), cidade).toBeNull()
    }
  })

  it('ficha autoral com modoConvite ativo: chegar perto só emite convite 💬; passando não para; indo até ele abre (#743)', () => {
    const g = jogo('freiburg')
    const temAutoral = (id: string) => Boolean(FICHAS.freiburg[id])
    const onde = npcPos(g, 'nico')
    perto(g, 'nico')
    g.state.flags.push('nico:c1') // 1º capítulo feito, próximo aguarda nico:weg

    // sem modoConvite (robô / testes legados): mantém compatibilidade e devolve o id
    expect(g.state.modoConvite).toBe(false)
    expect(conversaLivreAutoral(g, temAutoral)).toEqual({ npc: 'nico', abrir: true })
    expect(moradorParaConversaLivre(g, temAutoral)).toBe('nico')

    // com modoConvite ativo: chegar perto não abre sozinho, apenas emite convite livre
    g.state.modoConvite = true
    expect(conversaLivreAutoral(g, temAutoral)).toEqual({ npc: 'nico', abrir: false })
    expect(moradorParaConversaLivre(g, temAutoral)).toBeNull()
    expect(g.state.convite).toEqual({ quem: 'nico', node: '', flags: [], livre: true })

    // aceitar o convite sinaliza a interface para abrir
    expect(aceitarConvite(g)).toBe(true)
    expect(g.state.conviteLivreAceito).toBe('nico')
    expect(g.state.convite).toBeNull()

    // passando a caminho de outro ponto: não interrompe nem emite convite
    g.state.conviteLivreAceito = null
    g.state.target = { x: onde.x + 30, z: onde.z + 30 }
    expect(conversaLivreAutoral(g, temAutoral)).toBeNull()
    expect(moradorParaConversaLivre(g, temAutoral)).toBeNull()
    expect(g.state.convite).toBeNull()

    // indo intencionalmente até o morador (toque no morador ou foco ativo): abre direto
    g.state.target = { ...onde }
    expect(conversaLivreAutoral(g, temAutoral)).toEqual({ npc: 'nico', abrir: true })
    expect(moradorParaConversaLivre(g, temAutoral)).toBe('nico')

    g.state.target = null
    g.state.activeNpcFocus = 'nico'
    expect(conversaLivreAutoral(g, temAutoral)).toEqual({ npc: 'nico', abrir: true })
    expect(moradorParaConversaLivre(g, temAutoral)).toBe('nico')

    // convite de cena roteirizada já ativo tem prioridade e não é sobrescrito
    g.state.activeNpcFocus = null
    g.state.convite = { quem: 'hug', node: 'hug_oi', flags: [] }
    expect(conversaLivreAutoral(g, temAutoral)).toBeNull()
    expect(moradorParaConversaLivre(g, temAutoral)).toBeNull()
  })

  it('o convite da conversa livre usa o botão das cenas: aceito, vira sinal para a interface e não abre nó', () => {
    const g = jogo('strasbourg')
    const n = comCenaQueTermina('strasbourg')
    g.state.convite = { quem: n.id, node: '', flags: [], livre: true }
    expect(aceitarConvite(g)).toBe(true)
    expect(g.state.conviteLivreAceito).toBe(n.id)
    expect(g.state.convite).toBeNull()
    expect(g.state.phase).toBe('explorar')
    expect(g.state.node).toBeNull()
  })

  it('cena sem fim (a feirante): primeiro a cena; respondida hoje, a próxima visita do dia é conversa livre', () => {
    const g = jogo('freiburg')
    const hanna = g.city.npcs.find(n => n.id === 'hanna')!
    expect(hanna.done).toBeUndefined()
    expect(fichasDaCidade(g.city, {}, CANONICAL_KNOWLEDGE.npcs).hanna.cenaPrimeiro).toBe(true)
    expect(openDialogNode(g, hanna.node!, 'hanna')).toBe(true)
    expect(substituiCena(g, 'hanna', true)).toBe(false)
    choose(g, visibleChoices(g).find(c => c.ok)!)
    // nova abertura no mesmo dia: a conversa livre entra no lugar
    encerrarConversa(g)
    expect(openDialogNode(g, hanna.node!, 'hanna')).toBe(true)
    expect(substituiCena(g, 'hanna', true)).toBe(true)
    // no dia seguinte a cena volta primeiro
    const amanha = newGame(g.city, g.map, 'A1', { now: T0 + 26 * 3600_000, freeExplore: true }, rpg)
    amanha.state.attemptedNodes = [...g.state.attemptedNodes]
    expect(openDialogNode(amanha, hanna.node!, 'hanna')).toBe(true)
    expect(substituiCena(amanha, 'hanna', true)).toBe(false)
  })

  it('conversa sem missão (base de conhecimento) de morador com cenaPrimeiro vira conversa livre, com ou sem capítulos', () => {
    const g = jogo('freiburg')
    const jonas = g.city.npcs.find(n => n.id === 'jonas')!
    expect(jonas.capitulos?.length).toBeGreaterThan(0)
    expect(fichasDaCidade(g.city, {}, CANONICAL_KNOWLEDGE.npcs).jonas.cenaPrimeiro).toBe(true)
    // o que `openKnowledgeConversation` deixa no estado: diálogo aberto com o morador, sem nó de cena
    Object.assign(g.state, { phase: 'dialogo', talking: 'jonas', node: null })
    expect(substituiCena(g, 'jonas', true)).toBe(true)
    // cena de verdade de quem tem capítulos nunca é substituída, e a ficha autoral com capítulos não muda
    encerrarConversa(g)
    expect(openDialogNode(g, jonas.node!, 'jonas')).toBe(true)
    expect(substituiCena(g, 'jonas', true)).toBe(false)
    encerrarConversa(g)
    Object.assign(g.state, { phase: 'dialogo', talking: 'hug', node: null })
    expect(substituiCena(g, 'hug')).toBe(false)
  })

  it('cena que termina (com `done`) nunca é substituída com cenaPrimeiro; a ficha autoral de nó único continua substituindo', () => {
    const g = jogo('strasbourg')
    const n = comCenaQueTermina('strasbourg')
    expect(openDialogNode(g, n.node!, n.id)).toBe(true)
    expect(substituiCena(g, n.id, true)).toBe(false)
    const k = jogo('kyoto')
    const autoral = k.city.npcs.find(x => FICHAS.kyoto[x.id] && !FICHAS.kyoto[x.id]?.cenaPrimeiro && !x.capitulos?.length)!
    expect(substituiCena(k, autoral.id)).toBe(true)
  })
})
