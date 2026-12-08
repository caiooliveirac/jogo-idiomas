// Identidade cultural das cinco estações de trem (só dados). O volume físico de cada pavilhão está em
// core/estacoes.ts (mesma chave `station.id`); o desenho em render/estacao.ts monta cada uma com o kit
// modular comum (plataforma, bancos, relógio, quadro de partidas, pórtico, lampiões, letreiro).
// Referências reais e traços que sobrevivem ao diorama: docs/evidencias/issue-595/estacoes-referencias-e-assets.md.
import type { FrenteEstacao } from '../core/estacoes.ts'
import { ESTACAO_VISUAL_DUBLIN } from './dublin-mapa.ts'

/** Silhueta do corpo e da cobertura: cada cidade tem a sua, nunca o mesmo prédio com letreiro trocado. */
export type CoberturaEstacao =
  | 'marquise-aco-vidro'   // Freiburg: laje fina de aço sobre a calçada + torre de relógio
  | 'bolha-vidro-curva'    // Strasbourg: casca semicilíndrica de vidro envolvendo a fachada de arenito
  | 'trelica-vidro'        // Kyoto: grelha espacial de aço e vidro, pórtico geométrico
  | 'arcos-cupula'         // Cairo: arcos pontudos, faixas ablaq, torre de relógio com cúpula
  | 'beiral-duplo'         // Xi'an: telhado duplo de beiral curvo (飞檐) sobre colunas vermelhas
  | 'frontao-vitoriano'    // Dublin (Connolly Station, 1844): fachada italianate em granito, duas torres e frontão vitoriano

export type EntradaEstacao = 'portico-largo' | 'arcos-redondos' | 'portico-vidro' | 'arcos-pontudos' | 'arcos-simetricos' | 'arcos-italianate'

/** Peças do kit modular usadas por cada estação. */
export type PecaKit = 'plataforma' | 'banco' | 'relogio' | 'quadro-partidas' | 'lampiao' | 'lanterna-vermelha' | 'muxarabi' | 'bilheteria' | 'bicicletario'

export interface PaletaEstacao {
  parede: string
  acento: string
  cobertura: string
  vidro: string
  piso: string
  placaFundo: string
  placaTexto: string
  luz: string
}

export interface EstacaoVisual {
  id: string
  /** Letreiro principal, na escrita local (árabe corre da direita para a esquerda). */
  letreiro: string
  /** Segunda linha opcional (nome internacional ou leitura). */
  subtitulo?: string
  /** Fonte do letreiro (CJK precisa de família com ideogramas para ficar legível). */
  fonte: 'serifa' | 'sem-serifa' | 'cjk' | 'arabe'
  cobertura: CoberturaEstacao
  entrada: EntradaEstacao
  paleta: PaletaEstacao
  kit: PecaKit[]
  /** Quantos bancos de espera na frente. */
  bancos: number
  /** Modelo pintado em public/modelos/<modelo>.glb; ausente = só o diorama do kit (nenhum pedido de rede). */
  modelo?: string
  /** Frente padrão do modelo pintado (quando houver), antes do giro do pavilhão. */
  frenteModelo?: FrenteEstacao
  /** Prédio real que inspira (resumo; detalhes e fontes no documento de evidências). */
  referencia: string
  /** Três traços reais que sobrevivem à estilização diorama. */
  tracos: [string, string, string]
}

export const ESTACOES_VISUAIS: Record<string, EstacaoVisual> = {
  freiburg: {
    id: 'freiburg', letreiro: 'Hauptbahnhof', subtitulo: 'Freiburg (Breisgau)', fonte: 'sem-serifa',
    cobertura: 'marquise-aco-vidro', entrada: 'portico-largo',
    paleta: { parede: '#d9dcdf', acento: '#1f3a5f', cobertura: '#8a949c', vidro: '#9cc3d8', piso: '#b8b3a8', placaFundo: '#1f3a5f', placaTexto: '#ffffff', luz: '#ffe2a8' },
    kit: ['plataforma', 'banco', 'relogio', 'quadro-partidas', 'lampiao', 'bicicletario'], bancos: 2,
    referencia: 'Freiburg (Breisgau) Hauptbahnhof (prédio de 1999–2001): volume claro e envidraçado, marquise de aço sobre a entrada, torre de escritórios com relógio, ponte Stühlinger e bondes à porta.',
    tracos: ['marquise fina de aço e vidro sobre a calçada', 'torre de relógio ferroviário (mostrador branco, ponteiros pretos)', 'faixa azul-marinho com letreiro branco Hauptbahnhof'],
  },
  strasbourg: {
    id: 'strasbourg', letreiro: 'Gare de Strasbourg', subtitulo: 'SNCF', fonte: 'serifa',
    cobertura: 'bolha-vidro-curva', entrada: 'arcos-redondos',
    paleta: { parede: '#c98f86', acento: '#8f5a52', cobertura: '#dfe9ee', vidro: '#cfe6ef', piso: '#c7bba9', placaFundo: '#2d3a4a', placaTexto: '#f4efe6', luz: '#ffd9a0' },
    kit: ['plataforma', 'banco', 'relogio', 'quadro-partidas', 'lampiao'], bancos: 2,
    referencia: 'Gare de Strasbourg (1883, arenito rosa dos Vosges) envolta desde 2007 pela verrière curva de vidro e aço (AREP, 120 m × 25 m) que protege a fachada histórica com arcos e relógio central.',
    tracos: ['casca curva de vidro translúcido diante da fachada', 'fachada de arenito rosa com arcos redondos', 'relógio central no frontão'],
  },
  kyoto: {
    id: 'kyoto', letreiro: '京都駅', subtitulo: 'KYOTO STATION', fonte: 'cjk',
    cobertura: 'trelica-vidro', entrada: 'portico-vidro',
    paleta: { parede: '#8c949b', acento: '#3f4a55', cobertura: '#5d666e', vidro: '#a9c7d6', piso: '#c9c6bf', placaFundo: '#f4f4f2', placaTexto: '#1b2a3a', luz: '#f6f1e2' },
    kit: ['plataforma', 'banco', 'relogio', 'quadro-partidas', 'lampiao', 'bilheteria'], bancos: 3,
    referencia: '京都駅 (Hiroshi Hara, 1997): átrio-vale de aço e vidro com grelha espacial (matrix), pórtico geométrico cinza, sinalização ferroviária limpa com bilíngue japonês/inglês.',
    tracos: ['grelha geométrica de aço sobre vidro (matrix)', 'pórtico retangular recortado, cinza-grafite', 'placa branca limpa com 京都駅 em preto-azulado'],
  },
  cairo: {
    id: 'cairo', letreiro: 'محطة مصر', subtitulo: 'Ramsès', fonte: 'arabe',
    cobertura: 'arcos-cupula', entrada: 'arcos-pontudos',
    paleta: { parede: '#d9b97f', acento: '#9c5b34', cobertura: '#b98b4f', vidro: '#7d9aa3', piso: '#cdb48c', placaFundo: '#24402f', placaTexto: '#f3e2b5', luz: '#ffc77a' },
    kit: ['plataforma', 'banco', 'relogio', 'lampiao', 'muxarabi', 'quadro-partidas'], bancos: 2,
    referencia: 'محطة مصر / Estação Ramsés (1893, reformada em estilo neo-islâmico/mameluco em 1955): arenito ocre e creme, faixas alternadas (ablaq), arcos pontudos, torreão de relógio, janelas com muxarabi e letreiro árabe.',
    tracos: ['faixas ablaq creme/terracota e arcos pontudos', 'torreão de relógio com cúpula', 'letreiro árabe محطة مصر (direita para a esquerda) e muxarabi'],
  },
  xian: {
    id: 'xian', letreiro: '西安站', subtitulo: "XI'AN", fonte: 'cjk',
    cobertura: 'beiral-duplo', entrada: 'arcos-simetricos',
    paleta: { parede: '#5d5f63', acento: '#a8282a', cobertura: '#3e4248', vidro: '#6f8a96', piso: '#a9a39a', placaFundo: '#a8282a', placaTexto: '#f2c94c', luz: '#ff9a4a' },
    kit: ['plataforma', 'banco', 'relogio', 'lanterna-vermelha', 'quadro-partidas'], bancos: 2,
    referencia: '西安站 (fachada reformada em estilo Tang/Ming, defronte à muralha de Xi\'an): tijolo cinza-escuro, colunas e esquadrias vermelhas, telhado duplo de telha cinza com beirais curvos (飞檐), letreiro vermelho e dourado.',
    tracos: ['telhado duplo de telha cinza com pontas curvas para cima', 'colunas vermelhas e entradas simétricas em arco sobre tijolo cinza', 'lanternas vermelhas e letreiro dourado 西安站'],
  },
  dublin: ESTACAO_VISUAL_DUBLIN,
}
