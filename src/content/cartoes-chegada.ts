// Cartões estáticos de chegada (#663): só dados, usados no bootstrap sem puxar world.ts nem three.
// Mantidos em src/content/ para o motor/UI não fixar nomes de cidades nem praças (#652).

export interface CartaoChegada {
  cityId: string
  cidade: string
  /** nome da estação como na placa local (京都駅, محطة مصر…) */
  estacao?: string
  estacaoPt?: string
  lang: string
}

/**
 * Destinos que o cartão estático de index.html sabe pintar antes do JS (o micro-script inline tem uma
 * cópia; transicao-chegada.test.ts confere as duas contra o mundo). Freiburg é o padrão.
 */
export const CARTOES_CHEGADA: Record<string, CartaoChegada> = {
  freiburg: { cityId: 'freiburg', cidade: 'Freiburg · Münsterplatz', lang: 'de', estacao: 'Freiburg (Breisgau) Hauptbahnhof', estacaoPt: 'estação central de Freiburg' },
  strasbourg: { cityId: 'strasbourg', cidade: 'Strasbourg · Place de la Cathédrale', lang: 'fr', estacao: 'Gare de Strasbourg', estacaoPt: 'estação de Strasbourg' },
  kyoto: { cityId: 'kyoto', cidade: 'Kyoto · rua do templo', lang: 'ja', estacao: '京都駅', estacaoPt: 'estação de Kyoto (Kyōto-eki)' },
  cairo: { cityId: 'cairo', cidade: "Cairo · Shari' al-Muizz", lang: 'arz', estacao: 'محطة مصر', estacaoPt: 'estação Ramsés (Maḥaṭṭet Maṣr)' },
  xian: { cityId: 'xian', cidade: "Xi'an · Beiyuanmen", lang: 'zh', estacao: '西安站', estacaoPt: "estação de Xi'an (Xī'ān zhàn)" },
  dublin: { cityId: 'dublin', cidade: 'Dublin · Liffey', lang: 'en', estacao: 'Connolly Station', estacaoPt: 'estação Connolly de Dublin' },
}
