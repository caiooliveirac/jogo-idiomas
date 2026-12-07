// Freiburg como primeiro pacote modular (#619): a atividade `correnteza` do Bächle (barquinho da Lena,
// devolução, reencontro e corrida), o balcão da Bäckerei Hug e a lenda do Bächle. Só dados.
import type { CorrentezaDef } from '../core/atividades/index.ts'
import type { ComercioDef } from '../core/comercio.ts'
import type { GatilhoTrilha } from '../core/pacote-cidade.ts'
import type { Level } from '../core/types.ts'

export const TUNING_BAECHLE: CorrentezaDef['tuningPorNivel'] = {
  A1: { velocidade: 1.3, vantagem: 3, visivel: Infinity, esperaRival: 3.2 },
  A2: { velocidade: 1.7, vantagem: 6, visivel: Infinity, esperaRival: 2.6 },
  B1: { velocidade: 2.3, vantagem: 16, visivel: 7, esperaRival: 2.0 },
}

/** Espelho @deprecated (t5 remove) dos campos antigos de `LevelTuning` lidos por render/ até t3. */
export const espelhoTuningBaechle = (lv: Level) => {
  const t = TUNING_BAECHLE[lv]
  return { boatSpeed: t.velocidade, headStart: t.vantagem, boatVisible: t.visivel, lenaWait: t.esperaRival }
}

export const atividadeBaechle: CorrentezaDef = {
  id: 'lena-barco',
  tipo: 'correnteza',
  titulo: 'Lena',
  npcId: 'lena',
  anchorInicio: 'lena',
  anchorEspera: 'lenaWait',
  ancoraParceira: 'hug',
  trilhaPrincipal: 'water',
  ramoCerto: 'branchOk',
  ramoErrado: 'branchWrong',
  obstaculos: [10, 22],
  iscas: [{ s: 13.5, papel: 'jonas' }, { s: 25.5, papel: 'mia' }],
  papeis: { principal: 'lena', jogador: 'eu' },
  cores: { principal: '#c8322a', jogador: '#3f8a3a', isca: '#3a62b0' },
  nos: { pedido: 'lena_oi', devolucao: 'lena_volta', convite: 'lena_rennen', fim: 'lena_ende' },
  barks: { grito: 'grito', voltou: 'voltou', pecaErrada: 'barco_errado', presa: 'barco_preso', ramoErrado: 'braco_errado', reencontro: 'reencontro', obstaculo: 'folhas' },
  acoes: { ajudar: 'ajudar', ignorar: 'ignorar', devolver: 'devolvido', corrida: 'regata' },
  flags: {
    iniciado: 'barco_iniciado', falou: 'falou_lena', ajudando: 'ajudando', ignorou: 'ignorou', reabriu: 'reabriu', saudou: 'saudou',
    pego: 'pego', preso: 'preso', devolvido: 'devolvido', amiga: 'amiga', amigaNova: 'amiga_nova', recompensado: 'resgate_recompensado',
    reencontro: 'reencontro', conviteAberto: 'rennen_aberto', venceu: 'venceu', perdeu: 'perdeu', recusou: 'rennen:nein',
    corridaFeita: ['venceu', 'perdeu', 'rennen:nein', 'rennen:concluido'],
  },
  reencontroRequerFlag: 'padaria',
  reencontroDistancia: 14,
  raioFuga: 13,
  desafioResgateId: 'freiburg-barco-escuta',
  desafioCorridaId: 'corrida-baechle',
  tuningPorNivel: TUNING_BAECHLE,
  recompensas: {
    devolver: { xp: 40, friend: 'Lena' },
    pegar: 'barco_pego',
    venceu: 'regata_venceu',
    perdeu: 'regata_perdeu',
    lembranca: {
      item: 'schiffle',
      historiaVenceu: 'Prêmio da corrida no Bächle com a Lena',
      historiaPerdeu: 'Lembrança da corrida no Bächle com a Lena',
      nota: 'Barquinho artesanal feito pelo Opa Schreiner.',
    },
  },
  textos: {
    corrida: 'Corrida de barquinhos até o Kaufhaus!',
    corridaPresa: 'Seu barco (verde) prendeu nas folhas: corra e empurre!',
    fim: 'Fim da aventura de hoje',
    pegarA1: 'Pegue o barquinho vermelho da Lena',
    pegar: 'Pegue o barquinho da Lena',
    livreCarregando: 'Você está com o barco da Lena. Devolva quando quiser, ou escolha outro morador.',
    livreEsperando: 'O barco da Lena espera por você; retome pelo quadro quando quiser.',
    antes: 'Explore a Münsterplatz: converse com moradores ou abra Missões.',
    antesFeitoParceiro: 'Passeie pelo Bächle',
    presa: 'O barquinho parou na grade. Ainda dá para buscar.',
    ignorou: 'Continue o passeio, ou volte e ajude a Lena',
    grito: 'Uma criança grita perto do Bächle',
    devolver: 'Leve o barquinho de volta para a Lena',
    parceiro: 'A padaria da Frau Hug fica no lado sul da praça — ou escolha outro morador em Missões.',
    reencontro: 'A Lena voltou para a Fischbrunnen',
    concluidaComEstacao: 'Missões desta cidade concluídas! Passeie, escolha outro morador ou vá à estação de trem.',
    concluida: 'Passeie pela praça',
    padrao: 'Explore a praça livremente ou escolha outro morador em Missões',
    logMarcador: 'A Lena apontou o barco: gesto, movimento e duas palavras bastaram.',
    logSumiu: 'O barco sumiu de vista: só a direção dita pela Lena levava até ele.',
    logSemSeta: 'Sem seta: o barco certo só se reconhecia pela descrição (vermelho, vela branca).',
    logIscaErrada: 'Pegou o barco errado; a reação da Lena ajudou a entender qual era.',
    logIgnorou: 'Escolheu seguir o passeio em vez de ajudar a Lena.',
    logCorridaB1: 'Na corrida, só a fala da Lena explicava que era preciso empurrar o barco preso nas folhas.',
    rotuloPegar: 'Pegar o barquinho',
    rotuloEmpurrar: 'Empurrar o barquinho',
  },
}

/** Preços da Bäckerei Hug por nível, em centavos (o item vem de `item:<Nome>`). */
export const PRECOS_HUG: ComercioDef['precosPorNivel'] = { A1: { Brezel: 100 }, A2: { Brezel: 120 }, B1: { Laugenstange: 140, Nusszopf: 230 } }

export const comercioHug: Record<string, ComercioDef> = {
  'hug-padaria': {
    npcId: 'hug',
    efeito: 'padaria',
    doneFlag: 'padaria',
    storyletId: 'hug-padaria',
    precosPorNivel: PRECOS_HUG,
    itemFlagPrefix: 'item:',
    gratisSeFlag: 'devolvido',
    bonusSeFlag: { flag: 'tuete:ja', item: 'tuete', historia: 'Pedido de saquinho na Bäckerei Hug', nota: 'Embalagem prática para pães frescos.' },
    jobXp: 5,
    proveniencia: { paga: 'Compra na Bäckerei Hug', cortesia: 'Cortesia da Frau Hug por ajudar a Lena', nota: 'Pão fresco da Bäckerei Hug.' },
    logsPorItem: {
      Nusszopf: 'Entendeu que a Brezel tinha acabado e pediu algo doce: levou Nusszopf.',
      Laugenstange: 'Entendeu que a Brezel tinha acabado e levou Laugenstange.',
    },
    pedidoParcial: ['item:', 'tuete:'],
  },
}

/** A lenda do Bächle: quem pisa na água "casa em Freiburg". */
export const gatilhosFreiburg: GatilhoTrilha[] = [
  { flag: 'lenda', trilhas: ['water', 'branchOk', 'branchWrong'], raio: 0.45, bark: 'lenda', recompensa: 'lenda', historia: 'Descoberta cultural ao explorar a cidade' },
]
