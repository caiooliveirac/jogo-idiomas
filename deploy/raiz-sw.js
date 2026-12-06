// Servido em idiomas.mnrs.com.br/sw.js no lugar do service worker do app antigo.
// O worker antigo (escopo /) devolvia a casca do app antigo guardada no aparelho ao abrir a raiz,
// sem consultar o servidor; por isso o redirecionamento / -> /jogo/ sozinho não chegava a quem
// já tinha aberto o app antigo. Este worker substitui aquele, apaga só os caches dele, se
// desregistra e recarrega as abas que estavam na raiz (que então seguem para o jogo).
// Não mexe em progresso: ele mora no banco do servidor e no armazenamento da página, não nos caches.
const ANTIGOS = /^idiomas-(shell-|meta-v1$|fontes-v1$|lang-v1$|audio-v1$|mundo-v1$)/
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (ANTIGOS.test(name)) await caches.delete(name)
  const abas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  await self.registration.unregister()
  for (const aba of abas) {
    const path = new URL(aba.url).pathname
    if (path === '/' || path === '/index.html') await aba.navigate('/jogo/').catch(() => {})
  }
})()))
