# Auditoria independente — #981

Base da tarefa: `43e99863` (integração de #980). Sem navegador, áudio pago ou alterações no motor.

## Achados corrigidos

| Local | Achado | Correção |
|---|---|---|
| Omar / Hoda, kora | Duas produções latinas reproduziam literalmente a opção árabe (em outro alfabeto); a evidência de produção própria era inflada. | Substituídas por paráfrases: pergunta por lugar/meninos e descrição de jogar/comer, respectivamente. |
| Omar B1, kora | `وحيدلوك` atribui ação plural a Zeinab, sujeito singular feminino; `ولاد الحي` e `بخير` mais formais do que o registro do personagem. | `وحتقولك`, `ولاد الحارة`, `تمام`. |
| Kora, enredo | Crianças já terminaram o jogo na fala de Zeinab, embora Hoda diga que estão por chegar; Omar guarda a bola até o jogo. | Separado hábito e futuro: levam a bola de volta, meninos chegarão para comer; glosas ajustadas. |
| Zeinab, roshitta | Eco de kora dizia que Omar ainda estava com a bola, embora já a tenha entregado. | Passado (`كان معاه`). |
| Hoda, roshitta | Formação truncada `الطريق لأميرة` e sequência sem pausa `معايا شايلاها`. | Construção mais natural, pausa na explicação. |
| Zeinab / Amira, roshitta | Registro burocrático `أصرف الدوا` em recado e saudação simultânea ao largo e à sala, sem transição de interior. | `أجيب الدوا` e saudação ao largo. |

## Conferências por eixo

- As 18 instâncias dos seis capítulos foram verificadas com as escolhas registradas na cidade, não com fixtures de diálogos copiadas do autor. O teste chama `sayFree` e `matchChoice` e verifica evidência, ausência de ganho indevido, flags, resposta corretiva e curiosidade.
- Cada produção cadastrada (4 × 18 = 72) percorre duas tentativas independentes, uma limpa e outra após errada; cópia exata da forma apresentada não é produção. Formas árabes normalizadas (hamza, harakat, ta marbuta, ya, espaços) e vocativo/cortesia foram confrontadas com errada e info. Correspondência aproximada pode recusar uma entrada ambígua, mas não redirecioná-la para a intenção errada.
- Romanizações A1: conferidas ocorrências de consonantes cairotinas e artigos solares (ir-rōšitta, id-dawa, iš-šāy, is-sabīl, in-naharda e iṣ-ṣubḥ). A2/B1: sem romanização ou harakat. Glosas de “obrigada/obrigado” coerentes com o falante; adjetivos/verbo de Zeinab, Hoda e Amira no feminino. Formas fixas usuais no egípcio, como agradecimento e الحمد لله, mantidas. Progressão de extensão das falas principais medida nos seis nós; resposta mínima continua reutilizável nos três níveis.
- Geografia: norte = −z. Qalawun (−14, −20) e ahwa (−8,5, 4) ficam a oeste; Hoda (3,2, 3) está em frente à ahwa, Zeinab (−3,2, −43,5) em frente ao sabil (8, −44), farmácia a leste entre Qalawun e sabil; Amira (34, −49,5) no Largo do Khan, após o sabil virando a leste. Omar (20,3, 21) junto à entrada sul do Suq al-Sagha, ao norte da estação (0, 28). De Zeinab voltando para sul, a calçada leste fica à esquerda. Conferido com o mapa e o conhecimento canônico, inclusive café/chá e profissões.
- Seis ecos condicionais: uma flag específica do outro fio; testados sem flags, com todas as demais flags antigas/novas e só com a específica.
- Seis percursos intercalados (duas ordens × três níveis), abrindo os dois novos antes dos antigos em uma das ordens; 12 etapas por percurso, salvamento serializado e reset após cada conclusão; reabertura forçada testa recompensa única, não só ocultação. Seis fichas autorais permanecem sem capítulos e substituem cena; bot com/sem texto livre em três níveis. Pacote de cidade e prefixos de memória validados.
- Sem mudanças em fanus, dikka, cenas antigas, mapa, conhecimento ou outros eixos da cidade. As matrizes foram recalculadas e permaneceram idênticas, com ambos os itens em “ouve e diz”.
- Escopo: zone check do delta próprio passa; o check cumulativo de origin/main identifica a mudança de teste compartilhado de #980, já registrada na evidência daquela parte. Não foi alterada por esta revisão.
