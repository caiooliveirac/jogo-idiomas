import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { diagnosticarRespostaLivre, type DiagnosticoCorretivo } from './feedback-corretivo.ts'
import { validateModuleBoundary } from './validar-fronteiras.ts'

function semRecast(d: DiagnosticoCorretivo, proibida: string) {
  expect(d.revelouResposta).toBe(false)
  expect(d.reformulacao).toBeUndefined()
  expect(d.coincide).toBe(false)
  expect(d.prompt.toLowerCase()).not.toContain(proibida.toLowerCase())
}

describe('feedback corretivo diagnóstico', () => {
  it('entrada vazia ou só pontuação não revela e pede uma tentativa', () => {
    for (const entrada of ['', '   ', '...', '?!']) {
      const d = diagnosticarRespostaLivre(entrada, ['die Brezel'], 'de')
      expect(d.tipo).toBe('vazia')
      semRecast(d, 'die Brezel')
      expect(d.prompt).toBe('A resposta veio vazia. Escreva uma tentativa no idioma.')
    }
  })

  it('alemão: artigo/gênero errado, sem spoiler na 1ª tentativa', () => {
    const d = diagnosticarRespostaLivre('der Brezel', ['die Brezel'], 'de')
    expect(d.tipo).toBe('artigo-ou-genero')
    expect(d.prompt).toBe('Quase lá: confira o artigo antes de Brezel.')
    semRecast(d, 'die Brezel')

    const falta = diagnosticarRespostaLivre('Brezel', ['die Brezel'], 'de')
    expect(falta.tipo).toBe('artigo-ou-genero')
    expect(falta.prompt).toBe('Quase: falta o artigo antes de Brezel.')
    semRecast(falta, 'die Brezel')

    const das = diagnosticarRespostaLivre('das Brezel', ['die Brezel'], 'de')
    expect(das.tipo).toBe('artigo-ou-genero')
    expect(das.prompt).not.toContain('die')
  })

  it('alemão: trema, ß e letra trocada são ortografia, não acerto', () => {
    const tute = diagnosticarRespostaLivre('die Tute', ['die Tüte'], 'de')
    expect(tute.tipo).toBe('ortografia-ou-acento')
    expect(tute.prompt).toBe('Falta um acento/trema em uma das palavras.')
    semRecast(tute, 'Tüte')

    const mochte = diagnosticarRespostaLivre('mochte', ['möchte'], 'de')
    expect(mochte.tipo).toBe('ortografia-ou-acento')
    expect(mochte.prompt).toBe('Falta um acento/trema em uma das palavras.')
    semRecast(mochte, 'möchte')

    // Acento a mais não é "falta": o prompt diz a direção do desvio sem soletrar a forma.
    const kaffee = diagnosticarRespostaLivre('Einen Käffee, bitte.', ['Einen Kaffee, bitte.'], 'de')
    expect(kaffee.tipo).toBe('ortografia-ou-acento')
    expect(kaffee.prompt).toBe('Sobrou um acento/trema em uma das palavras.')
    semRecast(kaffee, 'Kaffee')
    const fr = diagnosticarRespostaLivre('un café noïr', ['un café noir'], 'fr')
    expect(fr.prompt).toBe('Sobrou um acento/trema em uma das palavras.')

    const ss = diagnosticarRespostaLivre('die Strasse', ['die Straße'], 'de')
    expect(ss.tipo).toBe('ortografia-ou-acento')
    expect(ss.prompt).toBe('Falta um acento/trema em uma das palavras.')

    const letra = diagnosticarRespostaLivre('Bretzel', ['Brezel'], 'de')
    expect(letra.tipo).toBe('ortografia-ou-acento')
    expect(letra.prompt).toBe('Quase: confira a grafia — uma letra difere.')
    semRecast(letra, 'Brezel')

    // O artigo igual não vira "artigo errado" quando o desvio é o trema.
    expect(diagnosticarRespostaLivre('die Tute', ['die Tüte'], 'de').tipo).toBe('ortografia-ou-acento')
  })

  it('alemão: palavra faltante, ordem trocada e resposta distante', () => {
    const falta = diagnosticarRespostaLivre('Ich möchte eine', ['Ich möchte eine Brezel'], 'de')
    expect(falta.tipo).toBe('palavra-faltante')
    expect(falta.prompt).toBe('Falta uma palavra importante na frase.')
    semRecast(falta, 'Brezel')
    semRecast(falta, 'Ich möchte eine Brezel')

    const ordem = diagnosticarRespostaLivre('Brezel eine möchte ich', ['ich möchte eine Brezel'], 'de')
    expect(ordem.tipo).toBe('ordem-ou-estrutura')
    expect(ordem.prompt).toBe('As palavras estão quase todas; confira a ordem.')
    semRecast(ordem, 'ich möchte eine Brezel')

    const longe = diagnosticarRespostaLivre('Guten Tag', ['Ich möchte eine Brezel'], 'de')
    expect(longe.tipo).toBe('desconhecida')
    expect(diagnosticarRespostaLivre('Haus', ['die'], 'de').tipo).toBe('desconhecida')
    expect(diagnosticarRespostaLivre('Haus', ['das Haus'], 'de').tipo).toBe('artigo-ou-genero')
    expect(longe.prompt).toBe('Não reconheci essa resposta. Tente de novo com as palavras da situação.')
    semRecast(longe, 'Ich möchte eine Brezel')
  })

  it('francês: artigo e acento', () => {
    const artigo = diagnosticarRespostaLivre('Je veux le baguette', ['Je veux la baguette'], 'fr')
    expect(artigo.tipo).toBe('artigo-ou-genero')
    expect(artigo.prompt).toBe('Quase lá: confira o artigo antes de baguette.')
    semRecast(artigo, 'la baguette')

    const du = diagnosticarRespostaLivre('Je veux de pain', ['Je veux du pain'], 'fr')
    expect(du.tipo).toBe('artigo-ou-genero')
    expect(du.prompt.toLowerCase()).not.toContain('du pain')

    const cafe = diagnosticarRespostaLivre('Je veux un cafe', ['Je veux un café'], 'fr')
    expect(cafe.tipo).toBe('ortografia-ou-acento')
    expect(cafe.prompt).toBe('Falta um acento/trema em uma das palavras.')
    semRecast(cafe, 'café')
  })

  it('inglês: artigo, palavra faltante, ordem e letra', () => {
    const artigo = diagnosticarRespostaLivre('I want a apple', ['I want an apple'], 'en')
    expect(artigo.tipo).toBe('artigo-ou-genero')
    expect(artigo.prompt).toBe('Quase lá: confira o artigo antes de apple.')
    semRecast(artigo, 'an apple')

    const faltaArtigo = diagnosticarRespostaLivre('I want apple', ['I want an apple'], 'en')
    expect(faltaArtigo.tipo).toBe('artigo-ou-genero')
    expect(faltaArtigo.prompt).toBe('Quase: falta o artigo antes de apple.')

    const falta = diagnosticarRespostaLivre('I want the', ['I want the red apple'], 'en')
    expect(falta.tipo).toBe('palavra-faltante')
    semRecast(falta, 'red apple')
    expect(falta.prompt.toLowerCase()).not.toContain('apple')

    const ordem = diagnosticarRespostaLivre('apple red the want I', ['I want the red apple'], 'en')
    expect(ordem.tipo).toBe('ordem-ou-estrutura')
    semRecast(ordem, 'I want the red apple')

    const letra = diagnosticarRespostaLivre('I want an aple', ['I want an apple'], 'en')
    expect(letra.tipo).toBe('ortografia-ou-acento')
    expect(letra.prompt).toBe('Quase: confira a grafia — uma letra difere.')
    semRecast(letra, 'apple')
  })

  it('2ª tentativa traz o recast da variante mais próxima e a 1ª nunca traz', () => {
    const primeira = diagnosticarRespostaLivre('der Brezel', ['das Boot', 'die Brezel'], 'de', { tentativa: 1 })
    expect(primeira.tipo).toBe('artigo-ou-genero')
    expect(primeira.revelouResposta).toBe(false)
    expect(primeira.reformulacao).toBeUndefined()
    expect(primeira.prompt.toLowerCase()).not.toContain('die brezel')

    const segunda = diagnosticarRespostaLivre('der Brezel', ['das Boot', 'die Brezel'], 'de', { tentativa: 2 })
    expect(segunda.tipo).toBe('artigo-ou-genero')
    expect(segunda.revelouResposta).toBe(true)
    expect(segunda.reformulacao).toBe('die Brezel')
    expect(segunda.prompt).toBe(primeira.prompt)

    const acento = diagnosticarRespostaLivre('Tute', ['das Boot', 'die Tüte'], 'de', { tentativa: 2 })
    expect(acento.tipo).toBe('ortografia-ou-acento')
    expect(acento.reformulacao).toBe('die Tüte')
    expect(acento.prompt.toLowerCase()).not.toContain('tüte')

    const omissa = diagnosticarRespostaLivre('der Brezel', ['die Brezel'], 'de')
    expect(omissa.reformulacao).toBeUndefined()
    expect(omissa.revelouResposta).toBe(false)
  })

  it('é determinístico, não estoura sem variantes e reconhece coincidência estrita', () => {
    const a = diagnosticarRespostaLivre('der Brezel', ['die Brezel', 'das Brezel'], 'de', { tentativa: 2 })
    const b = diagnosticarRespostaLivre('der Brezel', ['die Brezel', 'das Brezel'], 'de', { tentativa: 2 })
    expect(b).toEqual(a)
    expect(a.reformulacao).toBe('die Brezel')

    const vazio = diagnosticarRespostaLivre('algo', [], 'de', { tentativa: 2 })
    expect(vazio.tipo).toBe('desconhecida')
    expect(vazio.reformulacao).toBeUndefined()
    expect(vazio.revelouResposta).toBe(false)

    const igual = diagnosticarRespostaLivre('  Die Brezel! ', ['die Brezel'], 'de')
    expect(igual.coincide).toBe(true)
    expect(igual.revelouResposta).toBe(false)
    expect(igual.reformulacao).toBeUndefined()

    const schon = diagnosticarRespostaLivre('schon', ['schön'], 'de')
    expect(schon.coincide).toBe(false)
    expect(schon.tipo).toBe('ortografia-ou-acento')
  })

  it('feedback-corretivo.ts é puro', () => {
    const fonte = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'feedback-corretivo.ts'), 'utf8')
    expect(validateModuleBoundary('src/core/feedback-corretivo.ts', fonte, 'core')).toEqual([])
  })
})
