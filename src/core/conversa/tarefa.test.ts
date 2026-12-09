// Testes do motor comum das 5 fases, molde neutro, postura A1/A2/B1, modo local e validador (sem importar nenhuma cidade).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { ItemCurriculo } from '../curriculo.ts'
import type { ListaAlvo } from '../lista-alvo.ts'
import type { MapData } from '../map.ts'
import { pacoteDe } from '../pacote-cidade.ts'
import type { RpgCatalog } from '../rpg.ts'
import type { CityContent, Level } from '../types.ts'
import { validateModuleBoundary } from '../validar-fronteiras.ts'
import { cleanTerm, emptyVocabStore, paraReencontrar } from '../vocab.ts'
import { respostaLocal } from './local.ts'
import { memoriaVazia, registroVazio } from './motor.ts'
import { contextoCurto, POSTURA_NIVEL, REGRAS_VERSAO, regrasComuns } from './prompt.ts'
import {
  agendarReencontros,
  avaliarTurnoTarefa,
  avancarParaExecucao,
  concluirSemNotar,
  consumirReencontro,
  gerarFechamentoTarefa,
  gravarFechamentoNoVocab,
  iniciarGancho,
  MOLDES_TAREFA,
  normalizarProgressoTarefas,
  progressoTarefasVazio,
  reencontroAtivoParaNpc,
  registrarEnsaioMentor,
  validarInstanciaTarefa,
  type ContextoValidacaoTarefa,
  type InstanciaTarefa,
} from './tarefa.ts'
import type { Fala, Ficha, PedidoTurno, Percurso, RespostaNpc } from './tipos.ts'
import { montarContexto, partidaVazia, processarTurno } from './turno.ts'

// ---------------------------------------------------------------------------
// Fixture neutra (cidade sintética "solaria" em italiano — zero import de cidade real)
// ---------------------------------------------------------------------------

const fala = (orig: string, pt: string, rom = ''): Fala => ({ orig, rom, pt })

const CURRICULO_NEUTRO: ItemCurriculo[] = [
  {
    id: 'it.can.pedir-comida', tipo: 'can', titulo: 'Pedir alimentos na padaria', nivel: 'A1', ordem: 1,
    habilidades: ['fala', 'escrita'], fontes: [{ fonte: 'sintetica', secao: 'U1' }],
    formas: ['vorrei', 'per favore', 'due panini'],
    pt: 'pedir alimentos com cortesia',
  },
  {
    id: 'it.can.preco', tipo: 'can', titulo: 'Perguntar o preço e conferir o troco', nivel: 'A1', ordem: 2,
    habilidades: ['fala', 'escuta'], fontes: [{ fonte: 'sintetica', secao: 'U1' }],
    formas: ['quanto costa', 'non è giusto', 'manca il resto'],
    pt: 'perguntar o preço e conferir o troco',
  },
  {
    id: 'it.lex.pane', tipo: 'lex', titulo: 'Pão', nivel: 'A1', ordem: 3,
    habilidades: ['vocabulario'], fontes: [{ fonte: 'sintetica', secao: 'U1' }],
    formas: ['pane', 'pani', 'panini'], pt: 'pão', serve: ['it.can.pedir-comida'],
  },
  {
    id: 'it.lex.ciambella', tipo: 'lex', titulo: 'Rosca doce local', nivel: 'A1', ordem: 4,
    habilidades: ['vocabulario'], fontes: [{ fonte: 'sintetica', secao: 'U1' }],
    formas: ['ciambella', 'ciambelle'], pt: 'rosca doce típica', serve: ['it.can.pedir-comida'],
  },
  {
    id: 'it.gram.vorrei', tipo: 'gram', titulo: 'Cortesia com vorrei', nivel: 'A1', ordem: 5,
    habilidades: ['gramatica'], fontes: [{ fonte: 'sintetica', secao: 'U1' }],
    formas: ['vorrei'], pt: 'eu gostaria de', serve: ['it.can.pedir-comida'],
  },
]

const LISTA_ALVO_NEUTRA: ListaAlvo = {
  v: 1,
  lang: 'it',
  nivel: 'A1',
  versao: 'it-a1-sintetica',
  criterio: 'fixture neutra de teste',
  fontes: [{ id: 'sintetica', nome: 'Fixture neutra', licenca: 'MIT' }],
  palavras: [
    { l: 'volere', pt: 'querer', f: ['vorrei', 'voglio'] },
    { l: 'due', pt: 'dois' },
    { l: 'uno', pt: 'um', f: ['una', 'un'] },
    { l: 'pane', a: 'il', pt: 'pão', f: ['pani', 'panini'] },
    { l: 'e', pt: 'e' },
    { l: 'per favore', pt: 'por favor' },
    { l: 'quanto', pt: 'quanto' },
    { l: 'costare', pt: 'custar', f: ['costa'] },
    { l: 'non', pt: 'não' },
    { l: 'essere', pt: 'ser', f: ['è'] },
    { l: 'giusto', pt: 'certo, justo' },
    { l: 'mancare', pt: 'faltar', f: ['manca'] },
    { l: 'resto', a: 'il', pt: 'troco' },
    { l: 'scusi', pt: 'com licença' },
    { l: 'grazie', pt: 'obrigado' },
  ],
}

function fichaNeutra(id: string, nome: string): Ficha {
  return {
    id, nome, cidade: 'Solaria', lang: 'it',
    quem: `${nome}, morador da praça.`,
    personalidade: 'acolhedor e paciente',
    jeitoDeFalar: 'claro e curto',
    cadencia: 'perguntador',
    humor: 'tranquilo',
    gostos: ['pão quente'],
    opinioes: ['bom dia abre conversa'],
    relacoes: ['conhece os vizinhos da praça'],
    fatos: [`trabalha perto da praça de Solaria`],
    improvisavel: ['clima do dia'],
    desconhece: ['cidades distantes'],
    curiosidades: ['de onde veio o visitante'],
    motivo: 'ajudar quem chegou agora',
    rotina: { manha: 'abre cedo', tarde: 'atende na praça', noite: 'arruma as coisas' },
    objetos: [{ orig: 'il pane', rom: '', pt: 'o pão', nota: 'feito cedo' }],
    encontros: [],
    local: {
      saudacao: [fala('Buongiorno!', 'Bom dia!')],
      retorno: [fala('Ciao di nuovo!', 'Oi de novo!')],
      obrigado: [fala('Prego!', 'De nada!')],
      naoEntendi: [fala('Puoi ripetere?', 'Pode repetir?')],
      outro: [fala('Va bene!', 'Tudo bem!')],
      despedida: [fala('Arrivederci!', 'Até logo!')],
      pergunta: [fala('Come va?', 'Como vai?')],
    },
  }
}

const FICHAS_NEUTRAS: Record<string, Ficha> = {
  vizinho: fichaNeutra('vizinho', 'Marco'),
  mentor: fichaNeutra('mentor', 'Sara'),
  padeiro: fichaNeutra('padeiro', 'Bruno'),
  feirante: fichaNeutra('feirante', 'Clara'),
  musico: fichaNeutra('musico', 'Luca'),
}

const RPG_NEUTRO: RpgCatalog = {
  jobs: [{ id: 'viajante', name: 'Viajante', pt: 'Viajante' }],
  skills: [],
  items: [
    { id: 'biscoito-cortesia', name: 'Biscotto', pt: 'biscoito de cortesia', kind: 'comida' },
    { id: 'sacola-pao', name: 'Pane', pt: 'sacola de pães', kind: 'comida' },
  ],
}

const CIDADE_NEUTRA: CityContent = {
  id: 'solaria',
  name: 'Solaria',
  lang: 'it',
  speakers: { vizinho: 'Marco', mentor: 'Sara', padeiro: 'Bruno', feirante: 'Clara', musico: 'Luca' },
  npcs: [
    { id: 'vizinho', who: 'vizinho', at: { x: 0, z: 0 }, color: '#aaa' },
    { id: 'mentor', who: 'mentor', at: { x: 2, z: 0 }, color: '#bbb' },
    { id: 'padeiro', who: 'padeiro', at: { x: 4, z: 0 }, color: '#ccc' },
    { id: 'feirante', who: 'feirante', at: { x: 6, z: 0 }, color: '#ddd' },
    { id: 'musico', who: 'musico', at: { x: 8, z: 0 }, color: '#eee' },
  ],
  intro: 'Explore a praça.',
  dialog: { A1: {}, A2: {}, B1: {} },
  barks: {
    A1: { wie_bitte: { who: 'padeiro', de: 'Scusi?', pt: 'Como?' } },
    A2: { wie_bitte: { who: 'padeiro', de: 'Scusi?', pt: 'Como?' } },
    B1: { wie_bitte: { who: 'padeiro', de: 'Scusi?', pt: 'Como?' } },
  },
  tuning: {
    A1: { marker: true, gloss: 'sempre' },
    A2: { marker: false, gloss: 'toque' },
    B1: { marker: false, gloss: 'ajuda' },
  },
  lexicon: [
    { de: 'il pane', pt: 'pão', re: 'pan[ei]' },
    { de: 'la ciambella', pt: 'rosca doce local', re: 'ciambell[ae]' },
  ],
  helpers: { repeat: 'Puoi ripetere?', slow: 'Più lento, per favore.' },
}

const MAPA_NEUTRO: MapData = {
  bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
  ground: '#d8cfb8',
  anchors: { start: { x: 0, z: 0 } },
  boxes: [],
  props: [],
  labels: [],
  water: [],
}

function criarInstanciaNeutra(nivel: Level = 'A1'): InstanciaTarefa {
  return {
    id: `solaria-padaria-troco-${nivel.toLowerCase()}`,
    moldeId: 'padaria-troco-a1',
    unidadeId: 'it-a1-01',
    titulo: 'Comprar na padaria e conferir o troco',
    lang: 'it',
    nivel,
    can: ['it.can.pedir-comida', 'it.can.preco'],
    lugar: 'Forno della Piazza',
    ganchoNpc: 'vizinho',
    mentorNpc: 'mentor',
    obstaculoNpc: 'padeiro',
    objetivoObservavel: 'Pedir dois pães e uma rosca doce, pagar com 5 € e conferir o troco devolvido.',
    gancho: {
      resumoPt: 'Marco está atrasado e pede para buscar 2 pães e 1 rosca doce com uma nota de 5 €.',
      consequenciaPt: 'O troco certo é 1,10 €; se voltar errado, Marco percebe depois.',
      fala: fala('Due pani e una ciambella, per favore. Ecco cinque euro.', 'Dois pães e uma rosca, por favor. Aqui estão cinco euros.'),
      orcamentoCentavos: 500,
      custoEsperadoCentavos: 390,
      trocoCertoCentavos: 110,
      trocoErradoCentavos: 60,
    },
    pedido: {
      itens: [
        { nome: 'pane', pt: 'pão', quantidade: 2, precoCentavos: 120, itemId: 'sacola-pao' },
        { nome: 'ciambella', pt: 'rosca doce', quantidade: 1, precoCentavos: 150 },
      ],
      resumoPt: '2 pães e 1 rosca doce',
    },
    rotas: {
      completa: {
        tipo: 'completa',
        fala: fala('Vorrei due pani e una ciambella, per favore.', 'Eu gostaria de dois pães e uma rosca, por favor.'),
        aceita: ['Vorrei due panini e una ciambella, per favore.'],
        curriculo: ['it.can.pedir-comida', 'it.gram.vorrei', 'it.lex.pane', 'it.lex.ciambella'],
      },
      curta: {
        tipo: 'curta',
        fala: fala('Due pani, per favore.', 'Dois pães, por favor.'),
        curriculo: ['it.can.pedir-comida', 'it.lex.pane'],
      },
      minima: {
        tipo: 'minima',
        apontar: true,
        palavraCurta: 'Due',
        fala: fala('Due, per favore.', 'Dois, por favor.'),
        curriculo: ['it.can.pedir-comida'],
      },
    },
    objetosLocais: ['ciambella'],
    expressoes: [
      {
        id: 'completa', papel: 'pedido-completa', rota: 'completa',
        orig: 'Vorrei due pani e una ciambella, per favore.', rom: '', pt: 'Eu gostaria de dois pães e uma rosca, por favor.',
        audioClipId: 'mentor-completa',
        curriculo: ['it.can.pedir-comida', 'it.gram.vorrei', 'it.lex.pane', 'it.lex.ciambella'],
        alvosLista: ['vorrei', 'due', 'pane', 'ciambella', 'per favore'],
      },
      {
        id: 'curta', papel: 'pedido-curta', rota: 'curta',
        orig: 'Due pani, per favore.', rom: '', pt: 'Dois pães, por favor.',
        curriculo: ['it.can.pedir-comida', 'it.lex.pane'],
        alvosLista: ['due', 'pane', 'per favore'],
      },
      {
        id: 'minima', papel: 'pedido-minima', rota: 'minima',
        orig: 'Due, per favore.', rom: '', pt: 'Dois, por favor.',
        curriculo: ['it.can.pedir-comida'],
        alvosLista: ['due', 'per favore'],
      },
      {
        id: 'preco', papel: 'preco',
        orig: 'Quanto costa?', rom: '', pt: 'Quanto custa?',
        curriculo: ['it.can.preco'],
        alvosLista: ['quanto', 'costare'],
      },
      {
        id: 'troco-1', papel: 'troco',
        orig: 'Non è giusto.', rom: '', pt: 'Não está certo.',
        curriculo: ['it.can.preco'],
        alvosLista: ['non', 'essere', 'giusto'],
      },
      {
        id: 'troco-2', papel: 'troco',
        orig: 'Scusi, manca il resto.', rom: '', pt: 'Com licença, falta troco.',
        curriculo: ['it.can.preco'],
        alvosLista: ['scusi', 'mancare', 'resto'],
      },
      {
        id: 'apoio-1', papel: 'apoio',
        orig: 'Una ciambella, per favore.', rom: '', pt: 'Uma rosca, por favor.',
        curriculo: ['it.can.pedir-comida', 'it.lex.ciambella'],
        alvosLista: ['uno', 'ciambella', 'per favore'],
      },
    ],
    alternativasValidas: [
      { intencao: 'pedido', rota: 'completa', orig: 'Due pani e una ciambella, per favore.', rom: '', pt: 'Dois pães e uma rosca, por favor.', curriculo: ['it.can.pedir-comida', 'it.lex.pane', 'it.lex.ciambella'] },
      { intencao: 'preco', orig: 'Quanto costa il pane?', rom: '', pt: 'Quanto custa o pão?', curriculo: ['it.can.preco'] },
      { intencao: 'troco', orig: 'Non è giusto.', rom: '', pt: 'Não está certo.', variantes: ['Non e giusto'], curriculo: ['it.can.preco'] },
      { intencao: 'troco', orig: 'Scusi, manca il resto.', rom: '', pt: 'Com licença, falta troco.', curriculo: ['it.can.preco'] },
    ],
    falasObstaculo: {
      abertura: fala('Buongiorno! Cosa desidera?', 'Bom dia! O que deseja?'),
      entregaTrocoErrado: fala('Ecco qui. Il resto: 0,60 €.', 'Aqui está. O troco: 0,60 €.'),
      respostaPreco: fala('Sono 3,90 € in totale.', 'São 3,90 € no total.'),
      reformulaPedido: fala('Pane o ciambella? Può dire solo "Due, per favore."', 'Pão ou rosca? Pode dizer só "Dois, por favor."'),
      reformulaTroco: fala('Tutto bene con il resto? Guardi bene le monete.', 'Tudo certo com o troco? Olhe bem as moedas.'),
      ofereceEscolhaPedido: fala('Senza fretta! Vuole provare una di queste frasi?', 'Sem pressa! Quer tentar uma destas frases?'),
      ofereceEscolhaTroco: fala('Sembra poco il resto? Può dirlo così:', 'Parece pouco o troco? Pode dizer assim:'),
    },
    premios: {
      sozinho: {
        qualidade: 'sozinho',
        descricaoPt: 'Bruno pede desculpas, devolve 1,10 € certinho e oferece um biscoito de cortesia.',
        fala: fala('Mi scusi! Ecco 1,10 €. E un biscotto per lei!', 'Desculpe! Aqui 1,10 €. E um biscoito para você!'),
        reward: { xp: 25, item: 'biscoito-cortesia' },
        trocoCentavos: 110,
      },
      comAjuda: {
        qualidade: 'comAjuda',
        descricaoPt: 'Bruno corrige o troco para 1,10 €, sem cortesia extra.',
        fala: fala('Scusi! Ecco il resto giusto: 1,10 €.', 'Desculpe! Aqui o troco certo: 1,10 €.'),
        reward: { xp: 15 },
        trocoCentavos: 110,
      },
      semNotar: {
        qualidade: 'semNotar',
        descricaoPt: 'Marco confere as moedas depois e comenta que faltou troco.',
        fala: fala('Aspetta... manca il resto! Doveva essere 1,10 €.', 'Espera... faltou troco! Devia ser 1,10 €.'),
        reward: { xp: 5 },
        trocoCentavos: 60,
        comentaNpc: 'vizinho',
      },
    },
    fechamento: {
      nativoDiria: fala('Vorrei due pani e una ciambella, per favore.', 'Eu gostaria de dois pães e uma rosca, por favor.'),
      tambemPodeDizer: fala('Due pani e una ciambella, grazie.', 'Dois pães e uma rosca, obrigado.'),
    },
    reencontro: [
      {
        npc: 'mentor',
        situacao: 'Na praça, Sara pergunta quanto custou o pão.',
        fala: fala('Quanto costa il pane oggi?', 'Quanto custa o pão hoje?'),
        expressoes: ['Quanto costa?', 'it.can.preco'],
        curriculo: ['it.can.preco'],
        respostaLocal: fala('Buon prezzo! Hai capito bene.', 'Bom preço! Você pegou bem.'),
      },
      {
        npc: 'feirante',
        situacao: 'Na banca, Clara se confunde na soma das frutas e diz um valor alto.',
        fala: fala('Due chili fanno cinque euro... giusto?', 'Dois quilos dão cinco euros... certo?'),
        expressoes: ['Non è giusto.', 'it.can.preco'],
        curriculo: ['it.can.preco'],
        respostaLocal: fala('Hai ragione! Sono quattro euro.', 'Tem razão! São quatro euros.'),
      },
      {
        npc: 'musico',
        situacao: 'No banco da praça, Luca quer comprar uma rosca e pergunta o preço.',
        fala: fala('Quanto costa una ciambella lì?', 'Quanto custa uma rosca ali?'),
        expressoes: ['Quanto costa?', 'it.can.preco'],
        curriculo: ['it.can.preco'],
        respostaLocal: fala('Grazie! Allora ci vado subito.', 'Obrigado! Então vou lá agora.'),
      },
    ],
  }
}

const CTX_VALIDACAO: ContextoValidacaoTarefa = {
  cidade: CIDADE_NEUTRA,
  fichas: FICHAS_NEUTRAS,
  curriculo: CURRICULO_NEUTRO,
  listaAlvo: LISTA_ALVO_NEUTRA,
  rpg: RPG_NEUTRO,
}

const PERCURSO_NEUTRO: Percurso = {
  lang: 'it',
  unidades: [{
    id: 'it-a1-01',
    lang: 'it',
    nivel: 'A1',
    ordem: 1,
    titulo: 'Na padaria',
    objetivo: 'Pedir pão e conferir troco',
    can: ['it.can.pedir-comida', 'it.can.preco'],
    requer: [],
    alvos: ['it.can.pedir-comida', 'it.can.preco'],
    oportunidades: ['Forno della Piazza'],
    retorno: ['feirante'],
    npc: 'padeiro',
    tarefaId: 'solaria-padaria-troco-a1',
    fontes: [{ fonte: 'sintetica', secao: 'U1' }],
  }],
}

function pedBase(over: Partial<PedidoTurno>): PedidoTurno {
  return {
    turno: 't-neutro-01',
    cidade: 'solaria',
    npc: 'padeiro',
    entrada: '',
    nivel: 'A1',
    hora: 9,
    tJogo: 1000,
    dinheiro: 500,
    missao: '',
    revisar: [],
    camadas: { rom: false, pt: true },
    sugestoesMostradas: [],
    ...over,
  }
}

// ---------------------------------------------------------------------------
// Suítes de teste
// ---------------------------------------------------------------------------

describe('molde neutro, fronteiras, pacote da cidade e serialização', () => {
  it('tarefa.ts é puro (sem DOM) e sem referência a cidades reais', () => {
    const fonte = readFileSync(new URL('./tarefa.ts', import.meta.url), 'utf8')
    expect(validateModuleBoundary('src/core/conversa/tarefa.ts', fonte, 'core')).toEqual([])
    expect(fonte.toLowerCase()).not.toMatch(/\b(?:freiburg|strasbourg|kyoto|xian|cairo|dublin|frauhug|sommer|nico|yilmaz|roux|lucie|bastien)\b/)
    const molde = MOLDES_TAREFA['padaria-troco-a1']
    expect(molde).toBeDefined()
    expect(molde.nivel).toBe('A1')
    expect(molde.niveisSuportados).toEqual(['A1', 'A2', 'B1'])
    expect(molde.rotas.minima.apontar).toBe(true)
    expect(molde.expressoes.min).toBe(6)
    expect(molde.expressoes.max).toBe(10)
    expect(molde.reencontro.missoesSeguintes).toBe(3)
  })

  it('CityContent.tarefas, PacoteCidade.tarefas e Unidade.tarefaId funcionam sem acoplamento', () => {
    const inst = criarInstanciaNeutra('A1')
    const cidadeComTarefa: CityContent = { ...CIDADE_NEUTRA, tarefas: [inst] }
    const pacote = pacoteDe(cidadeComTarefa, MAPA_NEUTRO)
    expect(pacote.tarefas.map(t => t.id)).toEqual([inst.id])
    expect(PERCURSO_NEUTRO.unidades[0].tarefaId).toBe(inst.id)
  })

  it('ProgressoTarefas é serializável e retrocompatível com saves antigos', () => {
    expect(normalizarProgressoTarefas(undefined)).toEqual(progressoTarefasVazio())
    expect(normalizarProgressoTarefas(null)).toEqual(progressoTarefasVazio())
    expect(normalizarProgressoTarefas({ v: 1 })).toEqual(progressoTarefasVazio())

    const inst = criarInstanciaNeutra('A1')
    let prog = iniciarGancho(progressoTarefasVazio(), inst, { agora: 100 }).progresso
    prog = avancarParaExecucao(prog, inst, { agora: 200 }).progresso
    const serializado = JSON.parse(JSON.stringify(prog))
    const restaurado = normalizarProgressoTarefas(serializado)
    expect(restaurado).toEqual(prog)
  })
})

describe('ciclo completo das 5 fases (fixture neutra, sem modelo)', () => {
  it('Fase 1 (Gancho) e Fase 2 (Mentor): orçamento, 6–10 expressões e ensaio sempre assistido', () => {
    const inst = criarInstanciaNeutra('A1')
    const g = iniciarGancho(progressoTarefasVazio(), inst, { agora: 1000 })
    expect(g.estado.fase).toBe('gancho')
    expect(g.orcamentoCentavos).toBe(500)
    expect(g.estado.gancho.trocoCertoCentavos).toBe(110)
    expect(g.estado.gancho.trocoErradoCentavos).toBe(60)
    expect(g.consequenciaPt).toContain('1,10')

    const ensaio = registrarEnsaioMentor(g.progresso, inst, { expressao: 0, agora: 2000 })
    expect(ensaio.estado.fase).toBe('mentor')
    expect(ensaio.estado.mentor.expressoesExpostas).toHaveLength(inst.expressoes.length)
    expect(ensaio.evidencias.length).toBeGreaterThan(0)
    // Ensaio com mentor NUNCA gera domínio autônomo
    expect(ensaio.evidencias.every(e => e.modo === 'assistida' && e.nivel === 'entendido' && e.apoios.includes('ensaio'))).toBe(true)

    const av = avancarParaExecucao(ensaio.progresso, inst, { agora: 3000 })
    expect(av.estado.fase).toBe('fazer')
    expect(av.expressoes.length).toBeGreaterThanOrEqual(6)
    expect(av.expressoes.length).toBeLessThanOrEqual(10)
    expect(Object.keys(av.rotas).sort()).toEqual(['completa', 'curta', 'minima'])
    expect(av.evidenciasExposicao.every(e => e.modo === 'exposicao' && e.nivel === 'visto')).toBe(true)
  })

  it('Fase 3 via local.ts e turno.ts: conclui nas 3 rotas sem modelo, separa evidência e diferencia prêmios', async () => {
    const inst = criarInstanciaNeutra('A1')
    const deps = { fichas: FICHAS_NEUTRAS, percurso: PERCURSO_NEUTRO, itens: CURRICULO_NEUTRO, agora: 5000, modelo: async () => null, tarefas: [inst] }

    // --- Rota 1: completa, sozinho (inclui pergunta de preço) ---
    let prog1 = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), inst).progresso, inst).progresso
    const p1 = partidaVazia()
    const tAbrir = await processarTurno(p1, pedBase({ turno: 't-r1-0', entrada: '', tarefa: { id: inst.id, modo: 'execucao', progresso: prog1 } }), deps)
    expect(tAbrir.resposta.fala[0].orig).toBe(inst.falasObstaculo.abertura.orig)

    const tPreco = await processarTurno(p1, pedBase({ turno: 't-r1-1', entrada: 'Quanto costa?', tarefa: { id: inst.id, modo: 'execucao', progresso: tAbrir.tarefa!.progresso } }), deps)
    expect(tPreco.tarefa?.evento).toBe('preco_respondido')
    expect(tPreco.resposta.fala[0].orig).toBe(inst.falasObstaculo.respostaPreco.orig)
    expect(tPreco.evidencias.filter(e => e.iniciativa === 'jogador').every(e => e.modo === 'autonoma')).toBe(true)

    const tPed1 = await processarTurno(p1, pedBase({
      turno: 't-r1-2',
      entrada: inst.rotas.completa.fala.orig,
      tarefa: { id: inst.id, modo: 'execucao', progresso: tPreco.tarefa!.progresso },
    }), deps)
    expect(tPed1.tarefa?.evento).toBe('pedido_aceito')
    expect(tPed1.tarefa?.rotaDetectada).toBe('completa')
    expect(tPed1.tarefa?.assistido).toBe(false)
    expect(tPed1.resposta.fala[0].orig).toBe(inst.falasObstaculo.entregaTrocoErrado.orig)
    expect(tPed1.evidencias.filter(e => e.iniciativa === 'jogador').every(e => e.modo === 'autonoma')).toBe(true)

    const tTroco1 = await processarTurno(p1, pedBase({
      turno: 't-r1-3',
      entrada: 'Non è giusto.',
      tarefa: { id: inst.id, modo: 'execucao', progresso: tPed1.tarefa!.progresso },
    }), deps)
    expect(tTroco1.tarefa?.concluiu).toBe(true)
    expect(tTroco1.tarefa?.qualidade).toBe('sozinho')
    expect(tTroco1.tarefa?.premio?.reward?.item).toBe('biscoito-cortesia')
    expect(tTroco1.tarefa?.premio?.trocoCentavos).toBe(110)
    expect(tTroco1.evidencias.filter(e => e.iniciativa === 'jogador').every(e => e.modo === 'autonoma')).toBe(true)
    prog1 = tTroco1.tarefa!.progresso!

    // --- Rota 2: curta, com ajuda (sugestão aberta) → prêmio comAjuda e evidência assistida ---
    let prog2 = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), inst).progresso, inst).progresso
    const p2 = partidaVazia()
    const tPed2 = await processarTurno(p2, pedBase({
      turno: 't-r2-1',
      entrada: inst.rotas.curta.fala.orig,
      sugestoesMostradas: [inst.rotas.curta.fala],
      tarefa: { id: inst.id, modo: 'execucao', progresso: prog2 },
    }), deps)
    expect(tPed2.tarefa?.rotaDetectada).toBe('curta')
    expect(tPed2.tarefa?.assistido).toBe(true)
    expect(tPed2.evidencias.filter(e => e.iniciativa === 'jogador').every(e => e.modo === 'assistida')).toBe(true)

    const tTroco2 = await processarTurno(p2, pedBase({
      turno: 't-r2-2',
      entrada: 'Scusi, manca il resto.',
      tarefa: { id: inst.id, modo: 'execucao', progresso: tPed2.tarefa!.progresso },
    }), deps)
    expect(tTroco2.tarefa?.concluiu).toBe(true)
    expect(tTroco2.tarefa?.qualidade).toBe('comAjuda')
    expect(tTroco2.tarefa?.premio?.reward?.item).toBeUndefined()
    expect(tTroco2.tarefa?.premio?.trocoCentavos).toBe(110)
    prog2 = tTroco2.tarefa!.progresso!

    // --- Rota 3: mínima (apontar: true + palavra curta) via local.ts e turno.ts → assistida + comAjuda ---
    let prog3 = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), inst).progresso, inst).progresso
    const p3 = partidaVazia()
    const tPed3 = await processarTurno(p3, pedBase({
      turno: 't-r3-1',
      entrada: 'Due',
      tarefa: { id: inst.id, modo: 'execucao', apontou: true, progresso: prog3 },
    }), deps)
    expect(tPed3.tarefa?.evento).toBe('pedido_aceito')
    expect(tPed3.tarefa?.rotaDetectada).toBe('minima')
    expect(tPed3.tarefa?.assistido).toBe(true)
    const evsMinima = tPed3.evidencias.filter(e => e.iniciativa === 'jogador')
    expect(evsMinima.length).toBeGreaterThan(0)
    expect(evsMinima.every(e => e.modo === 'assistida' && e.apoios.includes('apontar'))).toBe(true)

    const tTroco3 = await processarTurno(p3, pedBase({
      turno: 't-r3-2',
      entrada: 'Non è giusto.',
      tarefa: { id: inst.id, modo: 'execucao', progresso: tPed3.tarefa!.progresso },
    }), deps)
    expect(tTroco3.tarefa?.concluiu).toBe(true)
    expect(tTroco3.tarefa?.qualidade).toBe('comAjuda')
    prog3 = tTroco3.tarefa!.progresso!

    // --- Desfecho alternativo: semNotar ---
    const prog4Base = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), inst).progresso, inst).progresso
    const p4 = partidaVazia()
    const tPed4 = await processarTurno(p4, pedBase({
      turno: 't-r4-1',
      entrada: inst.rotas.curta.fala.orig,
      tarefa: { id: inst.id, modo: 'execucao', progresso: prog4Base },
    }), deps)
    const tSem = await processarTurno(p4, pedBase({
      turno: 't-r4-2',
      entrada: 'Grazie, arrivederci.',
      tarefa: { id: inst.id, modo: 'execucao', semNotar: true, progresso: tPed4.tarefa!.progresso },
    }), deps)
    expect(tSem.tarefa?.concluiu).toBe(true)
    expect(tSem.tarefa?.qualidade).toBe('semNotar')
    expect(tSem.tarefa?.premio?.trocoCentavos).toBe(60)
    expect(tSem.tarefa?.premio?.comentaNpc).toBe('vizinho')

    // Prêmios das 3 qualidades são distintos e ordenados (sozinho > comAjuda > semNotar)
    const pSoz = tTroco1.tarefa!.premio!
    const pAju = tTroco2.tarefa!.premio!
    const pSem = tSem.tarefa!.premio!
    expect(pSoz.reward?.item).toBe('biscoito-cortesia')
    expect(pAju.reward?.item).toBeUndefined()
    expect(pSem.reward?.item).toBeUndefined()
    expect(pSoz.reward!.xp!).toBeGreaterThan(pAju.reward!.xp!)
    expect(pAju.reward!.xp!).toBeGreaterThan(pSem.reward!.xp!)
    expect(pAju.trocoCentavos!).toBeGreaterThan(pSem.trocoCentavos!)
    expect(prog1.tarefas[inst.id].qualidade).toBe('sozinho')
    expect(prog2.tarefas[inst.id].qualidade).toBe('comAjuda')
    expect(prog3.tarefas[inst.id].qualidade).toBe('comAjuda')
  })

  it('respostaLocal direta (sem modelo) atende às 3 rotas, preço, troco, hesitação e reencontro sem hardcode', () => {
    const inst = criarInstanciaNeutra('A1')
    const baseProg = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), inst).progresso, inst).progresso

    // Abertura e pergunta de preço
    const rAbertura = respostaLocal({
      ficha: FICHAS_NEUTRAS.padeiro, memoria: memoriaVazia(), entrada: '', turno: 0, sugestoes: [], itens: CURRICULO_NEUTRO,
      tarefa: { modo: 'execucao', instancia: inst, progresso: baseProg, abrir: true },
    })
    expect(rAbertura.fala[0].orig).toBe(inst.falasObstaculo.abertura.orig)

    const rPreco = respostaLocal({
      ficha: FICHAS_NEUTRAS.padeiro, memoria: memoriaVazia(), entrada: 'Quanto costa?', turno: 1, sugestoes: [], itens: CURRICULO_NEUTRO,
      tarefa: { modo: 'execucao', instancia: inst, progresso: baseProg },
    })
    expect(rPreco.fala[0].orig).toBe(inst.falasObstaculo.respostaPreco.orig)

    // 3 rotas (completa, curta, mínima com apontar + palavra curta) + reclamação de troco
    for (const caso of [
      { rota: 'completa' as const, entrada: inst.rotas.completa.fala.orig, apontou: false, qualidade: 'sozinho' as const },
      { rota: 'curta' as const, entrada: inst.rotas.curta.fala.orig, apontou: false, qualidade: 'sozinho' as const },
      { rota: 'minima' as const, entrada: 'Due', apontou: true, qualidade: 'comAjuda' as const },
    ]) {
      const avPed = avaliarTurnoTarefa(baseProg, inst, { entrada: caso.entrada, apontou: caso.apontou, itens: CURRICULO_NEUTRO })
      const rPed = respostaLocal({
        ficha: FICHAS_NEUTRAS.padeiro, memoria: memoriaVazia(), entrada: caso.entrada, turno: 2, sugestoes: [], itens: CURRICULO_NEUTRO,
        tarefa: { modo: 'execucao', instancia: inst, progresso: baseProg, apontou: caso.apontou, avaliacao: avPed },
      })
      expect(rPed.fala[0].orig, caso.rota).toBe(inst.falasObstaculo.entregaTrocoErrado.orig)

      const rTroco = respostaLocal({
        ficha: FICHAS_NEUTRAS.padeiro, memoria: memoriaVazia(), entrada: 'Non è giusto.', turno: 3, sugestoes: [], itens: CURRICULO_NEUTRO,
        tarefa: { modo: 'execucao', instancia: inst, progresso: avPed.progresso },
      })
      expect(rTroco.fala[0].orig, caso.rota).toBe(inst.premios[caso.qualidade].fala.orig)
    }

    // Reencontro direto em local.ts com morador diferente do obstáculo
    const progRe = agendarReencontros(progressoTarefasVazio(), inst).progresso
    const rReAbre = respostaLocal({
      ficha: FICHAS_NEUTRAS.feirante, memoria: memoriaVazia(), entrada: '', turno: 1, sugestoes: [], itens: CURRICULO_NEUTRO,
      tarefa: { modo: 'reencontro', instancia: inst, progresso: progRe, abrir: true },
    })
    expect(rReAbre.fala.some(x => x.orig === inst.reencontro[1].fala.orig)).toBe(true)

    const rReResp = respostaLocal({
      ficha: FICHAS_NEUTRAS.feirante, memoria: memoriaVazia(), entrada: 'Non è giusto.', turno: 2, sugestoes: [], itens: CURRICULO_NEUTRO,
      tarefa: { modo: 'reencontro', instancia: inst, progresso: progRe },
    })
    expect(rReResp.fala[0].orig).toBe(inst.reencontro[1].respostaLocal!.orig)
  })

  it('ninguém trava: hesitação oferece escolha sem jamais dizer "errado", e a escolha conclui', () => {
    const instA1 = criarInstanciaNeutra('A1')
    const baseA1 = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), instA1).progresso, instA1).progresso

    // A1: hesita na 1ª tentativa -> oferece escolha imediatamente, nunca diz "errado"
    const hes1 = avaliarTurnoTarefa(baseA1, instA1, { entrada: '?', itens: CURRICULO_NEUTRO, agora: 10 })
    expect(hes1.evento).toBe('hesitacao_escolha')
    expect(hes1.escolhas).toHaveLength(3)
    expect(`${hes1.falaNpc.orig} ${hes1.falaNpc.pt}`.toLowerCase()).not.toMatch(/errado/)

    // Resposta direta por local.ts também oferece sugestões e não diz "errado"
    const localHes = respostaLocal({
      ficha: FICHAS_NEUTRAS.padeiro,
      memoria: memoriaVazia(),
      entrada: 'não entendi',
      turno: 1,
      sugestoes: [],
      itens: CURRICULO_NEUTRO,
      tarefa: { modo: 'execucao', instancia: instA1, progresso: baseA1 },
    })
    expect(localHes.sugestoes.length).toBeGreaterThanOrEqual(2)
    expect(localHes.fala.map(x => `${x.orig} ${x.pt}`).join(' ').toLowerCase()).not.toMatch(/errado/)

    // Escolher a 1ª opção destrava o pedido como assistido
    const escPed = avaliarTurnoTarefa(hes1.progresso, instA1, {
      entrada: hes1.escolhas[0].fala.orig,
      usouEscolha: true,
      itens: CURRICULO_NEUTRO,
      agora: 20,
    })
    expect(escPed.evento).toBe('pedido_aceito')
    expect(escPed.assistido).toBe(true)
    expect(escPed.evidencias.every(e => e.modo === 'assistida' && e.canal === 'escolha')).toBe(true)

    // Hesitar de novo na conferência do troco -> oferece escolhas de troco, sem dizer "errado"
    const hesTroco = avaliarTurnoTarefa(escPed.progresso, instA1, { entrada: 'hmm...', itens: CURRICULO_NEUTRO, agora: 30 })
    expect(hesTroco.evento).toBe('hesitacao_escolha')
    expect(hesTroco.escolhas.length).toBeGreaterThanOrEqual(2)
    expect(`${hesTroco.falaNpc.orig} ${hesTroco.falaNpc.pt}`.toLowerCase()).not.toMatch(/errado/)

    const fimEsc = avaliarTurnoTarefa(hesTroco.progresso, instA1, {
      entrada: hesTroco.escolhas[0].fala.orig,
      usouEscolha: true,
      itens: CURRICULO_NEUTRO,
      agora: 40,
    })
    expect(fimEsc.concluiu).toBe(true)
    expect(fimEsc.qualidade).toBe('comAjuda')
    expect(fimEsc.evidencias.every(e => e.modo === 'assistida' && e.apoios.includes('escolha'))).toBe(true)

    // A2: 1ª hesitação só reformula; 2ª hesitação oferece escolha (ninguém trava em nenhum nível)
    const instA2 = criarInstanciaNeutra('A2')
    const baseA2 = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), instA2).progresso, instA2).progresso
    const hA2_1 = avaliarTurnoTarefa(baseA2, instA2, { entrada: 'bla bla', itens: CURRICULO_NEUTRO, agora: 50 })
    expect(hA2_1.evento).toBe('hesitacao_reformular')
    expect(hA2_1.escolhas).toEqual([])
    const hA2_2 = avaliarTurnoTarefa(hA2_1.progresso, instA2, { entrada: 'bla bla', itens: CURRICULO_NEUTRO, agora: 60 })
    expect(hA2_2.evento).toBe('hesitacao_escolha')
    expect(hA2_2.escolhas.length).toBeGreaterThan(0)
  })

  it('Fase 4 (Fechamento): gera "você disse / um nativo diria / também dá para dizer" e grava no vocab.ts', () => {
    const inst = criarInstanciaNeutra('A1')
    let prog = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), inst, { agora: 1 }).progresso, inst, { agora: 2 }).progresso
    prog = avaliarTurnoTarefa(prog, inst, { entrada: inst.rotas.curta.fala.orig, itens: CURRICULO_NEUTRO, agora: 3 }).progresso
    prog = avaliarTurnoTarefa(prog, inst, { entrada: 'Non è giusto.', itens: CURRICULO_NEUTRO, agora: 4 }).progresso

    const { resumo, estado } = gerarFechamentoTarefa(prog, inst, { agora: 5 })
    expect(resumo.voceDisse).toContain(inst.rotas.curta.fala.orig)
    expect(resumo.voceDisse).toContain('Non è giusto.')
    expect(resumo.nativoDiria.orig).toBe(inst.fechamento!.nativoDiria.orig)
    expect(resumo.tambemPodeDizer.orig).toBe(inst.fechamento!.tambemPodeDizer.orig)
    expect(resumo.nativoDiria.orig).not.toBe(resumo.tambemPodeDizer.orig)
    expect(resumo.usadas.map(u => u.orig)).toEqual(expect.arrayContaining(['Due pani, per favore.', 'Non è giusto.']))
    expect(resumo.faltantes.map(f => f.orig)).toContain('Quanto costa?')
    expect(resumo.usadas.length + resumo.faltantes.length).toBe(inst.expressoes.length)
    expect(estado.fechamento).toEqual(resumo)

    const store = emptyVocabStore()
    gravarFechamentoNoVocab(store, resumo, 100)
    const termos = Object.values(store.entries).map(e => e.termo)
    expect(termos).toContain(cleanTerm(resumo.nativoDiria.orig))
    expect(termos).toContain(cleanTerm(resumo.tambemPodeDizer.orig))
    expect(termos).toContain(cleanTerm('Quanto costa?'))
    const fila = paraReencontrar(store, { lang: 'it', now: 101, limit: 10 })
    expect(fila.length).toBeGreaterThanOrEqual(3)
  })

  it('Fase 5 (Reencontro): dispara nas próximas 3 missões com outros moradores (local e turno.ts)', async () => {
    const inst = criarInstanciaNeutra('A1')
    let prog = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), inst, { agora: 1 }).progresso, inst, { agora: 2 }).progresso
    prog = concluirSemNotar(prog, inst, { agora: 3 }).progresso
    prog = gerarFechamentoTarefa(prog, inst, { agora: 4 }).progresso
    const ag = agendarReencontros(prog, inst, { agora: 5 })
    expect(ag.agendados).toHaveLength(3)
    expect(ag.agendados.every(r => r.npc !== inst.obstaculoNpc)).toBe(true)
    expect(ag.progresso.tarefas[inst.id].fase).toBe('reencontro')

    // Obstáculo nunca dispara reencontro
    expect(reencontroAtivoParaNpc(ag.progresso, inst.obstaculoNpc)).toBeNull()

    // Os 3 moradores seguintes recebem seus reencontros via local.ts / turno.ts
    const deps = { fichas: FICHAS_NEUTRAS, percurso: PERCURSO_NEUTRO, itens: CURRICULO_NEUTRO, agora: 6000, modelo: async () => null, tarefas: [inst] }
    let progAtual = ag.progresso
    const npcs = ['mentor', 'feirante', 'musico'] as const
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i]
      const ativo = reencontroAtivoParaNpc(progAtual, npc)
      expect(ativo, npc).not.toBeNull()

      const partida = partidaVazia()
      const abrir = await processarTurno(partida, pedBase({
        turno: `t-re-open-${i}`,
        npc,
        entrada: '',
        tarefa: { id: inst.id, modo: 'reencontro', progresso: progAtual },
      }), deps)
      expect(abrir.tarefa?.evento).toBe('reencontro_disparado')
      expect(abrir.resposta.fala.some(x => x.orig === ativo!.fala.orig)).toBe(true)

      const resp = await processarTurno(partida, pedBase({
        turno: `t-re-reply-${i}`,
        npc,
        entrada: 'Quanto costa?',
        tarefa: { id: inst.id, modo: 'reencontro', progresso: progAtual },
      }), deps)
      expect(resp.tarefa?.evento).toBe('reencontro_consumido')
      progAtual = resp.tarefa!.progresso!
      expect(reencontroAtivoParaNpc(progAtual, npc)).toBeNull()
    }
    expect(progAtual.tarefas[inst.id].fase).toBe('concluida')
    expect(progAtual.missoesContadas).toBe(3)

    // Caso com apenas 2 moradores distintos em `reencontro`: cobre 3 missões sem repetir o 1º antes do 2º
    const inst2 = { ...inst, id: 'solaria-padaria-2npcs', reencontro: inst.reencontro.slice(0, 2) }
    const ag2 = agendarReencontros(progressoTarefasVazio(), inst2, { agora: 10 })
    expect(ag2.agendados).toHaveLength(3)
    const r1 = reencontroAtivoParaNpc(ag2.progresso, 'mentor')!
    expect(r1.ordem).toBe(1)
    const c1 = consumirReencontro(ag2.progresso, r1.id, { agora: 11 })
    // Ainda não repete mentor antes da feirante
    expect(reencontroAtivoParaNpc(c1.progresso, 'mentor')).toBeNull()
    const r2 = reencontroAtivoParaNpc(c1.progresso, 'feirante')!
    expect(r2.ordem).toBe(2)
    const c2 = consumirReencontro(c1.progresso, r2.id, { agora: 12 })
    expect(c2.tarefaConcluida).toBe(false)
    const r3 = reencontroAtivoParaNpc(c2.progresso, 'mentor')!
    expect(r3.ordem).toBe(3)
    const c3 = consumirReencontro(c2.progresso, r3.id, { agora: 13 })
    expect(c3.tarefaConcluida).toBe(true)
  })
})

describe('prompt comum: postura A1/A2/B1, nova REGRAS_VERSAO e bloco c.tarefa', () => {
  it('REGRAS_VERSAO atualizada e regrasComuns trazem postura A1/A2/B1 e regra de nunca dizer "errado"', () => {
    expect(REGRAS_VERSAO).toBe('conversa-2026.12.14')
    expect(REGRAS_VERSAO).toMatch(/^conversa-\d{4}\.\d{2}\.\d{2}/)
    const regras = regrasComuns('it')
    expect(regras).toContain(REGRAS_VERSAO)
    expect(regras).toContain('Nunca diga "errado"')
    expect(regras).toContain(`A1: ${POSTURA_NIVEL.A1}`)
    expect(regras).toContain(`A2: ${POSTURA_NIVEL.A2}`)
    expect(regras).toContain(`B1: ${POSTURA_NIVEL.B1}`)
  })

  it('contextoCurto aplica postura do nível atual (A1/A2/B1) e renderiza c.tarefa (execução e reencontro)', async () => {
    const inst = criarInstanciaNeutra('A1')
    const p = partidaVazia()
    for (const nivel of ['A1', 'A2', 'B1'] as const) {
      const ctx = montarContexto(p, FICHAS_NEUTRAS.padeiro, pedBase({ nivel }), {
        fichas: FICHAS_NEUTRAS, percurso: PERCURSO_NEUTRO, itens: CURRICULO_NEUTRO, tarefas: [inst],
      })
      const txt = contextoCurto(ctx)
      expect(txt).toContain(`Postura ${nivel}: ${POSTURA_NIVEL[nivel]}.`)
    }

    // Bloco de execução no contextoCurto + modo online mantendo consequência pelo jogo
    const progExec = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), inst).progresso, inst).progresso
    let contextoRecebido = ''
    const modeloMock = async (chamada: { contexto: Parameters<typeof contextoCurto>[0] }) => {
      contextoRecebido = contextoCurto(chamada.contexto)
      const r: RespostaNpc = {
        fala: [fala('Ecco qui il pane e 0,60 € di resto.', 'Aqui está o pão e 0,60 € de troco.')],
        sentido: 'pediu pão', entendeu: true, reformulacao: [], correcao: [], ensino: [],
        sugestoes: [fala('Non è giusto.', 'Não está certo.'), fala('Quanto costa?', 'Quanto custa?')],
        lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: 'padaria', acao: 'nenhuma', item: '', resolveu: [],
      }
      return { r, m: { modelo: 'mock', latenciaMs: 1, entrada: 10, saida: 10, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' as const } }
    }
    const resOnline = await processarTurno(
      partidaVazia(),
      pedBase({
        turno: 't-online-1',
        entrada: inst.rotas.completa.fala.orig,
        tarefa: { id: inst.id, modo: 'execucao', progresso: progExec },
      }),
      { fichas: FICHAS_NEUTRAS, percurso: PERCURSO_NEUTRO, itens: CURRICULO_NEUTRO, agora: 7000, modelo: modeloMock, tarefas: [inst] },
    )
    expect(contextoRecebido).toContain(`Tarefa ativa (${inst.titulo}, A1)`)
    expect(contextoRecebido).toContain('Nunca diga "errado"')
    expect(resOnline.metricas.origem).toBe('api')
    expect(resOnline.tarefa?.evento).toBe('pedido_aceito')
    expect(resOnline.tarefa?.rotaDetectada).toBe('completa')
    expect(resOnline.evidencias.filter(e => e.iniciativa === 'jogador').every(e => e.modo === 'autonoma')).toBe(true)

    // Bloco de reencontro no contextoCurto
    const progRe = agendarReencontros(progressoTarefasVazio(), inst).progresso
    const ctxRe = montarContexto(
      partidaVazia(),
      FICHAS_NEUTRAS.feirante,
      pedBase({ npc: 'feirante', tarefa: { id: inst.id, modo: 'reencontro', progresso: progRe } }),
      { fichas: FICHAS_NEUTRAS, percurso: PERCURSO_NEUTRO, itens: CURRICULO_NEUTRO, tarefas: [inst] },
    )
    const txtRe = contextoCurto(ctxRe)
    expect(txtRe).toContain(`Reencontro de tarefa (${inst.titulo}, A1)`)
    expect(txtRe).toContain('Non è giusto.')
  })
})

describe('validarInstanciaTarefa (positivo e provas negativas)', () => {
  it('aprova instância neutra completa com objeto cultural liberado via objetosLocais', () => {
    expect(validarInstanciaTarefa(criarInstanciaNeutra('A1'), CTX_VALIDACAO)).toEqual([])
  })

  it('falha quando moldeId não existe', () => {
    const ruim = { ...criarInstanciaNeutra('A1'), moldeId: 'molde-fantasma' }
    const erros = validarInstanciaTarefa(ruim, CTX_VALIDACAO)
    expect(erros.some(e => e.includes('moldeId inexistente'))).toBe(true)
  })

  it('falha quando falta uma das 3 rotas ou a rota mínima não tem apontar: true', () => {
    const base = criarInstanciaNeutra('A1')
    const semCurta = { ...base, rotas: { completa: base.rotas.completa, minima: base.rotas.minima } as InstanciaTarefa['rotas'] }
    expect(validarInstanciaTarefa(semCurta, CTX_VALIDACAO).some(e => e.includes('rota obrigatória ausente: "curta"'))).toBe(true)

    const semApontar = { ...base, rotas: { ...base.rotas, minima: { ...base.rotas.minima, apontar: false } } }
    expect(validarInstanciaTarefa(semApontar, CTX_VALIDACAO).some(e => e.includes('apontar: true'))).toBe(true)
  })

  it('falha quando há menos de 6 ou mais de 10 expressões', () => {
    const base = criarInstanciaNeutra('A1')
    const poucas = { ...base, expressoes: base.expressoes.slice(0, 5) }
    expect(validarInstanciaTarefa(poucas, CTX_VALIDACAO).some(e => e.includes('entre 6 e 10'))).toBe(true)

    const muitas = { ...base, expressoes: [...base.expressoes, ...base.expressoes.slice(0, 4)] }
    expect(validarInstanciaTarefa(muitas, CTX_VALIDACAO).some(e => e.includes('entre 6 e 10'))).toBe(true)
  })

  it('falha quando falta reencontro ou há menos de 2 moradores válidos distintos do obstaculoNpc', () => {
    const base = criarInstanciaNeutra('A1')
    const semRe = { ...base, reencontro: [] }
    expect(validarInstanciaTarefa(semRe, CTX_VALIDACAO).some(e => e.includes('reencontro ausente'))).toBe(true)

    const comObstaculo = {
      ...base,
      reencontro: [
        base.reencontro[0],
        { ...base.reencontro[1], npc: base.obstaculoNpc },
      ],
    }
    const erros = validarInstanciaTarefa(comObstaculo, CTX_VALIDACAO)
    expect(erros.some(e => e.includes('distinto do obstaculoNpc'))).toBe(true)
    expect(erros.some(e => e.includes('pelo menos 2 moradores válidos'))).toBe(true)
  })

  it('falha quando expressão tem alvosLista vazio, lema fora da lista-alvo ou objetoLocal ausente do léxico/currículo', () => {
    const base = criarInstanciaNeutra('A1')

    const semAlvos = {
      ...base,
      expressoes: base.expressoes.map((e, i) => i === 0 ? { ...e, alvosLista: [] } : e),
    }
    expect(validarInstanciaTarefa(semAlvos, CTX_VALIDACAO).some(e => e.includes('alvosLista vazio'))).toBe(true)

    const foraLista = {
      ...base,
      objetosLocais: [],
    }
    expect(validarInstanciaTarefa(foraLista, CTX_VALIDACAO).some(e => e.includes('ciambella') && e.includes('ausente da lista-alvo'))).toBe(true)

    const localInexistente = {
      ...base,
      objetosLocais: ['ciambella', 'tiramisu-ficticio'],
      expressoes: base.expressoes.map((e, i) => i === 0 ? { ...e, alvosLista: [...e.alvosLista, 'tiramisu-ficticio'] } : e),
    }
    expect(validarInstanciaTarefa(localInexistente, CTX_VALIDACAO).some(e => e.includes('tiramisu-ficticio') && e.includes('léxico'))).toBe(true)
  })

  it('falha quando ids de currículo, NPC ou item RPG não existem, ou quando prêmios não distinguem as 3 qualidades', () => {
    const base = criarInstanciaNeutra('A1')
    const idsRuins: InstanciaTarefa = {
      ...base,
      can: ['it.can.inexistente'],
      mentorNpc: 'fantasma',
      premios: {
        ...base.premios,
        sozinho: { ...base.premios.sozinho, reward: { xp: 25, item: 'item-fantasma' } },
      },
    }
    const errosIds = validarInstanciaTarefa(idsRuins, CTX_VALIDACAO)
    expect(errosIds.some(e => e.includes('it.can.inexistente'))).toBe(true)
    expect(errosIds.some(e => e.includes('mentorNpc "fantasma"'))).toBe(true)
    expect(errosIds.some(e => e.includes('item-fantasma'))).toBe(true)

    const premiosIguais: InstanciaTarefa = {
      ...base,
      premios: {
        sozinho: { ...base.premios.comAjuda, qualidade: 'sozinho' },
        comAjuda: base.premios.comAjuda,
        semNotar: base.premios.semNotar,
      },
    }
    expect(validarInstanciaTarefa(premiosIguais, CTX_VALIDACAO).some(e => e.includes('não distinguem'))).toBe(true)

    const premiosInvertidos: InstanciaTarefa = {
      ...base,
      premios: {
        sozinho: { ...base.premios.comAjuda, qualidade: 'sozinho', reward: { xp: 10 }, trocoCentavos: 110 },
        comAjuda: { ...base.premios.comAjuda, reward: { xp: 20 }, trocoCentavos: 110 },
        semNotar: base.premios.semNotar,
      },
    }
    expect(validarInstanciaTarefa(premiosInvertidos, CTX_VALIDACAO).some(e => e.includes('sozinho deve superar comAjuda'))).toBe(true)

    const falaComErrado: InstanciaTarefa = {
      ...base,
      falasObstaculo: {
        ...base.falasObstaculo,
        reformulaPedido: fala('Sbagliato!', 'Errado! Tente de novo.'),
      },
    }
    expect(validarInstanciaTarefa(falaComErrado, CTX_VALIDACAO).some(e => e.includes('nunca deve dizer "errado"'))).toBe(true)
  })
})
