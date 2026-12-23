let audio
let seen
let pending=0
let timer
let busy=false
let panel
let currentUnlock
let stopChecking
const soundPreference='velnori-order-sound'
const pushPreference='velnori-background-notifications'
let waitingForSound=false
let enabled=localStorage.getItem(soundPreference)==='on'

async function resumeSound(){
 audio??=new AudioContext()
 await audio.resume()
}

let registerClip
async function loadRegister(){
 const response=await fetch('/caisse.mp3')
 if(!response.ok)throw new Error('Son indisponible')
 return audio.decodeAudioData(await response.arrayBuffer())
}

async function ring(){
 try{
  registerClip??=loadRegister()
  const buffer=await registerClip
  if(!enabled)return
  const source=audio.createBufferSource()
  source.buffer=buffer
  source.connect(audio.destination)
  source.start()
 }catch{
  registerClip=undefined
  if(enabled)fallbackChime()
 }
}

function fallbackChime(){
 const start=audio.currentTime
 for(const [index,frequency] of [880,1175,1568,1319].entries()){
  const at=start+index*.085
  const oscillator=audio.createOscillator()
  const volume=audio.createGain()
  oscillator.frequency.value=frequency
  volume.gain.setValueAtTime(.001,at)
  volume.gain.exponentialRampToValueAtTime(.19,at+.012)
  volume.gain.exponentialRampToValueAtTime(.001,at+.25)
  oscillator.connect(volume).connect(audio.destination)
  oscillator.start(at)
  oscillator.stop(at+.26)
 }
}

export function mountAlerts(root,api,openOrders,loadAlerts=()=>api('order-alerts',{})){
 panel=root
 root.innerHTML='<button class="outline" data-sound>Activer le son</button><button class="outline" data-test-sound>Tester le son</button><button class="outline" data-push>Activer les notifications</button><button class="outline" data-test-push hidden>Tester en arrière-plan</button><button class="outline" data-repair hidden>Réparer les notifications</button><span data-receipt></span><span role="status"></span><button class="link" data-open hidden>Voir les commandes</button>'
 const button=root.querySelector('[data-sound]')
 const testSound=root.querySelector('[data-test-sound]')
 const push=root.querySelector('[data-push]')
 const testPush=root.querySelector('[data-test-push]')
 const message=root.querySelector('[role=status]')
 const open=root.querySelector('[data-open]')
 let registration
 let subscription
 let activating=false
 let pushError=''
 const state=document.getElementById('pushState')
 const repair=root.querySelector('[data-repair]')
 const receipt=root.querySelector('[data-receipt]')
 const supported='PushManager' in window&&'Notification' in window&&'serviceWorker' in navigator
 function showPushState(){
  const active=Boolean(subscription)&&Notification.permission==='granted'
  push.textContent=!supported?'Notifications indisponibles dans ce navigateur':active?'Désactiver les notifications':'Activer les notifications'
  repair.hidden=testPush.hidden=!active
  push.setAttribute('aria-pressed',String(active))
  if(state){
   state.dataset.ready=String(active)
   state.textContent=!supported?'Notifications indisponibles · ouvrir les réglages':active?'Appareil enregistré · tester en arrière-plan':Notification.permission==='denied'?'Notifications bloquées par le téléphone':'Activer les notifications en arrière-plan'
  }
 }
 async function lastReceipt(){
  try{
   const cache=await caches.open('velnori-alerts')
   const started=Number(localStorage.getItem('velnori-push-test'))
   const response=await cache.match(started?'/last-push-test':'/last-alert')
   if(started&&(!response||(await response.clone().json()).time<started)){
    receipt.textContent=Date.now()-started<20000?'Test en attente…':'Test non reçu. Vérifiez les notifications, les données en arrière-plan et la batterie pour Chrome et Velnori Commandes.'
    return
   }
   if(!response)return
   const {time,test,background}=await response.json()
   const lastBackground=await cache.match('/last-background-alert')
   const backgroundTime=lastBackground&&(await lastBackground.json()).time
   if(started&&time>=started)localStorage.removeItem('velnori-push-test')
   receipt.textContent=(test?'Dernier test':'Dernière alerte commande')+' affiché'+(test?'':'e')+(background===undefined?'':background?' en arrière-plan':' au premier plan')+' le '+new Date(time).toLocaleString('fr-FR')+(!background&&backgroundTime?' · Dernière réception en arrière-plan le '+new Date(backgroundTime).toLocaleString('fr-FR'):'')+(test?' · Si vous ne voyez rien, autorisez les alertes dans les réglages du téléphone pour Chrome et Velnori Commandes.':'')
  }catch{}
 }
 async function getWorker(){
  if(!registration)registration=await navigator.serviceWorker.register('/commandes/worker.js',{updateViaCache:'none'})
  // The dashboard is outside /commandes/. Its ready promise can point at
  // a different registration, so wait for this specific worker.
  if(!registration.active){
   const worker=registration.installing||registration.waiting
   if(!worker)throw Error('Relancez Velnori Commandes.')
   await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>finish(false),12000)
    function finish(ok){
     clearTimeout(timeout)
     worker.removeEventListener('statechange',check)
     if(ok)resolve()
     else reject(Error('Activation impossible. Relancez Velnori Commandes.'))
    }
    function check(){
     if(worker.state==='activated')finish(true)
     if(worker.state==='redundant')finish(false)
    }
    worker.addEventListener('statechange',check)
    check()
   })
  }
  return registration
 }
 async function previousDevice(){
  const legacy=await navigator.serviceWorker.getRegistration('/')
  if(legacy?.active?.scriptURL===location.origin+'/admin-worker.js')return legacy.pushManager.getSubscription()
 }
 async function enablePush(renew=false){
  const {key}=await api('push-key',{})
  if(!key)throw Error('Notifications indisponibles sur le serveur.')
  const bytes=Uint8Array.from(atob(key.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-key.length%4)%4)),c=>c.charCodeAt(0))
  const worker=await getWorker()
  let device=await worker.pushManager.getSubscription()
  const oldKey=device?.options?.applicationServerKey
  if(device&&(renew||(oldKey&&String(new Uint8Array(oldKey))!==String(bytes)))){
   subscription=null
   await device.unsubscribe()
   device=null
  }
  device??=await worker.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes})
  await api('push-subscription',{subscription:device.toJSON()})
  subscription=device
  localStorage.setItem(pushPreference,'on')
  // Retire the old subscription only after its replacement is saved.
  const previous=await previousDevice()
  if(previous&&previous.endpoint!==device.endpoint){
   await api('push-subscription',{subscription:previous.toJSON(),remove:true})
   await previous.unsubscribe()
  }
 }
 async function prepare(){
  if(!supported)return
  const worker=await getWorker()
  if(Notification.permission!=='granted'){
   subscription=null
   if(Notification.permission==='denied')pushError='Autorisez les notifications dans les réglages du site et du téléphone.'
   return
  }
  if(await worker.pushManager.getSubscription()||localStorage.getItem(pushPreference)==='on'||await previousDevice())await enablePush()
 }
 async function verify(){
  if(activating||!root.isConnected)return
  activating=true
  push.disabled=true
  lastReceipt()
  try{await prepare();if(subscription)pushError=''}
  catch(error){subscription=null;pushError=error.message}
  finally{activating=false;push.disabled=!supported;showPushState();render()}
 }
 stopChecking?.()
 const visible=()=>{if(!document.hidden&&root.isConnected){if(activating)lastReceipt();else verify()}}
 const received=e=>{if(e.data==='alert-shown'&&root.isConnected)lastReceipt()}
 document.addEventListener('visibilitychange',visible)
 navigator.serviceWorker?.addEventListener('message',received)
 stopChecking=()=>{
  document.removeEventListener('visibilitychange',visible)
  navigator.serviceWorker?.removeEventListener('message',received)
 }
 verify()
 repair.onclick=async()=>{
  if(activating)return
  activating=push.disabled=repair.disabled=true
  pushError=''
  try{await enablePush(true);pushError='Appareil réenregistré. Lancez le test en arrière-plan.'}
  catch(error){pushError=error.message}
  finally{activating=push.disabled=repair.disabled=false;showPushState();render()}
 }
 push.onclick=async()=>{
  if(activating)return
  push.disabled=true
  activating=true
  pushError=''
  try{
   if(subscription){
    await api('push-subscription',{subscription:subscription.toJSON(),remove:true})
    localStorage.setItem(pushPreference,'off')
    await subscription.unsubscribe()
    subscription=null
   }else{
    if(await Notification.requestPermission()!=='granted')throw Error('Autorisez les notifications dans les réglages du téléphone.')
    await enablePush()
   }
  }catch(error){pushError=error.message}
  finally{push.disabled=false;activating=false;showPushState();render()}
 }
 testPush.onclick=async()=>{
  if(!subscription||activating)return
  testPush.disabled=true
  activating=true
  message.textContent='Revenez à l’écran d’accueil maintenant. Envoi dans 6 secondes.'
  try{
   localStorage.setItem('velnori-push-test',String(Date.now()))
   setTimeout(lastReceipt,21000)
   await api('push-test',{endpoint:subscription.endpoint})
   pushError='Envoi accepté. Vérifiez l’heure du dernier test affiché.'
  }catch(error){localStorage.removeItem('velnori-push-test');pushError=error.message}
  finally{testPush.disabled=false;activating=false;lastReceipt();render()}
 }
 function render(){
  button.textContent=enabled?'Couper le son':'Activer le son'
  if(activating)return
  message.textContent=pushError||(enabled&&audio?.state!=='running'?'Son mémorisé. Touchez l’écran pour le réactiver.':pending?`${pending} nouvelle(s) commande(s)`:'Alertes quand le tableau de bord est ouvert')
  open.hidden=!pending
 }
 testSound.onclick=async()=>{
  try{
   await resumeSound()
   enabled=true
   waitingForSound=false
   localStorage.setItem(soundPreference,'on')
   ring()
   render()
  }catch{message.textContent='Son indisponible. Vérifiez le volume multimédia.'}
 }
 button.onclick=async()=>{
  try{
   if(enabled&&audio?.state==='running'){enabled=false;waitingForSound=false}
   else{
    await resumeSound()
    enabled=true
    waitingForSound=false
    ring()
   }
   localStorage.setItem(soundPreference,enabled?'on':'off')
   render()
  }catch{message.textContent='Son indisponible sur cet appareil.'}
 }
 const unlock=event=>{
  if(event.target.closest('[data-sound],[data-test-sound]')||!root.isConnected||!enabled||audio?.state==='running')return
  resumeSound().then(()=>{
   if(waitingForSound){ring();waitingForSound=false}
   render()
  }).catch(()=>{})
 }
 if(currentUnlock)document.removeEventListener('click',currentUnlock)
 currentUnlock=unlock
 document.addEventListener('click',unlock)
 open.onclick=()=>{pending=0;openOrders()}
 clearInterval(timer)
 async function poll(){
  if(!root.isConnected){document.removeEventListener('click',unlock);if(panel===root){stopChecking?.();clearInterval(timer);seen=undefined;pending=0}return}
  if(document.hidden||busy)return
  busy=true
  try{
   const {orders}=await loadAlerts()
   const next=new Set(orders.map(o=>o.id))
   if(seen){
    const count=orders.filter(o=>!seen.has(o.id)).length
    pending+=count
    if(count&&enabled){
     if(audio?.state==='running')ring()
     else waitingForSound=true
    }
   }
   seen=next
   if(root.isConnected)render()
  }catch{
   if(root.isConnected)message.textContent='Connexion interrompue. Nouvelle tentative automatique.'
  }finally{busy=false}
 }
 render()
 poll()
 timer=setInterval(poll,10000)
 return poll
}
