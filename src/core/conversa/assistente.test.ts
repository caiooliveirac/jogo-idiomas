// Testes unitários determinísticos (sem rede, sem DOM) do núcleo do Assistente de Conversa Livre.
import { describe, expect, it } from 'vitest'
import { curriculoZh } from '../../content/curriculo/zh.ts'
import { LAO_MA, XIAO_YUN } from '../../content/conversa/xian.ts'
import { saveWord, emptyVocabStore } from '../vocab.ts'
import { livroVazio, registrarNoLivro } from './livro.ts'
import { memoriaVazia, registroVazio } from './motor.ts'
import {
  ACOES_AJUDA,
  ESQUEMA_ASSISTENTE,
  IDIOMAS_SUPORTADOS,
  alternarTextoOcultoEnsaio,
  apoioEscritaIdioma,
  avaliarNaturalidadeLocal,
  avaliarTranscricaoEnsaio,
  buscarMemoriaReal,
  classificarRascunho,
  comecoLocal,
  criarEstadoEnsaio,
  definirMicrofoneEnsaio,
  definirVelocidadeEnsaio,
  detectarIdiomaOrigem,
  editarFalaEnsaio,
  encerrarEnsaio,
  entenderLocal,
  executarAssistenteLocal,
  extrairAlvoLacuna,
  faltaPalavraLocal,
  formatarFalaCurta,
  ideiasLocal,
  inserirNaLacuna,
  lerRespostaAssistente,
  montarPromptAssistente,
  normalizarFalaParaIdioma,
  registrarEscutaEnsaio,
  registrarTranscricaoEnsaio,
  reiniciarTentativaEnsaio,
  traduzirLocal,
  type AcaoLlmAssistente,
  type PedidoAssistente,
} from './assistente.ts'
import type { Evidencia } from './tipos.ts'

const AGORA = new Date('2026-12-08T18:00:00Z').getTime()
const DIA = 86_400_000

describe('1. Apoio de escrita por idioma (7 idiomas)', () => {
  it('devolve escrita, romanização, direção RTL e camadas corretas para todos os 7 idiomas', () => {
    const zh = apoioEscritaIdioma('zh')
    expect(zh.escrita).toContain('simplificados')
    expect(zh.usaRomanizacao).toBe(true)
    expect(zh.rotuloRomanizacao).toContain('pinyin')
    expect(zh.temTons).toBe(true)
    expect(zh.direcao).toBe('ltr')
    expect(zh.camadas).toEqual(['orig', 'rom', 'pt'])

    const ja = apoioEscritaIdioma('ja')
    expect(ja.escrita).toContain('kanji')
    expect(ja.usaRomanizacao).toBe(true)
    expect(ja.rotuloRomanizacao).toContain('romaji')
    expect(ja.direcao).toBe('ltr')
    expect(ja.camadas).toEqual(['orig', 'rom', 'pt'])

    for (const arLang of ['arz', 'ar'] as const) {
      const ar = apoioEscritaIdioma(arLang)
      expect(ar.escrita).toContain('árabe')
      expect(ar.usaRomanizacao).toBe(true)
      expect(ar.rotuloRomanizacao).toContain('transliteração')
      expect(ar.direcao).toBe('rtl')
      expect(ar.camadas).toEqual(['orig', 'rom', 'pt'])
    }

    for (const latLang of ['de', 'fr', 'en'] as const) {
      const lat = apoioEscritaIdioma(latLang)
      expect(lat.escrita).toContain('latina')
      expect(lat.usaRomanizacao).toBe(false)
      expect(lat.rotuloRomanizacao).toBe('')
      expect(lat.direcao).toBe('ltr')
      expect(lat.camadas).toEqual(['orig', 'pt'])
    }
  })

  it('normaliza fala zerando rom em idiomas latinos e formata rótulo curto', () => {
    expect(normalizarFalaParaIdioma({ orig: 'Ich möchte Fotos machen.', rom: 'indevido', pt: 'Quero tirar fotos.' }, 'de')).toEqual({
      orig: 'Ich möchte Fotos machen.',
      rom: '',
      pt: 'Quero tirar fotos.',
    })
    expect(formatarFalaCurta({ orig: '拍照', rom: 'pāizhào' }, 'zh')).toBe('拍照 · pāizhào')
    expect(formatarFalaCurta({ orig: 'fotografieren', rom: 'ignorar' }, 'de')).toBe('fotografieren')
  })
})

describe('2. Detecção de idioma de origem (auto + override manual)', () => {
  it('detecta automaticamente pt, zh (hanzi e pinyin), ja (kana e romaji), ar/arz, en, es, de e fr', () => {
    expect(detectarIdiomaOrigem('Eu também gosto de tirar fotos à noite', 'zh').detectado).toBe('pt')
    expect(detectarIdiomaOrigem('我也喜欢拍照', 'zh').detectado).toBe('zh')
    expect(detectarIdiomaOrigem('Wǒ yě xǐhuan pāizhào', 'zh').detectado).toBe('zh')
    expect(detectarIdiomaOrigem('wo ye xihuan paizhao', 'zh').detectado).toBe('zh')
    expect(detectarIdiomaOrigem('ni3 hao3', 'zh').detectado).toBe('zh')

    expect(detectarIdiomaOrigem('わたしも写真を撮るのが好きです', 'ja').detectado).toBe('ja')
    expect(detectarIdiomaOrigem('watashi mo shashin ga suki desu', 'ja').detectado).toBe('ja')
    expect(detectarIdiomaOrigem('arigatō', 'ja').detectado).toBe('ja')

    expect(detectarIdiomaOrigem('أنا كمان بحب أصوّر بالليل', 'arz').detectado).toBe('arz')
    expect(detectarIdiomaOrigem('3ayez asawar belleil', 'arz').detectado).toBe('arz')
    expect(detectarIdiomaOrigem('أريد أن ألتقط صوراً في الليل', 'ar').detectado).toBe('ar')
    expect(detectarIdiomaOrigem('marhaban, kayfa haluka?', 'ar').detectado).toBe('ar')

    expect(detectarIdiomaOrigem('I also like taking photos at night', 'zh').detectado).toBe('en')
    expect(detectarIdiomaOrigem('Quiero sacar fotos por la noche', 'zh').detectado).toBe('es')
    expect(detectarIdiomaOrigem('Ich möchte nachts Fotos machen', 'zh').detectado).toBe('de')
    expect(detectarIdiomaOrigem('Je voudrais prendre des photos la nuit', 'zh').detectado).toBe('fr')

    // Desambiguação fina entre PT, ES, EN, DE, FR, ZH, JA, ARZ, AR na mesma frase cotidiana
    expect(detectarIdiomaOrigem('Quero um café por favor', 'zh').detectado).toBe('pt')
    expect(detectarIdiomaOrigem('Quiero un café por favor', 'zh').detectado).toBe('es')
    expect(detectarIdiomaOrigem('I want a coffee please', 'zh').detectado).toBe('en')
    expect(detectarIdiomaOrigem('Ich möchte einen Kaffee bitte', 'zh').detectado).toBe('de')
    expect(detectarIdiomaOrigem("Je voudrais un café s'il vous plaît", 'zh').detectado).toBe('fr')
    expect(detectarIdiomaOrigem('你好，我要一杯咖啡', 'zh').detectado).toBe('zh')
    expect(detectarIdiomaOrigem('こんにちは、コーヒーをください', 'ja').detectado).toBe('ja')
    expect(detectarIdiomaOrigem('عايز قهوة لو سمحت', 'arz').detectado).toBe('arz')
    expect(detectarIdiomaOrigem('أريد قهوة من فضلك', 'ar').detectado).toBe('ar')
  })

  it('sinaliza texto misto e respeita override manual preservando o idioma detectado', () => {
    const misto = detectarIdiomaOrigem('我也喜欢 [tirar fotos]', 'zh')
    expect(misto.misto).toBe(true)

    const manual = detectarIdiomaOrigem('Eu quero tirar fotos', 'zh', 'en')
    expect(manual.detectado).toBe('pt')
    expect(manual.efetivo).toBe('en')
    expect(manual.manual).toBe(true)
  })
})

describe('3. Tradutor + Simplificação ("Mais fácil de falar")', () => {
  it('traduz caso de referência de Xi’an com hanzi simplificado, pinyin tonal e PT', () => {
    const normal = traduzirLocal({
      texto: 'Eu também gosto de tirar fotos da Torre do Tambor à noite',
      langAlvo: 'zh',
      nivel: 'A2',
      contexto: { ficha: XIAO_YUN },
    })
    expect(normal.textoOriginal).toBe('Eu também gosto de tirar fotos da Torre do Tambor à noite')
    expect(normal.idiomaOrigemDetectado).toBe('pt')
    expect(normal.idiomaOrigemEfetivo).toBe('pt')
    expect(normal.simplificado).toBe(false)
    expect(normal.fala.orig).toContain('鼓楼')
    expect(normal.fala.orig).toContain('晚上')
    expect(normal.fala.rom).toMatch(/[āáǎàēéěèīíǐìōóǒòūúǔù]/)
    expect(normal.fala.pt).toContain('Torre do Tambor')

    // "Mais fácil de falar" simplifica preservando intenção, horário (晚上) e lugar (鼓楼)
    const simples = traduzirLocal({
      texto: 'Eu também gosto de tirar fotos da Torre do Tambor à noite',
      langAlvo: 'zh',
      nivel: 'A1',
      simplificar: true,
      contexto: { ficha: XIAO_YUN },
    })
    expect(simples.simplificado).toBe(true)
    expect(simples.nivel).toBe('A1')
    expect(simples.fala.orig).toContain('我也喜欢')
    expect(simples.fala.orig).toContain('晚上')
    expect(simples.fala.orig).toContain('鼓楼')
    expect(simples.fala.orig.length).toBeLessThan(normal.fala.orig.length)
    expect(simples.notas.length).toBeGreaterThan(0)
  })

  it('suporta override manual de idioma de origem e funciona nos 7 idiomas', () => {
    const enParaZh = traduzirLocal({
      texto: 'Could you show me the photo spot?',
      langAlvo: 'zh',
      nivel: 'A1',
      idiomaOrigem: 'en',
      simplificar: true,
    })
    expect(enParaZh.idiomaOrigemEfetivo).toBe('en')
    expect(enParaZh.origemManual).toBe(true)
    expect(enParaZh.fala.orig).toContain('拍照')
    expect(enParaZh.fala.rom).toMatch(/[āáǎàēéěèīíǐìōóǒòūúǔù]/)

    for (const lang of IDIOMAS_SUPORTADOS) {
      const res = traduzirLocal({
        texto: 'Você pode me mostrar o ponto da foto?',
        langAlvo: lang,
        nivel: 'A1',
      })
      const apoio = apoioEscritaIdioma(lang)
      expect(res.fala.orig.length).toBeGreaterThan(2)
      expect(res.fala.pt.length).toBeGreaterThan(2)
      if (apoio.usaRomanizacao) expect(res.fala.rom.length).toBeGreaterThan(2)
      else expect(res.fala.rom).toBe('')
    }
  })
})

describe('4. Ação 1 — entender ("O que ela quis dizer?")', () => {
  it('explica o caso de referência de Xiǎo Yún mostrando foto com leituras plausíveis', () => {
    const res = entenderLocal(
      { orig: '你看！这是我晚上拍的鼓楼照片。', rom: 'Nǐ kàn! Zhè shì wǒ wǎnshang pāi de Gǔlóu zhàopiàn.', pt: 'Olha! Essa é a foto da Torre do Tambor que eu tirei à noite.' },
      { ficha: XIAO_YUN },
    )
    expect(res.tipoIntencao).toBe('ambiguo')
    expect(res.intencaoPt.toLowerCase()).toContain('foto')
    expect(res.leiturasPlausiveis.length).toBeGreaterThanOrEqual(2)
    const tipos = new Set(res.leiturasPlausiveis.map(l => l.tipo))
    expect(tipos.has('comentario')).toBe(true)
    expect(tipos.has('convite')).toBe(true)
  })

  it('diferencia pergunta, convite, brincadeira, comentário e pedido', () => {
    expect(entenderLocal({ orig: '你叫什么名字？', rom: 'Nǐ jiào shénme míngzi?', pt: 'Como você se chama?' }, { ficha: XIAO_YUN }).tipoIntencao).toBe('pergunta')
    expect(entenderLocal({ orig: '我们一起去看鼓楼吧！', rom: 'Wǒmen yìqǐ qù kàn Gǔlóu ba!', pt: 'Vamos juntos ver a Torre do Tambor!' }, { ficha: XIAO_YUN }).tipoIntencao).toBe('convite')
    expect(entenderLocal({ orig: '我爷爷喊得比鼓楼的大鼓还响，haha！', rom: '', pt: 'Meu avô grita mais alto que o tambor da Torre, haha!' }, { ficha: XIAO_YUN }).tipoIntencao).toBe('brincadeira')
    expect(entenderLocal({ orig: '请扫码付款。', rom: 'Qǐng sǎo mǎ fùkuǎn.', pt: 'Por favor, escaneie o QR para pagar.' }, { ficha: XIAO_YUN }).tipoIntencao).toBe('pedido')
    expect(entenderLocal({ orig: '今天天气很冷。', rom: 'Jīntiān tiānqì hěn lěng.', pt: 'Hoje está muito frio.' }, { ficha: LAO_MA }).tipoIntencao).toBe('comentario')
  })
})

describe('5. Ação 2 — ideias ("Me dá uma ideia")', () => {
  it('oferece 3 intenções distintas em PT para a foto da Torre do Tambor sem revelar frase-alvo pronta', () => {
    const res = ideiasLocal({
      ficha: XIAO_YUN,
      ultimaFalaNpc: { orig: '你看！这是我晚上拍的鼓楼照片。', rom: '', pt: 'Olha! Essa é a foto da Torre do Tambor que tirei à noite.' },
    })
    expect(res.ideias).toHaveLength(3)
    const rumos = new Set(res.ideias.map(i => i.rumo))
    expect(rumos.size).toBe(3)
    const textoTodo = res.ideias.map(i => `${i.tituloPt} ${i.descricaoPt}`).join(' ').toLowerCase()
    expect(textoTodo).toContain('ponto da foto')
    expect(textoTodo).toContain('noite')
    expect(textoTodo).toContain('sua cidade')
    // Não pode vazar escrita-alvo pronta
    expect(textoTodo).not.toMatch(/[\u4E00-\u9FFF\u3040-\u30FF\u0600-\u06FF]/)
    expect(res.conviteAutoralPt.length).toBeGreaterThan(10)
  })

  it('adapta 3 ideias distintas a outro morador sem vazar hanzi/kana/árabe', () => {
    const res = ideiasLocal({ ficha: LAO_MA })
    expect(res.ideias).toHaveLength(3)
    expect(new Set(res.ideias.map(i => i.rumo)).size).toBe(3)
    for (const ideia of res.ideias) {
      expect(`${ideia.tituloPt} ${ideia.descricaoPt}`).not.toMatch(/[\u4E00-\u9FFF]/)
    }
  })
})

describe('6. Ação 3 — falta_palavra ("Só me falta uma palavra")', () => {
  it('extrai [tirar fotos], sugere 拍照 · pāizhào e insere apenas no trecho escolhido com cursor exato', () => {
    const rascunho = '我也喜欢 [tirar fotos]'
    const alvo = extrairAlvoLacuna(rascunho, undefined, undefined, 'zh')
    expect(alvo).not.toBeNull()
    expect(alvo!.tipo).toBe('colchetes')
    expect(alvo!.trechoBruto).toBe('[tirar fotos]')
    expect(alvo!.consulta).toBe('tirar fotos')
    expect(alvo!.inicio).toBe(5)
    expect(alvo!.fim).toBe(18)

    const res = faltaPalavraLocal(rascunho, 'zh', { contexto: { ficha: XIAO_YUN } })
    expect(res.sugestoes.length).toBeGreaterThan(0)
    expect(res.sugestoes[0].fala.orig).toBe('拍照')
    expect(res.sugestoes[0].fala.rom).toBe('pāizhào')
    expect(res.sugestoes[0].rotulo).toBe('拍照 · pāizhào')
    expect(res.sugestoes[0].previa).toEqual({ texto: '我也喜欢 拍照', cursor: 7, inserido: '拍照' })

    const inseridoDireto = inserirNaLacuna('我也喜欢 [tirar fotos] 啊！', alvo!, '拍照')
    expect(inseridoDireto).toEqual({ texto: '我也喜欢 拍照 啊！', cursor: 7, inserido: '拍照' })
  })

  it('suporta sublinhado, seleção explícita, mistura de idiomas sem colchetes e pinyin', () => {
    // Sublinhado
    const sub = extrairAlvoLacuna('我也喜欢 ___', undefined, undefined, 'zh')
    expect(sub?.tipo).toBe('sublinhado')
    expect(inserirNaLacuna('我也喜欢 ___', sub!, '拍照')).toEqual({ texto: '我也喜欢 拍照', cursor: 7, inserido: '拍照' })

    // Seleção explícita
    const rascSel = '我也喜欢 tirar fotos à noite'
    const sel = extrairAlvoLacuna(rascSel, 5, 16, 'zh')
    expect(sel?.tipo).toBe('selecao')
    expect(sel?.consulta).toBe('tirar fotos')
    expect(inserirNaLacuna(rascSel, sel!, '拍照')).toEqual({ texto: '我也喜欢 拍照 à noite', cursor: 7, inserido: '拍照' })

    // Trecho misto sem colchetes
    const misto = faltaPalavraLocal('我也喜欢 tirar fotos', 'zh')
    expect(misto.alvo?.tipo).toBe('misto')
    expect(misto.sugestoes[0].fala.orig).toBe('拍照')
    expect(misto.sugestoes[0].previa.texto).toBe('我也喜欢 拍照')

    // Pinyin dentro da frase
    const pin = faltaPalavraLocal('我也喜欢 paizhao', 'zh')
    expect(pin.alvo?.tipo).toBe('pinyin_ou_romaji')
    expect(pin.sugestoes[0].fala.orig).toBe('拍照')
    expect(pin.sugestoes[0].previa.texto).toBe('我也喜欢 拍照')

    // Idioma latino misto (alemão + português)
    const deMisto = faltaPalavraLocal('Ich möchte tirar fotos', 'de')
    expect(deMisto.alvo?.tipo).toBe('misto')
    expect(deMisto.sugestoes[0].fala.orig).toBe('fotografieren')
    expect(deMisto.sugestoes[0].previa.texto).toBe('Ich möchte fotografieren')

    // Múltiplas lacunas: cursor escolhe apenas a lacuna onde o jogador está
    const duasLacunas = '我也喜欢 [tirar fotos] 和 [à noite]'
    const segunda = extrairAlvoLacuna(duasLacunas, 24, 24, 'zh')
    expect(segunda?.consulta).toBe('à noite')
    expect(inserirNaLacuna(duasLacunas, segunda!, '晚上')).toEqual({
      texto: '我也喜欢 [tirar fotos] 和 晚上',
      cursor: 23,
      inserido: '晚上',
    })

    // Pinyin puro e romaji puro
    const pinPuro = faltaPalavraLocal('wo ye xihuan paizhao', 'zh')
    expect(pinPuro.alvo?.consulta).toBe('paizhao')
    expect(pinPuro.sugestoes[0].previa.texto).toBe('wo ye xihuan 拍照')

    const romPuro = faltaPalavraLocal('watashi mo shashin', 'ja')
    expect(romPuro.alvo?.consulta).toBe('shashin')
    expect(romPuro.sugestoes[0].previa.texto).toBe('watashi mo 写真')

    // Rascunho vazio não falha
    expect(extrairAlvoLacuna('   ', undefined, undefined, 'zh')).toBeNull()
    expect(faltaPalavraLocal('', 'zh').sugestoes).toEqual([])
  })
})

describe('7. Ação 4 — comeco ("Me dá só o começo")', () => {
  it('devolve "我们一起… · Wǒmen yìqǐ…" e os 3 níveis progressivos para Xi’an', () => {
    const a1 = comecoLocal('Pedir para ir junto ver o ponto da foto', 'zh', 'A1', { ficha: XIAO_YUN })
    expect(a1.comeco.orig).toBe('我们一起…')
    expect(a1.comeco.rom).toBe('Wǒmen yìqǐ…')
    expect(a1.rotuloComeco).toBe('我们一起… · Wǒmen yìqǐ…')
    expect(a1.pistaExtra.orig).toBe('我们一起去…吧？')
    expect(a1.fraseInteira.orig).toContain('我们一起去')
    expect(a1.comeco.orig.length).toBeLessThan(a1.fraseInteira.orig.length)

    const a2 = comecoLocal('Pedir para ir junto ver o ponto da foto', 'zh', 'A2', { ficha: XIAO_YUN })
    expect(a2.fraseInteira.orig.length).toBeGreaterThan(a1.fraseInteira.orig.length)
  })

  it('funciona com 3 níveis válidos em todos os 7 idiomas', () => {
    for (const lang of IDIOMAS_SUPORTADOS) {
      const res = comecoLocal('Pedir para mostrar o ponto da foto juntos', lang, 'A1')
      const apoio = apoioEscritaIdioma(lang)
      expect(res.comeco.orig).toContain('…')
      expect(res.pistaExtra.orig.length).toBeGreaterThan(2)
      expect(res.fraseInteira.orig.length).toBeGreaterThan(res.comeco.orig.length)
      if (!apoio.usaRomanizacao) {
        expect(res.comeco.rom).toBe('')
        expect(res.pistaExtra.rom).toBe('')
        expect(res.fraseInteira.rom).toBe('')
      }
    }
  })
})

describe('8. Ação 5 — parecido ("Já sei dizer algo parecido?") e busca de memória real', () => {
  it('reaproveita pergunta real de caminho da estação para pedir que Xiǎo Yún leve ao local da foto', () => {
    const reg = registroVazio()
    const ev: Evidencia = {
      id: 'ev-estacao-1',
      item: 'zh.can.perguntar-caminho',
      nivel: 'recuperado',
      iniciativa: 'jogador',
      apoios: [],
      t: AGORA - 2 * DIA,
      onde: 'Estação de Xi’an',
      modo: 'autonoma',
      npc: 'liushifu',
      trecho: '火车站在哪儿？',
      conversa: 'conv-1',
      lang: 'zh',
    }
    reg.evidencias.push(ev)

    const res = buscarMemoriaReal(
      { intencao: 'Pedir para Xiǎo Yún levar ao local da foto', npcAtual: 'xiaoyun', nivel: 'A1' },
      {
        registro: reg,
        itens: curriculoZh.itens,
        lang: 'zh',
        nomesNpc: { liushifu: 'Liú Shīfu', xiaoyun: 'Xiǎo Yún' },
        agora: AGORA,
      },
    )

    expect(res.encontrou).toBe(true)
    expect(res.melhor).not.toBeNull()
    expect(res.melhor!.npc).toBe('liushifu')
    expect(res.melhor!.npcNome).toBe('Liú Shīfu')
    expect(res.melhor!.onde).toBe('Estação de Xi’an')
    expect(res.melhor!.quando).toBe('há 2 dias')
    expect(res.melhor!.trechoOriginal).toBe('火车站在哪儿？')
    expect(res.melhor!.adaptacao.orig).toContain('拍照的地方')
    expect(res.melhor!.adaptacao.rom).toMatch(/[āáǎàēéěèīíǐìōóǒòūúǔù]/)
    expect(res.melhor!.comoAdaptarPt).toContain('Liú Shīfu')
    expect(res.aprenderNova).toBeNull()
  })

  it('também encontra memória real vinda do Livro, do VocabStore e de Relações (sem vazar de outro idioma)', () => {
    // Via Livro
    const livro = livroVazio('zh')
    registrarNoLivro(livro, [{
      id: 'ev-livro-1',
      tentativa: 't-livro-1',
      item: 'zh.can.perguntar-caminho',
      nivel: 'recuperado',
      iniciativa: 'jogador',
      apoios: [],
      t: AGORA - DIA,
      onde: 'Praça da Estação',
      modo: 'autonoma',
      npc: 'laozhou',
      trecho: '去地铁站怎么走？',
      conversa: 'c2',
      lang: 'zh',
    }])
    const viaLivro = buscarMemoriaReal('como chegar no local da foto', { livro, itens: curriculoZh.itens, lang: 'zh', agora: AGORA })
    expect(viaLivro.encontrou).toBe(true)
    expect(viaLivro.melhor!.trechoOriginal).toBe('去地铁站怎么走？')
    expect(viaLivro.melhor!.quando).toBe('ontem')

    // Via VocabStore
    const vocab = emptyVocabStore()
    saveWord(vocab, { lang: 'zh', termo: '火车站在哪儿？', pt: 'Onde fica a estação?', contexto: 'conversa com laozhou: caminho da estação', fonte: 'dialogo', now: AGORA - 3 * DIA, saved: true })
    const viaVocab = buscarMemoriaReal('onde fica o lugar da foto', { vocab, lang: 'zh', agora: AGORA })
    expect(viaVocab.encontrou).toBe(true)
    expect(viaVocab.melhor!.npc).toBe('laozhou')

    // Via Relação na mesma cidade (xian:liushifu)
    const memZh = memoriaVazia()
    memZh.recentes.push({ quem: 'jogador', texto: '火车站在哪儿？' })
    memZh.ultimoTurno = AGORA - 4 * DIA
    const viaRelacao = buscarMemoriaReal('pedir para mostrar o local da foto', {
      relacoes: { 'xian:liushifu': memZh },
      lang: 'zh',
      nomesNpc: { liushifu: 'Liú Shīfu' },
      agora: AGORA,
    })
    expect(viaRelacao.encontrou).toBe(true)
    expect(viaRelacao.melhor!.npcNome).toBe('Liú Shīfu')
    expect(viaRelacao.melhor!.trechoOriginal).toBe('火车站在哪儿？')
    expect(viaRelacao.melhor!.quando).toBe('há 4 dias')

    // Isolamento de idioma: relação em Freiburg (de) NÃO vaza em Xi'an (zh)
    const memDe = memoriaVazia()
    memDe.recentes.push({ quem: 'jogador', texto: 'Wo ist der Bahnhof?' })
    memDe.ultimoTurno = AGORA - DIA
    const isolado = buscarMemoriaReal('onde fica o local da foto', { relacoes: { 'freiburg:lena': memDe }, lang: 'zh', agora: AGORA })
    expect(isolado.encontrou).toBe(false)
    expect(isolado.memorias).toHaveLength(0)
  })

  it('nunca inventa lembrança quando o histórico está vazio ou só tem registros sem relação', () => {
    // Histórico totalmente vazio (mesmo passando o currículo completo!)
    const vazio = buscarMemoriaReal('Pedir para levar ao local da foto', {
      registro: registroVazio(),
      livro: livroVazio('zh'),
      vocab: emptyVocabStore(),
      relacoes: {},
      itens: curriculoZh.itens,
      lang: 'zh',
      agora: AGORA,
    })
    expect(vazio.encontrou).toBe(false)
    expect(vazio.memorias).toHaveLength(0)
    expect(vazio.melhor).toBeNull()
    expect(vazio.explicacaoPt.toLowerCase()).toContain('ainda não')
    expect(vazio.aprenderNova).not.toBeNull()
    expect(vazio.aprenderNova!.disponivel).toBe(true)
    expect(vazio.aprenderNova!.sugestaoNova.orig.length).toBeGreaterThan(2)

    // Histórico só com "谢谢" (nada a ver com caminho/foto)
    const regIrrelevante = registroVazio()
    regIrrelevante.evidencias.push({
      item: 'zh.can.agradecer-e-desculpar',
      nivel: 'recuperado',
      iniciativa: 'jogador',
      apoios: [],
      t: AGORA - DIA,
      onde: 'Loja do Lǎo Mǎ',
      modo: 'autonoma',
      npc: 'laoma',
      trecho: '谢谢！',
      conversa: 'c3',
      lang: 'zh',
    })
    const semCompat = buscarMemoriaReal('Pedir para levar ao local da foto', {
      registro: regIrrelevante,
      itens: curriculoZh.itens,
      lang: 'zh',
      agora: AGORA,
    })
    expect(semCompat.encontrou).toBe(false)
    expect(semCompat.aprenderNova?.disponivel).toBe(true)
  })
})

describe('9. Ação 6 — ensaiar ("Quero ensaiar antes de falar")', () => {
  it('gerencia ensaio privado completo, sem microfone e com envio explícito', () => {
    const fala = { orig: '我也喜欢拍照。', rom: 'Wǒ yě xǐhuan pāizhào.', pt: 'Eu também gosto de tirar fotos.' }
    let e = criarEstadoEnsaio(fala, 'zh')
    expect(e.ativo).toBe(true)
    expect(e.privado).toBe(true)
    expect(e.textoOculto).toBe(false)
    expect(e.velocidade).toBe('normal')
    expect(e.taxaAudio).toBe(1)

    e = definirVelocidadeEnsaio(e, 'devagar')
    expect(e.velocidade).toBe('devagar')
    expect(e.taxaAudio).toBeLessThan(1)

    e = registrarEscutaEnsaio(e)
    e = alternarTextoOcultoEnsaio(e, true)
    expect(e.escutas).toBe(1)
    expect(e.textoOculto).toBe(true)

    e = registrarTranscricaoEnsaio(e, '我也喜欢拍照', { t: AGORA })
    expect(e.tentativas).toHaveLength(1)
    expect(e.ultimaAvaliacao?.status).toBe('otimo')

    // Microfone negado preserva a fala e opções de ouvir/editar
    e = definirMicrofoneEnsaio(e, false)
    expect(e.microfoneDisponivel).toBe(false)
    expect(e.fala.orig).toBe('我也喜欢拍照。')
    expect(e.avisoMicrofonePt).toContain('ouvir')

    e = editarFalaEnsaio(e, '我也喜欢晚上拍照。')
    expect(e.fala.orig).toBe('我也喜欢晚上拍照。')

    e = reiniciarTentativaEnsaio(e)
    expect(e.ultimaAvaliacao).toBeNull()

    // Fechar sem enviar não produz envio
    const cancelado = encerrarEnsaio(e, false)
    expect(cancelado.estado.ativo).toBe(false)
    expect(cancelado.textoParaEnviar).toBeNull()

    // Confirmar envio entrega o texto editado
    const enviado = encerrarEnsaio(e, true)
    expect(enviado.estado.ativo).toBe(false)
    expect(enviado.textoParaEnviar).toBe('我也喜欢晚上拍照。')
  })

  it('compara transcrições de voz com tolerância em todos os 7 idiomas', () => {
    // zh: hanzi, pinyin e dígitos de ASR
    expect(avaliarTranscricaoEnsaio('我也喜欢拍照', { orig: '我也喜欢拍照。', rom: 'Wǒ yě xǐhuan pāizhào.', pt: '' }, 'zh').status).toBe('otimo')
    expect(avaliarTranscricaoEnsaio('wo ye xihuan paizhao', { orig: '我也喜欢拍照。', rom: 'Wǒ yě xǐhuan pāizhào.', pt: '' }, 'zh').status).toBe('otimo')
    expect(avaliarTranscricaoEnsaio('6点打鼓', { orig: '六点打鼓', rom: 'liù diǎn dǎ gǔ', pt: '' }, 'zh').status).toBe('otimo')
    expect(avaliarTranscricaoEnsaio('谢谢', { orig: '我也喜欢拍照。', rom: 'Wǒ yě xǐhuan pāizhào.', pt: '' }, 'zh').status).toBe('tentar_novamente')
    expect(avaliarTranscricaoEnsaio('   ', { orig: '我也喜欢拍照。', rom: '', pt: '' }, 'zh').status).toBe('vazio')

    // ja: hiragana ASR vs kanji alvo (via romaji)
    expect(avaliarTranscricaoEnsaio('しゃしんをとる', { orig: '写真を撮る', rom: 'shashin o toru', pt: '' }, 'ja').status).toBe('otimo')

    // arz & ar: sem harakat, hamza e shadda
    expect(avaliarTranscricaoEnsaio('انا كمان بحب اصور', { orig: 'أنا كمان بحب أصوّر.', rom: 'Ana kamān baḥebb aṣawwar.', pt: '' }, 'arz').status).toBe('otimo')
    expect(avaliarTranscricaoEnsaio('انا ايضا احب التصوير', { orig: 'أنا أيضاً أحب التصوير.', rom: 'Anā ayḍan uḥibbu t-taṣwīr.', pt: '' }, 'ar').status).toBe('otimo')

    // de: umlaut / oe / ß
    expect(avaliarTranscricaoEnsaio('Ich moechte einen Kaffee bitte', { orig: 'Ich möchte einen Kaffee, bitte.', rom: '', pt: '' }, 'de').status).toBe('otimo')

    // fr: sem acento e apóstrofo reto
    expect(avaliarTranscricaoEnsaio("Moi aussi j'aime prendre des photos", { orig: 'Moi aussi, j’aime prendre des photos.', rom: '', pt: '' }, 'fr').status).toBe('otimo')

    // en: contração expandida e grafia US/UK
    expect(avaliarTranscricaoEnsaio('I am from Brazil', { orig: 'I’m from Brazil.', rom: '', pt: '' }, 'en').status).toBe('otimo')
    expect(avaliarTranscricaoEnsaio('That is my favorite color', { orig: 'That’s my favourite colour.', rom: '', pt: '' }, 'en').status).toBe('otimo')
  })
})

describe('10. Naturalidade e tom + Classificador de rascunho', () => {
  it('avalia naturalidade, sugere ajustes reais e oferece tons casual, educado e direto', () => {
    const ok = avaliarNaturalidadeLocal('我也喜欢拍照！', 'zh', { contexto: { ficha: XIAO_YUN } })
    expect(ok.veredito).toBe('natural')
    expect(ok.alternativasTom.map(a => a.tom)).toEqual(['casual', 'educado', 'direto'])

    const formal = avaliarNaturalidadeLocal('请问您可以带我去吗？', 'zh', { contexto: { ficha: XIAO_YUN } })
    expect(formal.veredito).toBe('compreensivel')
    expect(formal.versaoRecomendada.orig).toContain('你')

    const ajusteZh = avaliarNaturalidadeLocal('我是很喜欢拍照', 'zh')
    expect(ajusteZh.veredito).toBe('ajustar')
    expect(ajusteZh.versaoRecomendada.orig).toBe('我很喜欢拍照')

    const ajusteDe = avaliarNaturalidadeLocal('Ich möchte ein Kaffee', 'de')
    expect(ajusteDe.veredito).toBe('ajustar')
    expect(ajusteDe.versaoRecomendada.orig).toContain('einen Kaffee')
    expect(ajusteDe.alternativasTom.every(a => a.fala.rom === '')).toBe(true)
  })

  it('classifica corretamente rascunho vazio, parcial/misto e pronto no idioma-alvo', () => {
    // Vazio -> ideias
    expect(classificarRascunho('', 'zh')).toMatchObject({ estado: 'vazio', destaque: 'ideias' })
    expect(classificarRascunho('   ', 'de')).toMatchObject({ estado: 'vazio', destaque: 'ideias' })

    // Parcial / misto -> falta_palavra
    expect(classificarRascunho('我也喜欢 [tirar fotos]', 'zh')).toMatchObject({ estado: 'parcial_misto', destaque: 'falta_palavra' })
    expect(classificarRascunho('我也喜欢 ___', 'zh')).toMatchObject({ estado: 'parcial_misto', destaque: 'falta_palavra' })
    expect(classificarRascunho('我也喜欢 paizhao', 'zh')).toMatchObject({ estado: 'parcial_misto', destaque: 'falta_palavra' })
    expect(classificarRascunho('我们一起…', 'zh')).toMatchObject({ estado: 'parcial_misto', destaque: 'falta_palavra' })
    expect(classificarRascunho('Ich möchte tirar fotos', 'de')).toMatchObject({ estado: 'parcial_misto', destaque: 'falta_palavra' })
    expect(classificarRascunho('Je voudrais ', 'fr')).toMatchObject({ estado: 'parcial_misto', destaque: 'falta_palavra' })
    expect(classificarRascunho('I want to', 'en')).toMatchObject({ estado: 'parcial_misto', destaque: 'falta_palavra' })

    // Pronto no idioma-alvo -> naturalidade (incluindo logo após preencher a lacuna!)
    expect(classificarRascunho('我也喜欢 拍照', 'zh')).toMatchObject({ estado: 'pronto_alvo', destaque: 'naturalidade' })
    expect(classificarRascunho('我也喜欢拍照！', 'zh')).toMatchObject({ estado: 'pronto_alvo', destaque: 'naturalidade' })
    expect(classificarRascunho('わたしも写真を撮るのが好きです。', 'ja')).toMatchObject({ estado: 'pronto_alvo', destaque: 'naturalidade' })
    expect(classificarRascunho('Ich möchte nachts Fotos machen.', 'de')).toMatchObject({ estado: 'pronto_alvo', destaque: 'naturalidade' })
    expect(classificarRascunho('Je voudrais prendre des photos.', 'fr')).toMatchObject({ estado: 'pronto_alvo', destaque: 'naturalidade' })
    expect(classificarRascunho('I like taking photos at night.', 'en')).toMatchObject({ estado: 'pronto_alvo', destaque: 'naturalidade' })
    expect(classificarRascunho('أنا كمان بحب أصوّر.', 'arz')).toMatchObject({ estado: 'pronto_alvo', destaque: 'naturalidade' })
    expect(classificarRascunho('أحب التقاط الصور في الليل.', 'ar')).toMatchObject({ estado: 'pronto_alvo', destaque: 'naturalidade' })
  })
})

describe('11. Prompts, esquemas JSON, parser do servidor e varredura dos 7 idiomas', () => {
  it('define esquemas estruturados estritos para todas as 7 ações de LLM', () => {
    const acoesLlm: AcaoLlmAssistente[] = ['traduzir', 'entender', 'ideias', 'falta_palavra', 'comeco', 'parecido', 'naturalidade']
    for (const acao of acoesLlm) {
      const sch = ESQUEMA_ASSISTENTE[acao]
      expect(sch.type).toBe('object')
      expect(sch.additionalProperties).toBe(false)
      expect(sch.required.length).toBeGreaterThan(0)
    }
  })

  it('monta prompt, valida JSON do servidor e bloqueia alucinação em parecido', () => {
    // 1. Tradução via parser (em alemão zera `rom` mesmo se o modelo devolver algo)
    const pedTrad: Exclude<PedidoAssistente, { acao: 'ensaiar' }> = {
      acao: 'traduzir',
      texto: 'Eu também gosto de tirar fotos',
      langAlvo: 'de',
      nivel: 'A1',
      simplificar: true,
    }
    const promptTrad = montarPromptAssistente(pedTrad)
    expect(promptTrad.sistema).toContain('alemão')
    expect(promptTrad.sistema).toContain('MAIS FÁCIL DE FALAR')
    const lidaTrad = lerRespostaAssistente('```json\n{"fala":{"orig":"Ich fotografiere auch gern.","rom":"descartar","pt":"Eu também gosto de fotografar."},"notas":["Curta para A1."]}\n```', pedTrad)
    expect(lidaTrad?.acao).toBe('traduzir')
    if (lidaTrad?.acao === 'traduzir') {
      expect(lidaTrad.fala.rom).toBe('')
      expect(lidaTrad.simplificado).toBe(true)
      expect(lidaTrad.origem).toBe('api')
    }

    // 2. Lacuna via parser calcula cursor determinístico exato
    const pedLacuna: Exclude<PedidoAssistente, { acao: 'ensaiar' }> = {
      acao: 'falta_palavra',
      rascunho: '我也喜欢 [tirar fotos]',
      langAlvo: 'zh',
      nivel: 'A1',
    }
    const lidaLacuna = lerRespostaAssistente(
      JSON.stringify({ sugestoes: [{ fala: { orig: '拍照', rom: 'pāizhào', pt: 'tirar fotos' }, notaPt: 'Verbo natural.' }], orientacaoPt: 'Toque para inserir.' }),
      pedLacuna,
    )
    expect(lidaLacuna?.acao).toBe('falta_palavra')
    if (lidaLacuna?.acao === 'falta_palavra') {
      expect(lidaLacuna.sugestoes[0].previa).toEqual({ texto: '我也喜欢 拍照', cursor: 7, inserido: '拍照' })
    }

    // 3. Anti-alucinação em `parecido`: se o modelo inventar um refId que NÃO existe no histórico real,
    // `lerRespostaAssistente` força `encontrou: false` e oferece apenas `aprenderNova`.
    const pedParecido: Exclude<PedidoAssistente, { acao: 'ensaiar' }> = {
      acao: 'parecido',
      intencaoPt: 'Pedir para levar ao local da foto',
      langAlvo: 'zh',
      nivel: 'A1',
      fontes: { registro: registroVazio(), livro: livroVazio('zh'), vocab: emptyVocabStore(), relacoes: {}, itens: curriculoZh.itens },
    }
    const promptPar = montarPromptAssistente(pedParecido)
    expect(promptPar.sistema).toContain('ANTI-ALUCINAÇÃO')
    expect(promptPar.usuario).toContain('nenhuma memória real compatível')

    const tentativaAlucinada = JSON.stringify({
      refIdEscolhido: 'id-inventado-pelo-modelo',
      explicacaoPt: 'Você disse isso ontem na estação.',
      adaptacao: { orig: '拍照的地方在哪儿？', rom: 'Pāizhào de dìfang zài nǎr?', pt: 'Onde fica o local da foto?' },
      comoAdaptarPt: 'Troque estação.',
      sugestaoNova: { orig: '能带我去拍照的地方吗？', rom: 'Néng dài wǒ qù pāizhào de dìfang ma?', pt: 'Pode me levar ao local da foto?' },
      notaNovaPt: 'Expressão nova.',
    })
    const lidaPar = lerRespostaAssistente(tentativaAlucinada, pedParecido)
    expect(lidaPar?.acao).toBe('parecido')
    if (lidaPar?.acao === 'parecido') {
      expect(lidaPar.encontrou).toBe(false)
      expect(lidaPar.memorias).toHaveLength(0)
      expect(lidaPar.melhor).toBeNull()
      expect(lidaPar.aprenderNova?.disponivel).toBe(true)
    }

    // 4. Parser de entender, ideias, comeco, naturalidade e parecido com memória REAL verificada
    const pedEnt: Exclude<PedidoAssistente, { acao: 'ensaiar' }> = {
      acao: 'entender',
      langAlvo: 'zh',
      nivel: 'A1',
      ultimaFalaNpc: { orig: '你看！这是我晚上拍的鼓楼照片。', rom: '', pt: 'Olha! Foto da Torre do Tambor.' },
    }
    expect(lerRespostaAssistente(JSON.stringify({
      tipoIntencao: 'ambiguo',
      intencaoPt: 'Ela abriu espaço para comentar ou perguntar.',
      situacaoSocialPt: 'Conversa amigável.',
      oQueEsperaPt: 'Reação livre.',
      leiturasPlausiveis: [],
    }), pedEnt)).toBeNull() // ambiguo sem leituras plausíveis é rejeitado

    const entOk = lerRespostaAssistente(JSON.stringify({
      tipoIntencao: 'ambiguo',
      intencaoPt: 'Ela mostra a foto e abre espaço para reagir.',
      situacaoSocialPt: 'Clima amistoso.',
      oQueEsperaPt: 'Elogiar ou puxar assunto.',
      leiturasPlausiveis: [
        { tipo: 'comentario', leitura: 'Quer compartilhar a foto.', comoReagir: 'Elogie a foto.' },
        { tipo: 'convite', leitura: 'Quer puxar assunto sobre o lugar.', comoReagir: 'Peça para ver o local.' },
      ],
    }), pedEnt)
    expect(entOk?.acao === 'entender' && entOk.leiturasPlausiveis.length === 2).toBe(true)

    const pedIdeias: Exclude<PedidoAssistente, { acao: 'ensaiar' }> = { acao: 'ideias', langAlvo: 'zh', nivel: 'A1' }
    const ideiasOk = lerRespostaAssistente(JSON.stringify({
      ideias: [
        { id: '1', rumo: 'agir_na_cena', tituloPt: 'Pedir para ver o ponto 鼓楼', descricaoPt: 'Ir até o lugar.', abreRumoPt: 'Caminhada.' },
        { id: '2', rumo: 'aprofundar_morador', tituloPt: 'Perguntar sobre a noite', descricaoPt: 'Saber o motivo.', abreRumoPt: 'História.' },
        { id: '3', rumo: 'compartilhar_de_si', tituloPt: 'Falar da sua cidade', descricaoPt: 'Contar de casa.', abreRumoPt: 'Troca pessoal.' },
      ],
      conviteAutoralPt: 'Ou escreva sua própria ideia.',
    }), pedIdeias)
    expect(ideiasOk?.acao).toBe('ideias')
    if (ideiasOk?.acao === 'ideias') {
      // Caracteres CJK acidentais são limpos para não vazar frase-alvo pronta
      expect(ideiasOk.ideias[0].tituloPt).not.toMatch(/[\u4E00-\u9FFF]/)
    }

    const pedComeco: Exclude<PedidoAssistente, { acao: 'ensaiar' }> = { acao: 'comeco', langAlvo: 'fr', nivel: 'A1', intencaoPt: 'Vamos juntos' }
    const comecoOk = lerRespostaAssistente(JSON.stringify({
      comeco: { orig: 'On y va…', rom: 'lixo', pt: 'Vamos…' },
      pistaExtra: { orig: 'On y va ensemble…', rom: 'lixo', pt: 'Vamos juntos…' },
      dicaConstrucaoPt: 'Complete com o lugar.',
      fraseInteira: { orig: 'On y va ensemble voir la photo ?', rom: 'lixo', pt: 'Vamos juntos ver a foto?' },
    }), pedComeco)
    expect(comecoOk?.acao === 'comeco' && comecoOk.comeco.rom === '' && comecoOk.fraseInteira.rom === '').toBe(true)

    const pedNat: Exclude<PedidoAssistente, { acao: 'ensaiar' }> = { acao: 'naturalidade', langAlvo: 'en', nivel: 'A2', frase: 'I like taking photos.' }
    const natOk = lerRespostaAssistente(JSON.stringify({
      veredito: 'natural',
      avaliacaoPt: 'Soa super natural!',
      versaoRecomendada: { orig: 'I like taking photos.', rom: '', pt: 'Gosto de tirar fotos.' },
      motivoPt: 'Natural no dia a dia.',
      alternativasTom: [
        { tom: 'direto', fala: { orig: 'I like taking photos.', rom: '', pt: 'Gosto de tirar fotos.' }, quandoUsarPt: 'Direto.' },
        { tom: 'casual', fala: { orig: 'I love taking photos!', rom: '', pt: 'Adoro tirar fotos!' }, quandoUsarPt: 'Casual.' },
        { tom: 'educado', fala: { orig: 'I really enjoy photography.', rom: '', pt: 'Aprecio muito fotografia.' }, quandoUsarPt: 'Educado.' },
      ],
    }), pedNat)
    expect(natOk?.acao === 'naturalidade' && natOk.alternativasTom.map(a => a.tom).join(',') === 'casual,educado,direto').toBe(true)

    // Parecido com memória REAL verificada: preserva metadados reais e usa adaptação do modelo
    const regReal = registroVazio()
    regReal.evidencias.push({
      id: 'ev-real-estacao',
      item: 'zh.can.perguntar-caminho',
      nivel: 'recuperado',
      iniciativa: 'jogador',
      apoios: [],
      t: AGORA - 2 * DIA,
      onde: 'Estação de Xi’an',
      modo: 'autonoma',
      npc: 'liushifu',
      trecho: '火车站在哪儿？',
      conversa: 'c1',
      lang: 'zh',
    })
    const pedParReal: Exclude<PedidoAssistente, { acao: 'ensaiar' }> = {
      acao: 'parecido',
      intencaoPt: 'Pedir para levar ao local da foto',
      langAlvo: 'zh',
      nivel: 'A1',
      fontes: { registro: regReal, itens: curriculoZh.itens, nomesNpc: { liushifu: 'Liú Shīfu' }, agora: AGORA },
    }
    const parRealLida = lerRespostaAssistente(JSON.stringify({
      refIdEscolhido: 'ev-real-estacao',
      explicacaoPt: 'Você já perguntou o caminho da estação com o Liú Shīfu.',
      adaptacao: { orig: '拍鼓楼的地方在哪儿？', rom: 'Pāi Gǔlóu de dìfang zài nǎr?', pt: 'Onde fica o lugar de fotografar a Torre do Tambor?' },
      comoAdaptarPt: 'Troque 火车站 por 拍鼓楼的地方.',
      sugestaoNova: { orig: '', rom: '', pt: '' },
      notaNovaPt: '',
    }), pedParReal)
    expect(parRealLida?.acao).toBe('parecido')
    if (parRealLida?.acao === 'parecido') {
      expect(parRealLida.encontrou).toBe(true)
      expect(parRealLida.melhor!.npcNome).toBe('Liú Shīfu')
      expect(parRealLida.melhor!.onde).toBe('Estação de Xi’an')
      expect(parRealLida.melhor!.trechoOriginal).toBe('火车站在哪儿？')
      expect(parRealLida.melhor!.adaptacao.orig).toBe('拍鼓楼的地方在哪儿？')
      expect(parRealLida.origem).toBe('api')
    }

    // 5. JSON quebrado devolve null (para cair no fallback local)
    expect(lerRespostaAssistente('não é json', pedTrad)).toBeNull()
  })

  it('executa todas as ações locais com sucesso nos 7 idiomas suportados', () => {
    expect(ACOES_AJUDA).toEqual(['entender', 'ideias', 'falta_palavra', 'comeco', 'parecido', 'ensaiar'])

    for (const lang of IDIOMAS_SUPORTADOS) {
      const apoio = apoioEscritaIdioma(lang)

      const trad = executarAssistenteLocal({ acao: 'traduzir', texto: 'Eu também gosto de tirar fotos à noite', langAlvo: lang, nivel: 'A1' })
      expect(trad.acao).toBe('traduzir')
      if (trad.acao === 'traduzir') {
        expect(trad.fala.orig.length).toBeGreaterThan(2)
        if (!apoio.usaRomanizacao) expect(trad.fala.rom).toBe('')
      }

      const ent = executarAssistenteLocal({ acao: 'entender', langAlvo: lang, nivel: 'A1', ultimaFalaNpc: { orig: 'Look at this photo!', rom: '', pt: 'Olha esta foto!' } })
      expect(ent.acao).toBe('entender')

      const id = executarAssistenteLocal({ acao: 'ideias', langAlvo: lang, nivel: 'A1' })
      expect(id.acao).toBe('ideias')
      if (id.acao === 'ideias') expect(id.ideias).toHaveLength(3)

      const lac = executarAssistenteLocal({ acao: 'falta_palavra', langAlvo: lang, nivel: 'A1', rascunho: '[tirar fotos]' })
      expect(lac.acao).toBe('falta_palavra')
      if (lac.acao === 'falta_palavra') expect(lac.sugestoes.length).toBeGreaterThan(0)

      const com = executarAssistenteLocal({ acao: 'comeco', langAlvo: lang, nivel: 'A1', intencaoPt: 'Perguntar por que fotografa à noite' })
      expect(com.acao).toBe('comeco')
      if (com.acao === 'comeco') {
        expect(com.comeco.orig.length).toBeGreaterThan(1)
        expect(com.pistaExtra.orig.length).toBeGreaterThan(1)
        expect(com.fraseInteira.orig.length).toBeGreaterThan(1)
      }

      const par = executarAssistenteLocal({
        acao: 'parecido',
        langAlvo: lang,
        nivel: 'A1',
        intencaoPt: 'Pedir para levar ao local da foto',
        fontes: { registro: registroVazio(), livro: livroVazio(lang), vocab: emptyVocabStore(), relacoes: {} },
      })
      expect(par.acao).toBe('parecido')
      if (par.acao === 'parecido') {
        expect(par.encontrou).toBe(false)
        expect(par.aprenderNova?.disponivel).toBe(true)
      }

      const nat = executarAssistenteLocal({ acao: 'naturalidade', langAlvo: lang, nivel: 'A1', frase: trad.acao === 'traduzir' ? trad.fala.orig : 'Hello' })
      expect(nat.acao).toBe('naturalidade')
      if (nat.acao === 'naturalidade') expect(nat.alternativasTom).toHaveLength(3)

      const ens = executarAssistenteLocal({
        acao: 'ensaiar',
        langAlvo: lang,
        nivel: 'A1',
        fala: trad.acao === 'traduzir' ? trad.fala : { orig: 'Hello', rom: '', pt: 'Olá' },
        transcricao: trad.acao === 'traduzir' ? trad.fala.orig : 'Hello',
      })
      expect(ens.acao).toBe('ensaiar')
      if (ens.acao === 'ensaiar') {
        expect(ens.estado.privado).toBe(true)
        expect(ens.avaliacao?.status).toBe('otimo')
      }
    }
  })
})
