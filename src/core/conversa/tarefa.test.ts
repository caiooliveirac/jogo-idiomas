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
import { newGame } from '../game.ts'
import { scoreEvidence } from '../pedagogia.ts'
import { cleanTerm, emptyVocabStore, paraReencontrar } from '../vocab.ts'
import { respostaLocal } from './local.ts'
import { memoriaVazia, registroVazio } from './motor.ts'
import { aplicarConclusaoTarefa } from './ponte.ts'
import { contextoCurto, fichaDoMorador, POSTURA_NIVEL, REGRAS_VERSAO, regrasComuns } from './prompt.ts'
import { lerResposta } from './resposta.ts'
import {
  avaliarTurnoFazer,
  normalizarInstanciaTarefa,
  normalizarProgressoTarefas as normalizarProgressoEstado,
  sanitizarTarefaTurno,
  validarInstanciaTarefa as validarInstanciaEstado,
  type EstadoTarefaSalvo,
} from './tarefa-estado.ts'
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
  selecionarAparteTarefa,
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
      { rota: 'curta' as const, entrada: inst.rotas.curta.fala.orig, apontou: false, qualidade: 'comAjuda' as const },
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
    prog = avaliarTurnoTarefa(prog, inst, { entrada: inst.rotas.completa.fala.orig, agora: 3 }).progresso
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
  it('REGRAS_VERSAO atualizada e regrasComuns trazem postura A1/A2/B1, dois canais (#819) e regra de nunca dizer "errado"', () => {
    expect(REGRAS_VERSAO).toBe('conversa-2026.12.19')
    expect(REGRAS_VERSAO).toMatch(/^conversa-\d{4}\.\d{2}\.\d{2}/)
    expect(REGRAS_VERSAO > 'conversa-2026.12.15').toBe(true)
    const regras = regrasComuns('it')
    expect(regras).toContain(REGRAS_VERSAO)
    expect(regras).toContain('Nunca diga "errado"')
    expect(regras).toContain('Canal 1')
    expect(regras).toContain('Canal 2 — Aparte do professor')
    expect(regras).toContain('sem teto de palavras')
    expect(regras).toContain('NÃO ENCERRE CEDO')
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

// ---------------------------------------------------------------------------
// Extensões T-20 (#942): variação em `fazer`, conversa pós-problema no `fechamento`
// e aparte do professor (Canal 2, compatível com #819)
// ---------------------------------------------------------------------------

function criarInstanciaCenaAula(opts: { comTroco?: boolean; minimoTurnos?: number; nivel?: Level } = {}): InstanciaTarefa {
  const comTroco = opts.comTroco ?? true
  const base = criarInstanciaNeutra(opts.nivel ?? 'A1')
  return {
    ...base,
    id: comTroco ? 'solaria-cena-aula-padaria-a1' : 'solaria-cena-aula-balcao-a1',
    gancho: comTroco
      ? base.gancho
      : {
          ...base.gancho,
          orcamentoCentavos: 0,
          custoEsperadoCentavos: 0,
          trocoCertoCentavos: 0,
          trocoErradoCentavos: 0,
        },
    variacao: {
      elemento: comTroco ? 'quantidade' : 'cor',
      situacao: comTroco
        ? 'O padeiro avisa que acabou a rosca doce e pergunta se pode trocar por três pães.'
        : 'O atendente pergunta se prefere o pão escuro ou dois pães claros no lugar.',
      fala: comTroco
        ? fala('Tre pani, va bene?', 'Três pães, tudo bem?')
        : fala('Due pani chiari?', 'Dois pães claros?'),
      reformula: comTroco
        ? fala('Può dire "Tre pani, per favore."', 'Pode dizer "Três pães, por favor."')
        : fala('Può dire "Due pani, per favore."', 'Pode dizer "Dois pães, por favor."'),
      aceita: comTroco
        ? [
            fala('Vorrei tre pani, per favore.', 'Eu gostaria de três pães, por favor.'),
            fala('Tre pani, per favore.', 'Três pães, por favor.'),
            fala('Tre, per favore.', 'Três, por favor.'),
          ]
        : [
            fala('Vorrei due pani chiari, per favore.', 'Eu gostaria de dois pães claros, por favor.'),
            fala('Due pani, per favore.', 'Dois pães, por favor.'),
          ],
      respostaLocal: fala('Perfetto! Ecco subito.', 'Perfeito! Aqui na hora.'),
      curriculo: ['it.can.pedir-comida', 'it.lex.pane'],
    },
    conversaPosProblema: {
      assunto: 'horário do forno e preço do pão amanhã',
      fala: fala('Torna domani per il pane?', 'Volta amanhã para o pão?'),
      expressoesEsperadas: [
        fala('Quanto costa il pane?', 'Quanto custa o pão?'),
        fala('Vorrei due pani, per favore.', 'Eu gostaria de dois pães, por favor.'),
      ],
      respostaEncerramento: fala('Bravo! Ha controllato tutto benissimo.', 'Muito bem! Você conferiu tudo muito bem.'),
      minimoTurnos: opts.minimoTurnos ?? 1,
      curriculo: ['it.can.preco'],
    },
    aparte: [
      {
        orig: 'Un pane, per favore.',
        rom: '',
        pt: 'Um pão, por favor.',
        etapa: 'variacao',
        nota: 'Para trocar a quantidade sem mudar a estrutura do pedido, basta substituir o numeral antes do substantivo: "un pane" no singular, "due pani" para dois ou "tre pani" para três. Você também pode abrir com "Vorrei..." para soar ainda mais polido no balcão ou usar a forma curta quando houver fila.',
      },
      {
        orig: 'Quattro pani, per favore.',
        rom: '',
        pt: 'Quatro pães, por favor.',
        etapa: 'variacao',
        nota: 'Exemplo adicional de troca de quantidade mantendo a mesma estrutura curta e educada do dia a dia.',
      },
      {
        orig: 'Quanto costa il pane?',
        rom: '',
        pt: 'Quanto custa o pão?',
        etapa: 'fechamento',
        nota: 'Na conversa depois do problema, reutilizar "Quanto costa..." seguido do artigo + produto ("il pane", "la ciambella") fixa o padrão em contexto real. Se quiser variar, também funciona "Quanto viene?" no cotidiano da praça, sem soar formal demais.',
      },
    ],
    reencontro: base.reencontro.map((r, i) =>
      i === 1
        ? { ...r, fala: fala('Quanto costa? Due chili fanno cinque euro... non è giusto?', 'Quanto custa? Dois quilos dão cinco euros... não está certo?') }
        : r,
    ),
  }
}

describe('extensões T-20 (#942): variação, pós-problema no fechamento e aparte do professor', () => {
  it('fronteira limpa em tarefa-estado.ts (sem DOM, rede ou referência a cidade específica)', () => {
    const fonteEstado = readFileSync(new URL('./tarefa-estado.ts', import.meta.url), 'utf8')
    expect(validateModuleBoundary('src/core/conversa/tarefa-estado.ts', fonteEstado, 'core')).toEqual([])
    const fonteTarefa = readFileSync(new URL('./tarefa.ts', import.meta.url), 'utf8')
    expect(validateModuleBoundary('src/core/conversa/tarefa.ts', fonteTarefa, 'core')).toEqual([])
    for (const cidade of ['freiburg', 'strasbourg', 'dublin', 'kyoto', 'cairo', 'xian']) {
      expect(fonteTarefa.toLowerCase()).not.toContain(cidade)
    }
  })

  it('executa ponta-a-ponta nas 3 rotas sem modelo (local.ts e turno.ts) com variação, pós-problema e aparte opcional', async () => {
    const inst = criarInstanciaCenaAula({ comTroco: true, minimoTurnos: 1 })
    const deps = {
      fichas: FICHAS_NEUTRAS,
      percurso: PERCURSO_NEUTRO,
      itens: CURRICULO_NEUTRO,
      agora: 8000,
      modelo: async () => null,
      tarefas: [inst],
    }

    // --- Rota 1: completa (autônoma ponta-a-ponta: pedido -> troco -> variação -> pós-problema -> fechamento + reencontros) ---
    let prog1 = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), inst, { agora: 1 }).progresso, inst, { agora: 2 }).progresso
    const p1 = partidaVazia()
    const t1Ped = await processarTurno(p1, pedBase({ turno: 't-ca-1-1', entrada: inst.rotas.completa.fala.orig, tarefa: { id: inst.id, modo: 'execucao', progresso: prog1 } }), deps)
    expect(t1Ped.tarefa?.evento).toBe('pedido_aceito')
    expect(t1Ped.tarefa?.etapa).toBe('troco')

    // Após o troco certo, entra em 'variacao' em vez de concluir imediatamente!
    const t1Troco = await processarTurno(p1, pedBase({ turno: 't-ca-1-2', entrada: 'Non è giusto.', tarefa: { id: inst.id, modo: 'execucao', progresso: t1Ped.tarefa!.progresso } }), deps)
    expect(t1Troco.tarefa?.evento).toBe('variacao_iniciada')
    expect(t1Troco.tarefa?.concluiu).toBe(false)
    expect(t1Troco.tarefa?.etapa).toBe('variacao')
    expect(t1Troco.resposta.fala[0].orig).toBe(inst.variacao!.fala.orig)
    expect(t1Troco.resposta.acao).toBe('nenhuma')
    // Canal 2 (aparte) presente com nota longa sem violar o teto do Canal 1!
    expect(t1Troco.resposta.ensino.length).toBeGreaterThanOrEqual(2)
    expect(t1Troco.resposta.ensino[0].nota.split(/\s+/).length).toBeGreaterThan(25)
    expect(t1Troco.tarefa?.aparte).toEqual(t1Troco.resposta.ensino)

    // Jogador recupera a variação sozinho -> entra em fechamentoEtapa: 'conversa' (NÃO encerra cedo!)
    const t1Var = await processarTurno(p1, pedBase({ turno: 't-ca-1-3', entrada: 'Vorrei tre pani, per favore.', tarefa: { id: inst.id, modo: 'execucao', progresso: t1Troco.tarefa!.progresso } }), deps)
    expect(t1Var.tarefa?.evento).toBe('variacao_concluida')
    expect(t1Var.tarefa?.concluiu).toBe(false)
    expect(t1Var.tarefa?.fase).toBe('fechamento')
    expect(t1Var.tarefa?.fechamentoEtapa).toBe('conversa')
    expect(t1Var.tarefa?.modo).toBe('fechamento')
    expect(t1Var.resposta.acao).toBe('nenhuma')
    expect(t1Var.resposta.fala.some(x => x.orig === inst.conversaPosProblema!.fala.orig)).toBe(true)
    expect(t1Var.tarefa?.assistido).toBe(false)
    expect(t1Var.evidencias.some(e => e.iniciativa === 'jogador' && e.item === 'it.gram.vorrei' && e.modo === 'autonoma')).toBe(true)

    // Round-trip de serialização no meio da conversa pós-problema preserva o estado exato
    const progMid = t1Var.tarefa!.progresso!
    expect(normalizarProgressoTarefas(JSON.parse(JSON.stringify(progMid)))).toEqual(progMid)

    // Jogador responde no personagem na conversa pós-problema -> entrega recapitulação + resumo estruturado + agenda reencontros
    const t1Pos = await processarTurno(p1, pedBase({ turno: 't-ca-1-4', entrada: 'Quanto costa il pane?', tarefa: { id: inst.id, modo: 'fechamento', progresso: progMid } }), deps)
    expect(t1Pos.tarefa?.evento).toBe('fechamento_concluido')
    expect(t1Pos.tarefa?.concluiu).toBe(true)
    expect(t1Pos.tarefa?.fechamentoEtapa).toBe('resumo')
    expect(t1Pos.tarefa?.qualidade).toBe('sozinho')
    expect(t1Pos.tarefa?.premio?.reward?.item).toBe('biscoito-cortesia')
    expect(t1Pos.resposta.fala[0].orig).toBe(inst.conversaPosProblema!.respostaEncerramento.orig)
    expect(t1Pos.tarefa?.fechamento?.voceDisse).toContain('Vorrei tre pani, per favore.')
    expect(t1Pos.tarefa?.fechamento?.nativoDiria.orig).toBe(inst.fechamento!.nativoDiria.orig)
    expect(t1Pos.tarefa?.fechamento?.tambemPodeDizer.orig).toBe(inst.fechamento!.tambemPodeDizer.orig)
    expect(t1Pos.tarefa?.fechamento?.recapitulacaoNpc?.orig).toBe(inst.conversaPosProblema!.respostaEncerramento.orig)
    expect(t1Pos.tarefa?.progresso?.reencontros.filter(r => r.tarefaId === inst.id)).toHaveLength(3)
    expect(t1Pos.tarefa?.fase).toBe('reencontro')

    // --- Rota 2: curta + hesitação e escolha guiada na variação (gera evidência assistida, nunca autônoma) ---
    let prog2 = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), inst, { agora: 10 }).progresso, inst, { agora: 11 }).progresso
    const p2 = partidaVazia()
    const t2Ped = await processarTurno(p2, pedBase({ turno: 't-ca-2-1', entrada: inst.rotas.curta.fala.orig, tarefa: { id: inst.id, modo: 'execucao', progresso: prog2 } }), deps)
    const t2Troco = await processarTurno(p2, pedBase({ turno: 't-ca-2-2', entrada: 'Scusi, manca il resto.', tarefa: { id: inst.id, modo: 'execucao', progresso: t2Ped.tarefa!.progresso } }), deps)
    expect(t2Troco.tarefa?.evento).toBe('variacao_iniciada')

    // Hesita na variação -> nunca diz "errado", reformula e oferece escolhas guiadas
    const t2Hes = await processarTurno(p2, pedBase({ turno: 't-ca-2-3', entrada: '?', tarefa: { id: inst.id, modo: 'execucao', progresso: t2Troco.tarefa!.progresso } }), deps)
    expect(t2Hes.tarefa?.evento).toBe('hesitacao_escolha')
    expect(t2Hes.tarefa?.escolhas?.length).toBeGreaterThanOrEqual(2)
    expect(t2Hes.resposta.fala.map(x => `${x.orig} ${x.pt}`).join(' ').toLowerCase()).not.toMatch(/errado/)

    // Escolhe opção guiada na variação -> evidência ASSISTIDA (nunca autônoma) e qualidade rebaixada para comAjuda
    const escolhaVar = t2Hes.tarefa!.escolhas![0].fala.orig
    const t2VarEsc = await processarTurno(p2, pedBase({
      turno: 't-ca-2-4',
      entrada: escolhaVar,
      tarefa: { id: inst.id, modo: 'execucao', usouEscolha: true, progresso: t2Hes.tarefa!.progresso },
    }), deps)
    expect(t2VarEsc.tarefa?.evento).toBe('variacao_concluida')
    expect(t2VarEsc.tarefa?.assistido).toBe(true)
    expect(t2VarEsc.tarefa?.qualidade).toBe('comAjuda')
    const evsVarEsc = t2VarEsc.evidencias.filter(e => e.iniciativa === 'jogador')
    expect(evsVarEsc.length).toBeGreaterThan(0)
    expect(evsVarEsc.every(e => e.modo === 'assistida' && e.nivel === 'entendido')).toBe(true)

    // Conclui conversa pós-problema também mantendo modo: 'execucao' (detecção automática de fechamentoEtapa: 'conversa')
    const t2Pos = await processarTurno(p2, pedBase({
      turno: 't-ca-2-5',
      entrada: 'Quanto costa il pane?',
      tarefa: { id: inst.id, modo: 'execucao', progresso: t2VarEsc.tarefa!.progresso },
    }), deps)
    expect(t2Pos.tarefa?.evento).toBe('fechamento_concluido')
    expect(t2Pos.tarefa?.concluiu).toBe(true)
    expect(t2Pos.tarefa?.qualidade).toBe('comAjuda')

    // --- Rota 3: mínima (apontar + palavra curta) + encerramento voluntário no fechamento (ninguém trava) ---
    let prog3 = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), inst, { agora: 20 }).progresso, inst, { agora: 21 }).progresso
    const p3 = partidaVazia()
    const t3Ped = await processarTurno(p3, pedBase({ turno: 't-ca-3-1', entrada: 'Due', tarefa: { id: inst.id, modo: 'execucao', apontou: true, progresso: prog3 } }), deps)
    expect(t3Ped.tarefa?.rotaDetectada).toBe('minima')
    const t3Troco = await processarTurno(p3, pedBase({ turno: 't-ca-3-2', entrada: 'Non è giusto.', tarefa: { id: inst.id, modo: 'execucao', progresso: t3Ped.tarefa!.progresso } }), deps)
    expect(t3Troco.tarefa?.evento).toBe('variacao_iniciada')
    const t3Var = await processarTurno(p3, pedBase({ turno: 't-ca-3-3', entrada: 'Tre', tarefa: { id: inst.id, modo: 'execucao', apontou: true, progresso: t3Troco.tarefa!.progresso } }), deps)
    expect(t3Var.tarefa?.evento).toBe('variacao_concluida')
    expect(t3Var.tarefa?.assistido).toBe(true)
    expect(t3Var.tarefa?.fechamentoEtapa).toBe('conversa')
    // Encerramento voluntário na conversa pós-problema -> conclui sem travar
    const t3Enc = await processarTurno(p3, pedBase({ turno: 't-ca-3-4', entrada: 'Arrivederci!', tarefa: { id: inst.id, modo: 'fechamento', encerrarFechamento: true, progresso: t3Var.tarefa!.progresso } }), deps)
    expect(t3Enc.tarefa?.evento).toBe('fechamento_concluido')
    expect(t3Enc.tarefa?.concluiu).toBe(true)
    expect(t3Enc.tarefa?.progresso?.tarefas[inst.id].posProblemaEncerradoVoluntariamente).toBe(true)
  })

  it('instância sem obstáculo de troco transita para variação logo após o pedido inicial (respostaLocal direta e avaliarTurnoTarefa)', () => {
    const inst = criarInstanciaCenaAula({ comTroco: false, minimoTurnos: 2 })
    const prog0 = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), inst).progresso, inst).progresso

    const avPed = avaliarTurnoTarefa(prog0, inst, { entrada: inst.rotas.completa.fala.orig, itens: CURRICULO_NEUTRO, agora: 1 })
    expect(avPed.evento).toBe('variacao_iniciada')
    expect(avPed.concluiu).toBe(false)
    expect(avPed.estado.execucao.etapa).toBe('variacao')
    expect(avPed.falaNpc.orig).toBe(inst.variacao!.fala.orig)

    // respostaLocal direta na abertura da variação
    const rAbreVar = respostaLocal({
      ficha: FICHAS_NEUTRAS.padeiro, memoria: memoriaVazia(), entrada: '', turno: 1, sugestoes: [], itens: CURRICULO_NEUTRO,
      tarefa: { modo: 'execucao', instancia: inst, progresso: avPed.progresso, abrir: true },
    })
    expect(rAbreVar.fala[0].orig).toBe(inst.variacao!.fala.orig)
    expect(rAbreVar.ensino.length).toBeGreaterThan(0)

    const avVar = avaliarTurnoTarefa(avPed.progresso, inst, { entrada: 'Vorrei due pani chiari, per favore.', itens: CURRICULO_NEUTRO, agora: 2 })
    expect(avVar.evento).toBe('variacao_concluida')
    expect(avVar.concluiu).toBe(false)
    expect(avVar.estado.fechamentoEtapa).toBe('conversa')

    // minimoTurnos = 2: hesitação na conversa pós-problema oferece escolhas sem dizer "errado" nem encerrar cedo
    const avPosHes = avaliarTurnoTarefa(avVar.progresso, inst, { entrada: '?', itens: CURRICULO_NEUTRO, agora: 2.5 })
    expect(avPosHes.evento).toBe('hesitacao_escolha')
    expect(avPosHes.concluiu).toBe(false)
    expect(avPosHes.estado.fechamentoEtapa).toBe('conversa')
    expect(avPosHes.escolhas.length).toBeGreaterThanOrEqual(2)
    expect(`${avPosHes.falaNpc.orig} ${avPosHes.falaNpc.pt}`.toLowerCase()).not.toMatch(/errado/)

    // 1º turno mantém conversa aberta; 2º turno conclui!
    const avPos1 = avaliarTurnoTarefa(avPosHes.progresso, inst, { entrada: 'Quanto costa il pane?', itens: CURRICULO_NEUTRO, agora: 3 })
    expect(avPos1.evento).toBe('pos_problema_continuacao')
    expect(avPos1.concluiu).toBe(false)
    expect(avPos1.estado.fechamentoEtapa).toBe('conversa')
    expect(avPos1.estado.posProblemaTurnos).toBe(1)

    const avPos2 = avaliarTurnoTarefa(avPos1.progresso, inst, { entrada: 'Vorrei due pani, per favore.', itens: CURRICULO_NEUTRO, agora: 4 })
    expect(avPos2.evento).toBe('fechamento_concluido')
    expect(avPos2.concluiu).toBe(true)
    expect(avPos2.estado.fechamentoEtapa).toBe('resumo')
    expect(avPos2.fechamento?.recapitulacaoNpc?.orig).toBe(inst.conversaPosProblema!.respostaEncerramento.orig)
    expect(avPos2.reencontrosAgendados).toHaveLength(3)

    // Variação com momento: 'apos_pedido' em instância COM troco: pedido -> variação -> troco -> fechamento
    const instAposPed = criarInstanciaCenaAula({ comTroco: true })
    instAposPed.variacao = { ...instAposPed.variacao!, momento: 'apos_pedido' }
    const pApos0 = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), instAposPed).progresso, instAposPed).progresso
    const pApos1 = avaliarTurnoTarefa(pApos0, instAposPed, { entrada: instAposPed.rotas.completa.fala.orig, itens: CURRICULO_NEUTRO })
    expect(pApos1.evento).toBe('variacao_iniciada')
    expect(pApos1.estado.execucao.etapa).toBe('variacao')
    const pApos2 = avaliarTurnoTarefa(pApos1.progresso, instAposPed, { entrada: 'Vorrei tre pani, per favore.', itens: CURRICULO_NEUTRO })
    expect(pApos2.evento).toBe('variacao_concluida')
    expect(pApos2.concluiu).toBe(false)
    expect(pApos2.estado.execucao.etapa).toBe('troco')
    const pApos3 = avaliarTurnoTarefa(pApos2.progresso, instAposPed, { entrada: 'Non è giusto.', itens: CURRICULO_NEUTRO })
    expect(pApos3.evento).toBe('troco_corrigido')
    expect(pApos3.concluiu).toBe(false)
    expect(pApos3.estado.fechamentoEtapa).toBe('conversa')
  })

  it('tarefa-estado.ts (normalizarInstanciaTarefa + avaliarTurnoFazer + ponte/pedagogia.ts): ajuda na variação vira evidência assistida e fechamento não encerra cedo', () => {
    const instCanonica = criarInstanciaCenaAula({ comTroco: true, minimoTurnos: 1 })
    const inst = normalizarInstanciaTarefa(instCanonica, { cidade: 'solaria', lang: 'it' })!
    expect(inst).not.toBeNull()
    expect(inst.variacao?.elemento).toBe('quantidade')
    expect(inst.conversaPosProblema?.assunto).toBe('horário do forno e preço do pão amanhã')
    expect(inst.aparte?.length).toBe(3)

    // Fluxo com ajuda na variação (mesmo após pedido completo sozinho!) -> evidência assistida em pedagogia.ts
    const estado: EstadoTarefaSalvo = {
      id: inst.id, cidade: 'solaria', lang: 'it', fase: 'fazer', etapaFazer: 'pedido', iniciadaEm: 1, atualizadaEm: 1,
    }
    const rPed = avaliarTurnoFazer(inst, estado, { entrada: instCanonica.rotas.completa.fala.orig, npcNome: 'Bruno' })
    expect(rPed.status).toBe('troco')
    const rTroco = avaliarTurnoFazer(inst, estado, { entrada: 'Non è giusto.', npcNome: 'Bruno' })
    expect(rTroco.status).toBe('variacao')
    expect(estado.etapaFazer).toBe('variacao')
    expect(rTroco.falaNpc?.orig).toBe(inst.variacao!.fala.orig)
    expect(rTroco.aparte?.length).toBeGreaterThanOrEqual(2)

    // Hesitação na variação oferece escolhas guiadas e nunca diz "errado"
    const rHes = avaliarTurnoFazer(inst, estado, { entrada: '?', npcNome: 'Bruno' })
    expect(rHes.status).toBe('variacao')
    expect(rHes.escolhas?.length).toBeGreaterThanOrEqual(2)
    expect(`${rHes.falaNpc?.orig ?? ''} ${rHes.falaNpc?.pt ?? ''}`.toLowerCase()).not.toMatch(/errado/)

    // Aceita variação com ajuda (escolha guiada) -> entra em 'conversa_pos_problema' (NÃO conclui cedo!)
    const rVar = avaliarTurnoFazer(inst, estado, { entrada: rHes.escolhas![0].orig, usouEscolha: true, npcNome: 'Bruno' })
    expect(rVar.status).toBe('conversa_pos_problema')
    expect(rVar.subetapa).toBe('conversa_pos_problema')
    expect(rVar.conclusao).toBeUndefined()
    expect(estado.fase).toBe('fechamento')
    expect(estado.fechamentoEtapa).toBe('conversa')
    expect(estado.subetapa).toBe('conversa_pos_problema')
    expect(estado.variacaoAssistida).toBe(true)
    expect(estado.variacaoAutonoma).toBe(false)

    // Save/reload retrocompatível em tarefa-estado.ts preserva etapaFazer, variacaoAssistida e fechamentoEtapa
    const progEstado = normalizarProgressoEstado({ v: 1, porId: { [inst.id]: estado }, reencontros: [], missoesConcluidas: 0 })
    expect(progEstado.porId[inst.id].variacaoAssistida).toBe(true)
    expect(progEstado.porId[inst.id].fechamentoEtapa).toBe('conversa')

    // Responde na conversa pós-problema -> conclui e aplica em pedagogia.ts como ASSISTIDA (demonstrado === 0)
    const rFim = avaliarTurnoFazer(inst, estado, { entrada: 'Quanto costa il pane?', npcNome: 'Bruno' })
    expect(rFim.status).toBe('concluida')
    expect(rFim.qualidade).toBe('comAjuda')
    expect(rFim.falaNpc?.orig).toBe(inst.conversaPosProblema!.respostaEncerramento.orig)
    expect(rFim.conclusao?.assistida).toBe(true)
    expect(rFim.conclusao?.fechamento.recapitulacaoNpc?.orig).toBe(inst.conversaPosProblema!.respostaEncerramento.orig)

    const game = newGame(CIDADE_NEUTRA, MAPA_NEUTRO, 'A1', undefined, RPG_NEUTRO)
    const resPonte = aplicarConclusaoTarefa(game, rFim.conclusao!, 5000)
    expect(resPonte.aplicada).toBe(true)
    expect(resPonte.autonoma).toBe(false)
    const evPed = game.state.evidence.find(e => e.challengeId === `tarefa:${inst.id}`)!
    expect(evPed).toBeDefined()
    expect(scoreEvidence(evPed).nivel).toBe('reconhecimento-assistido')
    expect(scoreEvidence(evPed).demonstrado).toBe(0)
    expect(evPed.producaoPropria).toBe(false)
    expect(game.state.tarefas?.reencontros.filter(r => r.tarefaId === inst.id)).toHaveLength(3)

    // Contraste: o mesmo percurso sem ajuda na variação gera recuperação plena (demonstrado === 1)
    const estadoAuto: EstadoTarefaSalvo = {
      id: inst.id, cidade: 'solaria', lang: 'it', fase: 'fazer', etapaFazer: 'pedido', iniciadaEm: 10, atualizadaEm: 10,
    }
    expect(avaliarTurnoFazer(inst, estadoAuto, { entrada: instCanonica.rotas.completa.fala.orig, npcNome: 'Bruno' }).status).toBe('troco')
    expect(avaliarTurnoFazer(inst, estadoAuto, { entrada: 'Non è giusto.', npcNome: 'Bruno' }).status).toBe('variacao')
    expect(avaliarTurnoFazer(inst, estadoAuto, { entrada: 'Vorrei tre pani, per favore.', npcNome: 'Bruno' }).status).toBe('conversa_pos_problema')
    expect(estadoAuto.variacaoAutonoma).toBe(true)
    const rFimAuto = avaliarTurnoFazer(inst, estadoAuto, { entrada: 'Quanto costa il pane?', npcNome: 'Bruno' })
    expect(rFimAuto.status).toBe('concluida')
    expect(rFimAuto.qualidade).toBe('sozinho')
    const gameAuto = newGame(CIDADE_NEUTRA, MAPA_NEUTRO, 'A1', undefined, RPG_NEUTRO)
    const resAuto = aplicarConclusaoTarefa(gameAuto, rFimAuto.conclusao!, 6000)
    expect(resAuto.autonoma).toBe(true)
    const evAuto = gameAuto.state.evidence.find(e => e.challengeId === `tarefa:${inst.id}`)!
    expect(scoreEvidence(evAuto).nivel).toBe('recuperacao-plena')
    expect(scoreEvidence(evAuto).demonstrado).toBe(1)
  })

  it('canal opcional de aparte (#819) funciona sem violar teto do Canal 1, orienta prompt em variacao/fechamento e impede despedida precoce', async () => {
    const inst = criarInstanciaCenaAula({ comTroco: true })
    const fichaProf: Ficha = {
      ...FICHAS_NEUTRAS.padeiro,
      jeitoDeEnsinar: 'usa comparações curtas do balcão e convida o visitante a repetir trocando o número',
    }
    expect(fichaDoMorador(fichaProf)).toContain('Jeito de ensinar: usa comparações curtas do balcão')

    // lerResposta aceita até 3 itens em ensino com nota longa (> 600 chars, compatível com #819)
    const notaLonga = 'Explicação didática completa do aparte do professor. '.repeat(18).trim()
    expect(notaLonga.length).toBeGreaterThan(600)
    const lida = lerResposta(JSON.stringify({
      fala: [fala('Tre pani, va bene?', 'Três pães, tudo bem?')],
      ensino: [
        { orig: 'Tre pani, per favore.', rom: '', pt: 'Três pães, por favor.', nota: notaLonga },
        { orig: 'Vorrei tre pani.', rom: '', pt: 'Eu gostaria de três pães.', nota: 'Variação mais polida.' },
        { orig: 'Tre, per favore.', rom: '', pt: 'Três, por favor.', nota: 'Forma mínima apontando.' },
        { orig: 'Quarto item cortado', rom: '', pt: 'Quarto', nota: 'Deve cortar no 3º.' },
      ],
    }))!
    expect(lida.ensino).toHaveLength(3)
    expect(lida.ensino[0].nota).toBe(notaLonga)

    // Canal 1 (fala) respeita o teto de palavras do nível A1 enquanto Canal 2 (ensino) não tem teto
    const prog0 = avancarParaExecucao(iniciarGancho(progressoTarefasVazio(), inst).progresso, inst).progresso
    const p = partidaVazia()
    const ctxBase = montarContexto(p, fichaProf, pedBase({ tarefa: { id: inst.id, modo: 'execucao', progresso: prog0 } }), {
      fichas: { ...FICHAS_NEUTRAS, padeiro: fichaProf }, percurso: PERCURSO_NEUTRO, itens: CURRICULO_NEUTRO, tarefas: [inst],
    })
    const tetoCanal1 = ctxBase.repertorio.palavrasPorFala
    const rVarLocal = respostaLocal({
      ficha: fichaProf, memoria: memoriaVazia(), entrada: 'Non è giusto.', turno: 2, sugestoes: [], itens: CURRICULO_NEUTRO,
      tarefa: {
        modo: 'execucao',
        instancia: inst,
        progresso: avaliarTurnoTarefa(prog0, inst, { entrada: inst.rotas.completa.fala.orig }).progresso,
      },
    })
    const palavrasCanal1 = rVarLocal.fala[0].orig.trim().split(/\s+/).length
    const palavrasCanal2 = rVarLocal.ensino[0].nota.trim().split(/\s+/).length
    expect(palavrasCanal1).toBeLessThanOrEqual(tetoCanal1)
    expect(palavrasCanal2).toBeGreaterThan(tetoCanal1 * 3)
    expect(selecionarAparteTarefa(inst, 'variacao')).toHaveLength(2)

    // contextoCurto orienta explicitamente etapa: 'variacao' e modo: 'fechamento' + hooks pauta/fase
    const progVar = avaliarTurnoTarefa(
      avaliarTurnoTarefa(prog0, inst, { entrada: inst.rotas.completa.fala.orig }).progresso,
      inst,
      { entrada: 'Non è giusto.' },
    ).progresso
    const ctxVar = montarContexto(p, fichaProf, pedBase({ tarefa: { id: inst.id, modo: 'execucao', progresso: progVar } }), {
      fichas: { ...FICHAS_NEUTRAS, padeiro: fichaProf }, percurso: PERCURSO_NEUTRO, itens: CURRICULO_NEUTRO, tarefas: [inst],
    })
    const txtVar = contextoCurto({ ...ctxVar, pauta: { funcao: 'trocar quantidade no pedido', variacoes: ['Tre pani, per favore.'] }, fase: 'variacao' })
    expect(txtVar).toContain('Etapa: variacao')
    expect(txtVar).toContain('elemento trocado: quantidade')
    expect(txtVar).toContain('Aparte do professor')
    expect(txtVar).toContain('Jeito de ensinar:')
    expect(txtVar).toContain('Pauta: trocar quantidade no pedido')
    expect(txtVar).toContain('Fase: variacao.')

    const progFech = avaliarTurnoTarefa(progVar, inst, { entrada: 'Vorrei tre pani, per favore.' }).progresso
    const ctxFech = montarContexto(p, fichaProf, pedBase({ tarefa: { id: inst.id, modo: 'fechamento', progresso: progFech } }), {
      fichas: { ...FICHAS_NEUTRAS, padeiro: fichaProf }, percurso: PERCURSO_NEUTRO, itens: CURRICULO_NEUTRO, tarefas: [inst],
    })
    const txtFech = contextoCurto(ctxFech)
    expect(txtFech).toContain('Fechamento da tarefa')
    expect(txtFech).toContain('NÃO encerre cedo')
    expect(txtFech).toContain('recapitulação natural no personagem')
    expect(txtFech).toContain('aparte do professor')

    // contextoCurto também entende o formato de subetapa enviado pela UI (`conversa-livre.ts` / `server/app.ts`)
    const txtUiVar = contextoCurto({
      ...ctxBase,
      tarefa: {
        id: inst.id,
        fase: 'fazer',
        subetapa: 'variacao',
        objetivo: inst.objetivoObservavel,
        variacao: { tipo: 'horario', descricaoPt: 'Mudar o horário para 15h.', fala: fala('Alle quindici?', 'Às quinze horas?') },
      },
    })
    expect(txtUiVar).toContain('Etapa: variacao')
    expect(txtUiVar).toContain('elemento trocado: horario')
    expect(txtUiVar).toContain('Mudar o horário para 15h.')

    const txtUiPos = contextoCurto({
      ...ctxBase,
      tarefa: {
        id: inst.id,
        fase: 'fechamento',
        subetapa: 'conversa_pos_problema',
        conversaPosProblema: {
          situacaoPt: 'Puxa conversa sobre o pão amanhã',
          abertura: fala('Torni domani?', 'Volta amanhã?'),
          expressoesAlvo: ['Quanto costa il pane?'],
        },
      },
    })
    expect(txtUiPos).toContain('Fechamento da tarefa')
    expect(txtUiPos).toContain('NÃO encerre cedo')
    expect(txtUiPos).toContain('Puxa conversa sobre o pão amanhã')
    expect(txtUiPos).toContain('Quanto costa il pane?')

    // Modo online: bloqueia despedida precoce do modelo enquanto ainda está na conversa pós-problema
    const modeloApressado = async () => ({
      r: {
        fala: [fala('Tutto risolto! Torna domani?', 'Tudo resolvido! Volta amanhã?')],
        sentido: 'variação aceita', entendeu: true, reformulacao: [], correcao: [],
        ensino: [{ orig: 'Vorrei tre pani, per favore.', rom: '', pt: 'Eu gostaria de três pães.', nota: notaLonga }],
        sugestoes: [fala('Quanto costa il pane?', 'Quanto custa o pão?')],
        lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: 'padaria', acao: 'despedir' as const, item: '', resolveu: [],
      },
      m: { modelo: 'mock', latenciaMs: 1, entrada: 10, saida: 10, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' as const },
    })
    // Uma resposta do modelo otimista não resolve a tarefa por conta própria.
    const mundoTarefa = { fichas: { ...FICHAS_NEUTRAS, padeiro: fichaProf }, percurso: PERCURSO_NEUTRO, itens: CURRICULO_NEUTRO, agora: 9000, tarefas: [inst], modelo: async () => null }
    const modeloFalsoAcerto = async () => {
      const resp = await modeloApressado()
      return { ...resp, r: { ...resp.r, fala: [fala('No!', 'Errado!')], resolveu: [...inst.can], acao: 'oferecer_item' as const } }
    }
    const aberturaOnline = await processarTurno(
      partidaVazia(),
      pedBase({ turno: 't-abertura-falsa', entrada: '', tarefa: { id: inst.id, modo: 'execucao', progresso: prog0 } }),
      { ...mundoTarefa, modelo: modeloFalsoAcerto },
    )
    expect(aberturaOnline.resposta.fala[0].orig).toBe(inst.falasObstaculo.abertura.orig)
    expect(aberturaOnline.resposta.acao).toBe('nenhuma')
    const falso = await processarTurno(
      partidaVazia(),
      pedBase({ turno: 't-falso-acerto', entrada: 'troco', tarefa: { id: inst.id, modo: 'execucao', progresso: prog0 } }),
      { ...mundoTarefa, modelo: modeloFalsoAcerto },
    )
    expect(falso.resposta.acao).toBe('nenhuma')
    expect(falso.resposta.resolveu).toEqual([])
    expect(falso.tarefa).toMatchObject({ etapa: 'pedido', concluiu: false })
    expect(falso.tarefa?.evento).toMatch(/^hesitacao/)
    expect(falso.tarefa?.premio).toBeUndefined()

    // Aceitar o troco só depois da compra também respeita a conversa pós-problema.
    const pedido = avaliarTurnoTarefa(prog0, inst, { entrada: inst.rotas.completa.fala.orig }).progresso
    const aceitou = await processarTurno(
      partidaVazia(),
      pedBase({ turno: 't-sem-notar-pos', entrada: '', tarefa: { id: inst.id, modo: 'execucao', progresso: pedido, semNotar: true } }),
      mundoTarefa,
    )
    expect(aceitou.tarefa).toMatchObject({ evento: 'sem_notar', concluiu: false, fechamentoEtapa: 'conversa', qualidade: 'semNotar' })
    const terminou = await processarTurno(
      partidaVazia(),
      pedBase({ turno: 't-encerrar-pos', entrada: '', tarefa: { id: inst.id, modo: 'fechamento', progresso: aceitou.tarefa!.progresso, encerrarFechamento: true } }),
      mundoTarefa,
    )
    expect(terminou.tarefa).toMatchObject({ evento: 'fechamento_concluido', concluiu: true, qualidade: 'semNotar' })

    const resOnline = await processarTurno(
      partidaVazia(),
      pedBase({ turno: 't-online-pos', entrada: 'Vorrei tre pani, per favore.', tarefa: { id: inst.id, modo: 'execucao', progresso: progVar } }),
      { fichas: { ...FICHAS_NEUTRAS, padeiro: fichaProf }, percurso: PERCURSO_NEUTRO, itens: CURRICULO_NEUTRO, agora: 9000, modelo: modeloApressado, tarefas: [inst] },
    )
    expect(resOnline.resposta.acao).toBe('nenhuma')
    expect(resOnline.tarefa?.fechamentoEtapa).toBe('conversa')
    expect(resOnline.tarefa?.aparte?.[0]?.nota).toBe(notaLonga)
  })

  it('validador unificado (tarefa.ts e tarefa-estado.ts) aprova extensões válidas e rejeita variação/pós-problema/aparte malformados', () => {
    const valida = criarInstanciaCenaAula({ comTroco: true })
    const ctxEstado = { city: CIDADE_NEUTRA, fichas: FICHAS_NEUTRAS, curriculo: { itens: CURRICULO_NEUTRO }, rpg: RPG_NEUTRO }

    expect(validarInstanciaTarefa(valida, CTX_VALIDACAO)).toEqual([])
    expect(validarInstanciaEstado(valida, ctxEstado)).toEqual([])

    const malformada: InstanciaTarefa = {
      ...valida,
      variacao: {
        elemento: '',
        situacao: '',
        fala: fala('', 'Errado! Tente outra coisa.'),
        reformula: fala('No.', 'Está errado.'),
        aceita: [],
        curriculo: ['it.can.inexistente'],
      },
      conversaPosProblema: {
        assunto: '',
        fala: fala('Sbagliato', 'Errado, acabou.'),
        expressoesEsperadas: ['it.can.fantasma'],
        respostaEncerramento: fala('', ''),
        minimoTurnos: 0,
        curriculo: ['it.lex.fantasma'],
      },
      aparte: [
        { orig: 'Due pani', rom: '', pt: 'Dois pães', nota: '', etapa: 'invalida' as never },
      ],
    }

    const errosMotor = validarInstanciaTarefa(malformada, CTX_VALIDACAO)
    const errosEstado = validarInstanciaEstado(malformada, ctxEstado)
    for (const lista of [errosMotor, errosEstado]) {
      expect(lista.some(e => e.includes('variacao.elemento ausente'))).toBe(true)
      expect(lista.some(e => e.includes('variacao.situacao ausente'))).toBe(true)
      expect(lista.some(e => e.includes('variacao.fala: orig/pt ausente'))).toBe(true)
      expect(lista.some(e => e.includes('variacao.reformula: morador nunca deve dizer "errado"'))).toBe(true)
      expect(lista.some(e => e.includes('variacao.aceita'))).toBe(true)
      expect(lista.some(e => e.includes('it.can.inexistente'))).toBe(true)
      expect(lista.some(e => e.includes('conversaPosProblema.assunto ausente'))).toBe(true)
      expect(lista.some(e => e.includes('conversaPosProblema.fala: morador nunca deve dizer "errado"'))).toBe(true)
      expect(lista.some(e => e.includes('conversaPosProblema.respostaEncerramento: orig/pt ausente'))).toBe(true)
      expect(lista.some(e => e.includes('it.can.fantasma'))).toBe(true)
      expect(lista.some(e => e.includes('conversaPosProblema.minimoTurnos'))).toBe(true)
      expect(lista.some(e => e.includes('it.lex.fantasma'))).toBe(true)
      expect(lista.some(e => e.includes('aparte[0]: nota didática ausente'))).toBe(true)
      expect(lista.some(e => e.includes('aparte[0]: etapa inválida'))).toBe(true)
    }

    // Sanitizador de payload HTTP aceita variação/fechamento sem perder campos nem aceitar lixo
    const san = sanitizarTarefaTurno({
      id: valida.id,
      fase: 'fechamento',
      etapaFazer: 'variacao',
      fechamentoEtapa: 'conversa',
      encerrarFechamento: true,
      variacao: { elemento: 'quantidade', situacao: 'Troca de 2 para 3', fala: valida.variacao!.fala, aceita: ['Tre pani, per favore.'] },
      conversaPosProblema: { assunto: 'horário', fala: valida.conversaPosProblema!.fala, expressoesEsperadas: ['Quanto costa?'], minimoTurnos: 2 },
    })
    expect(san?.etapaFazer).toBe('variacao')
    expect(san?.fechamentoEtapa).toBe('conversa')
    expect(san?.encerrarFechamento).toBe(true)
    expect(san?.variacao?.elemento).toBe('quantidade')
    expect(san?.conversaPosProblema?.minimoTurnos).toBe(2)
  })
})
