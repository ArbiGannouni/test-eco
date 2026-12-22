// Requests continue to use the network. Admin responses are never cached here.
self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('push',event=>{
 const {number}=event.data?.json()||{}
 event.waitUntil(self.registration.showNotification('Nouvelle commande · Velnori',{
  body:number||'Ouvrez le tableau de bord.',
  icon:'/admin-192.png',
  tag:number||'velnori-order'
 }))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil(self.clients.openWindow('/?admin-app#dashboard'))
})
