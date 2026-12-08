/** Mini-DOM determinístico em Node puro para exercitar cliques, navegação e submits de `criarProgresso`. */
export function criarRaizDom() {
  const listeners = new Map<string, ((ev: unknown) => void)[]>()
  const makeSlot = () => ({
    innerHTML: '',
    textContent: '',
    hidden: false,
    scrollTop: 0,
    readOnly: false,
    value: '',
    dataset: {} as Record<string, string>,
    style: { setProperty: () => undefined },
    focus: () => undefined,
    setAttribute: () => undefined,
    querySelectorAll: () => [],
  })
  const slots = {
    pg: makeSlot(),
    titulo: makeSlot(),
    voltar: makeSlot(),
    areas: makeSlot(),
    sinc: makeSlot(),
    corpo: makeSlot(),
    retorno: makeSlot(),
    resposta: makeSlot(),
    continuar: makeSlot(),
    ligarMsg: makeSlot(),
  }

  const raiz = {
    hidden: true,
    _innerHTML: '',
    get innerHTML() { return this._innerHTML },
    set innerHTML(v: string) {
      this._innerHTML = v
      if (!v) {
        slots.areas.innerHTML = ''
        slots.corpo.innerHTML = ''
        slots.retorno.innerHTML = ''
      }
    },
    style: { setProperty: () => undefined },
    addEventListener(type: string, fn: (ev: unknown) => void) {
      const list = listeners.get(type) ?? []
      list.push(fn)
      listeners.set(type, list)
    },
    querySelector(sel: string) {
      if (sel === '.pg') return slots.pg
      if (sel === '.pg-titulo') return slots.titulo
      if (sel === '.pg-voltar') return slots.voltar
      if (sel === '.pg-areas') return slots.areas
      if (sel === '.pg-sinc') return slots.sinc
      if (sel === '.pg-corpo') return slots.corpo
      if (sel === '.pg-retorno') return slots.retorno
      if (sel === '[data-k="resposta"]') return slots.resposta
      if (sel === '[data-k="continuar"]') return slots.continuar
      if (sel === '[data-ligar-msg]') return slots.ligarMsg
      return null
    },
    querySelectorAll: () => [],
  }

  const htmlVisivel = () => `${slots.areas.innerHTML}\n${slots.corpo.innerHTML}\n${slots.retorno.innerHTML}`

  function clicar(dataset: Record<string, string>) {
    const alvo = {
      dataset,
      disabled: false,
      textContent: '',
      closest: () => alvo,
    }
    for (const fn of listeners.get('click') ?? []) fn({ target: alvo })
  }

  function enviarPratica(texto: string) {
    slots.resposta.value = texto
    const form = {
      dataset: { form: 'pratica' },
      elements: { namedItem: (name: string) => (name === 'r' ? { value: texto } : null) },
    }
    for (const fn of listeners.get('submit') ?? []) fn({ preventDefault: () => undefined, target: form })
  }

  return { raiz: raiz as unknown as HTMLElement, slots, htmlVisivel, clicar, enviarPratica }
}

