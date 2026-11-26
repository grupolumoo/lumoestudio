// Service worker mínimo: deixa o Estúdio instalável no celular.
// Não guarda páginas em cache (os dados são sempre os mais recentes).
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})
