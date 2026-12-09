# Issue #678 — voz contínua no Safari do iPhone: evidências

**Tudo aqui é SIMULAÇÃO** (relógio fictício, áudio/microfone/fetch falsos, sem navegador). Nenhum número abaixo foi medido
num iPhone. A medição real fica pronta no painel **⏱️ Teste** da conversa, aberto pela URL:

- `/jogo/?cidade=freiburg&nivel=A1&conversa=lena&voz=1&teste=1` (Lena — precisa da ficha da t1 na `mission/673`)
- `/jogo/?cidade=freiburg&nivel=A1&conversa=hug&voz=1&teste=1` (Frau Hug)

No celular: tocar **🎙️ Conversa por voz** uma vez, falar, e no fim tocar **📋 Copiar relatório** (texto + JSON por turno).

## O que os testes provam (`testes-voz.txt`)

| Cenário | Teste | Resultado simulado |
|---|---|---|
| 1 toque | `desbloqueia áudio e abre microfone no toque` | `desbloquear()` e `getUserMedia` chamados antes do 1º `await`; restrições `echoCancellation/noiseSuppression/autoGainControl/channelCount:1` |
| 1ª resposta (abertura, medida do toque) | idem | bytes +90 ms, som +120 ms (início real = bytes + 30 ms de start simulado) |
| Turnos 2 e 3 | idem | det. fim de fala ≥ 1500 ms (pausa de aprendiz), STT 120 ms, Opus 400 ms (servidor 380), TTS ttfb 60 / total 85 ms |
| Bytes ≠ reprodução | `atraso entre bytes e start() real aparece separado` | fim→bytes **2410 ms**, fim→som **2495 ms** (dec+start 85 ms) |
| "Langsamer, bitte" por cima da Lena (balão 0 de 3) | `corta o áudio na hora…` | corte em 180–260 ms do 1º quadro de voz (confirmação anti-eco de 180 ms no alto-falante); 3 balões cortados; escuta **não** recebe nada do turno cortado; 1 único turno novo com `interrompeu: { turno, falasOuvidas: [], trechoOuvido }` |
| Corte no balão 1 | `corte no balão 1` | escuta recebe só `[0]` com `cortada: true` |
| Fala por cima enquanto o modelo pensa | `aborta o turno em voo e descarta resposta atrasada` | `AbortSignal` abortado; resposta velha ignorada; só a nova aparece |
| Anti-eco | `alto-falante: eco proporcional…` | eco 0,6× e 0,75× da saída não disparam; voz 1,5× dispara após ≥ 180 ms; fone aceita 0,5× |
| Pausa de aprendiz | `silêncio de 900 ms no meio não envia…` | 900 ms: nada enviado; 1500 ms: 1 WAV (16 kHz) e 1 turno |
| Pré-roll | `a 1ª sílaba entra na gravação` | ≥ 300 ms de voz anteriores à confirmação presentes no WAV |
| Encerrar | `fechar/pagehide…` | trilhas `stop()`, `AudioContext.close()`, `AbortController` abortado, estado `parado` |
| Fallback | `TTS 503…`, `STT do servidor 503…` | texto/legenda seguem; STT cai para o reconhecimento do navegador agregando pausas ("Langsamer" + "bitte") |
