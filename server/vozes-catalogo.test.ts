// Catálogo de vozes da conversa por voz (#676): cobertura, procedência e coerência por NPC.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FICHAS } from '../src/content/conversa/index.ts'
import {
  CATALOGO_VOZES, FORMATO_VOICE_ID, LANGUAGE_CODE_TTS, MODELO_TTS_CONVERSA, PENDENCIA_CAIRO_EGIPCIO, VOZES_EVITADAS,
  candidataDoNpc, languageCodeParaTts, vozDoNpc, vozesDaCidade,
} from './vozes-catalogo.ts'
import { VOZ_PADRAO, VOZ_POR_MORADOR, vozDoMorador } from './vozes.ts'

const todos = Object.values(CATALOGO_VOZES).flatMap(c => Object.values(c))
const base = JSON.parse(readFileSync(new URL('../public/voz/manifest/_base.json', import.meta.url), 'utf8'))
// Procedência: todo voice_id do catálogo tem de aparecer num arquivo do repositório (nada de memória).
const fontes = [
  readFileSync(new URL('../public/voz/manifest/_base.json', import.meta.url), 'utf8'),
  readFileSync(new URL('../acervo/legado-idiomas/voz/vozes-candidatas.json', import.meta.url), 'utf8'),
  readFileSync(new URL('../acervo/legado-idiomas/manifesto.json', import.meta.url), 'utf8'),
  readFileSync(new URL('./vozes.ts', import.meta.url), 'utf8'),
].join('\n')
// Script de cada idioma, para conferir que a frase de teste está no idioma-alvo.
const ESCRITA: Record<string, RegExp> = { de: /[äöüßÄÖÜ]|\b(und|ist|der|die|das|Sie|du)\b/u, fr: /[éèêàçù]|\b(le|la|les|une?|et|vous)\b/u, ja: /[぀-ヿ]/u, zh: /[一-鿿]/u, en: /\b(the|is|from|you|of|at|in|on|to|and|today)\b/iu, arz: /[؀-ۿ]/u }
const LOCAIS: Record<string, RegExp> = {
  freiburg: /Münsterplatz|Bächle|Fischbrunnen|Bäckerei Hug|Schiffle|Brezel|Münster/u,
  strasbourg: /Place de la Cathédrale|Boulangerie Roux|tarte flambée|Strasbourg|Cathédrale/u,
  kyoto: /八坂通り|かんな|町家|お寺|お茶|掃除/u,
  xian: /北院门|羊肉泡馍|鼓楼|皮影|化觉巷|陕西|药/u,
  cairo: /شارع المعز|قهوة|القهوة|كشري|شاي بالنعناع|بلح|الصيدلية/u,
  dublin: /Connolly Station|Liffey Lantern|Moore Street|Book of Kells|Trinity College|George’s Street Arcade|Merrion Square|Dublin/u,
}

describe('catálogo de vozes da conversa (eleven_v4_turbo)', () => {
  it('(a) cobre todos os NPCs com voz dedicada (VOZ_POR_MORADOR + freiburg.lena) e garante fallback válido para demais FICHAS', () => {
    expect(Object.keys(CATALOGO_VOZES).sort()).toEqual(Object.keys(FICHAS).sort())
    // Exigência rígida para o núcleo com voz dedicada cadastrada: 100% no catálogo, zero voice_id inventado.
    for (const [cidade, vozes] of Object.entries(VOZ_POR_MORADOR)) {
      for (const npc of Object.keys(vozes)) expect(vozDoNpc(cidade, npc), `${cidade}.${npc}`).not.toBeNull()
    }
    expect(vozDoNpc('freiburg', 'lena')).not.toBeNull()
    expect(todos.length).toBeGreaterThanOrEqual(34)
    // Moradores adicionais em FICHAS sem voz dedicada resolvem de forma honesta via vozDoMorador / VOZ_PADRAO.
    for (const [cidade, fichas] of Object.entries(FICHAS)) {
      for (const [npc, ficha] of Object.entries(fichas)) {
        const catalogado = vozDoNpc(cidade, npc)
        if (catalogado) {
          expect(catalogado.voiceId).toMatch(FORMATO_VOICE_ID)
        } else {
          const padrao = VOZ_PADRAO[ficha.lang === 'arz' ? 'ar' : ficha.lang]
          expect(padrao, `${cidade}.${npc}: idioma ${ficha.lang} sem VOZ_PADRAO`).toBeDefined()
          expect(vozDoMorador(cidade, npc, ficha.lang, 'f')).toBe(padrao.f.id)
          expect(vozDoMorador(cidade, npc, ficha.lang, 'm')).toBe(padrao.m.id)
        }
      }
    }
  })

  it('(b) nenhum voice_id vazio, PREENCHER ou fora do formato; todos com procedência no repositório', () => {
    for (const r of todos) {
      expect(r.modelo).toBe(MODELO_TTS_CONVERSA)
      expect(r.voiceId).toBe(r.candidatas[0].voiceId)
      expect(r.candidatas.length, r.npc).toBeGreaterThan(0)
      for (const cand of r.candidatas) {
        expect(cand.voiceId, `${r.cidade}.${r.npc}`).toMatch(FORMATO_VOICE_ID)
        expect(cand.voiceId.startsWith('PREENCHER')).toBe(false)
        expect(fontes.includes(cand.voiceId), `${r.npc}: ${cand.voiceId} sem procedência`).toBe(true)
        // Nada foi ouvido nem verificado ao vivo ao montar o catálogo: honestidade dos sinalizadores.
        expect(cand.ouvidaHumano).toBe(false)
      }
      expect(new Set(r.candidatas.map(c => c.voiceId)).size, r.npc).toBe(r.candidatas.length)
    }
  })

  it('(c) Frau Hug começa por Bärbel e Frau Yilmaz preserva a voz dos clipes pagos', () => {
    const hug = vozDoNpc('freiburg', 'hug')!
    expect(hug.voiceId).toBe('2u6kiLUHZQyWv9FSjahn')
    expect(candidataDoNpc('freiburg', 'hug', 0)?.nome).toMatch(/Bärbel/)
    expect(hug.continuidadeClipe).toBe('public/voz/hug-zjgggl.mp3')
    expect(base.voices.hug.id).toBe(hug.voiceId)
    const yil = vozDoNpc('freiburg', 'yilmaz')!
    expect(yil.voiceId).toBe('otF9rqKzRHFgfwf6serQ')
    expect(yil.continuidadeClipe).toBe('public/voz/yilmaz-7qsvv6.mp3')
    expect(base.voices.yilmaz.id).toBe(yil.voiceId)
  })

  it('(d) Lena: candidata atual + alternativa para comparar, nenhuma aprovada por ouvido ainda', () => {
    const lena = vozDoNpc('freiburg', 'lena')!
    const ids = lena.candidatas.map(c => c.voiceId)
    expect(ids).toContain('N6qqKFFNwjlxdW6BXD71')
    expect(ids).toContain('NE7AIW5DoJ7lUosXV2KR')
    expect(ids.length).toBeGreaterThanOrEqual(2)
    expect(lena.status).toBe('aguardando_audicao_humana')
    expect(lena.candidatas.every(c => c.genero === 'f' && c.idiomaOriginal === 'de')).toBe(true)
    expect(candidataDoNpc('freiburg', 'lena', 99)).toBeNull()
  })

  it('(e) Dr. Lenz é voz masculina e não a Petra do legado', () => {
    const lenz = vozDoNpc('freiburg', 'lenz')!
    expect(lenz.candidatas[0].genero).toBe('m')
    for (const c of lenz.candidatas) { expect(c.genero).toBe('m'); expect(c.voiceId).not.toBe('lzvBSKYbNWDD0a6BaJSK') }
    // Nenhuma voz evitada (Petra, Jeanne Mance) volta ao catálogo.
    const evitadas = new Set(VOZES_EVITADAS.map(v => v.voiceId))
    for (const r of todos) for (const c of r.candidatas) expect(evitadas.has(c.voiceId), `${r.npc}`).toBe(false)
  })

  it('(f) gênero e idioma coerentes com a ficha; frase de teste real no idioma-alvo com nome local', () => {
    for (const r of todos) {
      const ficha = FICHAS[r.cidade]?.[r.npc]
      if (ficha) expect(ficha.lang, r.npc).toBe(r.lang)
      const voz = r.candidatas[0]
      expect(voz.idiomaOriginal, r.npc).toBe(languageCodeParaTts(r.lang))
      expect(r.fraseTeste, r.npc).toMatch(ESCRITA[r.lang])
      expect(r.fraseTeste, r.npc).toMatch(LOCAIS[r.cidade])
      expect(r.fraseTestePt.length, r.npc).toBeGreaterThan(10)
      expect(r.personaAlvo.length).toBeGreaterThan(5)
    }
    // Gênero do NPC (derivado da persona) bate com o da voz principal.
    const generoDaPersona = (p: string) => (/^(mulher|moça|menina)/.test(p) ? 'f' : /^(homem|rapaz|monge)/.test(p) ? 'm' : null)
    for (const r of todos) expect(r.candidatas[0].genero, `${r.cidade}.${r.npc}`).toBe(generoDaPersona(r.personaAlvo))
    // Em cada cidade, NPCs que dividem voz principal ficam marcados como pendentes (nada de dividir em silêncio).
    for (const cidade of Object.keys(CATALOGO_VOZES)) {
      const porVoz = new Map<string, string[]>()
      for (const r of vozesDaCidade(cidade)) porVoz.set(r.voiceId, [...(porVoz.get(r.voiceId) ?? []), r.npc])
      for (const npcs of porVoz.values()) if (npcs.length > 1) {
        const pendentes = npcs.filter(n => vozDoNpc(cidade, n)!.status === 'pendente_sotaque_local')
        expect(pendentes.length, `${cidade}: ${npcs.join(',')}`).toBeGreaterThanOrEqual(npcs.length - 1)
      }
    }
    // Freiburg (a cidade do primeiro teste) tem uma voz principal distinta por morador.
    const fr = vozesDaCidade('freiburg').map(r => r.voiceId)
    expect(new Set(fr).size).toBe(fr.length)
  })

  it('(g) Cairo: arz → ar no TTS e avaliação de árabe egípcio documentada, sem fingir verificação', () => {
    expect(LANGUAGE_CODE_TTS.arz).toBe('ar')
    expect(languageCodeParaTts('arz')).toBe('ar')
    expect(languageCodeParaTts('de')).toBe('de')
    expect(PENDENCIA_CAIRO_EGIPCIO).toMatch(/egípcio/)
    for (const r of vozesDaCidade('cairo')) {
      expect(r.languageCodeTts).toBe('ar')
      expect(r.status).toBe('pendente_sotaque_local')
      expect(r.pendencia).toBe(PENDENCIA_CAIRO_EGIPCIO)
      for (const c of r.candidatas) { expect(c.sotaqueVerificado).toBe(false); expect(c.verificadaApi).not.toBe(true) }
    }
    expect(vozesDaCidade('nenhuma')).toEqual([])
  })

  it('(h) Dublin inclui Eoin com voz irlandesa masculina distinta e metadados coerentes (#912)', () => {
    const eoin = vozDoNpc('dublin', 'eoin')
    expect(eoin).not.toBeNull()
    expect(eoin!.voiceId).toBe('GFyWqnwcF2mv6dWlo3u1')
    expect(eoin!.lang).toBe('en')
    expect(eoin!.personaAlvo.startsWith('rapaz jovem')).toBe(true)
    expect(eoin!.candidatas[0].genero).toBe('m')
    expect(eoin!.candidatas[0].ouvidaHumano).toBe(false)
    expect(eoin!.fraseTeste).toMatch(/Trinity College|Merrion Square/)
    expect(eoin!.fraseTeste).toContain('Dublin')
    const idsDublin = vozesDaCidade('dublin').map(r => r.voiceId)
    expect(new Set(idsDublin).size).toBe(idsDublin.length)
  })
})
