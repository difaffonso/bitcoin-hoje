// Service worker do Bitcoin hoje: só mostra os avisos dos alertas de preço.
// Não guarda nada em cache e não intercepta as buscas da página (o app continua sempre ao vivo).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', ev => ev.waitUntil(self.clients.claim()));

self.addEventListener('push', ev => {
  let d = {};
  try { d = ev.data ? ev.data.json() : {}; } catch (e) { d = {corpo: ev.data ? ev.data.text() : ''}; }
  const titulo = d.titulo || 'Alerta de preço', url = typeof d.url === 'string' && d.url.startsWith('/') ? d.url : '/';
  ev.waitUntil((async () => {
    await self.registration.showNotification(titulo, {body: d.corpo || '', tag: d.tag || 'alerta', data: {url}, renotify: true});
    // número vermelho no ícone: quantos avisos estão esperando (o app zera quando abre)
    try { const n = (await self.registration.getNotifications()).length; if (self.navigator.setAppBadge) await self.navigator.setAppBadge(Math.max(1, n)); } catch (e) {}
  })());
});

self.addEventListener('notificationclick', ev => {
  ev.notification.close();
  const url = (ev.notification.data && ev.notification.data.url) || '/';
  ev.waitUntil((async () => {
    const abertas = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
    for (const c of abertas) { if ('focus' in c) { try { c.postMessage({tipo: 'alerta-aberto', url}); } catch (e) {} return c.focus(); } }
    return self.clients.openWindow(url);
  })());
});
