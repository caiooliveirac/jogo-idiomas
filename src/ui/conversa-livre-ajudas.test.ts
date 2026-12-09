// Tradutor + "Me ajuda a responder" (#724): tudo sem navegador (campo, fetch, voz e registro são stubs).
import { ic } from './icones.ts'
import { describe, expect, it } from 'vitest'
import {
  IDIOMAS_CONVERSA_UI, acharLacuna, analisarRascunho, assistenteLocal, criarAjudasConversa, criarClienteAssistente,
  criarTocadorAssistente, detectarIdioma, inserirTrecho, lembrancasDoRegistro, lerRespostaAssistenteUI, nomeCurto,
  registradorAjudas, renderAjudasHtml, renderPainelAjudasHtml, renderTradutorHtml, retornoEnsaio, tipoAtoLocal,
  type CampoRascunho, type ContextoAjudas, type FichaAjudas, type LembrancaRealUI, type PedidoAssistenteUI,
  type RespostaAssistenteUI,
} from './conversa-livre-ajudas.ts'
import { placeholderDe, renderClFormHtml, vozDe } from './conversa-livre.ts'
import { FICHAS_XIAN } from '../content/conversa/xian.ts'
import type { EventoAjuda, TurnoElegivel } from '../core/conversa/memoria-ajudas.ts'
import type { Evidencia, Fala } from '../core/conversa/tipos.ts'
import type { FabricaReconhecedor, ReconhecedorVoz } from './voz-entrada.ts'

const XIAOYUN: FichaAjudas = {
  id: 'xiaoyun', nome: 'Xiǎo Yún (小云)', cidade: 'xian', lang: 'zh',
  objetos: [{ orig: '相机', rom: 'xiàngjī', pt: 'câmera', nota: '' }], gostos: ['fotografia'], curiosidades: ['o Brasil'],
}
const FALA_NPC: Fala = { orig: '晚上我们一起去拍照吧？', rom: 'Wǎnshang wǒmen yìqǐ qù pāizhào ba?', pt: 'À noite vamos tirar fotos juntos?' }
const SUGESTAO: Fala = { orig: '我们一起拍照吧', rom: 'Wǒmen yìqǐ pāizhào ba', pt: 'Vamos tirar fotos juntos' }

function campoFake(valor = ''): CampoRascunho & { focos: number } {
  return {
    value: valor, selectionStart: null, selectionEnd: null, focos: 0,
    focus() { this.focos++ },
    setSelectionRange(a: number, b: number) { this.selectionStart = a; this.selectionEnd = b },
  }
}

type Respostas = Partial<Record<PedidoAssistenteUI['tipo'], RespostaAssistenteUI | ((p: PedidoAssistenteUI) => RespostaAssistenteUI | null) | null>>

/** Monta o controlador com stubs: `respostas` = servidor; ausente/null = servidor fora (fallback local). */
function montar(o: { valor?: string; respostas?: Respostas; lembrancas?: LembrancaRealUI[]; ficha?: FichaAjudas; fabricaVoz?: FabricaReconhecedor | null; ultimaFala?: Fala | null; sugestoes?: Fala[] } = {}) {
  const campo = campoFake(o.valor ?? '')
  const eventos: EventoAjuda[] = []
  const turnos: TurnoElegivel[] = []
  const enviados: string[] = []
  const pedidos: PedidoAssistenteUI[] = []
  const tocados: { texto: string; ritmo: number; finalidade: string }[] = []
  const conta = {
    registrarAjuda: (x: EventoAjuda | readonly EventoAjuda[]) => { eventos.push(...(Array.isArray(x) ? x : [x as EventoAjuda])) },
    registrarTurnosElegiveis: (x: TurnoElegivel | readonly TurnoElegivel[]) => { turnos.push(...(Array.isArray(x) ? x : [x as TurnoElegivel])) },
  }
  let n = 0
  const ctx = (): ContextoAjudas => ({
    conversa: 'c-1', ultimaFala: o.ultimaFala === undefined ? FALA_NPC : o.ultimaFala, historico: [{ quem: 'npc', texto: FALA_NPC.orig }],
    sugestoes: o.sugestoes ?? [SUGESTAO], lembrancas: o.lembrancas ?? [],
  })
  const aj = criarAjudasConversa({
    ficha: o.ficha ?? XIAOYUN, nivel: () => 'A1', campo, contexto: ctx,
    pedir: async p => {
      pedidos.push(p)
      const r = o.respostas?.[p.tipo]
      return typeof r === 'function' ? r(p) : (r ?? null)
    },
    registro: registradorAjudas(conta),
    enviar: t => { enviados.push(t) },
    tocar: async (texto, ritmo, finalidade) => { tocados.push({ texto, ritmo, finalidade }); return true },
    fabricaVoz: o.fabricaVoz === undefined ? null : o.fabricaVoz,
    agora: () => 1_000 + n,
    novoTurno: () => `t${++n}`,
  })
  const html = () => renderAjudasHtml(aj.estado(), { lang: (o.ficha ?? XIAOYUN).lang, nome: (o.ficha ?? XIAOYUN).nome, rascunho: campo.value })
  /** último evento com esta subação (o mesmo id pode ter evoluído de desfecho) */
  const ultimo = (sub: string) => [...eventos].reverse().find(e => e.subacao === sub)
  return { aj, campo, eventos, turnos, enviados, pedidos, tocados, html, ultimo }
}

/** Reconhecedor de voz falso: `falar` entrega uma transcrição; `negar` simula o microfone bloqueado. */
function fabricaFalsa() {
  const criados: ReconhecedorVoz[] = []
  const fabrica: FabricaReconhecedor = () => {
    const r: ReconhecedorVoz = { lang: '', interimResults: false, onresult: null, onerror: null, onend: null, start() {}, stop() { r.onend?.() } }
    criados.push(r)
    return r
  }
  return {
    fabrica, criados,
    falar(t: string) { const r = criados.at(-1)!; r.onresult?.({ results: [[{ transcript: t }]] }); r.onend?.() },
    negar() { const r = criados.at(-1)!; r.onerror?.({ error: 'not-allowed' }); r.onend?.() },
  }
}

describe('tradutor do jogador', () => {
  const TRAD: Respostas = {
    traduzir: p => ({ tipo: 'traduzir', origem: 'api', idiomaDetectado: p.origemIdioma === 'auto' ? 'pt' : p.origemIdioma, original: p.rascunho, fala: SUGESTAO }),
    simplificar: { tipo: 'simplificar', origem: 'api', fala: { orig: '一起拍照吧', rom: 'Yìqǐ pāizhào ba', pt: 'Vamos tirar foto juntos' } },
  }

  it('começa em "Detectar idioma", preserva o original e mostra hanzi + pinyin + PT com 🔊 e campo editável', async () => {
    const { aj, pedidos, html, ultimo, enviados, tocados } = montar({ respostas: TRAD })
    aj.abrirTradutor()
    expect(aj.estado().tradutor.origem).toBe('auto')
    expect(html()).toContain('<option value="auto" selected>Detectar idioma</option>')
    aj.definirOriginal('vamos tirar fotos juntos à noite')
    await aj.traduzir()
    expect(pedidos[0]).toMatchObject({ tipo: 'traduzir', origemIdioma: 'auto', rascunho: 'vamos tirar fotos juntos à noite', npc: 'xiaoyun', cidade: 'xian' })
    expect(aj.estado().tradutor.original).toBe('vamos tirar fotos juntos à noite')
    const h = html()
    expect(h).toContain('Detectado: português')
    expect(h).toContain('<span class="cl-aj-orig" lang="zh">我们一起拍照吧</span>')
    expect(h).toContain('Wǒmen yìqǐ pāizhào ba')
    expect(h).toContain('Vamos tirar fotos juntos')
    expect(h).toContain('caracteres simplificados + pinyin')
    expect(h).toContain('data-a="tr-ouvir"')
    expect(h).toContain('data-campo="tr-editar"')
    for (const b of ['Mais fácil de falar', 'Usar no rascunho', '>Enviar<', 'Descartar']) expect(h).toContain(b)
    expect(ultimo('traduzir_auto')).toMatchObject({ funcao: 'traduzir', classe: 'exposicao_forma', desfecho: 'consultou', pistaRevelada: '我们一起拍照吧' })
    await aj.ouvirTraducao()
    expect(tocados).toEqual([{ texto: '我们一起拍照吧', ritmo: 1, finalidade: 'tradutor' }])
    expect(enviados).toEqual([])
  })

  it('a escolha manual corrige a detecção e traduz de novo a partir do original', async () => {
    const { aj, pedidos, ultimo } = montar({ respostas: TRAD })
    aj.abrirTradutor()
    aj.definirOriginal('quiero sacar fotos juntos')
    await aj.traduzir()
    await aj.definirOrigem('es')
    expect(pedidos.at(-1)).toMatchObject({ tipo: 'traduzir', origemIdioma: 'es', rascunho: 'quiero sacar fotos juntos' })
    expect(ultimo('corrigir_origem')).toMatchObject({ funcao: 'traduzir', desfecho: 'consultou' })
    expect(aj.estado().tradutor.detectado).toBe('es')
    await aj.traduzir()
    expect(ultimo('traduzir_manual')).toBeTruthy()
  })

  it('"Mais fácil de falar", edição e envio só com confirmação explícita (editou → enviou no turno)', async () => {
    const { aj, campo, enviados, eventos } = montar({ respostas: TRAD })
    aj.abrirTradutor()
    aj.definirOriginal('vamos tirar fotos juntos')
    await aj.traduzir()
    await aj.simplificar()
    expect(aj.estado().tradutor.simplificada).toBe(true)
    expect(aj.estado().tradutor.previa?.orig).toBe('一起拍照吧')
    expect(eventos.some(e => e.subacao === 'simplificar')).toBe(true)
    aj.editarPrevia('我们一起拍照')
    expect(enviados).toEqual([])
    aj.enviarTraducao()
    expect(enviados).toEqual(['我们一起拍照'])
    expect(campo.value).toBe('我们一起拍照')
    const ev = [...eventos].reverse().find(e => e.subacao === 'simplificar')!
    expect(ev.desfecho).toBe('editou')
    const { ajudasDoTurno } = aj.concluirTurno('我们一起拍照')
    expect([...eventos].reverse().find(e => e.id === ev.id)!.desfecho).toBe('enviou')
    expect(ajudasDoTurno?.exposicoes).toContainEqual({ funcao: 'traduzir', texto: '我们一起拍照' })
  })

  it('"Usar no rascunho" insere sem enviar; "Descartar" registra descarte e mantém o original', async () => {
    const { aj, campo, enviados, ultimo } = montar({ respostas: TRAD })
    aj.abrirTradutor(); aj.definirOriginal('vamos tirar fotos'); await aj.traduzir()
    aj.usarNoRascunho()
    expect(campo.value).toBe('我们一起拍照吧')
    expect(campo.selectionStart).toBe('我们一起拍照吧'.length)
    expect(enviados).toEqual([])
    expect(ultimo('traduzir_auto')!.desfecho).toBe('inseriu')
    aj.abrirTradutor(); aj.definirOriginal('outra coisa'); await aj.traduzir()
    aj.descartarTraducao()
    expect(aj.estado().tradutor.original).toBe('outra coisa')
    expect(aj.estado().tradutor.previa).toBeUndefined()
    expect(ultimo('traduzir_auto')!.desfecho).toBe('descartou')
  })

  it('detecta pt, en, es, de, fr e as escritas não latinas', () => {
    expect(detectarIdioma('eu quero tirar fotos com você', 'zh')).toBe('pt')
    expect(detectarIdioma('I would like to take some photos with you', 'zh')).toBe('en')
    expect(detectarIdioma('quiero sacar fotos, gracias', 'zh')).toBe('es')
    expect(detectarIdioma('Ich möchte bitte ein Foto machen', 'zh')).toBe('de')
    expect(detectarIdioma('Je voudrais prendre une photo avec toi', 'zh')).toBe('fr')
    expect(detectarIdioma('拍照', 'zh')).toBe('zh')
    expect(detectarIdioma('写真を撮りたい', 'zh')).toBe('ja')
    expect(detectarIdioma('عايز أصوّر', 'arz')).toBe('arz')
    expect(detectarIdioma('أريد أن أصوّر', 'ar')).toBe('ar')
  })

  it('servidor fora: a tradução não é inventada, o original fica guardado e a falha é registrada', async () => {
    const { aj, eventos } = montar()
    aj.abrirTradutor(); aj.definirOriginal('quero contar da minha avó'); await aj.traduzir()
    expect(aj.estado().tradutor.previa).toBeUndefined()
    expect(aj.estado().tradutor.aviso).toContain('seu texto original ficou guardado')
    expect(aj.estado().tradutor.original).toBe('quero contar da minha avó')
    expect(eventos.find(e => e.classe === 'falha')).toMatchObject({ funcao: 'traduzir', desfecho: 'falhou' })
  })
})

describe('"Me ajuda a responder": seis ajudas próprias', () => {
  it('painel compacto com os seis botões acionáveis e a abertura registrada uma vez por turno', () => {
    const { aj, html, eventos } = montar()
    aj.abrirPainel(); aj.fecharPainel(); aj.abrirPainel()
    const h = html()
    for (const a of ['entender', 'ideias', 'falta_palavra', 'comeco', 'parecido', 'ensaiar']) expect(h).toContain(`data-ajuda="${a}"`)
    expect(h).toContain('O que Xiǎo Yún quis dizer?')
    for (const r of ['Me dá uma ideia', 'Só me falta uma palavra', 'Me dá só o começo', 'Já sei dizer algo parecido?', 'Quero ensaiar antes de falar']) expect(h).toContain(r)
    expect(h.match(/class="cl-aj-acao alvo-toque"/g)?.length).toBe(6)
    const aberturas = eventos.filter(e => e.classe === 'abertura_painel')
    expect(new Set(aberturas.map(e => e.id)).size).toBe(1)
    expect(aberturas[0]).toMatchObject({ subacao: 'abrir_painel', turno: 't1', npc: 'xiaoyun', falaMotivadora: FALA_NPC.orig })
  })

  it('1. "O que ela quis dizer?": intenção, tipo do ato e leituras quando é ambíguo (consulta de intenção)', async () => {
    const { aj, html, ultimo, campo } = montar({
      valor: '我也',
      respostas: { entender: { tipo: 'entender', origem: 'api', intencaoSocial: 'Ela está te convidando para fotografar à noite.', tipoAto: 'ambiguo', leituras: ['Convite para ir junto.', 'Pergunta se você gosta da ideia.'], espacoResposta: 'Aceitar, recusar ou propor outro horário.' } },
    })
    await aj.acionar('entender')
    const h = html()
    expect(h).toContain('Sentido em aberto')
    expect(h).toContain('Convite para ir junto.')
    expect(h).toContain('Aceitar, recusar ou propor outro horário.')
    expect(ultimo('explicar_intencao')).toMatchObject({ classe: 'consulta_intencao', funcao: 'entender' })
    expect(campo.value).toBe('我也')
    expect(aj.concluirTurno('我也去').ajudasDoTurno?.intencoesConsultadas).toEqual(['Ela está te convidando para fotografar à noite.'])
  })

  it('1b. sem servidor, o tipo do ato vem da própria fala', async () => {
    expect(tipoAtoLocal(FALA_NPC).tipo).toBe('ambiguo')
    expect(tipoAtoLocal({ orig: '你喜欢西安吗？', pt: 'Você gosta de Xi’an?' }).tipo).toBe('pergunta')
    expect(tipoAtoLocal({ orig: '一起去吧', pt: 'Vamos juntos' }).tipo).toBe('convite')
    expect(tipoAtoLocal({ orig: '哈哈，你太可爱了', pt: 'Haha, você é uma graça' }).tipo).toBe('brincadeira')
    expect(tipoAtoLocal({ orig: '今天很热。', pt: 'Hoje está quente.' }).tipo).toBe('comentario')
    const { aj, html } = montar()
    await aj.acionar('entender')
    expect(html()).toContain('À noite vamos tirar fotos juntos?')
    expect(html()).toContain('cl-aj-leituras')
  })

  it('2. "Me dá uma ideia": três intenções em PT + a 4ª autoral; escolher fixa a intenção sem revelar a forma', async () => {
    const { aj, html, campo, ultimo } = montar({ valor: '' })
    await aj.acionar('ideias')
    const h = html()
    expect(h.match(/data-a="ideia"/g)?.length).toBe(3)
    expect(h).toContain('name="autoral"')
    expect(h).not.toMatch(/[一-鿿]/)
    aj.escolherIdeia(1)
    expect(aj.estado().intencaoDoTurno).toContain('Contar algo seu')
    expect(campo.value).toBe('')
    expect(campo.focos).toBe(1)
    expect(html()).toContain('Agora tente escrever no campo.')
    aj.ideiaAutoral('dizer que eu também adoro fotografia')
    expect(ultimo('ideia_autoral')).toMatchObject({ classe: 'consulta_intencao', trechoOuIntencao: 'dizer que eu também adoro fotografia' })
    expect(campo.focos).toBe(2)
    const r = aj.concluirTurno('我也喜欢拍照')
    expect(r.ajudasDoTurno?.intencoesConsultadas).toContain('dizer que eu também adoro fotografia')
    expect(r.ajudasDoTurno?.exposicoes ?? []).toEqual([])
  })

  it('3. "Só me falta uma palavra": [tirar fotos] → 拍照 · pāizhào, inserido só no trecho, cursor logo depois', async () => {
    const { aj, campo, html, ultimo, eventos } = montar({ valor: '我也喜欢 [tirar fotos]' })
    expect(analisarRascunho(campo.value, 'zh').destaque).toBe('falta_palavra')
    await aj.acionar('falta_palavra')
    const h = html()
    expect(h).toContain('<span lang="zh">拍照</span> · <span class="cl-aj-rom">pāizhào</span>')
    expect(h).toContain('Para “tirar fotos”')
    expect(eventos.find(e => e.classe === 'falha')?.funcao).toBe('falta_palavra')
    aj.inserirPalavra(0)
    expect(campo.value).toBe('我也喜欢 拍照')
    expect(campo.selectionStart).toBe(7)
    expect(campo.selectionEnd).toBe(7)
    expect(campo.focos).toBe(1)
    expect(ultimo('inserir_palavra')).toMatchObject({ desfecho: 'inseriu', pistaRevelada: '拍照', classe: 'exposicao_forma' })
    aj.concluirTurno('我也喜欢拍照')
    expect(ultimo('inserir_palavra')!.desfecho).toBe('enviou')
  })

  it('3b. a seleção do jogador manda; a mistura com pinyin/português é achada sozinha; a API recebe o trecho', async () => {
    expect(acharLacuna('我想 tirar fotos 在这里', 'zh')).toMatchObject({ trecho: 'tirar fotos', inicio: 3, fim: 14, motivo: 'mistura' })
    expect(acharLacuna('我也喜欢拍照', 'zh', { inicio: 4, fim: 6 })).toMatchObject({ trecho: '拍照', motivo: 'selecao' })
    expect(acharLacuna('Ich möchte ___ trinken', 'de')).toMatchObject({ motivo: 'marcada' })
    expect(inserirTrecho('abc [x] def', { inicio: 4, fim: 7 }, 'Y')).toEqual({ texto: 'abc Y def', cursor: 5 })
    const campo0 = '我想 tirar fotos 在这里'
    const { aj, campo, pedidos } = montar({
      valor: campo0,
      respostas: { falta_palavra: { tipo: 'falta_palavra', origem: 'api', lacuna: 'tirar fotos', sugestoesPalavra: [{ orig: '拍照', rom: 'pāizhào', pt: 'tirar fotos' }, { orig: '照相', rom: 'zhàoxiàng', pt: 'fotografar' }] } },
    })
    campo.selectionStart = 3; campo.selectionEnd = 14
    await aj.acionar('falta_palavra')
    expect(pedidos[0].selecao).toEqual({ inicio: 3, fim: 14, texto: 'tirar fotos' })
    aj.inserirPalavra(1)
    expect(campo.value).toBe('我想 照相 在这里')
    expect(campo.selectionStart).toBe(5)
  })

  it('4. "Me dá só o começo": abertura, outra pista e frase inteira; registra até onde pediu', async () => {
    const { aj, campo, html, eventos } = montar({
      respostas: { comeco: { tipo: 'comeco', origem: 'api', passo: 1, abertura: { orig: '我们一起…', rom: 'Wǒmen yìqǐ…', pt: '' }, pistaExtra: { orig: '我们一起拍…', rom: 'Wǒmen yìqǐ pāi…', pt: '' }, fraseInteira: SUGESTAO } },
    })
    await aj.acionar('comeco')
    let h = html()
    expect(h).toContain('我们一起…')
    expect(h).toContain('Wǒmen yìqǐ…')
    for (const b of ['Tentar continuar', 'Revelar outra pista', 'Mostrar a frase inteira']) expect(h).toContain(b)
    expect(h).not.toContain('我们一起拍照吧')
    aj.comecoContinuar()
    expect(campo.value).toBe('我们一起')
    expect(campo.selectionStart).toBe(4)
    await aj.comecoPista()
    expect(html()).toContain('我们一起拍…')
    await aj.comecoInteira()
    h = html()
    expect(h).toContain('我们一起拍照吧')
    expect(h).not.toContain('Revelar outra pista')
    const subs = eventos.filter(e => e.funcao === 'comeco').map(e => e.subacao)
    expect(subs).toEqual(expect.arrayContaining(['comeco_continuar', 'comeco_pista_extra', 'comeco_frase_inteira']))
    expect([...eventos].reverse().find(e => e.subacao === 'comeco_frase_inteira')!.pistaRevelada).toBe('我们一起拍照吧')
  })

  it('4b. sem servidor, o começo sai da sugestão do morador em pistas crescentes', async () => {
    const { aj, html } = montar()
    await aj.acionar('comeco')
    expect(html()).toMatch(/我们…|我们一…/)
    await aj.comecoInteira()
    expect(html()).toContain('我们一起拍照吧')
  })

  it('5. "Já sei dizer algo parecido?" sem registro: diz a verdade e oferece aprender uma expressão nova', async () => {
    const { aj, html, ultimo } = montar({
      lembrancas: [],
      // Mesmo que o servidor "ache" algo, sem registro real na conta não se mostra lembrança.
      respostas: { parecido: p => (p.intencao ? { tipo: 'parecido', origem: 'api', encontrou: false, novaExpressao: SUGESTAO } : { tipo: 'parecido', origem: 'api', encontrou: true, lembranca: { orig: '我喜欢拍照', resumo: 'inventada' } }) },
    })
    await aj.acionar('parecido')
    const h = html()
    expect(h).toContain('Não achei no seu Caderno')
    expect(h).toContain('Aprender uma expressão nova')
    expect(h).not.toContain('我喜欢拍照')
    expect(ultimo('parecido_adaptar')).toMatchObject({ trechoOuIntencao: 'sem registro compatível' })
    await aj.aprenderNova()
    expect(html()).toContain('我们一起拍照吧')
    expect(ultimo('parecido_aprender_nova')).toMatchObject({ pistaRevelada: '我们一起拍照吧' })
  })

  it('5b. com registro real: com quem, em que situação, a frase original e a adaptação', async () => {
    const evs = [
      { item: 'zh.a1.gostar', modo: 'exposicao', npc: 'laoma', trecho: '你喜欢吃面吗？', conversa: 'c0', t: 5, onde: 'laoma', nivel: 'visto', iniciativa: 'npc', apoios: [] },
      { item: 'zh.a1.gostar', modo: 'assistida', npc: 'laoma', trecho: '我喜欢吃面', pt: 'Eu gosto de comer macarrão', conversa: 'c0', t: Date.UTC(2026, 10, 2), onde: 'laoma', nivel: 'usado', iniciativa: 'jogador', apoios: [] },
      { item: 'de.a1.mögen', modo: 'autonoma', npc: 'jonas', trecho: 'Ich mag Brezeln', conversa: 'c1', t: 9, onde: 'jonas', nivel: 'recuperado', iniciativa: 'jogador', apoios: [] },
    ] as unknown as Evidencia[]
    const lemb = lembrancasDoRegistro(evs, 'zh', id => (id === 'laoma' ? 'Lǎo Mǎ (老马)' : undefined))
    expect(lemb).toHaveLength(1)
    expect(lemb[0]).toMatchObject({ orig: '我喜欢吃面', npc: 'laoma', npcNome: 'Lǎo Mǎ (老马)', fonte: 'registro' })
    const { aj, html, campo, ultimo } = montar({
      lembrancas: lemb,
      respostas: { parecido: p => ({ tipo: 'parecido', origem: 'api', encontrou: true, lembranca: { orig: p.lembrancasReais![0].orig, pt: 'Eu gosto de comer macarrão', npcNome: 'Lǎo Mǎ (老马)', situacao: 'na barraca de macarrão', resumo: 'você usou com Lǎo Mǎ' }, adaptacao: { orig: '我也喜欢拍照', rom: 'Wǒ yě xǐhuan pāizhào', pt: 'Eu também gosto de tirar fotos' } }) },
    })
    await aj.acionar('parecido')
    const h = html()
    expect(h).toContain('<b>Lǎo Mǎ</b>')
    expect(h).toContain('na barraca de macarrão')
    expect(h).toContain('我喜欢吃面')
    expect(h).toContain('我也喜欢拍照')
    aj.parecidoUsar()
    expect(campo.value).toBe('我也喜欢拍照')
    expect(ultimo('parecido_adaptar')!.desfecho).toBe('inseriu')
    // Sem servidor, a lembrança real também aparece (fallback local só usa o registro).
    const local = assistenteLocal({ tipo: 'parecido', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1', rascunho: '我喜欢' }, XIAOYUN, { conversa: 'c', ultimaFala: null, historico: [], sugestoes: [], lembrancas: lemb })
    expect(local).toMatchObject({ encontrou: true, lembranca: { orig: '我喜欢吃面', npcNome: 'Lǎo Mǎ (老马)' } })
  })

  it('6. ensaio privado: ouvir normal/devagar, ocultar texto, gravar com retorno, repetir — sem dar o turno ao morador', async () => {
    const voz = fabricaFalsa()
    const { aj, campo, html, enviados, tocados, eventos } = montar({ valor: '我们一起拍照吧', fabricaVoz: voz.fabrica })
    await aj.acionar('ensaiar')
    let h = html()
    expect(h).toContain('Ensaio privado: Xiǎo Yún não ouve nem responde até você enviar.')
    for (const b of ['Ouvir normal', 'Ouvir devagar', 'Ocultar texto', 'Gravar', 'Repetir ensaio', 'Editar no rascunho', 'Enviar para Xiǎo Yún']) expect(h).toContain(b)
    await aj.ensaioOuvir(1)
    await aj.ensaioOuvir(0.72)
    expect(tocados.map(t => [t.ritmo, t.finalidade])).toEqual([[1, 'ensaio'], [0.72, 'ensaio']])
    aj.ensaioAlternarTexto()
    h = html()
    expect(h).toContain('Mostrar texto')
    expect(h).toContain('<span class="cl-aj-orig" lang="zh" hidden>')
    aj.ensaioGravar()
    expect(aj.estado().ensaio.gravando).toBe(true)
    expect(voz.criados[0].lang).toBe('zh-CN')
    voz.falar('我们一起拍照吧')
    expect(aj.estado().ensaio.transcricao).toBe('我们一起拍照吧')
    expect(aj.estado().ensaio.retorno).toContain('Saiu como a frase')
    expect(campo.value).toBe('我们一起拍照吧')
    aj.ensaioRepetir()
    aj.ensaioRepetir()
    expect(aj.estado().ensaio.seq).toBe(3)
    const repet = eventos.filter(e => e.subacao === 'ensaio_repetir')
    expect(new Set(repet.map(e => e.id)).size).toBe(3)
    expect(repet.map(e => e.ensaioSeq)).toEqual([1, 2, 3])
    expect(eventos.map(e => e.subacao)).toEqual(expect.arrayContaining(['ensaio_ouvir_normal', 'ensaio_ouvir_devagar', 'ensaio_ocultar_texto', 'ensaio_gravar']))
    expect(enviados).toEqual([])
    aj.ensaioEnviar()
    expect(enviados).toEqual(['我们一起拍照吧'])
    aj.concluirTurno('我们一起拍照吧')
    expect([...eventos].reverse().find(e => e.ensaioSeq === 3 && e.subacao === 'ensaio_repetir')!.desfecho).toBe('enviou')
  })

  it('6b. microfone indisponível ou negado: aviso claro, a frase e o resto do ensaio continuam', async () => {
    const sem = montar({ valor: '我们一起拍照吧', fabricaVoz: null })
    await sem.aj.acionar('ensaiar')
    sem.aj.ensaioGravar()
    let h = sem.html()
    expect(h).toContain('Microfone indisponível')
    expect(h).toContain('我们一起拍照吧')
    expect(h).toContain('Ouvir normal')
    expect(h).toContain('Editar no rascunho')
    const voz = fabricaFalsa()
    const neg = montar({ valor: '我们一起拍照吧', fabricaVoz: voz.fabrica })
    await neg.aj.acionar('ensaiar')
    neg.aj.ensaioGravar()
    voz.negar()
    h = neg.html()
    expect(neg.aj.estado().ensaio.gravando).toBe(false)
    expect(h).toContain('Microfone indisponível')
    expect(h).toContain('Ouvir devagar')
    neg.aj.ensaioEditar()
    expect(neg.campo.value).toBe('我们一起拍照吧')
    expect(neg.campo.focos).toBe(1)
    expect(neg.enviados).toEqual([])
    expect(retornoEnsaio('zh', '我们一起拍照吧', '我们拍照')).toContain('Quase lá')
  })
})

describe('adaptação ao rascunho e naturalidade', () => {
  it('vazio → ideia; misto → palavra; pronto → "Soa natural?" com tons; tudo segue acessível', () => {
    const casos: [string, string, string][] = [['', 'vazio', 'ideias'], ['我也喜欢 [tirar fotos]', 'misto', 'falta_palavra'], ['我想 tirar fotos', 'misto', 'falta_palavra'], ['我们一起拍照吧', 'pronto', 'naturalidade']]
    for (const [txt, estado, destaque] of casos) {
      expect(analisarRascunho(txt, 'zh')).toEqual({ estado, destaque })
      const { aj, html } = montar({ valor: txt })
      aj.abrirPainel()
      const h = html()
      expect(h).toContain(`data-ajuda="${destaque}" data-destaque="1"`)
      expect(h.match(/data-destaque=/g)?.length).toBe(1)
      for (const a of ['entender', 'ideias', 'falta_palavra', 'comeco', 'parecido', 'ensaiar']) expect(h).toContain(`data-ajuda="${a}"`)
      if (estado === 'pronto') for (const t of ['Soa natural para falar com Xiǎo Yún?', 'Mais casual', 'Mais educado', 'Mais direto']) expect(h).toContain(t)
      else expect(h).not.toContain('Soa natural')
    }
    expect(analisarRascunho('Ich möchte gern ein Foto machen', 'de').estado).toBe('pronto')
    expect(analisarRascunho('Ich möchte tirar fotos', 'de').destaque).toBe('falta_palavra')
  })

  it('checar naturalidade e ajustar o tom (Mais casual/educado/direto → tons do servidor); o rascunho é preservado', async () => {
    const { aj, campo, html, pedidos, ultimo } = montar({
      valor: '我们一起拍照吧',
      respostas: {
        naturalidade: p => ({
          tipo: 'naturalidade', origem: 'api', natural: true, avaliacao: 'Soa natural e simpático.',
          ...(p.tom ? { alternativasTom: [{ tom: p.tom, fala: { orig: '我们可以一起拍照吗？', rom: 'Wǒmen kěyǐ yìqǐ pāizhào ma?', pt: 'Podemos tirar fotos juntos?' }, nota: 'mais educado' }] } : {}),
        }),
        entender: { tipo: 'entender', origem: 'api', intencaoSocial: 'x' },
      },
    })
    await aj.acionar('naturalidade')
    expect(html()).toContain('Soa natural e simpático.')
    await aj.acionar('entender')
    expect(campo.value).toBe('我们一起拍照吧')
    await aj.ajustarTom('mais-educado')
    expect(pedidos.at(-1)).toMatchObject({ tipo: 'naturalidade', tom: 'mais-educado', rascunho: '我们一起拍照吧' })
    expect(html()).toContain('我们可以一起拍照吗？')
    expect(html()).toContain('data-tom="mais-educado" aria-pressed="true"')
    expect(ultimo('naturalidade_ajustar_tom')).toMatchObject({ pistaRevelada: '我们可以一起拍照吗？' })
    aj.usarSugestaoNatural()
    expect(campo.value).toBe('我们可以一起拍照吗？')
    expect(ultimo('naturalidade_ajustar_tom')!.desfecho).toBe('inseriu')
    expect(renderPainelAjudasHtml(aj.estado(), { lang: 'zh', nome: 'Xiǎo Yún (小云)', rascunho: campo.value })).toContain('data-tom="mais-informal"')
  })
})

describe('registro do turno e envio', () => {
  it('concluirTurno manda ajudasDoTurno, marca o turno elegível, promove desfechos e limpa o estado', async () => {
    const { aj, campo, turnos, eventos } = montar({ valor: '我也喜欢 [tirar fotos]' })
    aj.abrirPainel()
    await aj.acionar('falta_palavra')
    aj.inserirPalavra(0)
    campo.value = '我也喜欢摄影'
    const r = aj.concluirTurno('我也喜欢摄影')
    expect(r.turno).toBe('t1')
    expect(r.ajudasDoTurno).toEqual({ exposicoes: [{ funcao: 'falta_palavra', texto: '拍照' }] })
    expect(turnos).toEqual([{ turno: 't1', t: expect.any(Number), lang: 'zh', nivel: 'A1', conversa: 'c-1', npc: 'xiaoyun', cidade: 'xian' }])
    expect([...eventos].reverse().find(e => e.subacao === 'inserir_palavra')!.desfecho).toBe('editou')
    expect(aj.turno()).toBe('t2')
    expect(aj.estado()).toMatchObject({ painel: false, ativa: null, resultado: null })
    expect(aj.eventosDoTurno()).toEqual([])
    // Turno sem ajuda: elegível, sem ajudasDoTurno.
    expect(aj.concluirTurno('你好').ajudasDoTurno).toBeUndefined()
    expect(turnos.map(t => t.turno)).toEqual(['t1', 't2'])
  })

  it('sem métodos na conta, a memória local guarda tudo com idempotência por id', () => {
    const reg = registradorAjudas({})
    const ev: EventoAjuda = { id: 't1:ideias:abrir_painel:painel', t: 1, lang: 'zh', nivel: 'A1', conversa: 'c', turno: 't1', npc: 'xiaoyun', cidade: 'xian', falaMotivadora: '', trechoOuIntencao: '', funcao: 'ideias', subacao: 'abrir_painel', classe: 'abertura_painel', desfecho: 'consultou' }
    reg.registrarAjuda(ev)
    reg.registrarAjuda([ev, ev])
    reg.registrarTurnosElegiveis({ turno: 't1', t: 1, lang: 'zh', nivel: 'A1', conversa: 'c', npc: 'xiaoyun', cidade: 'xian' })
    expect(reg.memoria().eventos).toHaveLength(1)
    expect(reg.memoria().turnosElegiveis).toHaveLength(1)
  })
})

describe('servidor, voz e fallback offline', () => {
  it('cliente: POST /conversa/assistente; falha de rede, 5xx ou JSON ruim viram null (fallback local)', async () => {
    const chamadas: { url: string; corpo: unknown }[] = []
    const ok = criarClienteAssistente({
      api: '/api',
      fetch: (async (url: string, init?: RequestInit) => {
        chamadas.push({ url, corpo: JSON.parse(String(init?.body)) })
        if (url.endsWith('/voz')) return new Response(new Blob(['mp3']), { status: 200 })
        return new Response(JSON.stringify({ ok: true, resultado: { tipo: 'traduzir', origem: 'api', fala: SUGESTAO, idiomaDetectado: 'pt', estranho: 1 } }), { status: 200 })
      }) as typeof fetch,
    })
    const r = await ok.pedir({ tipo: 'traduzir', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1', rascunho: 'oi', origemIdioma: 'auto' })
    expect(r).toEqual({ tipo: 'traduzir', origem: 'api', fala: SUGESTAO, idiomaDetectado: 'pt' })
    expect(chamadas[0].url).toBe('/api/conversa/assistente')
    expect(await ok.voz('我们一起拍照吧', 'ensaio', { cidade: 'xian', npc: 'xiaoyun', lang: 'zh' })).toBeInstanceOf(Blob)
    expect(chamadas[1]).toEqual({ url: '/api/conversa/assistente/voz', corpo: { texto: '我们一起拍照吧', finalidade: 'ensaio', cidade: 'xian', npc: 'xiaoyun', lang: 'zh' } })
    const caiu = criarClienteAssistente({ api: '', fetch: (async () => { throw new Error('sem rede') }) as typeof fetch })
    expect(await caiu.pedir({ tipo: 'ideias', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1' })).toBeNull()
    expect(await caiu.voz('x', 'tradutor', { cidade: 'xian', npc: 'xiaoyun', lang: 'zh' })).toBeNull()
    const erro = criarClienteAssistente({ api: '', fetch: (async () => new Response('{}', { status: 503 })) as typeof fetch })
    expect(await erro.pedir({ tipo: 'ideias', cidade: 'xian', npc: 'xiaoyun', nivel: 'A1' })).toBeNull()
    expect(await erro.voz('x', 'ajuda', { cidade: 'xian', npc: 'xiaoyun', lang: 'zh' })).toBeNull()
    expect(lerRespostaAssistenteUI({ resultado: { tipo: 'comeco', abertura: { rom: 'sem orig' }, passo: 7 } }, 'comeco')).toEqual({ tipo: 'comeco', origem: 'api' })
  })

  it('tocador: ritmo devagar (0.72) sem mudar o tom e cache por texto', async () => {
    const pedidos: string[] = []
    const audio = { src: '', playbackRate: 1, preservesPitch: false, tocou: 0, async play() { this.tocou++ }, pause() {} }
    const t = criarTocadorAssistente({ buscar: async texto => { pedidos.push(texto); return new Blob(['a']) }, novoAudio: () => audio, enderecoDe: () => 'blob:1' })
    expect(await t.tocar('我们', 0.72, 'ensaio')).toBe(true)
    expect(audio).toMatchObject({ src: 'blob:1', playbackRate: 0.72, preservesPitch: true, tocou: 1 })
    expect(await t.tocar('我们', 1, 'ensaio')).toBe(true)
    expect(pedidos).toEqual(['我们'])
    const mudo = criarTocadorAssistente({ buscar: async () => null, novoAudio: () => audio })
    expect(await mudo.tocar('x', 1, 'tradutor')).toBe(false)
  })

  it('com o servidor fora, as seis ajudas ainda respondem algo honesto no aparelho', async () => {
    const { aj, html } = montar({ valor: '' })
    for (const a of ['entender', 'ideias', 'falta_palavra', 'comeco', 'parecido', 'ensaiar'] as const) {
      await aj.acionar(a)
      expect(aj.estado().resultado?.origem).toBe('local')
      expect(html().length).toBeGreaterThan(0)
    }
  })
})

describe('idiomas e direção do texto', () => {
  it('árabe: tradutor, prévia e palavra com dir="rtl" isolado; botões e PT seguem LTR', async () => {
    const fichaAr: FichaAjudas = { id: 'samira', nome: 'Samira', cidade: 'cairo', lang: 'arz' }
    const { aj, html } = montar({
      ficha: fichaAr, ultimaFala: { orig: 'عايز تيجي معانا؟', rom: 'ʕāyiz tīgi maʕāna?', pt: 'Quer vir com a gente?' }, sugestoes: [],
      respostas: { traduzir: { tipo: 'traduzir', origem: 'api', fala: { orig: 'عايز أصوّر', rom: 'ʕāyiz aṣawwar', pt: 'Quero fotografar' } } },
    })
    aj.abrirTradutor(); aj.definirOriginal('quero fotografar'); await aj.traduzir()
    const h = html()
    expect(h).toContain('<span class="cl-aj-orig" lang="arz" dir="rtl">عايز أصوّر</span>')
    expect(h).toContain('title="transliteração"')
    expect(h).toContain('class="cl-tr-editar" data-campo="tr-editar" rows="2" maxlength="300" lang="arz" dir="rtl"')
    expect(h).toContain('<span class="cl-aj-pt" lang="pt">Quero fotografar</span>')
    expect(h).not.toMatch(/<button[^>]*dir="rtl"/)
    expect(renderTradutorHtml({ aberto: true, origem: 'auto', original: '', editado: '', simplificada: false, carregando: false }, 'ar')).toContain('para árabe')
  })

  it('os sete idiomas (zh, ja, ar, arz, de, fr, en): formulário, placeholder, voz, painel e palavra offline', () => {
    expect([...IDIOMAS_CONVERSA_UI].sort()).toEqual(['ar', 'arz', 'de', 'en', 'fr', 'ja', 'zh'])
    for (const lang of IDIOMAS_CONVERSA_UI) {
      expect(placeholderDe(lang)).toMatch(/^Escreva em .+ ou português…$/)
      expect(placeholderDe(lang)).not.toContain('outro idioma')
      expect(vozDe(lang)).toMatch(/^[a-z]{2}-[A-Z]{2}$/)
      const form = renderClFormHtml(lang)
      expect(form).toContain('class="cl-traduzir alvo-toque"')
      expect(form).toContain(`<button type="submit" class="alvo-toque" aria-label="enviar">${ic('enviar')}</button>`)
      expect(form).toContain('class="cl-mic alvo-toque" data-voz-mic aria-pressed="false"')
      expect(form).toContain('/<span lang="pt">PT</span>')
      const ficha: FichaAjudas = { id: 'n', nome: 'Alex', cidade: 'c', lang }
      const painel = renderPainelAjudasHtml({ ...criarAjudasConversa({
        ficha, nivel: () => 'A2', campo: campoFake(), contexto: () => ({ conversa: 'c', ultimaFala: null, historico: [], sugestoes: [], lembrancas: [] }),
        pedir: async () => null, registro: registradorAjudas({}), enviar: () => {}, fabricaVoz: null,
      }).estado(), painel: true }, { lang, nome: 'Alex', rascunho: '' })
      expect(painel.match(/data-ajuda="/g)?.length).toBe(6)
      const local = assistenteLocal({ tipo: 'falta_palavra', cidade: 'c', npc: 'n', nivel: 'A1', rascunho: '[tirar fotos]' }, ficha, { conversa: 'c', ultimaFala: null, historico: [], sugestoes: [], lembrancas: [] })
      expect(local.sugestoesPalavra?.length, lang).toBeGreaterThan(0)
      expect(assistenteLocal({ tipo: 'ideias', cidade: 'c', npc: 'n', nivel: 'A1' }, ficha, { conversa: 'c', ultimaFala: null, historico: [], sugestoes: [], lembrancas: [] }).ideias).toHaveLength(3)
    }
    expect(vozDe('en')).toBe('en-IE')
    expect(placeholderDe('en')).toBe('Escreva em inglês ou português…')
  })

  it('nome do morador sem o parêntese; ficha real de Xi’an serve como ficha das ajudas', () => {
    expect(nomeCurto('Xiǎo Yún (小云)')).toBe('Xiǎo Yún')
    const xy = FICHAS_XIAN.xiaoyun
    const ideias = assistenteLocal({ tipo: 'ideias', cidade: xy.cidade, npc: xy.id, nivel: 'A1' }, xy, { conversa: 'c', ultimaFala: null, historico: [], sugestoes: [], lembrancas: [] })
    expect(ideias.ideias).toHaveLength(3)
    expect(ideias.ideias!.every(i => !/[一-鿿]/.test(i.titulo) || i.titulo.includes('Perguntar sobre'))).toBe(true)
  })
})

describe('regressões encontradas na revisão #734', () => {
  it('uma resposta atrasada não contamina o turno seguinte nem restaura a prévia descartada', async () => {
    let responder!: (r: RespostaAssistenteUI) => void
    const { aj, campo, eventos } = montar({ valor: '你好' })
    // A resposta assíncrona é controlada neste caso por um controlador real separado.
    const ctrl = criarAjudasConversa({
      ficha: XIAOYUN, nivel: () => 'A1', campo,
      contexto: () => ({ conversa: 'c-1', ultimaFala: FALA_NPC, historico: [], sugestoes: [], lembrancas: [] }),
      pedir: () => new Promise(resolve => { responder = resolve }),
      registro: { registrarAjuda: e => { eventos.push(...(Array.isArray(e) ? e : [e as EventoAjuda])) }, registrarTurnosElegiveis() {} },
      enviar() {}, fabricaVoz: null,
    })
    ctrl.abrirTradutor(); ctrl.definirOriginal('Eu gosto de fotos')
    const pendente = ctrl.traduzir()
    const id = ctrl.turno()
    ctrl.concluirTurno('你好')
    responder({ tipo: 'traduzir', origem: 'api', fala: SUGESTAO })
    await pendente
    expect(ctrl.turno()).not.toBe(id)
    expect(ctrl.estado().tradutor.previa).toBeUndefined()
    expect(eventos).toHaveLength(0)
    expect(aj.estado().painel).toBe(false)
  })
  it('apagar toda a edição não envia a tradução antiga; fechar e reabrir conserva a prévia', async () => {
    const { aj, enviados } = montar({ respostas: { traduzir: { tipo: 'traduzir', origem: 'api', fala: SUGESTAO } } })
    aj.abrirTradutor(); aj.definirOriginal('vamos juntos'); await aj.traduzir()
    aj.fecharTradutor(); aj.abrirTradutor()
    expect(aj.estado().tradutor.previa).toEqual(SUGESTAO)
    aj.editarPrevia('')
    aj.enviarTraducao()
    expect(enviados).toEqual([])
  })
})
