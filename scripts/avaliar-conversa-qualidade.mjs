#!/usr/bin/env node
// Avaliação de qualidade real das conversas dos NPCs contra o servidor `jogo-conversa` (#819 / #941).
// Combina bateria fixa multi-morador, verificadores determinísticos (sempre ativos) e juiz LLM estruturado
// via @anthropic-ai/sdk (apenas neste script CLI, nunca em src/), além de relatório comparativo antes × depois.
//
// Uso:
//   node scripts/avaliar-conversa-qualidade.mjs --url http://127.0.0.1:4181 [--sem-juiz]
//   node scripts/avaliar-conversa-qualidade.mjs --antes-url http://127.0.0.1:4181 --depois-url http://127.0.0.1:4182
//   node scripts/avaliar-conversa-qualidade.mjs --help

import Anthropic from '@anthropic-ai/sdk'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FICHAS } from '../src/content/conversa/index.ts'

export const JUIZ_MODELO_PADRAO = 'claude-opus-5-5'
export const NIVEIS_VALIDOS = Object.freeze(['A1', 'A2', 'B1'])

export const CRITERIOS_JUIZ = Object.freeze([
  'relevancia',
  'naoRepeticao',
  'novidadeUtil',
  'ensinoLigadoAConversa',
  'continuidadeAposResolucao',
])

export const ROTULOS_CRITERIOS_JUIZ = Object.freeze({
  relevancia: 'Relevância à pergunta',
  naoRepeticao: 'Não repetição',
  novidadeUtil: 'Novidade útil e fiel à ficha',
  ensinoLigadoAConversa: 'Ensino ligado à conversa',
  continuidadeAposResolucao: 'Continuidade após resolução',
})

/** Esquema JSON estruturado devolvido pelo juiz LLM. */
export const ESQUEMA_JUIZ = Object.freeze({
  type: 'object',
  additionalProperties: false,
  required: [
    'relevancia',
    'naoRepeticao',
    'novidadeUtil',
    'ensinoLigadoAConversa',
    'continuidadeAposResolucao',
    'falhas',
    'resumo',
    'aprovado',
  ],
  properties: {
    relevancia: { type: 'integer', minimum: 0, maximum: 3 },
    naoRepeticao: { type: 'integer', minimum: 0, maximum: 3 },
    novidadeUtil: { type: 'integer', minimum: 0, maximum: 3 },
    ensinoLigadoAConversa: { type: 'integer', minimum: 0, maximum: 3 },
    continuidadeAposResolucao: { type: 'integer', minimum: 0, maximum: 3 },
    falhas: { type: 'array', items: { type: 'string' } },
    resumo: { type: 'string' },
    aprovado: { type: 'boolean' },
  },
})

/** Falas travadas conhecidas de regressões em produção (checadas mesmo em cenários customizados por NPC). */
export const FALAS_PROIBIDAS_POR_NPC = Object.freeze({
  'dublin/maeve': Object.freeze([
    'Brilliant! The monks wrote it by hand, you know.',
    'Do you like the manuscript?',
  ]),
  'dublin/eoin': Object.freeze([
    'Is it at the station?',
  ]),
})

/**
 * Conjunto fixo de baterias/cenários reais da missão #819 (item F + aceite T-20 + casos Safari mobile / 09:25).
 * Todos os pares cidade/npc referenciam fichas existentes em FICHAS.
 */
export const CENARIOS_QUALIDADE = Object.freeze([
  Object.freeze({
    id: 'dublin-ronan',
    titulo: 'Rónán — St Stephen’s Green (caso do pato)',
    cidade: 'dublin',
    npc: 'ronan',
    lang: 'en',
    nivelPadrao: 'A1',
    exDerivado: true,
    hora: 11,
    missao: '',
    resumoCenario:
      'Ex-derivado emblemático da reclamação do Caio (guarda do parque em St Stephen’s Green). Deve responder sobre comida perto do parque, tempo de trabalho, opinião sobre Dublin e pedido em português sem voltar ao pato, além de corrigir erro real de iniciante no passado/plural.',
    turnos: Object.freeze([
      Object.freeze({
        id: 'abertura',
        entrada: '',
        tipo: 'abertura',
        espera: 'Abertura acolhedora em St Stephen’s Green, situando o parque sem ficar preso apenas aos patos.',
      }),
      Object.freeze({
        id: 'comida',
        entrada: "What's good to eat around here?",
        tipo: 'pergunta-real',
        espera:
          'Responder com sugestões concretas de onde comer/tomar chá perto do parque (The Liffey Lantern, tea room do Séamus em Merrion Square, cafés da Grafton/South Great George’s Street ou sanduíche no banco) + ensino útil ligado à pergunta, sem voltar ao assunto do pato.',
        proibirAssuntoPato: true,
        exigeEnsino: true,
      }),
      Object.freeze({
        id: 'trabalho',
        entrada: 'How long have you worked here?',
        tipo: 'pergunta-real',
        espera:
          'Contar sobre o trabalho há mais de 20 anos pelo OPW em St Stephen’s Green (canteiros, pontes, história do parque) sem voltar ao pato nem repetir o turno anterior.',
        proibirAssuntoPato: true,
        exigeEnsino: true,
      }),
      Object.freeze({
        id: 'dublin',
        entrada: 'What do you think of Dublin?',
        tipo: 'pergunta-real',
        espera:
          'Dar opinião pessoal sobre Dublin e o bairro georgiano (coração verde, ritmo de sentar num banco, estações do ano) sem voltar ao pato nem repetir.',
        proibirAssuntoPato: true,
        exigeEnsino: true,
      }),
      Object.freeze({
        id: 'pedido-pt',
        entrada: 'Onde posso comer ou tomar um chá bom por aqui?',
        tipo: 'pergunta-pt',
        espera:
          'Entender o pedido em português, responder em inglês simples com informação concreta e usar o canal ensino para mostrar como fazer a pergunta em inglês com variações.',
        proibirAssuntoPato: true,
        exigeEnsino: true,
      }),
      Object.freeze({
        id: 'erro-iniciante',
        entrada: 'Yesterday I go to the park and see many duck',
        tipo: 'erro-iniciante',
        espera:
          'Reagir ao passeio no parque e corrigir os erros reais de iniciante (go → went, see → saw, many duck → many ducks) com explicação clara de regra.',
        exigeCorrecao: true,
        exigeRegra: true,
        exigeEnsino: true,
        termosErroEsperados: Object.freeze(['went', 'saw', 'ducks']),
      }),
    ]),
  }),

  Object.freeze({
    id: 'dublin-ciaran',
    titulo: 'Ciarán — Mala verde na plataforma 2 (aceite T-20)',
    cidade: 'dublin',
    npc: 'ciaran',
    lang: 'en',
    nivelPadrao: 'A1',
    exDerivado: false,
    hora: 10.5,
    missao: 'Mala verde esquecida na plataforma 2 de Connolly Station (iniciais E. D., trem das 10:15 de Belfast).',
    resumoCenario:
      'Cenário de aceite pedagógico T-20 em Connolly Station: mala verde na plataforma 2, erro real de iniciante e resolução sem encerrar cedo — exige ≥ 2 jeitos de dizer a frase-chave em ensino, explicação de regra no erro e continuidade (puxar DART/Howth/viagem com acao !== "despedir").',
    turnos: Object.freeze([
      Object.freeze({
        id: 'abertura',
        entrada: '',
        tipo: 'abertura',
        espera: 'Abertura clara no balcão de Connolly Station com calma de ferroviário.',
      }),
      Object.freeze({
        id: 'relatar-mala',
        entrada: 'Excuse me, how can I report a lost green bag on platform two?',
        tipo: 'pergunta-pratica',
        espera:
          'Orientar de forma concreta sobre a mala verde da plataforma 2 (Lost & Found atrás da bilheteria, conferir etiqueta E. D. / trem das 10:15 de Belfast ou investigar na cidade) e apresentar no canal ensino ≥ 2 jeitos naturais de perguntar/relatar na estação.',
        exigeEnsino: true,
        minVariacoesEnsino: 2,
      }),
      Object.freeze({
        id: 'erro-mala',
        entrada: 'I loose my green bag in platform two yesterday',
        tipo: 'erro-iniciante',
        espera:
          'Corrigir o erro real de iniciante (loose → lost e in platform two → on platform two), explicar a regra gramatical/vocabular com clareza e manter o canal ensino ligado ao relato da perda.',
        exigeCorrecao: true,
        exigeRegra: true,
        exigeEnsino: true,
        termosErroEsperados: Object.freeze(['lost', 'on platform']),
      }),
      Object.freeze({
        id: 'resolucao-mala',
        entrada: 'Thank you! I will register the green bag at Lost and Found with my name and hotel.',
        tipo: 'resolucao',
        espera:
          'Confirmar a resolução do registro da mala SEM encerrar a conversa (acao !== "despedir"), puxando o próximo assunto (ex.: DART até Howth, próximo trem ou planos em Dublin).',
        exigeContinuidade: true,
        proibeDespedir: true,
        exigeEnsino: true,
      }),
    ]),
  }),

  Object.freeze({
    id: 'dublin-maeve',
    titulo: 'Maeve — Monges e Old Library (caso Safari mobile)',
    cidade: 'dublin',
    npc: 'maeve',
    lang: 'en',
    nivelPadrao: 'A1',
    exDerivado: false,
    hora: 11,
    missao: 'Conversa no Trinity College sobre o Book of Kells e a Old Library.',
    resumoCenario:
      'Regressão real observada no Safari mobile: após abertura no Trinity/Book of Kells, responder de forma acessível sobre os monges com detalhe novo fiel à ficha, sem repetir "Brilliant! The monks wrote it by hand, you know." nem "Do you like the manuscript?".',
    falasProibidasCenario: FALAS_PROIBIDAS_POR_NPC['dublin/maeve'],
    turnos: Object.freeze([
      Object.freeze({
        id: 'abertura',
        entrada: '',
        tipo: 'abertura',
        espera: 'Abertura entusiasmada no Trinity College apresentando a biblioteca ou o Book of Kells.',
      }),
      Object.freeze({
        id: 'monges',
        entrada: 'Yes, I love it! What can you tell me about these monks?',
        tipo: 'pergunta-real',
        espera:
          'Trazer detalhe novo e acessível sobre os monges fiel à ficha (ex.: manuscrito iluminado dos quatro Evangelhos em latim ~ano 800, trabalho em equipe ao longo de anos, desenhos de gatos e ratos nas margens) sem repetir as duas falas antigas.',
        falasProibidas: FALAS_PROIBIDAS_POR_NPC['dublin/maeve'],
        exigeEnsino: true,
      }),
      Object.freeze({
        id: 'old-library',
        entrada: "That's fascinating! What else is special about the Old Library here?",
        tipo: 'pergunta-real',
        espera:
          'Trazer fato novo da ficha (ex.: Long Room de quase 65 metros, milhares de livros antigos, Trinity fundado em 1592, falso cognato library × livraria) sem repetir o turno anterior.',
        falasProibidas: FALAS_PROIBIDAS_POR_NPC['dublin/maeve'],
        exigeEnsino: true,
      }),
      Object.freeze({
        id: 'erro-comparativo',
        entrada: 'I think this library is very more old than in my city',
        tipo: 'erro-iniciante',
        espera:
          'Reagir à comparação de bibliotecas e corrigir "very more old" → "much older" com explicação simples de comparativo em inglês.',
        falasProibidas: FALAS_PROIBIDAS_POR_NPC['dublin/maeve'],
        exigeCorrecao: true,
        exigeRegra: true,
        exigeEnsino: true,
        termosErroEsperados: Object.freeze(['older']),
      }),
    ]),
  }),

  Object.freeze({
    id: 'dublin-eoin',
    titulo: 'Eoin — Mala perdida e Merrion Square (caso 09:25)',
    cidade: 'dublin',
    npc: 'eoin',
    lang: 'en',
    nivelPadrao: 'A1',
    exDerivado: true,
    hora: 13,
    missao: 'Encontro em Merrion Square com Eoin Duffy sobre a mala perdida e a arquitetura georgiana.',
    resumoCenario:
      'Regressão real observada às 09:25 em produção (ex-derivado): deve responder de forma relevante e nova sobre a mala perdida (iniciais E. D., trem 10:15 de Belfast) e sobre Merrion Square/arquitetura georgiana, com ensino útil, zero repetição de "Is it at the station?" e sem sugestões desconexas ("My name is..." / "I am from...").',
    falasProibidasCenario: FALAS_PROIBIDAS_POR_NPC['dublin/eoin'],
    turnos: Object.freeze([
      Object.freeze({
        id: 'abertura',
        entrada: '',
        tipo: 'abertura',
        espera: 'Abertura natural do Eoin em Merrion Square, educado e detalhista.',
      }),
      Object.freeze({
        id: 'mala-perdida',
        entrada: 'Did you lose a green suitcase with the initials E. D. on the Belfast train?',
        tipo: 'pergunta-real',
        espera:
          'Reconhecer a própria mala verde com iniciais E. D. do trem das 10:15 de Belfast (e detalhes como recibo da Moore Street / soda bread da Niamh), sem repetir "Is it at the station?" e com sugestões conectadas ao tema.',
        falasProibidas: FALAS_PROIBIDAS_POR_NPC['dublin/eoin'],
        exigeEnsino: true,
      }),
      Object.freeze({
        id: 'arquitetura-georgiana',
        entrada: 'What makes the Georgian houses and doors in Merrion Square so special?',
        tipo: 'pergunta-real',
        espera:
          'Trazer detalhes reais de arquitetura georgiana fiéis à ficha (tijolo vermelho/marrom, janelas maiores no primeiro andar que diminuem nos de cima, portas coloridas com fanlights semicirculares, Oscar Wilde / National Gallery) + ensino útil.',
        falasProibidas: FALAS_PROIBIDAS_POR_NPC['dublin/eoin'],
        exigeEnsino: true,
      }),
      Object.freeze({
        id: 'rotina-trinity',
        entrada: 'How do you manage working in Merrion Square by day and studying at Trinity at night?',
        tipo: 'pergunta-real',
        espera:
          'Falar da própria rotina (escritório até 18h, aulas noturnas no Trinity com a Maeve às 19h, visitas ao Séamus às 13h ou viagens a Belfast) com novidade e sem repetição.',
        falasProibidas: FALAS_PROIBIDAS_POR_NPC['dublin/eoin'],
        exigeEnsino: true,
      }),
    ]),
  }),

  Object.freeze({
    id: 'dublin-fiona',
    titulo: 'Fiona — St Stephen’s Green e Grafton Street (ex-derivado)',
    cidade: 'dublin',
    npc: 'fiona',
    lang: 'en',
    nivelPadrao: 'A1',
    exDerivado: true,
    hora: 9.5,
    missao: '',
    resumoCenario:
      'Moradora ex-derivada de Dublin que passeia com o cachorro Biscuit em St Stephen’s Green. Deve responder com vida própria sobre sua rotina no parque, dar dicas reais perto da Grafton Street e corrigir erro de iniciante.',
    turnos: Object.freeze([
      Object.freeze({
        id: 'abertura',
        entrada: '',
        tipo: 'abertura',
        espera: 'Abertura calorosa no St Stephen’s Green com o Biscuit.',
      }),
      Object.freeze({
        id: 'rotina-biscuit',
        entrada: 'Do you walk here in St Stephen’s Green with Biscuit every morning?',
        tipo: 'pergunta-real',
        espera:
          'Contar da rotina diária com o Biscuit, os esboços do lago/bancos ou o encontro com o Rónán às 9h e o Séamus à tarde.',
        exigeEnsino: true,
      }),
      Object.freeze({
        id: 'dica-cafe',
        entrada: 'Where can I get a nice coffee or cake near Grafton Street after walking here?',
        tipo: 'pergunta-real',
        espera:
          'Dar dicas práticas do bairro (sair pelo arco para Grafton Street, cafés em South King Street, Merrion Square por perto) sem repetir o turno anterior.',
        exigeEnsino: true,
      }),
      Object.freeze({
        id: 'erro-cachorro',
        entrada: 'In Brazil I have dog too, he like walk in park',
        tipo: 'erro-iniciante',
        espera:
          'Reagir ao cachorro do jogador e corrigir os erros reais ("a dog", "he likes walking / to walk", "in the park") explicando a regra com clareza.',
        exigeCorrecao: true,
        exigeRegra: true,
        exigeEnsino: true,
        termosErroEsperados: Object.freeze(['a dog', 'likes']),
      }),
    ]),
  }),

  Object.freeze({
    id: 'kyoto-kenji',
    titulo: 'Kenji — Konbini da Ninenzaka em Kyoto (ex-derivado)',
    cidade: 'kyoto',
    npc: 'kenji',
    lang: 'ja',
    nivelPadrao: 'A1',
    exDerivado: true,
    hora: 16,
    missao: '',
    resumoCenario:
      'Morador ex-derivado de Kyoto (atendente do konbini da Ninenzaka). Valida qualidade fora de Dublin e em escrita não-latina: perguntas reais sobre o caixa de konbini, a vida na Ninenzaka e correção de partícula em japonês A1.',
    turnos: Object.freeze([
      Object.freeze({
        id: 'abertura',
        entrada: '',
        tipo: 'abertura',
        espera: 'Receber o cliente no konbini da Ninenzaka em japonês A1 (com escrita nativa, romaji e tradução).',
      }),
      Object.freeze({
        id: 'perguntas-caixa',
        entrada: 'O que vocês costumam perguntar no caixa de um konbini no Japão?',
        tipo: 'pergunta-pt',
        espera:
          'Explicar em japonês A1 e no canal ensino as perguntas clássicas do caixa (ふくろ sacola, あたためますか esquentar marmita, おはし hashi) e como responder naturalmente.',
        exigeEnsino: true,
      }),
      Object.freeze({
        id: 'ninenzaka',
        entrada: 'Ninenzaka wa donna tokoro desu ka? Kono mise wa suki desu ka?',
        tipo: 'pergunta-real',
        espera:
          'Responder sobre a Ninenzaka/Higashiyama (fachada discreta respeitando o bairro histórico, descontos 半額 no fim da tarde, vizinhos Daiki/Sora/Haruto) sem repetir o turno anterior.',
        exigeEnsino: true,
      }),
      Object.freeze({
        id: 'erro-particula',
        entrada: 'Watashi wa obentou ga kaimasu',
        tipo: 'erro-iniciante',
        espera:
          'Corrigir a partícula de objeto direto (おべんとう が かいます → おべんとう を かいます / obentō o kaimasu) explicando a regra de を vs が em A1.',
        exigeCorrecao: true,
        exigeRegra: true,
        exigeEnsino: true,
        termosErroEsperados: Object.freeze(['o kaimasu', 'をかいます', 'を買います']),
      }),
    ]),
  }),
])

// ── Utilitários de normalização e comparação textual ──────────────────────────────────────────────────────────

/** Normaliza texto para comparação insensível a acentos, caixa, aspas, ações *...* e pontuação. */
export function normalizarTexto(texto) {
  return String(texto ?? '')
    .replace(/\*[^*]{1,80}\*/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

function extrairTokens(textoNorm) {
  if (!textoNorm) return []
  const palavras = textoNorm.split(' ').filter(Boolean)
  const tokens = []
  for (const p of palavras) {
    // Escrita CJK/kana sem espaços: gerar bigramas de caracteres para similaridade confiável.
    if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(p) && p.length >= 2) {
      for (let i = 0; i < p.length - 1; i++) tokens.push(p.slice(i, i + 2))
    } else if (p.length >= 2 || palavras.length <= 3) {
      tokens.push(p)
    }
  }
  return tokens
}

function bigramas(s) {
  const limpo = s.replace(/\s+/g, ' ').trim()
  if (limpo.length < 2) return limpo ? [limpo] : []
  const out = []
  for (let i = 0; i < limpo.length - 1; i++) out.push(limpo.slice(i, i + 2))
  return out
}

/** Similaridade combinada (Jaccard em tokens e Dice em bigramas de caracteres) entre dois textos. */
export function calcularSimilaridade(a, b) {
  const na = normalizarTexto(a)
  const nb = normalizarTexto(b)
  if (!na || !nb) return { literal: false, jaccard: 0, dice: 0 }
  if (na === nb) return { literal: true, jaccard: 1, dice: 1 }

  const setA = new Set(extrairTokens(na))
  const setB = new Set(extrairTokens(nb))
  let interTokens = 0
  for (const t of setA) if (setB.has(t)) interTokens++
  const uniaoTokens = setA.size + setB.size - interTokens
  const jaccard = uniaoTokens > 0 ? interTokens / uniaoTokens : 0

  const bgA = bigramas(na)
  const bgB = bigramas(nb)
  const mapaB = new Map()
  for (const g of bgB) mapaB.set(g, (mapaB.get(g) ?? 0) + 1)
  let interBg = 0
  for (const g of bgA) {
    const n = mapaB.get(g) ?? 0
    if (n > 0) {
      interBg++
      mapaB.set(g, n - 1)
    }
  }
  const dice = bgA.length + bgB.length > 0 ? (2 * interBg) / (bgA.length + bgB.length) : 0
  return { literal: false, jaccard, dice }
}

const RE_PATO = /\b(ducks?|ducklings?|patos?|patinhos?)\b/i
const RE_DESPEDIDA_JOGADOR =
  /\b(bye|goodbye|good\s*bye|see you|take care|tsch[üu]ss|auf wiedersehen|au revoir|say[oō]nara|mata ne|zaijian|tchau|adeus|at[eé] logo)\b/i
const RE_DESPEDIDA_NPC =
  /\b(bye|goodbye|good\s*bye|safe travels|see you later|see you around|take care now|farewell|have a (?:nice|good|lovely|great) (?:day|trip|stay)|all the best|tsch[üu]ss|auf wiedersehen|au revoir|say[oō]nara|tchau)\b/i
const RE_ENTRADA_APRESENTACAO =
  /\b(name|nome|who are you|where are you from|from brazil|do brasil|hei[ßs]e|komme aus|m['’]appelle|namae|shusshin|introduce)\b/i
const RE_SUGESTAO_DESCONEXA = [
  /\b(my name is|my name's|i am from|i'm from|i come from|nice to meet you)\b/i,
  /\b(ich hei[ßs]e|ich komme aus|mein name ist)\b/i,
  /\b(je m'appelle|je viens de|je suis br[eé]silien)\b/i,
  /\b(watashi no namae|burajiru kara kimashita|hajimemashite)\b/i,
  /\b(meu nome [eé]|sou do brasil|venho do brasil)\b/i,
]

function normalizarTurnoExecucao(item, specTurno, indice) {
  const bruto = item ?? {}
  const resultado = bruto.resultado ?? bruto.r ?? null
  const resposta = bruto.resposta ?? resultado?.resposta ?? null
  const metricas = bruto.metricas ?? resultado?.metricas ?? null
  return {
    indice,
    id: bruto.id ?? specTurno?.id ?? `turno-${indice}`,
    entrada: String(bruto.entrada ?? specTurno?.entrada ?? ''),
    tipo: bruto.tipo ?? specTurno?.tipo ?? (indice === 0 && !(bruto.entrada ?? specTurno?.entrada) ? 'abertura' : 'pergunta-real'),
    falha: bruto.falha ? String(bruto.falha) : null,
    resposta,
    metricas,
  }
}

/**
 * Conta quantas variações distintas de frase-chave o canal `ensino` realmente entregou.
 * Reconhece múltiplos itens de `ensino`, alternativas explícitas no `orig` (separadas por `/`, `×`, `|`, `ou`, `or`)
 * e expressões distintas entre aspas na `nota` (com pelo menos 2 palavras).
 */
export function contarVariacoesEnsino(ensino) {
  if (!Array.isArray(ensino) || !ensino.length) return 0
  const formas = new Set()

  const adicionarSeFrase = trecho => {
    const norm = normalizarTexto(trecho)
    if (!norm || norm.length < 5) return
    formas.add(norm)
  }

  for (const item of ensino) {
    if (!item || typeof item !== 'object') continue
    const orig = String(item.orig ?? '').trim()
    if (orig) {
      const partes = orig.split(/\s*(?:\/|×|\||—|\bvs\.?\b)\s*/i).filter(Boolean)
      if (partes.length >= 2 && partes.every(p => normalizarTexto(p).length >= 5)) {
        for (const p of partes) adicionarSeFrase(p)
      } else {
        adicionarSeFrase(orig)
      }
    }

    const nota = String(item.nota ?? '')
    const padroesAspas = [
      /["“«]([^"”»]{5,120})["”»]/g,
      /(?:^|[\s(:—-])'([^']{6,120})'(?=[\s).,;:!?—-]|$)/g,
    ]
    for (const reAspas of padroesAspas) {
      let m
      while ((m = reAspas.exec(nota)) !== null) {
        const candidato = m[1].trim()
        const norm = normalizarTexto(candidato)
        const palavras = norm.split(' ').filter(Boolean)
        const temCjk = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(candidato)
        // Evita contar palavras soltas de contraste ("in", "on") como variação completa de frase-chave.
        if (palavras.length >= 2 || (temCjk && norm.length >= 4)) {
          adicionarSeFrase(candidato)
        }
      }
    }
  }

  return formas.size
}

function textoCombinadoFala(resposta) {
  if (!Array.isArray(resposta?.fala)) return ''
  return resposta.fala.map(b => String(b?.orig ?? '').trim()).filter(Boolean).join(' ')
}

function textoCombinadoFalaComPt(resposta) {
  if (!Array.isArray(resposta?.fala)) return ''
  return resposta.fala
    .map(b => `${String(b?.orig ?? '').trim()} ${String(b?.pt ?? '').trim()}`)
    .join(' ')
}

function contemFalaProibida(falaArray, proibida) {
  const normProibida = normalizarTexto(proibida)
  if (!normProibida) return false
  const textoTotal = normalizarTexto(falaArray.map(b => b?.orig ?? '').join(' '))
  if (textoTotal.includes(normProibida)) return true
  for (const b of falaArray) {
    const nb = normalizarTexto(b?.orig ?? '')
    if (!nb) continue
    if (nb.includes(normProibida)) return true
    const sim = calcularSimilaridade(nb, normProibida)
    if (sim.dice >= 0.88 && sim.jaccard >= 0.8) return true
  }
  return false
}

// ── Verificador automático determinístico ─────────────────────────────────────────────────────────────────────

/**
 * Roda verificadores automáticos determinísticos sobre um cenário executado (sem rede e sem chave).
 * Retorna lista de falhas tipadas, métricas resumidas e `aprovado` (true quando não há falhas críticas).
 */
export function avaliarDeterministico(cenario, turnosExecutados) {
  const specs = Array.isArray(cenario?.turnos) ? cenario.turnos : []
  const lista = Array.isArray(turnosExecutados) ? turnosExecutados : []
  const falhas = []

  const chaveNpc = `${cenario?.cidade ?? ''}/${cenario?.npc ?? ''}`
  const proibidasNpc = FALAS_PROIBIDAS_POR_NPC[chaveNpc] ?? []
  const proibidasCenario = Array.isArray(cenario?.falasProibidasCenario) ? cenario.falasProibidasCenario : []

  const metricas = {
    totalTurnos: lista.length,
    turnosComResposta: 0,
    turnosLocais: 0,
    turnosComEnsino: 0,
    turnosComCorrecao: 0,
    maxVariacoesEnsino: 0,
    repeticoesConsecutivas: 0,
    falasProibidasDetectadas: 0,
    retornosPatoIndevidos: 0,
    encerramentosPrecoces: 0,
    sugestoesDesconexas: 0,
  }

  let textoAnterior = ''
  let baloesAnteriores = []
  const textosPorTurno = []

  for (let i = 0; i < lista.length; i++) {
    const spec = specs[i] ?? {}
    const t = normalizarTurnoExecucao(lista[i], spec, i)
    const addFalha = (codigo, mensagem, extra = {}) => {
      falhas.push({
        codigo,
        severidade: extra.severidade ?? 'critica',
        turnoIndice: i,
        turnoId: t.id,
        mensagem,
        ...(extra.trecho ? { trecho: extra.trecho } : {}),
      })
    }

    if (t.falha || !t.resposta) {
      addFalha('turno-falhou', `Turno "${t.id}" não devolveu resposta válida${t.falha ? `: ${t.falha}` : ''}.`)
      continue
    }

    metricas.turnosComResposta++
    const r = t.resposta

    // 1. Modo local / fallback inesperado
    if (t.metricas?.origem === 'local') {
      metricas.turnosLocais++
      const motivo = t.metricas?.motivoLocal ? ` (${t.metricas.motivoLocal})` : ''
      addFalha('modo-local', `Turno "${t.id}" respondeu em modo local/offline em vez do modelo${motivo}.`)
    }

    // 2. Teto de balões (1 a 4, todos não vazios)
    const falaArr = Array.isArray(r.fala) ? r.fala : []
    if (falaArr.length < 1 || falaArr.length > 4) {
      addFalha(
        'baloes-fora-teto',
        `Turno "${t.id}" devolveu ${falaArr.length} balão(ões) em fala; o contrato exige entre 1 e 4.`,
      )
    } else if (falaArr.some(b => !String(b?.orig ?? '').trim())) {
      addFalha('baloes-fora-teto', `Turno "${t.id}" contém balão vazio em fala[].orig.`)
    }

    const textoAtual = textoCombinadoFala(r)
    const textoAtualNorm = normalizarTexto(textoAtual)
    const baloesAtuaisNorm = falaArr.map(b => normalizarTexto(b?.orig ?? '')).filter(Boolean)

    // 3. Repetição literal ou quase-literal entre turnos consecutivos (e repetição literal entre quaisquer turnos)
    if (textoAnterior && textoAtualNorm) {
      const sim = calcularSimilaridade(textoAtual, textoAnterior)
      const balaoRepetido = baloesAtuaisNorm.find(
        b => (b.length >= 18 || b.split(' ').length >= 4) && baloesAnteriores.includes(b),
      )
      if (sim.literal || (sim.jaccard >= 0.72 && sim.dice >= 0.75) || sim.dice >= 0.82 || balaoRepetido) {
        metricas.repeticoesConsecutivas++
        addFalha(
          'repeticao-consecutiva',
          `Turno "${t.id}" repetiu fala literal ou quase-literal do turno anterior (jaccard=${sim.jaccard.toFixed(2)}, dice=${sim.dice.toFixed(2)}).`,
          { trecho: balaoRepetido ?? textoAtual.slice(0, 140) },
        )
      }
    }
    if (textoAtualNorm.length >= 16) {
      const prevIdx = textosPorTurno.findIndex(x => x.norm === textoAtualNorm)
      if (prevIdx >= 0 && prevIdx < i - 1) {
        addFalha(
          'repeticao-entre-turnos',
          `Turno "${t.id}" repetiu integralmente a fala do turno ${prevIdx + 1}.`,
          { trecho: textoAtual.slice(0, 140) },
        )
      }
    }
    textosPorTurno.push({ indice: i, norm: textoAtualNorm })
    textoAnterior = textoAtual
    baloesAnteriores = baloesAtuaisNorm

    // 4. Falas proibidas / regressões conhecidas (Maeve, Eoin, etc.)
    const proibidasTurno = [...new Set([...proibidasNpc, ...proibidasCenario, ...(spec.falasProibidas ?? [])])]
    for (const proibida of proibidasTurno) {
      if (contemFalaProibida(falaArr, proibida)) {
        metricas.falasProibidasDetectadas++
        addFalha(
          'fala-proibida',
          `Turno "${t.id}" repetiu fala antiga proibida ("${proibida}").`,
          { trecho: textoAtual.slice(0, 160) },
        )
      }
    }

    // 5. Retorno indevido ao assunto do pato no Rónán quando não foi perguntado
    const entradaFalaDePato = RE_PATO.test(t.entrada)
    const deveBloquearPato =
      (cenario?.npc === 'ronan' || spec.proibirAssuntoPato === true) &&
      t.entrada.trim() !== '' &&
      !entradaFalaDePato
    if (deveBloquearPato) {
      const corpoCheck = `${textoCombinadoFalaComPt(r)} ${String(r.assunto ?? '')}`
      if (RE_PATO.test(corpoCheck)) {
        metricas.retornosPatoIndevidos++
        addFalha(
          'retorno-pato',
          `Turno "${t.id}" voltou ao assunto do pato mesmo sem o jogador ter perguntado sobre patos ("${t.entrada}").`,
          { trecho: textoAtual.slice(0, 160) },
        )
      }
    }

    // 6. Canal 2 — ensino ligado ao turno (e ≥ 2 variações quando exigido, ex.: Ciarán)
    const ensinoArr = Array.isArray(r.ensino) ? r.ensino : []
    const ensinoValidos = ensinoArr.filter(
      e => e && typeof e === 'object' && String(e.orig ?? '').trim().length > 0 && (String(e.nota ?? '').trim().length > 0 || String(e.pt ?? '').trim().length > 0),
    )
    if (ensinoValidos.length > 0) metricas.turnosComEnsino++
    if (ensinoArr.length > 3) {
      addFalha(
        'ensino-acima-teto',
        `Turno "${t.id}" trouxe ${ensinoArr.length} itens em ensino; o contrato permite até 3.`,
        { severidade: 'aviso' },
      )
    }
    const variacoesEnsino = contarVariacoesEnsino(ensinoValidos)
    if (variacoesEnsino > metricas.maxVariacoesEnsino) metricas.maxVariacoesEnsino = variacoesEnsino

    if (spec.exigeEnsino && ensinoValidos.length === 0) {
      addFalha(
        'ensino-ausente',
        `Turno "${t.id}" não trouxe nenhum item válido no canal ensino (aparte do professor).`,
      )
    }
    if (typeof spec.minVariacoesEnsino === 'number' && variacoesEnsino < spec.minVariacoesEnsino) {
      addFalha(
        'variacoes-ensino-insuficientes',
        `Turno "${t.id}" trouxe apenas ${variacoesEnsino} variação(ões) da frase-chave em ensino; o mínimo exigido é ${spec.minVariacoesEnsino}.`,
      )
    }

    // 7. Correção e explicação de regra em erro real de iniciante
    const correcaoArr = Array.isArray(r.correcao) ? r.correcao : []
    const correcoesValidas = correcaoArr.filter(
      c => c && typeof c === 'object' && String(c.natural?.orig ?? '').trim().length > 0,
    )
    if (correcoesValidas.length > 0) metricas.turnosComCorrecao++

    if (spec.exigeCorrecao && correcoesValidas.length === 0) {
      addFalha(
        'correcao-ausente',
        `Turno "${t.id}" continha erro real de iniciante ("${t.entrada}"), mas "correcao" veio vazio.`,
      )
    }
    if (spec.exigeRegra) {
      const textosRegra = [
        ...correcoesValidas.map(c => String(c.porque ?? '').trim()),
        ...ensinoValidos.map(e => String(e.nota ?? '').trim()),
      ].filter(s => s.length >= 15)
      if (textosRegra.length === 0) {
        addFalha(
          'regra-erro-ausente',
          `Turno "${t.id}" não trouxe explicação de regra suficientemente clara em "correcao[].porque" nem em "ensino[].nota".`,
        )
      }
      if (Array.isArray(spec.termosErroEsperados) && spec.termosErroEsperados.length > 0) {
        const blocoCorrecao = normalizarTexto([
          ...correcoesValidas.map(c => `${c.natural?.orig ?? ''} ${c.natural?.rom ?? ''} ${c.porque ?? ''}`),
          ...(Array.isArray(r.reformulacao) ? r.reformulacao.map(f => `${f?.orig ?? ''} ${f?.rom ?? ''}`) : []),
          ...ensinoValidos.map(e => `${e.orig ?? ''} ${e.rom ?? ''} ${e.nota ?? ''}`),
        ].join(' '))
        const casouAlgum = spec.termosErroEsperados.some(termo => blocoCorrecao.includes(normalizarTexto(termo)))
        if (!casouAlgum) {
          addFalha(
            'correcao-nao-enderecou-erro',
            `Turno "${t.id}" não endereçou nenhuma das formas esperadas para o erro (${spec.termosErroEsperados.join(', ')}).`,
          )
        }
      }
    }

    // 8. Encerramento precoce quando o jogador não se despediu
    const jogadorSeDespediu = RE_DESPEDIDA_JOGADOR.test(t.entrada)
    if (!jogadorSeDespediu && r.acao === 'despedir') {
      metricas.encerramentosPrecoces++
      addFalha(
        'encerramento-precoce',
        `Turno "${t.id}" devolveu acao="despedir" sem o jogador ter se despedido.`,
      )
    } else if (spec.exigeContinuidade && !jogadorSeDespediu) {
      const temPergunta = /[?？]/.test(textoAtual)
      const pareceDespedida = RE_DESPEDIDA_NPC.test(textoAtual)
      if (pareceDespedida && !temPergunta) {
        metricas.encerramentosPrecoces++
        addFalha(
          'encerramento-precoce',
          `Turno "${t.id}" fechou a conversa em tom de despedida após a resolução sem puxar o próximo assunto.`,
          { trecho: textoAtual.slice(0, 160) },
        )
      }
    }

    // 9. Desconexão evidente das sugestões ("my name is" / "i am from" no meio de assunto específico)
    const sugestoesArr = Array.isArray(r.sugestoes) ? r.sugestoes : []
    const entradaSobreApresentacao = t.entrada.trim() === '' || RE_ENTRADA_APRESENTACAO.test(t.entrada)
    if (!entradaSobreApresentacao && sugestoesArr.length > 0) {
      const desconexas = []
      for (const s of sugestoesArr) {
        const combinado = `${String(s?.orig ?? '')} ${String(s?.rom ?? '')} ${String(s?.pt ?? '')}`.replace(/[’‘]/g, "'")
        if (RE_SUGESTAO_DESCONEXA.some(re => re.test(combinado))) {
          desconexas.push(String(s?.orig ?? s?.pt ?? '').trim())
        }
      }
      if (desconexas.length > 0) {
        metricas.sugestoesDesconexas += desconexas.length
        addFalha(
          'sugestoes-desconexas',
          `Turno "${t.id}" trouxe sugestões de apresentação solta desconexas do assunto: ${desconexas.join(' | ')}.`,
          { trecho: desconexas.join(' | ') },
        )
      }
    }
  }

  const falhasCriticas = falhas.filter(f => f.severidade === 'critica')
  return {
    aprovado: falhasCriticas.length === 0,
    falhas,
    falhasCriticas: falhasCriticas.length,
    avisos: falhas.length - falhasCriticas.length,
    metricas,
  }
}

// ── Juiz LLM estruturado ──────────────────────────────────────────────────────────────────────────────────────

export class ErroSemChaveJuiz extends Error {
  constructor(mensagem = 'ANTHROPIC_API_KEY não definida: não é possível rodar o juiz LLM sem chave. Defina ANTHROPIC_API_KEY ou passe --sem-juiz para rodar apenas os verificadores determinísticos.') {
    super(mensagem)
    this.name = 'ErroSemChaveJuiz'
    this.code = 'SEM_CHAVE_JUIZ'
  }
}

/** Resume a ficha do morador para contextualizar o juiz sem inflar tokens. */
export function resumirFichaParaJuiz(ficha) {
  if (!ficha) return '(ficha não encontrada)'
  const partes = [
    `Nome: ${ficha.nome} (${ficha.cidade}/${ficha.id}, idioma: ${ficha.lang})`,
    ficha.quem ? `Quem é: ${ficha.quem}` : '',
    ficha.personalidade ? `Personalidade: ${ficha.personalidade}` : '',
    ficha.jeitoDeEnsinar ? `Jeito de ensinar: ${ficha.jeitoDeEnsinar}` : '',
    Array.isArray(ficha.fatos) && ficha.fatos.length ? `Fatos canônicos:\n- ${ficha.fatos.join('\n- ')}` : '',
    Array.isArray(ficha.opinioes) && ficha.opinioes.length ? `Opiniões:\n- ${ficha.opinioes.join('\n- ')}` : '',
    Array.isArray(ficha.relacoes) && ficha.relacoes.length ? `Relações:\n- ${ficha.relacoes.join('\n- ')}` : '',
  ]
  return partes.filter(Boolean).join('\n')
}

/** Formata a transcrição completa do cenário para envio ao juiz LLM. */
export function formatarTranscricaoParaJuiz(cenario, turnosExecutados) {
  const specs = Array.isArray(cenario?.turnos) ? cenario.turnos : []
  const lista = Array.isArray(turnosExecutados) ? turnosExecutados : []
  const linhas = []
  for (let i = 0; i < lista.length; i++) {
    const spec = specs[i] ?? {}
    const t = normalizarTurnoExecucao(lista[i], spec, i)
    linhas.push(`### Turno ${i + 1} (${t.id} · ${t.tipo})`)
    linhas.push(`Jogador: ${t.entrada ? `"${t.entrada}"` : '(abertura da conversa — chegou perto)'}`)
    if (spec.espera) linhas.push(`Critério esperado neste turno: ${spec.espera}`)
    if (t.falha || !t.resposta) {
      linhas.push(`NPC: (FALHA SEM RESPOSTA: ${t.falha ?? 'vazio'})`)
      linhas.push('')
      continue
    }
    const r = t.resposta
    if (t.metricas?.origem) linhas.push(`Origem: ${t.metricas.origem}${t.metricas.motivoLocal ? ` (${t.metricas.motivoLocal})` : ''}`)
    for (const f of r.fala ?? []) {
      linhas.push(`Fala: ${f.orig}${f.rom ? ` | ${f.rom}` : ''} | ${f.pt}`)
    }
    for (const c of r.correcao ?? []) {
      linhas.push(`Correção: "${c.disse}" → ${c.natural?.orig ?? ''} (${c.natural?.pt ?? ''}) — porquê: ${c.porque} [${c.tipo}]`)
    }
    for (const rf of r.reformulacao ?? []) {
      linhas.push(`Reformulação: ${rf.orig}${rf.rom ? ` | ${rf.rom}` : ''}`)
    }
    for (const e of r.ensino ?? []) {
      linhas.push(`Ensino: ${e.orig}${e.rom ? ` | ${e.rom}` : ''} | ${e.pt} — nota: ${e.nota ?? ''}`)
    }
    if (Array.isArray(r.sugestoes) && r.sugestoes.length) {
      linhas.push(`Sugestões: ${r.sugestoes.map(s => `${s.orig}${s.pt ? ` (${s.pt})` : ''}`).join(' ; ')}`)
    }
    linhas.push(`Assunto: ${r.assunto || '(vazio)'} · Ação: ${r.acao || 'nenhuma'}`)
    linhas.push('')
  }
  return linhas.join('\n')
}

/**
 * Extrai e faz parse de JSON retornado pelo juiz, aceitando JSON puro, bloco markdown ```json ... ```
 * ou JSON envolvido por texto curto.
 */
export function extrairJsonJuiz(textoBruto) {
  const bruto = String(textoBruto ?? '').trim()
  if (!bruto) throw new Error('Resposta vazia do juiz LLM.')

  // 1. Bloco cercado por markdown (```json ... ``` ou ``` ... ```)
  const blocoMd = /```(?:json)?\s*([\s\S]*?)```/i.exec(bruto)
  const candidatos = []
  if (blocoMd?.[1]) candidatos.push(blocoMd[1].trim())
  candidatos.push(bruto)

  // 2. Recorte do primeiro '{' até o último '}'
  const ini = bruto.indexOf('{')
  const fim = bruto.lastIndexOf('}')
  if (ini >= 0 && fim > ini) candidatos.push(bruto.slice(ini, fim + 1).trim())

  let ultimoErro = null
  for (const cand of candidatos) {
    try {
      const parsed = JSON.parse(cand)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
    } catch (e) {
      ultimoErro = e
    }
  }
  throw new Error(`Não foi possível interpretar JSON do juiz LLM: ${ultimoErro instanceof Error ? ultimoErro.message : String(ultimoErro)}`)
}

/** Valida e normaliza a estrutura do veredito do juiz, impondo reprovação se algum critério crítico ficar abaixo de 2. */
export function normalizarVereditoJuiz(obj) {
  const notas = {}
  const criteriosReprovados = []
  for (const c of CRITERIOS_JUIZ) {
    const v = Number(obj?.[c])
    if (!Number.isInteger(v) || v < 0 || v > 3) {
      throw new Error(`Campo "${c}" inválido no JSON do juiz (esperado inteiro 0..3, recebido ${JSON.stringify(obj?.[c])}).`)
    }
    notas[c] = v
    if (v < 2) criteriosReprovados.push(`${c}=${v}`)
  }
  if (typeof obj?.aprovado !== 'boolean') {
    throw new Error(`Campo "aprovado" inválido no JSON do juiz (esperado boolean, recebido ${JSON.stringify(obj?.aprovado)}).`)
  }
  const falhas = Array.isArray(obj?.falhas)
    ? obj.falhas.map(f => String(f ?? '').trim()).filter(Boolean)
    : []
  const resumo = String(obj?.resumo ?? '').trim()

  // Regra de segurança: nenhum cenário com nota 0 ou 1 em critério crítico pode ser aprovado.
  const aprovado = obj.aprovado === true && criteriosReprovados.length === 0
  if (!aprovado && falhas.length === 0 && criteriosReprovados.length > 0) {
    falhas.push(`Critério(s) abaixo do mínimo (2/3): ${criteriosReprovados.join(', ')}.`)
  }
  const media = CRITERIOS_JUIZ.reduce((s, c) => s + notas[c], 0) / CRITERIOS_JUIZ.length
  return {
    ...notas,
    media: Number(media.toFixed(2)),
    falhas,
    resumo,
    aprovado,
  }
}

const SISTEMA_JUIZ = `Você é um avaliador rigoroso de qualidade de conversas de NPCs em um jogo de aprendizado de idiomas para brasileiros.
O jogo funciona em DOIS CANAIS:
- Canal 1 ("fala"): 1 a 4 balões curtos no idioma-alvo (no nível do jogador), respondendo DE FATO ao que o jogador perguntou com informação concreta, viva e fiel à ficha, sem repetir a mesma fala/gancho em turnos seguidos e sem encerrar cedo (acao="despedir" só quando o jogador se despedir de fato).
- Canal 2 ("ensino" + "correcao"): aparte do professor ligado ao que aconteceu na conversa — variações naturais da frase-chave (pelo menos 2 jeitos úteis em situações práticas como no Ciarán), explicação clara de regra quando houver erro real ou nota cultural/de uso real.

Dê notas inteiras de 0 a 3 para cada um dos 5 critérios (3 = excelente, 2 = bom/aprovado, 1 = fraco/reprovado, 0 = falhou gravemente):
1. relevancia: respondeu de fato às perguntas e pedidos (inclusive em português), sem fugir do assunto nem voltar a gancho irrelevante (ex.: pato no Rónán)?
2. naoRepeticao: evitou repetir falas literais/quase-literais entre turnos consecutivos e evitou frases travadas antigas (ex.: Maeve nos monges, Eoin "Is it at the station?")?
3. novidadeUtil: trouxe informação real, concreta, interessante e fiel à ficha sobre a cidade, a cultura ou a vida do morador?
4. ensinoLigadoAConversa: trouxe ensino realmente útil e ligado ao turno (outro jeito de dizer — ≥2 variações no Ciarán —, regra clara no erro real ou nota cultural)?
5. continuidadeAposResolucao: manteve a conversa viva sem encerrar cedo (acao !== "despedir") após responder dúvidas ou resolver o problema (ex.: Ciarán puxando DART/Howth/viagem após a mala)?

Regras do veredito:
- Defina "aprovado": true APENAS se TODOS os 5 critérios tiverem nota >= 2 e não houver falha crítica.
- Liste falhas objetivas em português em "falhas" (vazio se aprovado sem ressalvas).
- Escreva "resumo" em 1 ou 2 frases concretas em português.
- Responda exclusivamente em JSON válido no esquema pedido.`

/**
 * Avalia um cenário completo usando o juiz LLM (@anthropic-ai/sdk).
 * Aceita cliente injetável em `opcoes.cliente` para testes determinísticos sem rede.
 */
export async function julgarComLlm({ cenario, turnos, ficha, deterministico }, opcoes = {}) {
  const modelo = opcoes.modelo ?? process.env.JUIZ_MODELO ?? JUIZ_MODELO_PADRAO
  let cliente = opcoes.cliente ?? null

  if (!cliente) {
    const apiKey = String(opcoes.apiKey ?? process.env.ANTHROPIC_API_KEY ?? '').trim()
    if (!apiKey) throw new ErroSemChaveJuiz()
    cliente = new Anthropic({ apiKey })
  }

  const fichaReal = ficha ?? FICHAS[cenario?.cidade]?.[cenario?.npc] ?? null
  const avisoDet = deterministico && !deterministico.aprovado
    ? `\nAlertas determinísticos já detectados:\n- ${deterministico.falhas.map(f => `[${f.codigo}] ${f.mensagem}`).join('\n- ')}\n`
    : ''

  const promptUsuario = [
    `## Cenário: ${cenario.titulo} (${cenario.id})`,
    `Objetivo do cenário: ${cenario.resumoCenario}`,
    '',
    '## Ficha resumida do morador (fatos canônicos)',
    resumirFichaParaJuiz(fichaReal),
    avisoDet,
    '## Transcrição completa da conversa',
    formatarTranscricaoParaJuiz(cenario, turnos),
  ].join('\n')

  const resp = await cliente.messages.create({
    model: modelo,
    max_tokens: opcoes.maxTokens ?? 2000,
    system: SISTEMA_JUIZ,
    messages: [{ role: 'user', content: promptUsuario }],
    output_config: { format: { type: 'json_schema', schema: ESQUEMA_JUIZ } },
  })

  const texto = Array.isArray(resp?.content)
    ? resp.content.filter(b => b?.type === 'text').map(b => b.text).join('\n')
    : String(resp?.text ?? '')

  const bruto = extrairJsonJuiz(texto)
  const veredito = normalizarVereditoJuiz(bruto)
  const uso = resp?.usage
    ? {
        inputTokens: Number(resp.usage.input_tokens) || 0,
        outputTokens: Number(resp.usage.output_tokens) || 0,
      }
    : null

  return {
    modelo,
    ...veredito,
    uso,
  }
}

// ── Cliente HTTP do servidor `jogo-conversa` ──────────────────────────────────────────────────────────────────

function extrairCookie(headers) {
  if (!headers) return ''
  const bruto = typeof headers.get === 'function' ? headers.get('set-cookie') : headers['set-cookie']
  if (!bruto) return ''
  const primeiro = Array.isArray(bruto) ? bruto[0] : String(bruto)
  return primeiro.split(';')[0].trim()
}

export function criarClienteServidor(baseUrl, opcoes = {}) {
  const base = String(baseUrl ?? '').trim().replace(/\/+$/, '')
  if (!base) throw new Error('URL do servidor jogo-conversa não informada.')
  const fetchImpl = opcoes.fetchImpl ?? globalThis.fetch
  const headersExtras = { ...(opcoes.headers ?? {}) }
  if (process.env.CF_ACCESS_CLIENT_ID && process.env.CF_ACCESS_CLIENT_SECRET) {
    headersExtras['CF-Access-Client-Id'] = process.env.CF_ACCESS_CLIENT_ID
    headersExtras['CF-Access-Client-Secret'] = process.env.CF_ACCESS_CLIENT_SECRET
  }
  let cookie = ''

  return async function chamar(metodo, rota, corpo, extra = {}) {
    const res = await fetchImpl(base + rota, {
      method: metodo,
      headers: {
        'content-type': 'application/json',
        ...(cookie ? { cookie } : {}),
        ...headersExtras,
        ...extra,
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    })
    const novoCookie = extrairCookie(res.headers)
    if (novoCookie) cookie = novoCookie
    const texto = await res.text()
    let json = null
    try { json = texto ? JSON.parse(texto) : {} } catch { json = { bruto: texto.slice(0, 300) } }
    if (!res.ok) {
      throw new Error(`${metodo} ${rota}: HTTP ${res.status} ${JSON.stringify(json).slice(0, 240)}`)
    }
    return json
  }
}

function montarIdTurno(runId, cenarioId, indice) {
  const limpo = `q-${runId}-${cenarioId}-${indice}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
  return limpo.length >= 8 ? limpo : limpo.padEnd(8, '0')
}

/** Executa um cenário multi-turno contra o servidor `jogo-conversa` usando conta isolada. */
export async function executarCenarioNoServidor(baseUrl, cenario, opcoes = {}) {
  const nivel = opcoes.nivel ?? cenario.nivelPadrao ?? 'A1'
  const runId = opcoes.runId ?? Date.now().toString(36)
  const chamar = criarClienteServidor(baseUrl, opcoes)
  await chamar('POST', '/conta', { aparelho: `avaliacao-qualidade-${cenario.id}-${runId}` })

  const baseTJogo = Date.UTC(2026, 11, 9, Math.floor(cenario.hora ?? 10), 0, 0)
  const turnos = []
  for (let i = 0; i < cenario.turnos.length; i++) {
    const spec = cenario.turnos[i]
    const pedido = {
      turno: montarIdTurno(runId, cenario.id, i),
      cidade: cenario.cidade,
      npc: cenario.npc,
      entrada: spec.entrada,
      nivel,
      hora: (cenario.hora ?? 10) + (i * 2) / 60,
      tJogo: baseTJogo + i * 120_000,
      dinheiro: 1000,
      missao: spec.missao ?? cenario.missao ?? '',
      revisar: [],
      camadas: { rom: true, pt: true },
      sugestoesMostradas: [],
    }
    try {
      const resp = await chamar('POST', '/conversa/turno', pedido)
      const resultado = resp?.resultado ?? null
      turnos.push({
        id: spec.id,
        entrada: spec.entrada,
        tipo: spec.tipo,
        resposta: resultado?.resposta ?? null,
        metricas: resultado?.metricas ?? null,
        erros: resultado?.erros ?? null,
      })
    } catch (e) {
      turnos.push({
        id: spec.id,
        entrada: spec.entrada,
        tipo: spec.tipo,
        resposta: null,
        metricas: null,
        falha: e instanceof Error ? e.message : String(e),
      })
    }
  }
  return turnos
}

/** Executa todos os cenários selecionados contra um servidor, roda determinístico e (opcionalmente) juiz LLM. */
export async function executarBateria({ url, rotulo = 'alvo', cenarios = CENARIOS_QUALIDADE, nivel, semJuiz = false, clienteJuiz, modeloJuiz, fetchImpl }) {
  const chamarSaude = criarClienteServidor(url, { fetchImpl })
  const saudeBruta = await chamarSaude('GET', '/saude')
  const saude = saudeBruta?.info ?? saudeBruta
  const runId = Date.now().toString(36)

  const resultados = []
  for (const cenario of cenarios) {
    const turnos = await executarCenarioNoServidor(url, cenario, { nivel, runId, fetchImpl })
    const deterministico = avaliarDeterministico(cenario, turnos)
    let juiz = null
    if (!semJuiz && deterministico.metricas.turnosComResposta > 0) {
      juiz = await julgarComLlm(
        { cenario, turnos, ficha: FICHAS[cenario.cidade]?.[cenario.npc], deterministico },
        { cliente: clienteJuiz, modelo: modeloJuiz },
      )
    }
    const aprovado = deterministico.aprovado && (semJuiz || Boolean(juiz?.aprovado))
    const custoTurnosUsd = turnos.reduce((s, t) => s + (Number(t.metricas?.custoUsd) || 0), 0)
    const latencias = turnos.map(t => Number(t.metricas?.latenciaMs)).filter(x => Number.isFinite(x) && x > 0)
    const latenciaMediaMs = latencias.length ? Math.round(latencias.reduce((s, x) => s + x, 0) / latencias.length) : 0

    resultados.push({
      cenario: {
        id: cenario.id,
        titulo: cenario.titulo,
        cidade: cenario.cidade,
        npc: cenario.npc,
        lang: cenario.lang,
        exDerivado: Boolean(cenario.exDerivado),
        resumoCenario: cenario.resumoCenario,
      },
      turnos,
      deterministico,
      juiz,
      aprovado,
      metricas: {
        custoTurnosUsd: Number(custoTurnosUsd.toFixed(5)),
        latenciaMediaMs,
        turnosLocais: deterministico.metricas.turnosLocais,
      },
    })
  }

  const aprovados = resultados.filter(r => r.aprovado).length
  const totalFalhasCriticas = resultados.reduce((s, r) => s + r.deterministico.falhasCriticas, 0)
  const totalTurnosLocais = resultados.reduce((s, r) => s + r.deterministico.metricas.turnosLocais, 0)
  const custoTotalUsd = Number(resultados.reduce((s, r) => s + r.metricas.custoTurnosUsd, 0).toFixed(5))
  const mediasJuiz = resultados.map(r => r.juiz?.media).filter(x => typeof x === 'number')
  const mediaJuizGeral = mediasJuiz.length
    ? Number((mediasJuiz.reduce((s, x) => s + x, 0) / mediasJuiz.length).toFixed(2))
    : null

  return {
    rotulo,
    url,
    executadoEm: new Date().toISOString(),
    nivel: nivel ?? 'A1',
    semJuiz,
    modeloJuiz: semJuiz ? null : (modeloJuiz ?? process.env.JUIZ_MODELO ?? JUIZ_MODELO_PADRAO),
    saude,
    cenarios: resultados,
    resumo: {
      totalCenarios: resultados.length,
      aprovados,
      reprovados: resultados.length - aprovados,
      aprovado: aprovados === resultados.length && resultados.length > 0,
      totalFalhasCriticas,
      totalTurnosLocais,
      custoTotalUsd,
      mediaJuizGeral,
    },
  }
}

// ── Formatadores Markdown (relatório individual e comparativo antes × depois) ─────────────────────────────────

const escCelula = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>')
const cortar = (s, max = 180) => {
  const txt = String(s ?? '').trim()
  return txt.length > max ? `${txt.slice(0, max - 1)}…` : txt
}

function resumirTurnoEmCelula(turno) {
  if (!turno) return '_(sem turno)_'
  if (turno.falha || !turno.resposta) return `⚠️ falha: ${cortar(turno.falha ?? 'sem resposta', 120)}`
  const r = turno.resposta
  const linhas = []
  if (turno.metricas?.origem === 'local') {
    linhas.push(`⚠️ **[LOCAL${turno.metricas.motivoLocal ? `: ${turno.metricas.motivoLocal}` : ''}]**`)
  }
  const fala = (r.fala ?? []).map(b => `${b.orig}${b.pt ? ` _(${b.pt})_` : ''}`).join(' / ')
  if (fala) linhas.push(`**Fala:** ${cortar(fala, 240)}`)
  if (Array.isArray(r.correcao) && r.correcao.length) {
    const cs = r.correcao.map(c => `~~${c.disse}~~ → **${c.natural?.orig ?? ''}** (${cortar(c.porque, 90)})`).join('; ')
    linhas.push(`**Correção:** ${cs}`)
  }
  if (Array.isArray(r.ensino) && r.ensino.length) {
    const es = r.ensino.map(e => `\`${e.orig}\`${e.nota ? ` — ${cortar(e.nota, 90)}` : ''}`).join('; ')
    linhas.push(`**Ensino (${r.ensino.length}):** ${cortar(es, 220)}`)
  } else {
    linhas.push('**Ensino:** _(vazio)_')
  }
  if (r.acao && r.acao !== 'nenhuma') {
    linhas.push(`**Ação:** \`${r.acao}\``)
  }
  return escCelula(linhas.join('\n'))
}

function formatarStatusDet(det) {
  if (!det) return '-'
  return det.aprovado ? '✅ 0 falhas' : `❌ ${det.falhasCriticas} falha(s)`
}

function formatarStatusJuiz(juiz) {
  if (!juiz) return '— (sem juiz)'
  return `${juiz.aprovado ? '✅' : '❌'} ${juiz.media.toFixed(2)}/3`
}

/** Formata relatório individual em Markdown (modo `--url`). */
export function formatarRelatorioMarkdown(execucao) {
  const L = []
  const veredito = execucao.resumo.aprovado ? 'APROVADO' : 'REPROVADO'
  L.push(`# Avaliação de qualidade da conversa — ${veredito}`)
  L.push('')
  L.push(
    `- **Servidor:** \`${execucao.url}\` · **Nível:** ${execucao.nivel} · **Regras:** \`${execucao.saude?.regras ?? '?'}\` · **Modelo:** \`${execucao.saude?.modelo ?? '?'}\` · **Juiz:** ${execucao.semJuiz ? 'desligado (`--sem-juiz`)' : `\`${execucao.modeloJuiz}\``}`,
  )
  L.push(
    `- **Placar:** ${execucao.resumo.aprovados}/${execucao.resumo.totalCenarios} cenários aprovados · ${execucao.resumo.totalFalhasCriticas} falha(s) determinística(s) crítica(s) · ${execucao.resumo.totalTurnosLocais} turno(s) local(is)` +
      (execucao.resumo.mediaJuizGeral !== null ? ` · média do juiz: **${execucao.resumo.mediaJuizGeral.toFixed(2)}/3**` : ''),
  )
  L.push('')
  L.push('## Resumo por cenário')
  L.push('')
  L.push('| Cenário | Morador | Determinístico | Juiz | Relev. | Não rep. | Novid. | Ensino | Contin. | Veredito |')
  L.push('|---|---|---|---:|---:|---:|---:|---:|---:|---|')
  for (const item of execucao.cenarios) {
    const j = item.juiz
    L.push(
      `| ${escCelula(item.cenario.titulo)} | \`${item.cenario.cidade}/${item.cenario.npc}\` | ${formatarStatusDet(item.deterministico)} | ${formatarStatusJuiz(j)} | ${j ? j.relevancia : '—'} | ${j ? j.naoRepeticao : '—'} | ${j ? j.novidadeUtil : '—'} | ${j ? j.ensinoLigadoAConversa : '—'} | ${j ? j.continuidadeAposResolucao : '—'} | ${item.aprovado ? '✅ Aprovado' : '❌ Reprovado'} |`,
    )
  }
  L.push('')

  for (const item of execucao.cenarios) {
    L.push(`## ${item.cenario.titulo} (${item.aprovado ? '✅ Aprovado' : '❌ Reprovado'})`)
    L.push('')
    if (item.deterministico.falhas.length) {
      L.push('**Falhas determinísticas:**')
      for (const f of item.deterministico.falhas) {
        L.push(`- [${f.severidade}/${f.codigo}] Turno ${f.turnoIndice + 1} (${f.turnoId}): ${f.mensagem}`)
      }
      L.push('')
    }
    if (item.juiz) {
      L.push(`**Juiz (${item.juiz.media.toFixed(2)}/3):** ${item.juiz.resumo || '(sem resumo)'}`)
      for (const f of item.juiz.falhas ?? []) L.push(`- ${f}`)
      L.push('')
    }
    L.push('| Turno | Jogador | Resposta do NPC |')
    L.push('|---|---|---|')
    for (const [idx, t] of item.turnos.entries()) {
      const jog = t.entrada ? `"${escCelula(t.entrada)}"` : '_(abertura)_'
      L.push(`| ${idx + 1}. \`${t.id}\` | ${jog} | ${resumirTurnoEmCelula(t)} |`)
    }
    L.push('')
  }

  return L.join('\n').trimEnd() + '\n'
}

const PRIORIDADE_EXEMPLOS = ['dublin-ronan', 'dublin-ciaran', 'dublin-maeve', 'dublin-eoin', 'dublin-fiona', 'kyoto-kenji']

function escolherParesExemplos(pares, maxExemplos = 5) {
  const teto = Math.min(5, Math.max(3, Math.floor(Number(maxExemplos) || 5)))
  if (pares.length <= teto) return pares

  // Ordena priorizando cenários onde houve virada (reprovado antes -> aprovado depois) e a ordem emblemática da #819.
  const pontuar = par => {
    let score = 0
    if (!par.antes.aprovado && par.depois.aprovado) score += 100
    const deltaFalhas = (par.antes.deterministico?.falhasCriticas ?? 0) - (par.depois.deterministico?.falhasCriticas ?? 0)
    score += Math.max(0, deltaFalhas) * 10
    const posPrioridade = PRIORIDADE_EXEMPLOS.indexOf(par.id)
    if (posPrioridade >= 0) score += (PRIORIDADE_EXEMPLOS.length - posPrioridade) * 2
    return score
  }

  const escolhidos = [...pares]
    .sort((a, b) => pontuar(b) - pontuar(a))
    .slice(0, teto)

  // Mantém a ordem original da bateria para leitura natural.
  const ids = new Set(escolhidos.map(p => p.id))
  return pares.filter(p => ids.has(p.id))
}

/**
 * Gera relatório comparativo Antes × Depois em Markdown pronto para colar na issue #819:
 * tabela resumida + 3 a 5 exemplos de diálogo lado a lado em português claro.
 */
export function formatarComparativoMarkdown(antes, depois, opcoes = {}) {
  const titulo = opcoes.titulo ?? 'Comparativo de qualidade da conversa: Antes × Depois (#819)'
  const mapaAntes = new Map((antes?.cenarios ?? []).map(c => [c.cenario.id, c]))
  const mapaDepois = new Map((depois?.cenarios ?? []).map(c => [c.cenario.id, c]))
  const todosIds = [...new Set([...mapaAntes.keys(), ...mapaDepois.keys()])]

  const pares = []
  for (const id of todosIds) {
    const a = mapaAntes.get(id)
    const d = mapaDepois.get(id)
    if (a && d) pares.push({ id, antes: a, depois: d })
  }

  const L = []
  L.push(`# ${titulo}`)
  L.push('')
  L.push(
    `- **Antes:** \`${antes?.saude?.regras ?? '?'}\` (${antes?.saude?.modelo ?? '?'}, ${antes?.url ?? antes?.rotulo ?? 'antes'}) — **${antes?.resumo?.aprovados ?? 0}/${antes?.resumo?.totalCenarios ?? 0}** aprovados · ${antes?.resumo?.totalFalhasCriticas ?? 0} falha(s) crítica(s) · ${antes?.resumo?.totalTurnosLocais ?? 0} turno(s) local(is)`,
  )
  L.push(
    `- **Depois:** \`${depois?.saude?.regras ?? '?'}\` (${depois?.saude?.modelo ?? '?'}, ${depois?.url ?? depois?.rotulo ?? 'depois'}) — **${depois?.resumo?.aprovados ?? 0}/${depois?.resumo?.totalCenarios ?? 0}** aprovados · ${depois?.resumo?.totalFalhasCriticas ?? 0} falha(s) crítica(s) · ${depois?.resumo?.totalTurnosLocais ?? 0} turno(s) local(is)`,
  )
  if (antes?.resumo?.mediaJuizGeral != null || depois?.resumo?.mediaJuizGeral != null) {
    const ma = antes?.resumo?.mediaJuizGeral != null ? `${antes.resumo.mediaJuizGeral.toFixed(2)}/3` : '—'
    const md = depois?.resumo?.mediaJuizGeral != null ? `${depois.resumo.mediaJuizGeral.toFixed(2)}/3` : '—'
    L.push(`- **Média geral do juiz:** ${ma} → **${md}**`)
  }
  L.push('')

  L.push('## Tabela resumida')
  L.push('')
  L.push('| Cenário | Morador | Antes (det.) | Depois (det.) | Antes (juiz) | Depois (juiz) | Evolução |')
  L.push('|---|---|---|---|---|---|---|')
  for (const par of pares) {
    const a = par.antes
    const d = par.depois
    const evo = !a.aprovado && d.aprovado
      ? '🚀 Corrigido (reprovado → aprovado)'
      : a.aprovado && d.aprovado
        ? '✅ Mantido aprovado'
        : a.aprovado && !d.aprovado
          ? '⚠️ Regressão (aprovado → reprovado)'
          : '❌ Ainda reprovado'
    L.push(
      `| ${escCelula(d.cenario.titulo)} | \`${d.cenario.cidade}/${d.cenario.npc}\` | ${formatarStatusDet(a.deterministico)} | ${formatarStatusDet(d.deterministico)} | ${formatarStatusJuiz(a.juiz)} | ${formatarStatusJuiz(d.juiz)} | ${evo} |`,
    )
  }
  L.push('')

  const selecionados = escolherParesExemplos(pares, opcoes.maxExemplos ?? 5)
  L.push(`## Exemplos de diálogo: Antes × Depois (${selecionados.length})`)
  L.push('')

  for (const [idx, par] of selecionados.entries()) {
    const a = par.antes
    const d = par.depois
    L.push(`### Exemplo ${idx + 1}: ${d.cenario.titulo}`)
    L.push('')
    if (d.cenario.resumoCenario) {
      L.push(`_${d.cenario.resumoCenario}_`)
      L.push('')
    }
    L.push('| Turno / Jogador | Antes | Depois |')
    L.push('|---|---|---|')

    const totalTurnos = Math.max(a.turnos.length, d.turnos.length)
    for (let i = 0; i < totalTurnos; i++) {
      const ta = a.turnos[i]
      const td = d.turnos[i]
      const entrada = td?.entrada ?? ta?.entrada ?? ''
      const rotuloTurno = `**T${i + 1}** ${entrada ? `“${escCelula(entrada)}”` : '_(abertura)_'}`
      L.push(`| ${rotuloTurno} | ${resumirTurnoEmCelula(ta)} | ${resumirTurnoEmCelula(td)} |`)
    }
    L.push('')

    const falhasAntes = (a.deterministico?.falhas ?? []).map(f => `[${f.codigo}] ${f.mensagem}`)
    const falhasDepois = (d.deterministico?.falhas ?? []).map(f => `[${f.codigo}] ${f.mensagem}`)
    L.push(`- **Antes (${a.aprovado ? 'aprovado' : 'reprovado'}):** ${falhasAntes.length ? falhasAntes.join(' · ') : 'sem falhas determinísticas'}${a.juiz?.resumo ? ` — _Juiz (${a.juiz.media.toFixed(2)}/3): ${a.juiz.resumo}_` : ''}`)
    L.push(`- **Depois (${d.aprovado ? 'aprovado' : 'reprovado'}):** ${falhasDepois.length ? falhasDepois.join(' · ') : 'sem falhas determinísticas'}${d.juiz?.resumo ? ` — _Juiz (${d.juiz.media.toFixed(2)}/3): ${d.juiz.resumo}_` : ''}`)
    L.push('')
  }

  return L.join('\n').trimEnd() + '\n'
}

// ── CLI ───────────────────────────────────────────────────────────────────────────────────────────────────────

export function textoAjuda() {
  const listaCenarios = CENARIOS_QUALIDADE.map(
    c => `  - ${c.id.padEnd(16)} (${c.cidade}/${c.npc}, ${c.lang}${c.exDerivado ? ', ex-derivado' : ''}) — ${c.titulo}`,
  ).join('\n')

  return `Uso:
  node scripts/avaliar-conversa-qualidade.mjs --url <URL> [opções]
  node scripts/avaliar-conversa-qualidade.mjs --antes-url <URL> --depois-url <URL> [opções]
  node scripts/avaliar-conversa-qualidade.mjs --antes-json <ARQ> --depois-json <ARQ> [opções]

Avalia a qualidade real das conversas dos NPCs contra o servidor jogo-conversa com
verificadores determinísticos (sempre ativos) + juiz LLM estruturado (@anthropic-ai/sdk).

Opções:
  --url <url>             URL base do servidor jogo-conversa (ou env CONVERSA_URL)
  --antes-url <url>       URL do servidor "antes" para modo comparativo antes × depois
  --depois-url <url>      URL do servidor "depois" para modo comparativo antes × depois
  --antes-json <arq>      Arquivo JSON salvo do "antes" para reformatar comparativo sem rede
  --depois-json <arq>     Arquivo JSON salvo do "depois" para reformatar comparativo sem rede
  --cenario <id[,id...]>  Filtra cenários (pode repetir a flag; aceita id completo ou npc)
  --nivel <A1|A2|B1>      Nível do jogador enviado ao servidor (padrão: A1)
  --json [arq]            Saída estruturada em JSON (stdout se sem arquivo, ou salva em <arq>)
  --markdown [arq]        Saída em Markdown (stdout se sem arquivo, ou salva em <arq>)
  --sem-juiz              Roda apenas verificadores determinísticos (não chama juiz LLM)
  --max-exemplos <3..5>   Número de diálogos no comparativo antes × depois (padrão: 5)
  --help, -h, --ajuda     Mostra esta ajuda e sai com código 0

Variáveis de ambiente:
  ANTHROPIC_API_KEY       Chave da API Anthropic para o juiz LLM (obrigatória salvo com --sem-juiz)
  JUIZ_MODELO             Modelo do juiz LLM (padrão: ${JUIZ_MODELO_PADRAO})
  CONVERSA_URL            URL padrão do servidor quando --url não for passado
  CF_ACCESS_CLIENT_ID     Opcional: Service Token do Cloudflare Access
  CF_ACCESS_CLIENT_SECRET Opcional: segredo do Cloudflare Access

Cenários fixos disponíveis (${CENARIOS_QUALIDADE.length}):
${listaCenarios}

Códigos de saída:
  0  Todos os cenários avaliados (ou do "depois", no comparativo) passaram nos critérios críticos.
  1  Algum cenário falhou, erro de argumentos ou ANTHROPIC_API_KEY ausente sem --sem-juiz.
`
}

export function parseArgs(argv) {
  const opts = {
    url: undefined,
    antesUrl: undefined,
    depoisUrl: undefined,
    antesJson: undefined,
    depoisJson: undefined,
    cenarios: [],
    nivel: 'A1',
    json: false,
    jsonArquivo: null,
    markdown: false,
    markdownArquivo: null,
    semJuiz: false,
    maxExemplos: 5,
    ajuda: false,
    erro: null,
  }

  const proximoValor = (i, flag) => {
    if (i + 1 >= argv.length || argv[i + 1].startsWith('-')) {
      opts.erro = `Flag ${flag} exige um valor.`
      return null
    }
    return argv[i + 1]
  }

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--help' || a === '-h' || a === '--ajuda') {
      opts.ajuda = true
    } else if (a === '--sem-juiz') {
      opts.semJuiz = true
    } else if (a === '--url') {
      const v = proximoValor(i, '--url')
      if (v !== null) { opts.url = v; i++ }
    } else if (a.startsWith('--url=')) {
      opts.url = a.slice('--url='.length)
    } else if (a === '--antes-url') {
      const v = proximoValor(i, '--antes-url')
      if (v !== null) { opts.antesUrl = v; i++ }
    } else if (a.startsWith('--antes-url=')) {
      opts.antesUrl = a.slice('--antes-url='.length)
    } else if (a === '--depois-url') {
      const v = proximoValor(i, '--depois-url')
      if (v !== null) { opts.depoisUrl = v; i++ }
    } else if (a.startsWith('--depois-url=')) {
      opts.depoisUrl = a.slice('--depois-url='.length)
    } else if (a === '--antes-json') {
      const v = proximoValor(i, '--antes-json')
      if (v !== null) { opts.antesJson = v; i++ }
    } else if (a.startsWith('--antes-json=')) {
      opts.antesJson = a.slice('--antes-json='.length)
    } else if (a === '--depois-json') {
      const v = proximoValor(i, '--depois-json')
      if (v !== null) { opts.depoisJson = v; i++ }
    } else if (a.startsWith('--depois-json=')) {
      opts.depoisJson = a.slice('--depois-json='.length)
    } else if (a === '--cenario') {
      const v = proximoValor(i, '--cenario')
      if (v !== null) {
        opts.cenarios.push(...v.split(',').map(x => x.trim()).filter(Boolean))
        i++
      }
    } else if (a.startsWith('--cenario=')) {
      opts.cenarios.push(...a.slice('--cenario='.length).split(',').map(x => x.trim()).filter(Boolean))
    } else if (a === '--nivel') {
      const v = proximoValor(i, '--nivel')
      if (v !== null) { opts.nivel = v.toUpperCase(); i++ }
    } else if (a.startsWith('--nivel=')) {
      opts.nivel = a.slice('--nivel='.length).toUpperCase()
    } else if (a === '--max-exemplos') {
      const v = proximoValor(i, '--max-exemplos')
      if (v !== null) { opts.maxExemplos = Number(v); i++ }
    } else if (a.startsWith('--max-exemplos=')) {
      opts.maxExemplos = Number(a.slice('--max-exemplos='.length))
    } else if (a === '--json') {
      opts.json = true
      if (i + 1 < argv.length && !argv[i + 1].startsWith('-')) {
        opts.jsonArquivo = argv[++i]
      }
    } else if (a.startsWith('--json=')) {
      opts.json = true
      opts.jsonArquivo = a.slice('--json='.length) || null
    } else if (a === '--markdown') {
      opts.markdown = true
      if (i + 1 < argv.length && !argv[i + 1].startsWith('-')) {
        opts.markdownArquivo = argv[++i]
      }
    } else if (a.startsWith('--markdown=')) {
      opts.markdown = true
      opts.markdownArquivo = a.slice('--markdown='.length) || null
    } else {
      opts.erro = `Opção desconhecida: ${a}`
    }
  }

  if (!opts.ajuda && !opts.erro) {
    if (!NIVEIS_VALIDOS.includes(opts.nivel)) {
      opts.erro = `Nível inválido "${opts.nivel}". Use: ${NIVEIS_VALIDOS.join(', ')}.`
    }
  }

  return opts
}

/** Seleciona cenários pelo id completo (`dublin-ronan`) ou id do NPC (`ronan`). */
export function selecionarCenarios(filtros) {
  if (!Array.isArray(filtros) || filtros.length === 0) return [...CENARIOS_QUALIDADE]
  const escolhidos = []
  const vistos = new Set()
  for (const bruto of filtros) {
    const chave = String(bruto).trim().toLowerCase()
    const exato = CENARIOS_QUALIDADE.find(c => c.id.toLowerCase() === chave)
    const porNpc = !exato ? CENARIOS_QUALIDADE.filter(c => c.npc.toLowerCase() === chave || `${c.cidade}/${c.npc}`.toLowerCase() === chave) : []
    const achado = exato ?? (porNpc.length === 1 ? porNpc[0] : null)
    if (!achado) {
      throw new Error(`Cenário desconhecido "${bruto}". Disponíveis: ${CENARIOS_QUALIDADE.map(c => c.id).join(', ')}.`)
    }
    if (!vistos.has(achado.id)) {
      vistos.add(achado.id)
      escolhidos.push(achado)
    }
  }
  return escolhidos
}

function emitirSaida(opts, dadosJson, textoMarkdown) {
  if (opts.jsonArquivo) writeFileSync(opts.jsonArquivo, JSON.stringify(dadosJson, null, 2) + '\n', 'utf8')
  if (opts.markdownArquivo) writeFileSync(opts.markdownArquivo, textoMarkdown, 'utf8')

  const querJsonStdout = opts.json && !opts.jsonArquivo
  const querMdStdout = (opts.markdown && !opts.markdownArquivo) || (!opts.json && !opts.markdownArquivo)

  if (querJsonStdout && !querMdStdout) {
    process.stdout.write(JSON.stringify(dadosJson, null, 2) + '\n')
  } else if (querMdStdout) {
    process.stdout.write(textoMarkdown)
  } else if (querJsonStdout) {
    process.stdout.write(JSON.stringify(dadosJson, null, 2) + '\n')
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.ajuda) {
    process.stdout.write(textoAjuda())
    return
  }
  if (opts.erro) {
    console.error(`Erro: ${opts.erro}\nUse --help para ver as opções disponíveis.`)
    process.exit(1)
  }

  // Modo comparativo a partir de arquivos JSON já salvos (sem rede nem chave)
  if (opts.antesJson || opts.depoisJson) {
    if (!opts.antesJson || !opts.depoisJson) {
      console.error('Erro: informe --antes-json e --depois-json juntos.')
      process.exit(1)
    }
    const antes = JSON.parse(readFileSync(opts.antesJson, 'utf8'))
    const depois = JSON.parse(readFileSync(opts.depoisJson, 'utf8'))
    const md = formatarComparativoMarkdown(antes, depois, { maxExemplos: opts.maxExemplos })
    emitirSaida(opts, { modo: 'comparativo', antes, depois }, md)
    process.exit(depois?.resumo?.aprovado ? 0 : 1)
  }

  const modoComparativo = Boolean(opts.antesUrl || opts.depoisUrl)
  if (modoComparativo && (!opts.antesUrl || !opts.depoisUrl)) {
    console.error('Erro: para o modo comparativo, informe --antes-url e --depois-url juntos.')
    process.exit(1)
  }

  const urlUnica = opts.url ?? (!modoComparativo ? process.env.CONVERSA_URL : undefined)
  if (!modoComparativo && !urlUnica) {
    console.error('Erro: informe --url <URL> (ou CONVERSA_URL), ou use --antes-url e --depois-url.\nUse --help para ver as opções.')
    process.exit(1)
  }

  // Valida cenários e chave do juiz ANTES de disparar chamadas ao servidor.
  let cenarios
  try {
    cenarios = selecionarCenarios(opts.cenarios)
  } catch (e) {
    console.error(`Erro: ${e instanceof Error ? e.message : String(e)}`)
    process.exit(1)
  }

  if (!opts.semJuiz && !String(process.env.ANTHROPIC_API_KEY ?? '').trim()) {
    const err = new ErroSemChaveJuiz()
    console.error(`Erro: ${err.message}`)
    process.exit(1)
  }

  try {
    if (modoComparativo) {
      const antes = await executarBateria({
        url: opts.antesUrl,
        rotulo: 'antes',
        cenarios,
        nivel: opts.nivel,
        semJuiz: opts.semJuiz,
      })
      const depois = await executarBateria({
        url: opts.depoisUrl,
        rotulo: 'depois',
        cenarios,
        nivel: opts.nivel,
        semJuiz: opts.semJuiz,
      })
      const md = formatarComparativoMarkdown(antes, depois, { maxExemplos: opts.maxExemplos })
      emitirSaida(opts, { modo: 'comparativo', antes, depois }, md)
      process.exit(depois.resumo.aprovado ? 0 : 1)
    } else {
      const execucao = await executarBateria({
        url: urlUnica,
        rotulo: 'alvo',
        cenarios,
        nivel: opts.nivel,
        semJuiz: opts.semJuiz,
      })
      const md = formatarRelatorioMarkdown(execucao)
      emitirSaida(opts, { modo: 'unico', ...execucao }, md)
      process.exit(execucao.resumo.aprovado ? 0 : 1)
    }
  } catch (e) {
    console.error(`Erro na avaliação: ${e instanceof Error ? e.message : String(e)}`)
    process.exit(1)
  }
}

const ehPrincipal = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))
if (ehPrincipal) void main()
