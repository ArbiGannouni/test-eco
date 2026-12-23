// Requests continue to use the network. Admin responses are never cached here.
self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('push',event=>{
 const {number,test}=event.data?.json()||{}
 event.waitUntil((async()=>{
  await self.registration.showNotification(test?'Test en arrière-plan · Velnori':'Nouvelle commande · Velnori',{
  body:test?'Les notifications fonctionnent sur cet appareil.':number||'Ouvrez le tableau de bord.',
  icon:'/admin-192.png',
  silent:false,
  tag:test?'velnori-test':number||'velnori-order'
  })
  // Only store the time and kind, never order data.
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  const background=!clients.some(c=>c.visibilityState==='visible'&&(new URL(c.url).pathname.startsWith('/commandes/')||new URL(c.url).hash==='#dashboard'))
  const receipt={time:Date.now(),test:Boolean(test),background}
  const cache=await caches.open('velnori-alerts')
  await cache.put('/last-alert',Response.json(receipt))
  if(test)await cache.put('/last-push-test',Response.json(receipt))
  if(background)await cache.put('/last-background-alert',Response.json(receipt))
  for(const client of clients)client.postMessage('alert-shown')
 })())
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  const app=windows.find(client=>new URL(client.url).pathname.startsWith('/commandes/'))
  if(!app)return self.clients.openWindow('/commandes/')
  app.postMessage('refresh-orders')
  return app.focus()
 })())
})
