let audio
let seen
let pending=0
let timer
let busy=false
let panel
let currentUnlock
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
 root.innerHTML='<button class="outline" data-sound>Activer le son</button><button class="outline" data-test-sound>Tester le son</button><button class="outline" data-push>Activer les notifications</button><button class="outline" data-test-push hidden>Tester en arrière-plan</button><span role="status"></span><button class="link" data-open hidden>Voir les commandes</button>'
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
 function showPushState(){
  push.textContent=subscription?'Désactiver les notifications':'Activer les notifications'
  testPush.hidden=!subscription
  push.setAttribute('aria-pressed',String(Boolean(subscription)))
 }
 async function getWorker(){
  if(registration)return registration
  registration=await navigator.serviceWorker.register('/admin-worker.js')
  if(!registration.active)registration=await navigator.serviceWorker.ready
  return registration
 }
 async function enablePush(){
  const {key}=await api('push-key',{})
  if(!key)throw Error('Notifications indisponibles.')
  const bytes=Uint8Array.from(atob(key.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-key.length%4)%4)),c=>c.charCodeAt(0))
  const worker=await getWorker()
  const device=await worker.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes})
  try{await api('push-subscription',{subscription:device.toJSON()})}
  catch(error){await device.unsubscribe();throw error}
  subscription=device
  localStorage.setItem(pushPreference,'on')
 }
 async function prepare(){
  if(!('PushManager' in window)||!('Notification' in window)){
   push.textContent='Notifications indisponibles dans ce navigateur'
   push.disabled=true
   return
  }
  const worker=await getWorker()
  subscription=await worker.pushManager.getSubscription()
  showPushState()
  if(Notification.permission!=='granted')return
  if(subscription){
   localStorage.setItem(pushPreference,'on')
   await api('push-subscription',{subscription:subscription.toJSON()})
  }else if(localStorage.getItem(pushPreference)==='on')await enablePush()
 }
 push.disabled=true
 push.textContent='Vérification des notifications…'
 prepare().catch(error=>{pushError=error.message}).finally(()=>{
  if(!('PushManager' in window)||!('Notification' in window))return
  push.disabled=false
  showPushState()
  render()
 })
 push.onclick=async()=>{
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
  if(!subscription)return
  testPush.disabled=true
  activating=true
  message.textContent='Revenez à l’écran d’accueil maintenant. Envoi dans 6 secondes.'
  try{
   await api('push-test',{endpoint:subscription.endpoint})
   pushError='Test envoyé à cet appareil.'
  }catch(error){pushError=error.message}
  finally{testPush.disabled=false;activating=false;render()}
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
  if(!root.isConnected){document.removeEventListener('click',unlock);if(panel===root){clearInterval(timer);seen=undefined;pending=0}return}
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
