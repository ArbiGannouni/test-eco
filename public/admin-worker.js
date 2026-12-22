// Requests continue to use the network. Admin responses are never cached here.
self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('push',event=>{
 const {number,test}=event.data?.json()||{}
 event.waitUntil(self.registration.showNotification(test?'Test en arrière-plan · Velnori':'Nouvelle commande · Velnori',{
  body:test?'Les notifications fonctionnent sur cet appareil.':number||'Ouvrez le tableau de bord.',
  icon:'/admin-192.png',
  tag:test?'velnori-test':number||'velnori-order'
 }))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil(self.clients.openWindow('/?admin-app#dashboard'))
})
