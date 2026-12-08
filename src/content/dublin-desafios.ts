// Desafios pedagógicos versionados de Dublin (missão #674/t3). Nenhum bloqueia por nível; cada um prevê oportunidades
// por habilidade e separa produção demonstrada de exposição/ajuda. Honestidade de modalidade: sem `escuta-identificar`
// enquanto não houver .mp3 real das falas de Dublin (o texto lido não é escuta).
import { CHALLENGE_SCHEMA, type ChallengeDef, type QuestDef } from '../core/pedagogia.ts'

const ASSIST: ChallengeDef['assistPermitida'] = ['nenhuma', 'glosa', 'repetir', 'devagar', 'escolha-guiada', 'painel']
const EVID_FALA: ChallengeDef['evidencia'] = {
  demonstrado: 'Produção própria em inglês (texto ou voz) aceita pelas variantes da cena, sem escolha guiada.',
  exposicao: 'Clique na opção pronta, glosa aberta ou resposta depois da reformulação do morador.',
  exigeProducao: true,
}
const EVID_LEITURA: ChallengeDef['evidencia'] = {
  demonstrado: 'Escolhe a informação certa (cor, número, horário, fato) lendo o inglês sem abrir a glosa.',
  exposicao: 'Leitura com glosa aberta, ou acerto depois da reformulação do morador.',
}

export const DESAFIOS_DUBLIN: ChallengeDef[] = [
  {
    id: 'dublin-mala-etiqueta', v: CHALLENGE_SCHEMA, lang: 'en', titulo: 'A etiqueta da mala', modalidade: 'leitura-identificar', skill: 'leitura',
    skillsSecundarias: ['fala', 'vocabulario'],
    mecanismo: 'Ler a etiqueta (cor, iniciais, trem das 10:15) com o Ciarán e decidir a rota: procurar o dono ou registrar no Lost & Found.',
    contexto: { quest: 'dublin-mala', no: 'ciaran_etiqueta', nos: ['ciaran_mala', 'ciaran_achados'], npc: 'ciaran', fimFlags: ['mala:decidiu'], cena: 'Plataforma 2 de Connolly Station.' },
    porNivel: {
      A1: { suporte: 'Tradução sempre visível e seta para o Ciarán.', complexidade: 'Cor, iniciais e hora em frases de até 9 palavras.', assistPadrao: ['glosa', 'seta'] },
      A2: { suporte: 'Tradução ao tocar.', complexidade: 'Etiqueta e recibo numa fala; escolher a rota com uma frase própria.' },
      B1: { suporte: 'Tradução só sob ajuda.', complexidade: 'Detalhes encaixados (iniciais, trem, banca) e justificar a escolha da rota.' },
    },
    evidencia: EVID_LEITURA, assistPermitida: ASSIST, oportunidades: { leitura: 3, fala: 2, vocabulario: 2 },
    vocabAlvo: ['the bag', 'the platform', 'the train', 'the owner', 'the receipt'],
    interesse: { id: 'interesse:dublin-mala', titulo: 'Mistério da mala', detalhe: 'Cruzar pistas em inglês para achar o dono.' },
  },
  {
    id: 'dublin-mala-devolver', v: CHALLENGE_SCHEMA, lang: 'en', titulo: 'Devolver a mala ao Eoin', modalidade: 'fala-livre', skill: 'fala',
    skillsSecundarias: ['vocabulario', 'gramatica'],
    mecanismo: 'Descrever a mala (green bag, Belfast, 10:15) para o Eoin confirmar que é dele; descrição errada ele recusa com gentileza.',
    contexto: { quest: 'dublin-mala', no: 'eoin_devolver', nos: ['siobhan_mala', 'aoife_mala', 'maeve_mala'], npc: 'eoin', fimFlags: ['mala:devolvida'], cena: 'Merrion Square, porta do escritório do Eoin.' },
    porNivel: {
      A1: { suporte: 'Tradução visível; a etiqueta fica no Diário.', complexidade: 'Cor, cidade e hora em sequência curta.', assistPadrao: ['glosa'] },
      A2: { suporte: 'Tradução ao tocar.', complexidade: 'Frase com descrição e horário.' },
      B1: { suporte: 'Tradução sob ajuda.', complexidade: 'Descrição completa (iniciais, trem, origem) numa frase.' },
    },
    evidencia: EVID_FALA, assistPermitida: ASSIST, oportunidades: { fala: 3, vocabulario: 2, gramatica: 1 },
    vocabAlvo: ['the bag', 'the train', 'thanks a million'],
  },
  {
    id: 'dublin-mercado', v: CHALLENGE_SCHEMA, lang: 'en', titulo: 'Moore Street com dez euros', modalidade: 'fala-livre', skill: 'fala',
    skillsSecundarias: ['vocabulario', 'escuta'],
    mecanismo: 'Comprar soda bread e legumes dentro do orçamento, recusar o exagero e negociar com educação o preço de freguês (desconto lembrado).',
    contexto: { quest: 'dublin-jantar', no: 'padraig_moore', nos: ['niamh_moore', 'niamh_fregues', 'aoife_lantern'], npc: 'padraig', fimFlags: ['moore:legumes'], cena: 'Bancas da Moore Street.' },
    porNivel: {
      A1: { suporte: 'Tradução visível; preço dito em números.', complexidade: 'One bag, please. How much?', assistPadrao: ['glosa'] },
      A2: { suporte: 'Tradução ao tocar.', complexidade: 'Pedir, perguntar o melhor preço e ficar no orçamento.' },
      B1: { suporte: 'Tradução sob ajuda.', complexidade: 'Comparar bancas e negociar o desconto da próxima compra.' },
    },
    evidencia: EVID_FALA, assistPermitida: ASSIST, oportunidades: { fala: 3, vocabulario: 2, escuta: 1 },
    vocabAlvo: ['the market', 'euro', 'the dinner'],
  },
  {
    id: 'dublin-sessao', v: CHALLENGE_SCHEMA, lang: 'en', titulo: 'A sessão do Declan', modalidade: 'escolha-dialogo', skill: 'fala',
    skillsSecundarias: ['vocabulario'],
    mecanismo: 'Escolher slow air ou jig, combinar a hora (tonight, at eight) e voltar; o Declan toca o que foi escolhido. Música é experiência cultural; não conta como escuta de inglês.',
    contexto: { quest: 'dublin-sessao', no: 'declan_sessao', nos: ['declan_apresentacao', 'aisling_grafton'], npc: 'declan', fimFlags: ['sessao:tocou'], cena: 'Temple Bar e o The Liffey Lantern.' },
    porNivel: {
      A1: { suporte: 'Tradução visível.', complexidade: 'I like a jig. See you at eight!', assistPadrao: ['glosa', 'escolha-guiada'] },
      A2: { suporte: 'Tradução ao tocar.', complexidade: 'Preferência com prefer e horário combinado.' },
      B1: { suporte: 'Tradução sob ajuda.', complexidade: 'Preferência justificada e convite à Aisling.' },
    },
    evidencia: EVID_FALA, assistPermitida: ASSIST, oportunidades: { fala: 2, vocabulario: 2 },
    vocabAlvo: ['the tune', 'tonight'],
  },
  {
    id: 'dublin-medalhao', v: CHALLENGE_SCHEMA, lang: 'en', titulo: 'Medalhão: fato ou boato', modalidade: 'leitura-identificar', skill: 'leitura',
    skillsSecundarias: ['fala', 'gramatica'],
    mecanismo: 'Cruzar o arquivo da Maeve ou a memória do Séamus e dizer à Orla o fato (Dublin, 1894) sem repetir o boato do turista.',
    contexto: { quest: 'dublin-medalhao', no: 'orla_procedencia', nos: ['orla_arcade', 'maeve_medalhao', 'seamus_medalhao'], npc: 'orla', fimFlags: ['orla:procedencia'], cena: 'George’s Street Arcade.' },
    porNivel: {
      A1: { suporte: 'Tradução visível.', complexidade: 'It’s from 1894. Collins is a rumour.', assistPadrao: ['glosa'] },
      A2: { suporte: 'Tradução ao tocar.', complexidade: 'Fato e boato numa frase com comparativo (older).' },
      B1: { suporte: 'Tradução sob ajuda.', complexidade: 'Conclusão com so: fato, data e por que o boato não cabe.' },
    },
    evidencia: EVID_LEITURA, assistPermitida: ASSIST, oportunidades: { leitura: 2, fala: 2, gramatica: 1 },
    vocabAlvo: ['true', 'a fact', 'a rumour'],
  },
  {
    id: 'dublin-green', v: CHALLENGE_SCHEMA, lang: 'en', titulo: 'A coleira no St Stephen’s Green', modalidade: 'fala-livre', skill: 'fala',
    skillsSecundarias: ['gramatica', 'vocabulario'],
    mecanismo: 'Ouvir/ler do Rónán onde está a coleira e dizer à Fiona com preposições de lugar (behind, next to, under).',
    contexto: { quest: 'dublin-green', no: 'fiona_coleira', nos: ['fiona_green', 'ronan_green'], npc: 'fiona', fimFlags: ['green:coleira-achada'], cena: 'Lago do St Stephen’s Green.' },
    porNivel: {
      A1: { suporte: 'Tradução visível.', complexidade: 'Behind the bench, next to the lake.', assistPadrao: ['glosa'] },
      A2: { suporte: 'Tradução ao tocar.', complexidade: 'Frase completa com duas preposições.' },
      B1: { suporte: 'Tradução sob ajuda.', complexidade: 'Três referências de lugar encadeadas.' },
    },
    evidencia: EVID_FALA, assistPermitida: ASSIST, oportunidades: { fala: 2, gramatica: 2, vocabulario: 1 },
    vocabAlvo: ['behind', 'next to', 'the lake'],
  },
  {
    id: 'dublin-trinity', v: CHALLENGE_SCHEMA, lang: 'en', titulo: 'O aviso do Trinity', modalidade: 'leitura-identificar', skill: 'leitura',
    skillsSecundarias: ['fala'],
    mecanismo: 'Ler o aviso (Thursday, 4 pm, Old Library) e separar fato de ficção sobre o Book of Kells.',
    contexto: { quest: 'dublin-trinity', no: 'maeve_trinity', nos: ['maeve_kells'], npc: 'maeve', fimFlags: ['trinity:passe'], cena: 'Front Square, Trinity College.' },
    porNivel: {
      A1: { suporte: 'Tradução visível.', complexidade: 'Dia e hora do aviso.', assistPadrao: ['glosa'] },
      A2: { suporte: 'Tradução ao tocar.', complexidade: 'Dia, hora e lugar; fato × história.' },
      B1: { suporte: 'Tradução sob ajuda.', complexidade: 'Aviso completo e argumento contra a ficção.' },
    },
    evidencia: EVID_LEITURA, assistPermitida: ASSIST, oportunidades: { leitura: 3, fala: 1 },
    vocabAlvo: ['true', 'a fact'],
  },
  {
    id: 'dublin-portas', v: CHALLENGE_SCHEMA, lang: 'en', titulo: 'A porta azul de Merrion Square', modalidade: 'leitura-identificar', skill: 'leitura',
    skillsSecundarias: ['vocabulario', 'fala'],
    mecanismo: 'Com a pista do Séamus (nº 18, porta azul, entre a vermelha e a amarela), achar a casa georgiana certa e entregar o recado.',
    contexto: { quest: 'dublin-merrion', no: 'portas_merrion', nos: ['seamus_livraria', 'colin_recado'], npc: 'seamus', fimFlags: ['merrion:entregue'], cena: 'Casas georgianas de Merrion Square.' },
    porNivel: {
      A1: { suporte: 'Tradução visível.', complexidade: 'Número e cor.', assistPadrao: ['glosa'] },
      A2: { suporte: 'Tradução ao tocar.', complexidade: 'Número, cor e between.' },
      B1: { suporte: 'Tradução sob ajuda.', complexidade: 'Três casas descritas numa frase.' },
    },
    evidencia: EVID_LEITURA, assistPermitida: ASSIST, oportunidades: { leitura: 2, vocabulario: 2, fala: 1 },
    vocabAlvo: ['the door', 'the note'],
  },
]

const QUEST_INFO: Record<string, { titulo: string; resumo: string; interesses: string[] }> = {
  'dublin-mala': { titulo: 'A mala esquecida', resumo: 'Cruzar etiqueta, horário e recibo; devolver ao Eoin ou registrar com o Ciarán.', interesses: ['interesse:dublin-mala', 'viagem'] },
  'dublin-jantar': { titulo: 'Jantar com dez euros', resumo: 'Moore Street, orçamento e jantar com a Aoife ou o Séamus.', interesses: ['comida', 'negociar'] },
  'dublin-sessao': { titulo: 'Sessão de folk', resumo: 'Slow air ou jig, horário e volta ao pub.', interesses: ['musica'] },
  'dublin-medalhao': { titulo: 'Medalhão da Arcade', resumo: 'Fato ou boato, com a Maeve ou o Séamus.', interesses: ['historia'] },
  'dublin-green': { titulo: 'Coleira no parque', resumo: 'Preposições de lugar no St Stephen’s Green.', interesses: ['animais'] },
  'dublin-trinity': { titulo: 'Convite do Trinity', resumo: 'Aviso da palestra e Book of Kells.', interesses: ['historia', 'estudo'] },
  'dublin-merrion': { titulo: 'Porta azul', resumo: 'Recado em Merrion Square e trem grátis por Connolly.', interesses: ['viagem'] },
}

export const QUESTS_DUBLIN: QuestDef[] = Object.entries(QUEST_INFO).map(([id, q]) => {
  const desafios = DESAFIOS_DUBLIN.filter(d => d.contexto.quest === id)
  const oportunidades: QuestDef['oportunidades'] = {}
  for (const d of desafios) for (const [k, v] of Object.entries(d.oportunidades ?? {})) oportunidades[k as keyof typeof oportunidades] = (oportunidades[k as keyof typeof oportunidades] ?? 0) + (v ?? 0)
  return { id, v: CHALLENGE_SCHEMA, city: 'dublin', lang: 'en', ...q, desafios, oportunidades, nivelSugerido: 'A1', bloqueadaPorNivel: false }
})
