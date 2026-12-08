// Dicas de estação para a tela de transição (#595). Só dados: a fonte única é o catálogo CEFR validado
// da t1 (`content/dicas-viagem.ts`, 60 dicas = 5 cidades × A1/A2/B1 × 4), adaptado ao formato da tela.
// Exposição apenas: salvar a palavra põe na revisão, nunca vira evidência (ver core/dicas-estacao.ts).
import type { DicaEstacao } from '../core/dicas-estacao.ts'
import type { Line } from '../core/types.ts'
import { DICAS_VIAGEM } from './dicas-viagem.ts'

/** Estação de cada cidade, como aparece na placa (nome local + leitura em português). */
export const ESTACOES: Record<string, { local: string; pt: string }> = {
  freiburg: { local: 'Freiburg (Breisgau) Hauptbahnhof', pt: 'estação central de Freiburg' },
  strasbourg: { local: 'Gare de Strasbourg', pt: 'estação de Strasbourg' },
  kyoto: { local: '京都駅', pt: 'estação de Kyoto (Kyōto-eki)' },
  cairo: { local: 'محطة مصر', pt: 'estação Ramsés (Maḥaṭṭet Maṣr)' },
  xian: { local: '西安站', pt: "estação de Xi'an (Xī'ān zhàn)" },
  dublin: { local: 'Connolly Station', pt: 'estação Connolly de Dublin' },
}

export const DICAS_ESTACAO: readonly DicaEstacao[] = DICAS_VIAGEM.map(d => ({
  id: d.id,
  lang: d.lang,
  nivel: d.level,
  frase: d.phrase,
  leitura: d.reading,
  pt: d.pt,
  nota: d.context,
  vocab: d.vocab ? { termo: d.vocab.term, pt: d.vocab.pt } : undefined,
  audioLine: d.audioLine ? ({ who: d.audioLine.who, de: d.audioLine.de, pt: d.pt } as Line) : undefined,
}))
