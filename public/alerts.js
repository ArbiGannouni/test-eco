let audio
let seen
let pending=0
let timer
let busy=false
let panel
let enabled=false

function ring(){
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

export function mountAlerts(root,api,openOrders){
 panel=root
 root.innerHTML='<button class="outline" data-sound>Activer le son</button><span role="status"></span><button class="link" data-open hidden>Voir les commandes</button>'
 const button=root.querySelector('[data-sound]')
 const message=root.querySelector('[role=status]')
 const open=root.querySelector('[data-open]')
 function render(){
  button.textContent=enabled?'Couper le son':'Activer le son'
  message.textContent=pending?`${pending} nouvelle(s) commande(s)`:'Alertes quand le tableau de bord est ouvert'
  open.hidden=!pending
 }
 button.onclick=async()=>{
  try{
   if(enabled){enabled=false}
   else{
    audio??=new AudioContext()
    await audio.resume()
    enabled=true
    ring()
   }
   render()
  }catch{message.textContent='Son indisponible sur cet appareil.'}
 }
 open.onclick=()=>{pending=0;openOrders()}
 clearInterval(timer)
 async function poll(){
  if(!root.isConnected){if(panel===root){clearInterval(timer);seen=undefined;pending=0}return}
  if(document.hidden||busy)return
  busy=true
  try{
   const {orders}=await api('order-alerts',{})
   const next=new Set(orders.map(o=>o.id))
   if(seen){
    const count=orders.filter(o=>!seen.has(o.id)).length
    pending+=count
    if(count&&enabled&&audio.state==='running')ring()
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
}
