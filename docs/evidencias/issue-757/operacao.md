# #757 — Operação da conta privada (proposta para o vault)

Não houve acesso ao vault, Cloudflare, GitHub remoto, Mac, iPhone ou produção nesta revisão. Estas são instruções para o dono, **não** alterações de infraestrutura executadas.

## Decisões de produto para confirmar jogando

- Identidade: a conta do navegador que já tem o progresso deve ser vinculada **primeiro**. Browsers autenticados pela mesma identidade recuperam a conta. Os apps particulares usam Service Auth mapeado à mesma identidade. O código de seis caracteres e o cookie seguem disponíveis no fluxo clássico.
- Mescla: união/máximo do progresso durável, conquistas, Caderno, diário etc.; saldo, profissão ativa, nível escolhido, cidade, posição e relógio pelo instante da edição mais recente, não pela demora do envio. O servidor carimba o recebimento e limita adiantamentos do relógio a 60 s. Empate de escalares: vence o recebido.
- A posição externa volta ao reabrir a cidade, desde que livre no mapa atual. Interiores usam sua sessão persistida; se o mapa mudar, a posição segura inicial é usada. Uma atividade em curso nunca é interrompida para trocar de cidade, posição ou saldo; a aplicação em memória espera a atividade/painel fechar.
- Pendências sem rede ficam no aparelho. Sincronia ao abrir/voltar à aba/app, recuperar rede e a cada 60 s com a página visível; o estado de conta diferente é explícito e não transfere os dados locais silenciosamente. Contagem de aparelhos é contagem de sessões, não garantia de identificar hardware único.
- Service Token é credencial privada **do app instalado**, não de JS. Quem tiver acesso ao binário nativo poderá extraí-la; não distribuir esse build, limitar validade/escopo, revogar quando um aparelho for perdido. O hash de identidade é pseudônimo, não anonimização.
- Limites: a API aceita save integral de até 512 KiB; se exceder, mantém o save local, indica pendência e não o trunca. Livros e vocabulário viajam separados. O navegador não retém fila ou save em nuvem se não tiver rede, nem pode garantir armazenamento se o dispositivo estiver sem espaço.

## Configuração exclusivamente pelo dono

1. Fazer backup do diretório de dados da conta e da configuração do serviço, incluindo arquivos de sessão/livros/identidades se existirem. Não excluir nem editar contas antigas. Garantir que nginx e o serviço novo foram instalados pelo fluxo normal de entrega; o backend continua ligado só a 127.0.0.1 e deve receber o JWT assinado do Access, não um cabeçalho de e-mail.
2. No Cloudflare Zero Trust, em **Access → Applications**, identificar a aplicação privada que já protege o jogo e a API. Copiar o **Application Audience (AUD) Tag** e o domínio do time (`<time>.cloudflareaccess.com`). Manter a política interativa que já permite apenas o dono. Não criar Bypass nem liberar o host ao público. Se usar aplicação específica para a API, incluir seu AUD e confirmar que o navegador autenticado também consegue entrar na API sem redirecionamento.
3. Em **Access controls → Service credentials → Service Tokens**, gerar um token de validade limitada para cada instalação particular (Mac/iPhone). Guardar ID e segredo em local seguro: o segredo só é apresentado na criação. Na aplicação Access correta, acrescentar política **Service Auth** com Include exclusivamente dos tokens criados (restrita à API onde aplicável), sem remover a política Allow do dono. Não usar token amplo de outra aplicação. Referências oficiais: [Service tokens](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/), [validar JWT de aplicação](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) e [claims de aplicação](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/application-token/).
4. No servidor, configurar privadamente `/etc/jogo-idiomas/conversa.env` (root, modo 0600). Preservar chaves e tetos existentes. Os valores abaixo são **placeholders**, nunca copiar literalmente; o mapeamento usa os Client IDs, não os Client Secrets. A identidade canônica de ambos os tokens deve corresponder ao e-mail que o Access afirma ao dono (minúsculas). A configuração é privada; o índice de contas grava apenas SHA-256 da identidade.

   ```dotenv
   ACCESS_TEAM_DOMAIN=<dominio-do-time>
   ACCESS_AUD=<aud-tag-da-aplicacao>
   ACCESS_SERVICE_TOKENS=<id-mac>=<identidade-canonica>,<id-iphone>=<identidade-canonica>
   # opcional; se omitido usa /cdn-cgi/access/certs do time por HTTPS
   # ACCESS_CERTS_URL=https://<dominio-do-time>/cdn-cgi/access/certs
   ```

   Pelo procedimento operacional, reiniciar `jogo-conversa`, conferir o booleano `accessAtivo` em `/jogo/api/saude` e que a aplicação real alcança `/jogo/api/conta/partida` (não colar JWTs, cookies ou e-mail em logs/issues). Certificados do Access devem vir de HTTPS válido; não apontar para um endpoint de chaves não confiável. Se a identidade falhar, depurar configuração e não contornar a verificação.
5. **Primeiro**, usando o navegador com o cookie e o progresso existentes, entrar normalmente no Access e abrir o Caderno. Esperar sincronização. Esse primeiro vínculo associa a conta legada à identidade sem apagar dados. Depois abrir outro navegador autenticado no mesmo Access e confirmar recuperação. Se uma identidade já tiver sido ligada à conta errada, não apagar cookies/dados da conta principal nem editar o índice por tentativa: requer reconciliação assistida com backup. Não vincular a uma conta de outra identidade.
6. No Mac que compila o app: copiar `apple/Local.xcconfig.example` para `apple/Local.xcconfig`, preencher `JOGO_ACCESS_CLIENT_ID` e `JOGO_ACCESS_CLIENT_SECRET` só nesse arquivo local; conferir que está ignorado e não rastreado antes de compilar. Usar o token Mac, executar `./apple/instalar-mac-iphone.sh --so-mac`, abrir o app. Para iPhone físico, substituir os valores locais pelo token iPhone e usar `./apple/instalar-mac-iphone.sh --so-ios` (com assinatura e aparelho autorizado; ver opções do instalador). Não publicar o bundle nativo com o segredo. Revogar token antigo no Cloudflare e recompilar com novo quando houver rotação/perda.
7. Se regressão, não apagar dados dos aparelhos ou da conta. Guardar backup, pausar nova instalação, rever mapeamento/políticas e reverter o deploy pelo fluxo operacional; desligar Access no backend devolve a modalidade clássica, **não** desliga a proteção externa do Cloudflare.

## Checklist do dono

Preview sugerido ao orquestrador (ainda não publicado): <https://idiomas.mnrs.com.br/jogo-preview/issue-757/>.

- Navegador A: ganhar item/moeda, avançar missão e Caderno, alterar duas preferências, mudar de cidade/posição. B começa limpo, mesmo login Access, sem digitar código: vê progresso, herói, cidade e preferências. Apagar apenas o cookie de B e recuperar a conta; testar código no fluxo clássico com Access do backend desabilitado em ambiente de teste.
- Deixar uma cena, regata ou prática aberta em B, jogar/sincronizar em A, voltar a B; nenhuma atividade é interrompida. Fechar painel/cena: conferir estado mesclado, indicador e origem no Caderno, sem teleporte no meio da partida.
- Mac e iPhone: instalar pelos comandos acima, abrir com rede, conferir mesma conta e enviar/receber em ambos os sentidos (também ao alternar app/aba). Abrir completamente sem rede, concluir atividades diferentes em duas instalações, fechar/reabrir, recuperar rede, conferir união de conquistas e evidências e o saldo/posição/relógio da edição mais recente.
- Conferir visualmente preferências/posição, texto de sincronia (tempo e aparelhos) e fluxo de entrada da cidade remota. No Mac rodar também a regressão Swift indicada em `scripts/apple-projeto.test.ts` (no Linux ela não executa WebKit).
