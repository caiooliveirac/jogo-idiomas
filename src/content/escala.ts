// Unidade linear do mundo: metro. Ângulos em radianos, tempos em segundos.
// As faixas visuais são critérios iniciais de enquadramento do projeto.
export const escala = {
  adulto: { altura: 1.74, raioColisao: 0.36 },
  porta: { largura: 1.04, altura: 2.12, macaneta: 1.03, vestibulo: 1.85 },
  janela: { largura: 1.10, altura: 1.42, peitoril: 0.86 },
  predio: { terreo: 3.40, pavimento: 3.05 },
  rua: { calcada: 1.65, larguraReferencia: 6 },
  mobiliario: { balcao: 0.95, banco: 0.46 },
  movimento: { caminhada: 1.45, corrida: 4.5, cicloAndar: 1.50, cicloCorrer: 2.55 },
  camera: {
    fovVertical: 54, perto: 0.07, longe: 240, alturaAlvo: 1.48,
    distancia: 3.85, distanciaRetrato: 4.25, ombro: 0.10,
    inclinacao: 0.21, inclinacaoMin: -0.70, inclinacaoMax: 0.96,
    olharAdiante: 2, alturaOlhar: 1.30, ganhoGiro: 3.5, velocidadeAngularMax: 3.6, ganhoDistancia: 7,
    margemParede: 0.16, folgaCamera: 0.12, pertoDoCorpo: 0.68,
    ganhoArrasteX: 0.006, ganhoArrasteY: 0.005, pausaSeguimento: 2,
  },
  limites: {
    alturaM: [1.69, 1.80], larguraM: [0.40, 0.66],
    portaTelaPx: [24, 180], portaAlturaM: [2.00, 2.30], portaLarguraM: [0.90, 1.20],
    corredorLivreM: [0.20, 0.60], alturaTela: [0.33, 0.53],
    margemFrente: [0.12, 0.75], invisivelS: [0, 0.30], passoCameraM: [0, 0.68],
    giroCameraRad: [0, 0.26], apoioM: [0, 0.025], velocidadeMps: [1.40, 1.50],
    erroPercursoM: [0, 0.06], andarM: [2.80, 3.60], janelaAlturaM: [1.05, 1.65],
    peitorilM: [0.75, 1.05], calcadaM: [1.20, 2.50], ruaM: [4.0, 9.0],
    balcaoM: [0.85, 1.10], bancoM: [0.40, 0.52], macanetaM: [0.85, 1.15], deslizamentoPeM: [0, 0.10], cicloM: [1.30, 1.70],
  },
} as const
