// Missão "Dagu: o Ā Qiáng e o tambor" (鼓楼东广场, largo a leste da Torre do Tambor).
// Gancho: o Ā Qiáng, estudante que toca no grupo de tambores da Torre nos fins de semana, sabe pelo Lǎo Zhōu
// (`laozhou:gulou`) que o herói deu a hora a ele e, pelo Liú Shīfu (`liushifu:chuzuche`), que o herói vai ao 大雁塔.
// Pergunta "你会打鼓吗？": o herói aprende a diferença entre 不会 (não sei) e 不能 (não posso) e diz o que sabe fazer.
// Grava `aqiang:dagu` (a Hé Jiě lembra). Fato real: o 西安鼓乐 (música de tambores de Xi'an, tradição de mais de mil
// anos) é patrimônio imaterial da UNESCO desde 2009; a Torre faz toques de tambor para o público.
// Currículo: Lição 10 (会/能, dizer o que sabe fazer) e GF0025 (hobbies e fim de semana) do 体验汉语·生活篇.
// Só dados (T-06). Flags `aqiang:*` ficam na memória da cidade. Falas passam por `npm run lexico` (skill jogo-aprender).
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const aqiang_dagu: DialogNode = {
    curriculo: ['zh.can.dizer-o-que-sabe-fazer', 'zh.gram.hui-neng', 'zh.can.falar-de-hobbies'],
    lines: [
      diz('aqiang', {
        A1: ['你好！我是阿强，我会打鼓！', '«Nǐ hǎo! Wǒ shì Ā Qiáng, wǒ huì dǎ gǔ!» Olá! Sou o Ā Qiáng, eu sei tocar tambor!'],
        A2: ['你好！我叫阿强，是学生。我会打鼓，周末在鼓楼打。', 'Olá! Me chamo Ā Qiáng, sou estudante. Sei tocar tambor; nos fins de semana toco na Torre do Tambor.'],
        B1: ['你好！我叫阿强，还是学生。打鼓是我的爱好，周末我在鼓楼跟大家一起打。', 'Olá! Me chamo Ā Qiáng, ainda sou estudante. Tocar tambor é o meu hobby; nos fins de semana toco com o grupo na Torre.'],
      }),
      // consequência: o Lǎo Zhōu (laozhou_gulou) contou que o herói deu a hora a ele
      diz('aqiang', {
        A1: ['老周说，你告诉他几点了！', '«Lǎo Zhōu shuō, nǐ gàosu tā jǐ diǎn le!» O Lǎo Zhōu disse que você contou a hora para ele!'],
        A2: ['老周说你帮他看了几点，谢谢你！', 'O Lǎo Zhōu disse que você viu a hora para ele. Obrigado!'],
        B1: ['老周说你帮他看了几点，他才没错过我们打鼓。谢谢你！', 'O Lǎo Zhōu disse que você viu a hora para ele, e assim ele não perdeu o nosso tambor. Obrigado!'],
      }, 'laozhou:gulou'),
      // consequência: o Liú Shīfu (liushifu_chuzuche) contou do passeio ao 大雁塔
      diz('aqiang', {
        A1: ['刘师傅说，你坐地铁去大雁塔！', '«Liú Shīfu shuō, nǐ zuò dìtiě qù Dàyàntǎ!» O Liú Shīfu disse que você vai de metrô ao Dàyàntǎ!'],
        A2: ['刘师傅说你要去大雁塔，坐地铁对吧？', 'O Liú Shīfu disse que você vai ao Pagode de metrô, certo?'],
        B1: ['刘师傅说你要去大雁塔，他还叫你别打车，坐地铁去，是吧？', 'O Liú Shīfu disse que você vai ao Pagode, e que mandou você ir de metrô em vez de táxi, né?'],
      }, 'liushifu:chuzuche'),
      diz('aqiang', {
        A1: ['你呢？你会打鼓吗？', '«Nǐ ne? Nǐ huì dǎ gǔ ma?» E você? Sabe tocar tambor?'],
        A2: ['你呢？你会打鼓吗？', 'E você? Sabe tocar tambor?'],
        B1: ['你呢？你会打鼓吗？要不要试试？', 'E você? Sabe tocar tambor? Quer experimentar?'],
      }),
    ],
    choices: [
      { // errada: 不能 (não posso) no lugar de 不会 (não sei); ele corrige com a forma certa
        de: '我不能打鼓。', pt: por('«Wǒ bù néng dǎ gǔ.» Eu não posso tocar tambor.', 'Eu não posso tocar tambor.', 'Eu não posso tocar tambor.'), ok: false,
        reply: [diz('aqiang', {
          A1: ['不能？你是不会吧？', '«Bù néng? Nǐ shì bú huì ba?» Não pode? Você quer dizer que não sabe, né?'],
          A2: ['不能？为什么不能？你是不会吧？', 'Não pode? Por que não? Você quer dizer que não sabe, né?'],
          B1: ['不能？没人不让你打呀！你想说的是不会吧？', 'Não pode? Ninguém está te proibindo! Você quer dizer que não sabe, né?'],
        }), diz('aqiang', {
          A1: ['你说：我不会打鼓。', '«Nǐ shuō: wǒ bú huì dǎ gǔ.» Diga: eu não sei tocar tambor.'],
          A2: ['没学过就说：我不会打鼓。', 'Se nunca aprendeu, diga: eu não sei tocar tambor.'],
          B1: ['没学过的东西，我们说“不会”：我不会打鼓。', 'O que a gente nunca aprendeu é "不会": eu não sei tocar tambor.'],
        })],
      },
      { // certa: diz o que não sabe e o que sabe fazer; ele convida para o fim de semana e grava a flag
        de: por('我不会打鼓。', '我不会打鼓，我会说一点儿中文。', '我不会打鼓，不过我会说一点儿中文！'),
        pt: por('«Wǒ bú huì dǎ gǔ.» Eu não sei tocar tambor.', 'Não sei tocar tambor; sei falar um pouco de chinês.', 'Não sei tocar tambor, mas sei falar um pouco de chinês!'),
        ok: true, producoes: ['我不会打鼓。', '我不会。', '我不会打鼓，我会说一点儿中文。', '我不会打鼓，我会说中文。'],
        set: ['aqiang:dagu'], reward: { xp: 10, friend: 'Ā Qiáng', stat: { cultura: 1 } }, effect: 'fechar',
        reply: [
          diz('aqiang', {
            A1: ['没关系！周末来鼓楼，我教你！', '«Méi guānxi! Zhōumò lái Gǔlóu, wǒ jiāo nǐ!» Não tem problema! Venha à Torre no fim de semana, eu te ensino!'],
            A2: ['没关系，你中文说得很好！周末来鼓楼，我教你打鼓。', 'Não tem problema, você fala chinês muito bem! Venha à Torre no fim de semana que eu te ensino tambor.'],
            B1: ['没关系，你中文说得不错嘛！这个周末来鼓楼，我教你打鼓。', 'Não tem problema, seu chinês está ótimo! Venha à Torre neste fim de semana que eu te ensino tambor.'],
          }),
          diz('aqiang', {
            A1: ['我爷爷也是这样教我的。', '«Wǒ yéye yě shì zhèyàng jiāo wǒ de.» Meu avô também me ensinou assim.'],
            A2: ['我爷爷以前也打鼓，是他教我的。', 'Meu avô também tocava tambor; foi ele que me ensinou.'],
            B1: ['我爷爷以前就在鼓楼打鼓，我小时候是他一点一点教我的。', 'Meu avô tocava tambor na Torre; quando eu era pequeno, ele me ensinou aos pouquinhos.'],
          }),
        ],
      },
      { // curiosidade: a que horas tocam (reencontro com 几点 e 打鼓, agora na boca do jogador)
        de: '你们周末几点打鼓？', pt: por('«Nǐmen zhōumò jǐ diǎn dǎ gǔ?» A que horas vocês tocam tambor no fim de semana?', 'A que horas vocês tocam tambor no fim de semana?', 'A que horas vocês tocam tambor no fim de semana?'), ok: true, info: true,
        reply: [diz('aqiang', {
          A1: ['六点！你来听吧！', '«Liù diǎn! Nǐ lái tīng ba!» Às seis! Venha ouvir!'],
          A2: ['六点！我们打的是西安鼓乐，你来听吧！', 'Às seis! O que tocamos é a música de tambores de Xi\'an; venha ouvir!'],
          B1: ['六点开始。我们打的是西安鼓乐，已经有很长的历史了！', 'Começa às seis. O que tocamos é a música de tambores de Xi\'an, que tem uma história muito longa!'],
        })],
      },
    ],
  }

  return { aqiang_dagu }
}

export const DAGU: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
