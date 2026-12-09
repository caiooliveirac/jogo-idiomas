// Dublin (missão #674/t3): cidade do curso de inglês (en), A1–B1, sobre o motor portável de cidades (#613/#656).
// 14 moradores úteis em 8 lugares com função (Connolly, Ha'penny Bridge, Temple Bar, Grafton Street, Moore Street,
// George's Street Arcade, Trinity, St Stephen's Green, Merrion Square) e 7 atividades simultâneas:
//   1 mala esquecida (dublin-arco-mala.ts) · 2 mercado e jantar · 3 sessão de folk (dublin-mercado-pub.ts) ·
//   4 medalhão · 5 parque · 6 Trinity · 7 portas de Merrion e trem grátis (dublin-cultura-parque.ts).
// Posições: coordenadas provisórias deste pacote (ver `POSICOES_DUBLIN`); a integração (t5) troca pelas âncoras
// caminháveis de `dublinMapa.anchors` quando o mapa (t2) entrar. Aoife, Orla e Séamus ficam na porta do interior
// (o mesmo morador atende lá dentro: dublin-interiores.ts, t2).
// Currículo: enquanto o currículo `en` (t1) não está na base, `curriculoEnDublin` declara SÓ os itens que estas
// cenas usam (cidade `dublin`), no formato `en.can.*` / `en.gram.*`; `conferirNorte` aceita esta ponte como extra.
import type { CityContent, Dialog, Level, NpcDef, Vec } from '../core/types.ts'
import type { CurriculoIdioma, ItemCurriculo } from '../core/curriculo.ts'
import { loadStoryletPack, type StoryletPackJson } from '../core/storylets.ts'
import { ARCO_MALA, CAPS_MALA, FIO_MALA } from './dublin-arco-mala.ts'
import { CAPS_MERCADO_PUB, COMERCIO_MOORE, FIO_JANTAR, FIO_SESSAO, MERCADO_PUB } from './dublin-mercado-pub.ts'
import { CAPS_CULTURA_PARQUE, CULTURA_PARQUE, FIOS_CULTURA_PARQUE, SPOT_PORTAS } from './dublin-cultura-parque.ts'
import { CAPS_ROTEIRO, FIO_ROTEIRO, ROTEIRO_DUBLIN } from './dublin-roteiro.ts'
import { DESAFIOS_DUBLIN } from './dublin-desafios.ts'
// Fora de src/content/data/ até a t5 registrar Dublin no `world` (mundo-integridade exige cidade registrada para todo JSON de lá).
import dublinPack from './dublin-storylets.json' with { type: 'json' }

/** Posições caminháveis (m) dos 14 moradores alinhadas às âncoras e ruas livres de `dublinMapa`. */
export const POSICOES_DUBLIN: Record<string, Vec> = {
  ciaran: { x: 28, z: -41.5 }, siobhan: { x: 2, z: -8.5 }, aoife: { x: -14.5, z: 14.8 }, declan: { x: -6, z: 11.5 },
  niamh: { x: -18, z: -34 }, padraig: { x: -21, z: -34 }, orla: { x: -2.5, z: 34 }, aisling: { x: 6, z: 26 },
  maeve: { x: 27, z: 21.5 }, eoin: { x: 25, z: 27.5 }, seamus: { x: 29, z: 48.2 }, ronan: { x: 2.5, z: 51.5 },
  fiona: { x: -4.5, z: 51.5 }, colin: { x: 18, z: -10.5 },
}

const P = POSICOES_DUBLIN

// ── ponte de currículo (en) ──
const can = (slug: string, titulo: string, hab: ItemCurriculo['habilidades'], formas: string[], ordem: number, viagem = false): ItemCurriculo => ({
  id: `en.can.${slug}`, tipo: 'can', titulo, nivel: ordem < 200 ? 'A1' : 'A2', ordem, habilidades: hab,
  fontes: [{ fonte: 'jogo-dublin', secao: 'Dublin · cenas do pacote' }], formas, ...(viagem ? { viagem } : {}),
})
const gram = (slug: string, titulo: string, formas: string[], ordem: number): ItemCurriculo => ({
  id: `en.gram.${slug}`, tipo: 'gram', titulo, nivel: ordem < 200 ? 'A1' : 'A2', ordem, habilidades: ['gramatica'],
  fontes: [{ fonte: 'jogo-dublin', secao: 'Dublin · gramática das cenas' }], formas,
})

export const curriculoEnDublin: CurriculoIdioma = {
  lang: 'en' as CurriculoIdioma['lang'],
  versao: 'en-2026.12.dublin-1',
  cidade: 'dublin',
  fontes: [{ id: 'jogo-dublin', obra: 'Cenas de Dublin (jogo-idiomas)', edicao: '2026', editora: 'jogo-idiomas', ano: 2026, papel: 'ponte até o currículo en (t1): só os itens que as cenas de Dublin usam' }],
  itens: [
    can('cumprimentar', 'Cumprimentar e dar boas-vindas', ['fala', 'escuta'], ['hello', 'hi', 'welcome'], 101, true),
    can('apresentar-se', 'Dizer o nome e onde está hospedado', ['fala'], ['my name is', 'name'], 102, true),
    can('agradecer', 'Agradecer (thanks a million)', ['fala', 'escuta'], ['thanks', 'thank you'], 103, true),
    can('pedir-ajuda', 'Oferecer e pedir ajuda', ['fala'], ['can i help', 'could i help', 'can you help', 'could you help', 'help'], 104, true),
    can('viajar-trem', 'Falar de trem, plataforma e estação', ['fala', 'leitura'], ['train', 'platform', 'station'], 105, true),
    can('perguntar-caminho', 'Perguntar e entender o caminho', ['fala', 'escuta'], ['where is', 'how do i get', 'cross the bridge', 'turn left', 'go straight'], 106, true),
    can('horarios', 'Dizer e entender horários', ['fala', 'leitura'], ['10:15', 'at eight', '4 pm', 'thursday', 'tonight'], 107, true),
    can('descrever-objetos', 'Descrever objetos (cor, tamanho, idade)', ['fala', 'escuta'], ['green', 'red', 'blue', 'small', 'old', 'silver'], 108),
    can('pedir-comida', 'Pedir comida e bebida', ['fala'], ['a cup of tea', 'irish stew', 'tea'], 109, true),
    can('precos', 'Perguntar e entender preços', ['fala', 'escuta'], ['euro', 'how much', 'fifty'], 110, true),
    can('comprar', 'Comprar na feira', ['fala'], ['how much', 'buy', 'buys', 'one bag', 'one loaf'], 111, true),
    can('localizar', 'Localizar coisas e pessoas', ['fala', 'escuta'], ['behind', 'next to', 'under', 'where is'], 112, true),
    can('gostos', 'Dizer do que gosta e o que prefere', ['fala'], ['do you like', 'i like', 'i prefer', 'i love', 'lovely'], 113),
    can('combinar-encontro', 'Combinar dia e hora', ['fala', 'escuta'], ['on friday', 'tonight', 'see you', 'at eight'], 114, true),
    can('recado', 'Levar e dar um recado', ['fala', 'leitura'], ['a note', 'the note', 'tell him', 'message'], 201),
    can('contar-passado', 'Contar o que aconteceu', ['fala', 'escuta'], ['told', 'you found', 'i got', 'came'], 202),
    can('negociar', 'Negociar com educação', ['fala'], ['best price', 'discount', 'cheaper', 'off', 'price'], 203, true),
    can('fato-boato', 'Separar fato de boato', ['fala', 'leitura'], ['is it true', 'true', 'rumour', 'a story', 'fact'], 204),
    can('ler-avisos', 'Ler etiquetas, avisos e placas', ['leitura'], ['tag', 'notice', 'talk', 'door'], 205, true),
    gram('can-could', 'Pedidos com can / could', ['can i', 'could i', 'can you', 'could you'], 151),
    gram('preposicoes-lugar', 'Preposições de lugar', ['behind', 'next to', 'under', 'between', 'in front of'], 152),
    gram('possessivo', 'Possessivos (my, his, your)', ['my', 'his', 'her', 'your', 'whose'], 153),
    gram('passado-simples', 'Passado simples (lost, saw, made, was)', ['lost', 'saw', 'made', 'was', 'told'], 251),
    gram('going-to', 'Futuro com going to', ['going to'], 252),
    gram('comparativo', 'Comparativo (cheaper, older, than)', ['cheaper', 'older', 'than'], 253),
  ],
}

// ── moradores ──
const caps = <K extends string>(id: K) => [
  ...((CAPS_MALA as Record<string, NpcDef['capitulos']>)[id] ?? []),
  ...((CAPS_MERCADO_PUB as Record<string, NpcDef['capitulos']>)[id] ?? []),
  ...((CAPS_CULTURA_PARQUE as Record<string, NpcDef['capitulos']>)[id] ?? []),
  ...((CAPS_ROTEIRO as Record<string, NpcDef['capitulos']>)[id] ?? []),
]

const npcs: NpcDef[] = [
  { id: 'ciaran', who: 'ciaran', at: P.ciaran, node: 'ciaran_mala', done: 'ciaran:mala', capitulos: caps('ciaran'), color: '#1f4e3d', modelo: 'base_m',
    role: 'Irish Rail · Connolly Station', summary: 'Mala esquecida na plataforma 2; Lost & Found.', curriculo: ['en.can.cumprimentar', 'en.can.viajar-trem', 'en.can.pedir-ajuda', 'en.can.horarios'] },
  { id: 'siobhan', who: 'siobhan', at: P.siobhan, node: 'siobhan_ponte', done: 'siobhan:ponte', capitulos: caps('siobhan'), color: '#6b3f6e', modelo: 'sommer',
    role: 'Guia a pé · Ha’penny Bridge', summary: 'Caminhos, fatos da ponte e a pista do dono da mala.', curriculo: ['en.can.perguntar-caminho', 'en.can.fato-boato', 'en.can.pedir-recomendacao', 'en.gram.relative-clauses', 'en.can.rotina'] },
  { id: 'aoife', who: 'aoife', at: P.aoife, node: 'aoife_lantern', done: 'aoife:lantern', capitulos: caps('aoife'), color: '#8a3324', apron: '#efe6d2', modelo: 'keller',
    role: 'The Liffey Lantern · Temple Bar', summary: 'Chá, Irish stew e o jantar comunitário com dez euros.', curriculo: ['en.can.pedir-comida', 'en.can.precos', 'en.can.combinar-encontro'] },
  { id: 'declan', who: 'declan', at: P.declan, node: 'declan_sessao', done: 'declan:sessao', capitulos: caps('declan'), color: '#2e4a7a', modelo: 'fig_estudante',
    role: 'Músico · Temple Bar', summary: 'Escolha o estilo da sessão (slow air ou jig) e volte no horário.', curriculo: ['en.can.gostos', 'en.can.combinar-encontro', 'en.gram.going-to'] },
  { id: 'niamh', who: 'niamh', at: P.niamh, node: 'niamh_moore', done: 'moore:pao', capitulos: caps('niamh'), color: '#7a5a2e', apron: '#e9e2cf', work: true, modelo: 'fig_senhora',
    role: 'Banca de pão · Moore Street', summary: 'Soda bread a €3,00; freguês que volta paga menos.', curriculo: ['en.can.comprar', 'en.can.precos', 'en.can.negociar'] },
  { id: 'padraig', who: 'padraig', at: P.padraig, node: 'padraig_moore', done: 'padraig:moore', capitulos: caps('padraig'), color: '#3d5a2a', apron: '#e2dccb', work: true, modelo: 'fig_trabalhador',
    role: 'Banca de legumes · Moore Street', summary: 'Legumes para ensopado a €4,50; negocia para a próxima.', curriculo: ['en.can.comprar', 'en.can.negociar', 'en.gram.comparativo'] },
  { id: 'orla', who: 'orla', at: P.orla, node: 'orla_arcade', done: 'orla:arcade', capitulos: caps('orla'), color: '#5c2e46', modelo: 'fig_turista',
    role: 'Antiquário · George’s Street Arcade', summary: 'Medalhão: fato ou boato? Mapa antigo a €5,00.', curriculo: ['en.can.descrever-objetos', 'en.can.fato-boato', 'en.can.negociar'] },
  { id: 'aisling', who: 'aisling', at: P.aisling, node: 'aisling_grafton', done: 'aisling:grafton', capitulos: caps('aisling'), color: '#b0573a', modelo: 'player_f',
    role: 'Cantora de rua · Grafton Street', summary: 'Canta com o Declan se você contar da sessão.', curriculo: ['en.can.gostos', 'en.can.recado', 'en.can.musica-evento', 'en.gram.conditionals-b1', 'en.lex.fiddle', 'en.can.convite-estudo'] },
  { id: 'maeve', who: 'maeve', at: P.maeve, node: 'maeve_trinity', done: 'maeve:trinity', capitulos: caps('maeve'), color: '#2f5f6e', modelo: 'player_f',
    role: 'Estudante de história · Trinity College', summary: 'Aviso da palestra, Book of Kells e arquivos.', curriculo: ['en.can.ler-avisos', 'en.can.horarios', 'en.can.fato-boato'] },
  { id: 'eoin', who: 'eoin', at: P.eoin, node: 'eoin_oi', done: 'eoin:oi', capitulos: caps('eoin'), color: '#4a4a6a', modelo: 'fig_estudante',
    role: 'Escritório em Merrion · aulas no Trinity', summary: 'Perdeu a mala verde no trem de Belfast.', curriculo: ['en.can.contar-passado', 'en.can.descrever-objetos', 'en.gram.passado-simples'] },
  { id: 'seamus', who: 'seamus', at: P.seamus, node: 'seamus_livraria', done: 'seamus:livraria', capitulos: caps('seamus'), color: '#5a4632', modelo: 'base_old',
    role: 'Merrion Bookshop & Tea Room', summary: 'Postais, guia de bolso e o recado para a porta azul.', curriculo: ['en.can.comprar', 'en.can.recado', 'en.can.fato-boato'] },
  { id: 'fiona', who: 'fiona', at: P.fiona, node: 'fiona_green', done: 'fiona:green', capitulos: caps('fiona'), color: '#3f7a4a', modelo: 'base_young',
    role: 'Passeia com o Biscuit · St Stephen’s Green', summary: 'A coleira vermelha perdida no parque.', curriculo: ['en.can.pedir-ajuda', 'en.can.localizar'],
    ronda: { pontos: [{ x: -4.5, z: 51.5 }, { x: 2.5, z: 51.5 }, { x: 2.5, z: 57.5 }, { x: -4.5, z: 57.5 }], velocidade: 1.1, parada: 6 } },
  { id: 'ronan', who: 'ronan', at: P.ronan, node: 'ronan_green', done: 'ronan:green', capitulos: caps('ronan'), color: '#2c4f2c', modelo: 'meier',
    role: 'Guarda do parque · lago', summary: 'Viu a coleira: atrás do banco, ao lado do lago.', curriculo: ['en.can.localizar', 'en.gram.preposicoes-lugar', 'en.can.orientar-parque', 'en.can.mediar-mal-entendido'] },
  { id: 'colin', who: 'colin', at: P.colin, node: 'colin_quays', done: 'colin:quays', capitulos: caps('colin'), color: '#c25b2a', modelo: 'player_m',
    role: 'Ciclista das quays · Irish Rail', summary: 'Caminho pelas quays; trem grátis por Connolly depois do recado.', curriculo: ['en.can.perguntar-caminho', 'en.can.viajar-trem', 'en.can.transporte', 'en.can.planejar-viagem', 'en.lex.timetable'],
    ronda: { pontos: [{ x: 38, z: -10.5 }, { x: 10, z: -10.5 }, { x: -24, z: -10.5 }, { x: 10, z: -10.5 }], velocidade: 4, parada: 8 }, bicicleta: true },
]

const LEVELS: Level[] = ['A1', 'A2', 'B1']
const chave = (t: string) => t.normalize('NFC').toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim()
/** Variante de produção só conta se não for cópia do botão nem de fala visível do nó (senão é clique, não produção). */
function semCopia(d: Dialog): Dialog {
  return Object.fromEntries(Object.entries(d).map(([id, no]) => [id, { ...no, choices: no.choices.map(c => {
    if (!c.producoes) return c
    const producoes = c.producoes.filter(p => !no.choices.some(x => chave(x.de) === chave(p)) && !no.lines.some(l => chave(l.de).includes(chave(p))))
    return { ...c, producoes }
  }) }]))
}
const dialog = Object.fromEntries(LEVELS.map(n => [n, semCopia({ ...ARCO_MALA[n], ...MERCADO_PUB[n], ...CULTURA_PARQUE[n], ...ROTEIRO_DUBLIN[n] })])) as CityContent['dialog']

const bark = (n: Level) => ({ wie_bitte: { who: 'ciaran', de: n === 'A1' ? 'Sorry? Say that again, please.' : 'Sorry, can you say that again?', pt: 'Desculpe? Pode repetir?' } })

const base: CityContent = {
  id: 'dublin',
  name: 'Dublin · Liffey',
  lang: 'en',
  pacote: {
    idioma: { nomeIdioma: 'inglês', escrita: 'latina', direcao: 'ltr', subtituloInicio: 'Uma manhã entre Connolly Station e o rio Liffey, em inglês.' },
    marcos: [
      { nome: 'Connolly Station', at: P.ciaran }, { nome: 'Ha’penny Bridge', at: P.siobhan }, { nome: 'Temple Bar · The Liffey Lantern', at: P.aoife },
      { nome: 'Trinity College', at: P.maeve }, { nome: 'Merrion Square', at: P.seamus }, { nome: 'St Stephen’s Green', at: P.ronan },
      { nome: 'Moore Street Market', at: P.niamh }, { nome: 'George’s Street Arcade', at: P.orla },
    ],
    conexoes: { ligacoes: ['freiburg', 'strasbourg'] },
    recursos: ['public/modelos/'],
    preservarEmNovaVisita: { desafios: [], flags: ['mala:', 'jantar:', 'moore:', 'sessao:', 'orla:', 'green:', 'trinity:', 'merrion:', 'roteiro:'], nos: [] },
  },
  intro: 'Dublin! Agora a língua é inglês. Você desce em Connolly Station; o Ciarán está na plataforma com uma mala esquecida. Do outro lado do Liffey: Temple Bar, Trinity, a Moore Street, a Arcade, o St Stephen’s Green e Merrion Square.',
  npcs,
  spots: [SPOT_PORTAS],
  speakers: {
    // nome de chamada (o mesmo de `reward.friend`); sobrenomes: Byrne, Ryan, Doyle, Kavanagh, Gallagher, Nolan, Brennan,
    // Byrne, O’Sullivan, Duffy, Kelly, Murphy, Walsh, Power (role/summary e conversa livre, t4)
    ciaran: 'Ciarán', siobhan: 'Siobhán', aoife: 'Aoife', declan: 'Declan', niamh: 'Niamh', padraig: 'Pádraig',
    orla: 'Orla', aisling: 'Aisling', maeve: 'Maeve', eoin: 'Eoin', seamus: 'Séamus', fiona: 'Fiona',
    ronan: 'Rónán', colin: 'Colin', merrion: 'Merrion Square',
  },
  memoria: ['mala:', 'jantar:', 'moore:', 'sessao:', 'orla:', 'green:', 'trinity:', 'merrion:', 'roteiro:', 'ciaran:', 'siobhan:', 'aoife:', 'declan:', 'niamh:', 'padraig:', 'aisling:', 'maeve:', 'eoin:', 'seamus:', 'fiona:', 'ronan:', 'colin:'],
  fios: [FIO_MALA, FIO_JANTAR, FIO_SESSAO, ...FIOS_CULTURA_PARQUE, FIO_ROTEIRO],
  comercio: COMERCIO_MOORE,
  challenges: DESAFIOS_DUBLIN,
  dialog,
  barks: { A1: bark('A1'), A2: bark('A2'), B1: bark('B1') },
  tuning: {
    A1: { marker: true, gloss: 'sempre' },
    A2: { marker: false, gloss: 'toque' },
    B1: { marker: false, gloss: 'ajuda' },
  },
  lexicon: [
    { de: 'the bag', pt: 'a mala, a bolsa', re: '\\bbags?\\b' },
    { de: 'the platform', pt: 'a plataforma', re: '\\bplatforms?\\b' },
    { de: 'the train', pt: 'o trem', re: '\\btrains?\\b' },
    { de: 'the owner', pt: 'o dono', re: '\\bowners?\\b' },
    { de: 'the receipt', pt: 'o recibo, o protocolo', re: '\\breceipts?\\b' },
    { de: 'the bridge', pt: 'a ponte', re: '\\bbridges?\\b' },
    { de: 'grand', pt: 'ótimo, tudo bem (no inglês da Irlanda)', re: '\\bgrand\\b' },
    { de: 'thanks a million', pt: 'muitíssimo obrigado(a) (Irlanda)', re: '\\bthanks a million\\b' },
    { de: 'the market', pt: 'o mercado, a feira', re: '\\bmarkets?\\b' },
    { de: 'euro', pt: 'euro (a moeda)', re: '\\beuros?\\b' },
    { de: 'the dinner', pt: 'o jantar', re: '\\bdinners?\\b' },
    { de: 'the tune', pt: 'a música, a melodia', re: '\\btunes?\\b' },
    { de: 'tonight', pt: 'hoje à noite', re: '\\btonight\\b' },
    { de: 'true', pt: 'verdade, verdadeiro', re: '\\btrue\\b' },
    { de: 'a fact', pt: 'um fato', re: '\\bfacts?\\b' },
    { de: 'a rumour', pt: 'um boato', re: '\\brumours?\\b' },
    { de: 'behind', pt: 'atrás de', re: '\\bbehind\\b' },
    { de: 'next to', pt: 'ao lado de', re: '\\bnext to\\b' },
    { de: 'the lake', pt: 'o lago', re: '\\blakes?\\b' },
    { de: 'the door', pt: 'a porta', re: '\\bdoors?\\b' },
    { de: 'the note', pt: 'o bilhete, o recado', re: '\\bnotes?\\b' },
  ],
  helpers: { repeat: 'Sorry, can you say that again?', slow: 'Can you speak slowly, please?', bye: 'Bye! See you!', byePt: 'Tchau! Até mais!' },
}

/** Cidade de Dublin pronta (storylets do JSON aplicados). Não está no `world` ainda: a integração é a t5. */
export const dublin: CityContent = loadStoryletPack(base, dublinPack as StoryletPackJson)
