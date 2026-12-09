#!/usr/bin/env node
// Diagnóstico dos logs JSONL e contas de produção da conversa livre (#819 / #833).
// Lê os últimos N dias (padrão 7) de <dados>/log/YYYY-MM-DD.jsonl e <dados>/contas/*.json.
// Uso: node scripts/diagnostico-conversa.mjs [--dados /var/www/jogo/dados] [--dias 7] [--ate YYYY-MM-DD] [--json]
import { accessSync, constants, existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PADRAO_DADOS = '/var/www/jogo/dados'
const PADRAO_DIAS = 7
const DIA_RE = /^\d{4}-\d{2}-\d{2}$/

/** Gera lista ascendente dos últimos `dias` dias UTC terminando em `ate` (inclusive). */
export function ultimosDias(ate, dias = PADRAO_DIAS) {
  const n = Math.max(1, Math.floor(Number(dias) || PADRAO_DIAS))
  const [ano, mes, dia] = ate.split('-').map(Number)
  const base = Date.UTC(ano, mes - 1, dia)
  const out = []
  for (let i = n - 1; i >= 0; i--) {
    out.push(new Date(base - i * 86_400_000).toISOString().slice(0, 10))
  }
  return out
}

function criarContadoresEscopo() {
  return {
    chamadas: 0,
    ok: 0,
    custoUsd: 0,
    falhas: {
      tetoDiario: 0,
      erroApi: 0,
      abortado: 0,
      recusa: 0,
      parse: 0,
      recusaOuParse: 0,
      total: 0,
    },
    errosApiDetalhes: {},
    porEsforco: {},
  }
}

function registrarFalha(alvo, motivo, detalheErro = '') {
  alvo.falhas.total++
  if (motivo === 'teto-diario') alvo.falhas.tetoDiario++
  else if (motivo === 'abortado') alvo.falhas.abortado++
  else if (motivo === 'recusa') { alvo.falhas.recusa++; alvo.falhas.recusaOuParse++ }
  else if (motivo === 'parse') { alvo.falhas.parse++; alvo.falhas.recusaOuParse++ }
  else {
    alvo.falhas.erroApi++
    const chave = normalizarErroApi(detalheErro)
    alvo.errosApiDetalhes[chave] = (alvo.errosApiDetalhes[chave] ?? 0) + 1
  }
}

function normalizarErroApi(erro) {
  const limpo = String(erro || 'desconhecido').trim().replace(/\s+/g, ' ')
  const m = limpo.match(/^(\d{3})\s+(.+)/)
  if (m) return `HTTP ${m[1]}: ${m[2].slice(0, 60)}`
  return limpo.slice(0, 80)
}

/**
 * Classifica uma linha do log JSONL.
 * Exclui explicitamente registros de TTS, STT e voz legacy para nunca misturar
 * `erro: 'teto-diario'` de áudio com turnos de conversa LLM.
 */
export function classificarLinhaLog(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null
  if (obj.tipo === 'tts' || obj.tipo === 'stt' || obj.voz !== undefined || obj.vozCaracteres !== undefined) {
    return { categoria: 'audio' }
  }
  const ehAssistente = typeof obj.assistente === 'string' && obj.assistente.length > 0
  const ehConversa = !ehAssistente && (
    typeof obj.npc === 'string' ||
    typeof obj.custoUsd === 'number' ||
    typeof obj.ok === 'boolean' ||
    typeof obj.erro === 'string'
  )
  if (!ehAssistente && !ehConversa) return { categoria: 'outro' }

  const escopo = ehAssistente ? 'assistente' : 'conversa'
  const custoUsd = Number.isFinite(Number(obj.custoUsd)) && Number(obj.custoUsd) > 0 ? Number(obj.custoUsd) : 0
  const ts = Number.isFinite(Number(obj.t)) ? Number(obj.t) : null
  const npc = typeof obj.npc === 'string' && obj.npc ? obj.npc : '(desconhecido)'
  const esforco = typeof obj.esforco === 'string' && obj.esforco ? obj.esforco : null
  const acao = ehAssistente ? obj.assistente : null

  let resultado = 'ok'
  let detalheErro = ''
  if (typeof obj.erro === 'string' && obj.erro.length > 0) {
    if (obj.erro === 'teto-diario') resultado = 'teto-diario'
    else if (obj.erro === 'abortado') resultado = 'abortado'
    else { resultado = 'erro-api'; detalheErro = obj.erro }
  } else if (obj.ok === true) {
    resultado = 'ok'
  } else if (obj.ok === false || obj.stop === 'refusal') {
    resultado = obj.stop === 'refusal' ? 'recusa' : 'parse'
  } else {
    resultado = 'parse'
  }

  return { categoria: 'llm', escopo, acao, npc, esforco, custoUsd, ts, resultado, detalheErro }
}

function acumularEscopo(alvo, item) {
  alvo.chamadas++
  alvo.custoUsd += item.custoUsd
  if (item.esforco) alvo.porEsforco[item.esforco] = (alvo.porEsforco[item.esforco] ?? 0) + 1
  if (item.resultado === 'ok') alvo.ok++
  else registrarFalha(alvo, item.resultado, item.detalheErro)
}

function analisarContas(dirDados, inicioJanelaMs, fimJanelaMs) {
  const dirContas = join(dirDados, 'contas')
  const resultado = {
    dirExiste: existsSync(dirContas),
    arquivosLidos: 0,
    arquivosInvalidos: 0,
    totalContas: 0,
    contasComTurnos: 0,
    totais: { conversas: 0, turnos: 0, turnosLocais: 0, turnosApi: 0, fracaoLocal: 0, custoUsd: 0 },
    totaisJanela: { conversas: 0, turnos: 0, turnosLocais: 0, turnosApi: 0, fracaoLocal: 0, custoUsd: 0 },
    contas: [],
  }
  if (!resultado.dirExiste) return resultado

  const arquivos = readdirSync(dirContas).filter(f => f.endsWith('.json')).sort()
  for (const arq of arquivos) {
    let raw
    try {
      raw = JSON.parse(readFileSync(join(dirContas, arq), 'utf8'))
    } catch {
      resultado.arquivosInvalidos++
      continue
    }
    resultado.arquivosLidos++
    if (!raw || typeof raw !== 'object') {
      resultado.arquivosInvalidos++
      continue
    }

    const id = typeof raw.id === 'string' && raw.id ? raw.id : arq.replace(/\.json$/, '')
    const conversas = Array.isArray(raw.partida?.conversas) ? raw.partida.conversas : []
    const aparelhos = Array.isArray(raw.aparelhos)
      ? [...new Set(raw.aparelhos.map(a => a?.nome).filter(Boolean))]
      : []

    let turnos = 0
    let turnosLocais = 0
    let custoUsd = 0
    let turnosJanela = 0
    let turnosLocaisJanela = 0
    let custoUsdJanela = 0
    let conversasJanela = 0
    let ultimaAtividade = Number(raw.criada) || 0

    for (const c of conversas) {
      const t = Math.max(0, Number(c?.turnos) || 0)
      const tl = Math.min(t, Math.max(0, Number(c?.turnosLocais) || 0))
      const usd = Math.max(0, Number(c?.custoUsd) || 0)
      const fim = Number(c?.fim) || Number(c?.inicio) || 0
      if (fim > ultimaAtividade) ultimaAtividade = fim
      turnos += t
      turnosLocais += tl
      custoUsd += usd
      if (fim >= inicioJanelaMs && fim <= fimJanelaMs) {
        conversasJanela++
        turnosJanela += t
        turnosLocaisJanela += tl
        custoUsdJanela += usd
      }
    }

    const turnosApi = Math.max(0, turnos - turnosLocais)
    const fracaoLocal = turnos > 0 ? turnosLocais / turnos : 0
    const turnosApiJanela = Math.max(0, turnosJanela - turnosLocaisJanela)
    const fracaoLocalJanela = turnosJanela > 0 ? turnosLocaisJanela / turnosJanela : 0

    resultado.totalContas++
    if (turnos > 0) resultado.contasComTurnos++
    resultado.totais.conversas += conversas.length
    resultado.totais.turnos += turnos
    resultado.totais.turnosLocais += turnosLocais
    resultado.totais.turnosApi += turnosApi
    resultado.totais.custoUsd += custoUsd

    resultado.totaisJanela.conversas += conversasJanela
    resultado.totaisJanela.turnos += turnosJanela
    resultado.totaisJanela.turnosLocais += turnosLocaisJanela
    resultado.totaisJanela.turnosApi += turnosApiJanela
    resultado.totaisJanela.custoUsd += custoUsdJanela

    resultado.contas.push({
      id,
      aparelhos,
      ultimaAtividade,
      conversas: conversas.length,
      turnos,
      turnosLocais,
      turnosApi,
      fracaoLocal,
      custoUsd,
      janela: {
        conversas: conversasJanela,
        turnos: turnosJanela,
        turnosLocais: turnosLocaisJanela,
        turnosApi: turnosApiJanela,
        fracaoLocal: fracaoLocalJanela,
        custoUsd: custoUsdJanela,
      },
    })
  }

  resultado.totais.fracaoLocal = resultado.totais.turnos > 0
    ? resultado.totais.turnosLocais / resultado.totais.turnos
    : 0
  resultado.totaisJanela.fracaoLocal = resultado.totaisJanela.turnos > 0
    ? resultado.totaisJanela.turnosLocais / resultado.totaisJanela.turnos
    : 0
  resultado.contas.sort((a, b) => b.turnos - a.turnos || b.ultimaAtividade - a.ultimaAtividade || a.id.localeCompare(b.id))
  return resultado
}

function detectarSuspeitas({ porDia, horas, timestampsLlm, porNpcDia, porNpcTotal }) {
  const suspeitas = []

  // 1. Picos de volume por hora UTC
  const horasAtivas = [...horas.values()].filter(h => h.chamadas > 0)
  const mediaPorHora = horasAtivas.length
    ? horasAtivas.reduce((s, h) => s + h.chamadas, 0) / horasAtivas.length
    : 0
  for (const h of [...horas.values()].sort((a, b) => b.chamadas - a.chamadas)) {
    if (h.chamadas >= 30 || (h.chamadas >= 15 && mediaPorHora > 0 && h.chamadas >= mediaPorHora * 3)) {
      suspeitas.push({
        tipo: 'pico-horario',
        descricao: `Pico em ${h.chave} UTC: ${h.chamadas} chamadas (${h.conversa} conversa, ${h.assistente} assistente, US$ ${h.custoUsd.toFixed(4)}; média das horas ativas: ${mediaPorHora.toFixed(1)}/h).`,
      })
    }
  }

  // 2. Rajadas curtas (<= 5 minutos com >= 20 chamadas)
  if (timestampsLlm.length >= 20) {
    const ordenado = [...timestampsLlm].sort((a, b) => a - b)
    let melhorJanela = { count: 0, inicio: 0, fim: 0 }
    let ini = 0
    for (let fim = 0; fim < ordenado.length; fim++) {
      while (ordenado[fim] - ordenado[ini] > 5 * 60_000) ini++
      const count = fim - ini + 1
      if (count > melhorJanela.count) {
        melhorJanela = { count, inicio: ordenado[ini], fim: ordenado[fim] }
      }
    }
    if (melhorJanela.count >= 20) {
      const durSeg = Math.max(1, Math.round((melhorJanela.fim - melhorJanela.inicio) / 1000))
      const quando = new Date(melhorJanela.inicio).toISOString().replace('T', ' ').slice(0, 19)
      suspeitas.push({
        tipo: 'rajada-curta',
        descricao: `Rajada automatizada provável: ${melhorJanela.count} chamadas em ${durSeg}s a partir de ${quando} UTC.`,
      })
    }
  }

  // 3. Concentração anômala em um único NPC no mesmo dia
  for (const [dia, mapaNpc] of porNpcDia.entries()) {
    const totalDia = [...mapaNpc.values()].reduce((s, v) => s + v.chamadas, 0)
    if (totalDia < 20) continue
    for (const [npc, stats] of mapaNpc.entries()) {
      const frac = stats.chamadas / totalDia
      if (stats.chamadas >= 20 && frac >= 0.6) {
        suspeitas.push({
          tipo: 'concentracao-npc',
          descricao: `Concentração em ${dia}: NPC "${npc}" recebeu ${stats.chamadas}/${totalDia} chamadas (${(frac * 100).toFixed(0)}%, US$ ${stats.custoUsd.toFixed(4)}).`,
        })
      }
    }
  }

  // 4. Dias com teto diário atingido ou gasto elevado (e quem puxou o gasto)
  for (const d of porDia) {
    const tetoHits = d.conversa.falhas.tetoDiario + d.assistente.falhas.tetoDiario
    const totalUsd = d.conversa.custoUsd + d.assistente.custoUsd
    if (tetoHits > 0 || totalUsd >= 3) {
      const fracAssist = totalUsd > 0 ? (d.assistente.custoUsd / totalUsd) * 100 : 0
      const detalheTeto = tetoHits > 0
        ? `${tetoHits} bloqueios por teto-diario (${d.conversa.falhas.tetoDiario} conversa, ${d.assistente.falhas.tetoDiario} assistente)`
        : 'gasto >= US$ 3,00'
      suspeitas.push({
        tipo: 'pressao-teto',
        descricao: `${d.dia}: ${detalheTeto}; gasto US$ ${totalUsd.toFixed(4)} (conversa US$ ${d.conversa.custoUsd.toFixed(4)}, assistente US$ ${d.assistente.custoUsd.toFixed(4)} = ${fracAssist.toFixed(0)}%).`,
      })
    }
  }

  // 5. NPC com volume acumulado muito alto no período
  const topNpcs = [...porNpcTotal.entries()].sort((a, b) => b[1].chamadas - a[1].chamadas)
  const totalConv = topNpcs.reduce((s, [, v]) => s + v.chamadas, 0)
  if (topNpcs.length && totalConv >= 50) {
    const [npc, stats] = topNpcs[0]
    const frac = stats.chamadas / totalConv
    if (stats.chamadas >= 40 && frac >= 0.5) {
      suspeitas.push({
        tipo: 'npc-dominante-periodo',
        descricao: `NPC "${npc}" concentrou ${stats.chamadas}/${totalConv} chamadas de conversa no período (${(frac * 100).toFixed(0)}%), possível alvo de bateria de teste.`,
      })
    }
  }

  return suspeitas
}

/**
 * Executa o diagnóstico completo sobre `<dirDados>/log/YYYY-MM-DD.jsonl` e `<dirDados>/contas/*.json`.
 */
export function diagnosticarDados(opts = {}) {
  const dirDados = resolve(opts.dados ?? process.env.CONVERSA_DADOS ?? PADRAO_DADOS)
  const diasCount = Math.max(1, Math.floor(Number(opts.dias) || PADRAO_DIAS))
  const ate = opts.ate && DIA_RE.test(opts.ate) ? opts.ate : new Date().toISOString().slice(0, 10)
  const janela = ultimosDias(ate, diasCount)

  if (!existsSync(dirDados) || !statSync(dirDados).isDirectory()) {
    throw new Error(`Diretório de dados indisponível: ${dirDados}`)
  }
  accessSync(dirDados, constants.R_OK)

  const dirLog = join(dirDados, 'log')
  const conversa = criarContadoresEscopo()
  const assistente = criarContadoresEscopo()
  const assistentePorAcao = {}
  const porNpcTotal = new Map()
  const porNpcDia = new Map()
  const horas = new Map()
  const timestampsLlm = []

  let arquivosLogEncontrados = 0
  let linhasLidas = 0
  let linhasInvalidas = 0
  let linhasAudioIgnoradas = 0
  const logsForaDaJanela = []

  if (existsSync(dirLog)) {
    const conjuntoJanela = new Set(janela)
    for (const arq of readdirSync(dirLog).filter(f => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(f)).sort()) {
      const diaArq = arq.slice(0, 10)
      if (!conjuntoJanela.has(diaArq)) logsForaDaJanela.push(diaArq)
    }
  }

  const porDia = janela.map(dia => {
    const dConv = criarContadoresEscopo()
    const dAssist = criarContadoresEscopo()
    const arq = join(dirLog, `${dia}.jsonl`)
    const npcDia = new Map()
    porNpcDia.set(dia, npcDia)

    if (existsSync(arq)) {
      arquivosLogEncontrados++
      const linhas = readFileSync(arq, 'utf8').split('\n')
      for (const bruta of linhas) {
        if (!bruta.trim()) continue
        linhasLidas++
        let parsed
        try { parsed = JSON.parse(bruta) } catch { linhasInvalidas++; continue }
        const item = classificarLinhaLog(parsed)
        if (!item) { linhasInvalidas++; continue }
        if (item.categoria === 'audio') { linhasAudioIgnoradas++; continue }
        if (item.categoria !== 'llm') continue

        if (item.escopo === 'conversa') {
          acumularEscopo(conversa, item)
          acumularEscopo(dConv, item)
          const curTotal = porNpcTotal.get(item.npc) ?? { chamadas: 0, ok: 0, falhas: 0, custoUsd: 0 }
          curTotal.chamadas++
          if (item.resultado === 'ok') curTotal.ok++
          else curTotal.falhas++
          curTotal.custoUsd += item.custoUsd
          porNpcTotal.set(item.npc, curTotal)

          const curDia = npcDia.get(item.npc) ?? { chamadas: 0, custoUsd: 0 }
          curDia.chamadas++
          curDia.custoUsd += item.custoUsd
          npcDia.set(item.npc, curDia)
        } else {
          acumularEscopo(assistente, item)
          acumularEscopo(dAssist, item)
          const ac = assistentePorAcao[item.acao] ?? { chamadas: 0, ok: 0, falhas: 0, custoUsd: 0 }
          ac.chamadas++
          if (item.resultado === 'ok') ac.ok++
          else ac.falhas++
          ac.custoUsd += item.custoUsd
          assistentePorAcao[item.acao] = ac
        }

        if (item.ts !== null) {
          timestampsLlm.push(item.ts)
          const dt = new Date(item.ts)
          const chaveHora = `${dt.toISOString().slice(0, 10)} ${String(dt.getUTCHours()).padStart(2, '0')}h`
          const h = horas.get(chaveHora) ?? { chave: chaveHora, chamadas: 0, conversa: 0, assistente: 0, custoUsd: 0 }
          h.chamadas++
          if (item.escopo === 'conversa') h.conversa++
          else h.assistente++
          h.custoUsd += item.custoUsd
          horas.set(chaveHora, h)
        }
      }
    }

    return {
      dia,
      conversa: dConv,
      assistente: dAssist,
      totalUsd: dConv.custoUsd + dAssist.custoUsd,
    }
  })

  const inicioJanelaMs = Date.parse(`${janela[0]}T00:00:00.000Z`)
  const fimJanelaMs = Date.parse(`${janela[janela.length - 1]}T23:59:59.999Z`)
  const contas = analisarContas(dirDados, inicioJanelaMs, fimJanelaMs)
  const suspeitas = detectarSuspeitas({ porDia, horas, timestampsLlm, porNpcDia, porNpcTotal })

  const npcsOrdenados = [...porNpcTotal.entries()]
    .map(([npc, s]) => ({ npc, ...s }))
    .sort((a, b) => b.chamadas - a.chamadas || a.npc.localeCompare(b.npc))

  return {
    dirDados,
    janela: { inicio: janela[0], fim: janela[janela.length - 1], dias: janela.length },
    logs: {
      dirExiste: existsSync(dirLog),
      arquivosEncontrados: arquivosLogEncontrados,
      logsForaDaJanela,
      linhasLidas,
      linhasInvalidas,
      linhasAudioIgnoradas,
      conversa,
      assistente: { ...assistente, porAcao: assistentePorAcao },
      totalUsd: conversa.custoUsd + assistente.custoUsd,
      porDia,
      topNpcs: npcsOrdenados.slice(0, 12),
    },
    suspeitas,
    contas,
  }
}

const pct = (num, den) => (den > 0 ? `${((num / den) * 100).toFixed(1)}%` : '0.0%')
const usd = n => `US$ ${Number(n || 0).toFixed(4)}`

/** Formata o relatório em português claro para leitura humana e colagem em issue/PR. */
export function formatarRelatorio(diag) {
  const L = []
  const { logs, contas, suspeitas, janela } = diag
  const conv = logs.conversa
  const ass = logs.assistente

  L.push(`=== Diagnóstico da conversa livre (${janela.inicio} a ${janela.fim}, ${janela.dias} dias) ===`)
  L.push(`Diretório de dados: ${diag.dirDados}`)
  L.push(`Arquivos de log na janela: ${logs.arquivosEncontrados}/${janela.dias} · linhas lidas: ${logs.linhasLidas} (áudio/TTS/STT ignoradas: ${logs.linhasAudioIgnoradas}, inválidas: ${logs.linhasInvalidas})`)
  if (logs.logsForaDaJanela.length) {
    L.push(`Obs.: existem ${logs.logsForaDaJanela.length} arquivo(s) de log fora da janela (${logs.logsForaDaJanela[0]} .. ${logs.logsForaDaJanela[logs.logsForaDaJanela.length - 1]}).`)
  }
  L.push('')

  L.push('1. Resumo dos logs LLM (conversa vs assistente)')
  L.push(`- Conversa com NPCs: ${conv.chamadas} chamadas · ${conv.ok} ok (${pct(conv.ok, conv.chamadas)}) · ${conv.falhas.total} falhas · gasto ${usd(conv.custoUsd)}`)
  L.push(`  • Falhas conversa: teto-diario=${conv.falhas.tetoDiario}, erro HTTP/API=${conv.falhas.erroApi}, abortado=${conv.falhas.abortado}, recusa/parse=${conv.falhas.recusaOuParse} (recusa=${conv.falhas.recusa}, parse=${conv.falhas.parse})`)
  L.push(`- Assistente (tradutor/ajudas): ${ass.chamadas} chamadas · ${ass.ok} ok (${pct(ass.ok, ass.chamadas)}) · ${ass.falhas.total} falhas · gasto ${usd(ass.custoUsd)}`)
  L.push(`  • Falhas assistente: teto-diario=${ass.falhas.tetoDiario}, erro HTTP/API=${ass.falhas.erroApi}, abortado=${ass.falhas.abortado}, recusa/parse=${ass.falhas.recusaOuParse}`)
  const acoes = Object.entries(ass.porAcao).sort((a, b) => b[1].chamadas - a[1].chamadas)
  if (acoes.length) {
    L.push(`  • Por ação: ${acoes.map(([k, v]) => `${k}=${v.chamadas} (${usd(v.custoUsd)})`).join(', ')}`)
  }
  L.push(`- Gasto total combinado: ${usd(logs.totalUsd)} (conversa ${pct(conv.custoUsd, logs.totalUsd)} · assistente ${pct(ass.custoUsd, logs.totalUsd)})`)
  L.push('')

  L.push('2. Gasto e falhas por dia')
  L.push('Data       | Conv ok/tot | Falhas conv (teto/api/abort/rec) | Conv USD   | Assist ok/tot | Assist USD | Total USD')
  L.push('-----------+-------------+----------------------------------+------------+---------------+------------+-----------')
  for (const d of logs.porDia) {
    const fc = d.conversa.falhas
    const falhasTxt = `${fc.total} (${fc.tetoDiario}/${fc.erroApi}/${fc.abortado}/${fc.recusaOuParse})`
    L.push(
      `${d.dia} | ${`${d.conversa.ok}/${d.conversa.chamadas}`.padEnd(11)} | ${falhasTxt.padEnd(32)} | ${d.conversa.custoUsd.toFixed(4).padStart(10)} | ${`${d.assistente.ok}/${d.assistente.chamadas}`.padEnd(13)} | ${d.assistente.custoUsd.toFixed(4).padStart(10)} | ${d.totalUsd.toFixed(4).padStart(9)}`,
    )
  }
  L.push('')

  if (logs.topNpcs.length) {
    L.push('3. NPCs mais acionados nos logs (conversa)')
    for (const n of logs.topNpcs.slice(0, 8)) {
      L.push(`- ${n.npc}: ${n.chamadas} chamadas (${n.ok} ok, ${n.falhas} falhas) · ${usd(n.custoUsd)}`)
    }
    L.push('')
  }

  const errosConv = Object.entries(conv.errosApiDetalhes).sort((a, b) => b[1] - a[1])
  const errosAss = Object.entries(ass.errosApiDetalhes).sort((a, b) => b[1] - a[1])
  if (errosConv.length || errosAss.length) {
    L.push('4. Detalhamento de erros HTTP/API')
    for (const [msg, qtd] of errosConv.slice(0, 6)) L.push(`- [conversa] ${qtd}x ${msg}`)
    for (const [msg, qtd] of errosAss.slice(0, 6)) L.push(`- [assistente] ${qtd}x ${msg}`)
    L.push('')
  }

  L.push('5. Suspeitas de picos ou testes batendo em produção')
  if (suspeitas.length) {
    for (const s of suspeitas) L.push(`- [${s.tipo}] ${s.descricao}`)
  } else {
    L.push('- Nenhuma suspeita de pico, rajada ou teste automatizado detectada na janela analisada.')
  }
  L.push('')

  L.push('6. Contas (contas/*.json) — turnos vs turnosLocais')
  if (!contas.dirExiste) {
    L.push('- Diretório contas/ não encontrado.')
  } else {
    L.push(`- Contas lidas: ${contas.totalContas} (${contas.contasComTurnos} com turnos; inválidas: ${contas.arquivosInvalidos})`)
    L.push(`- Total geral: ${contas.totais.turnos} turnos (${contas.totais.turnosApi} via API, ${contas.totais.turnosLocais} locais = ${pct(contas.totais.turnosLocais, contas.totais.turnos)} local) · ${contas.totais.conversas} conversas · ${usd(contas.totais.custoUsd)}`)
    L.push(`- Na janela (${janela.inicio} a ${janela.fim}): ${contas.totaisJanela.turnos} turnos (${contas.totaisJanela.turnosApi} via API, ${contas.totaisJanela.turnosLocais} locais = ${pct(contas.totaisJanela.turnosLocais, contas.totaisJanela.turnos)} local)`)
    const comTurnos = contas.contas.filter(c => c.turnos > 0)
    if (comTurnos.length) {
      L.push('- Por conta (ordenado por turnos):')
      for (const c of comTurnos.slice(0, 15)) {
        const ap = c.aparelhos.length ? ` [${c.aparelhos.join(', ')}]` : ''
        const j = c.janela.turnos > 0
          ? ` | últimos ${janela.dias}d: ${c.janela.turnosLocais}/${c.janela.turnos} locais (${pct(c.janela.turnosLocais, c.janela.turnos)})`
          : ''
        L.push(`  • ${c.id}${ap}: ${c.turnosLocais}/${c.turnos} locais (${pct(c.turnosLocais, c.turnos)}) em ${c.conversas} conversas · ${usd(c.custoUsd)}${j}`)
      }
    }
  }

  return L.join('\n')
}

export function parseArgs(argv) {
  const opts = { dados: process.env.CONVERSA_DADOS ?? PADRAO_DADOS, dias: PADRAO_DIAS, ate: undefined, json: false, ajuda: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--ajuda' || a === '-h') opts.ajuda = true
    else if (a === '--json') opts.json = true
    else if (a === '--dados' && argv[i + 1]) opts.dados = argv[++i]
    else if (a.startsWith('--dados=')) opts.dados = a.slice('--dados='.length)
    else if (a === '--dias' && argv[i + 1]) opts.dias = Number(argv[++i])
    else if (a.startsWith('--dias=')) opts.dias = Number(a.slice('--dias='.length))
    else if (a === '--ate' && argv[i + 1]) opts.ate = argv[++i]
    else if (a.startsWith('--ate=')) opts.ate = a.slice('--ate='.length)
  }
  return opts
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.ajuda) {
    console.log('Uso: node scripts/diagnostico-conversa.mjs [--dados /var/www/jogo/dados] [--dias 7] [--ate YYYY-MM-DD] [--json]')
    return
  }
  try {
    const diag = diagnosticarDados(opts)
    console.log(opts.json ? JSON.stringify(diag, null, 2) : formatarRelatorio(diag))
  } catch (e) {
    console.error(`Erro no diagnóstico: ${e instanceof Error ? e.message : String(e)}`)
    console.error('Passe --dados <caminho> ou defina CONVERSA_DADOS apontando para um diretório legível de produção.')
    process.exit(1)
  }
}

const ehPrincipal = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))
if (ehPrincipal) main()
