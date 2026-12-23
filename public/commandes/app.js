import {mountAlerts} from '/alerts.js'
import {statuses,number} from '/commerce.js'

const $=id=>document.getElementById(id)
const login=$('login'), inbox=$('inbox'), list=$('list'), message=$('message')
let orders=[], refresh, installedPrompt, generation=0, signature=''
const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
for(const [key,label] of Object.entries(statuses))$('filter').add(new Option(label,key))

function lock(){
 generation++
 orders=[]
 signature=''
 list.replaceChildren()
 $('query').value=''
 $('filter').value=''
 $('count').textContent=''
 $('alerts').replaceWith($('alerts').cloneNode(false))
 refresh=null
 $('exit').hidden=inbox.hidden=true
 login.hidden=false
 message.textContent='Connectez-vous pour consulter les commandes.'
}
async function api(route,data={}){
 const response=await fetch('/api/'+route,{keepalive:route==='push-test',method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store',signal:AbortSignal.timeout(16000)})
 if(response.status===401){lock();throw Error('Connectez-vous pour consulter les commandes.')}
 const result=await response.json()
 if(!response.ok)throw Error(result.error||'Réessayez dans un instant.')
 return result
}
function render(){
 const term=$('query').value.trim().toLowerCase()
 const shown=orders.filter(o=>(!$('filter').value||o.status===$('filter').value)&&[o.customer,o.phone,number(o)].join(' ').toLowerCase().includes(term))
 $('count').textContent=shown.length+' sur '+orders.length+' · 100 dernières commandes hors tests et archives'
 const opened=new Set([...list.querySelectorAll('details[open]')].map(el=>el.id))
 list.innerHTML=shown.map(o=>{
  const date=new Date(o.date).toLocaleString('fr-TN',{dateStyle:'short',timeStyle:'short',timeZone:'Africa/Tunis'})
  return `<details id="${escape(o.id)}" ${opened.has(o.id)?'open':''}>
   <summary><div>${escape(o.customer)}<small>${escape(number(o))} · ${date}</small></div>
   <span class="${escape(o.status)}">${statuses[o.status]}</span><strong>${Number(o.total).toFixed(3)} ${escape(o.currency||'USD')}</strong></summary>
   <p>${o.items.map(i=>escape(i.name)+' × '+Number(i.q)).join('<br>')}</p>
   <p>${[o.address,o.city,o.region].filter(Boolean).map(escape).join(', ')}</p>
   <a href="tel:${String(o.phone).replace(/[^+0-9]/g,'')}">Appeler ${escape(o.phone)}</a>
   <div class="tools"><select aria-label="Changer le statut">${Object.entries(statuses).map(([k,v])=>`<option value="${k}" ${k===o.status?'selected':''}>${v}</option>`).join('')}</select>
   <button class="primary">Enregistrer</button></div></details>`
 }).join('')||'<p>Aucune commande à afficher.</p>'
}
async function load(){
 const current=generation
 try{
  const result=await api('mobile-orders',{token:signature})
  if(current!==generation)throw Error('Session terminée.')
  if(result.orders){
   signature=result.token
   orders=result.orders
   render()
  }
  message.textContent='Mis à jour à '+new Date().toLocaleTimeString('fr-FR')
  return {orders}
 }catch(error){
  if(current===generation)message.textContent='Synchronisation interrompue. Vérifiez votre connexion.'
  throw error
 }
}
async function start(){
 try{
  const first=await load()
  login.hidden=true
  $('exit').hidden=inbox.hidden=false
  let initial=first
  refresh=mountAlerts($('alerts'),api,()=>{
   $('query').value=$('filter').value=''
   render()
   list.scrollIntoView()
  },()=>{
   const data=initial
   initial=null
   return data||load()
  })
 }catch{
  if(login.hidden)message.textContent='Connexion impossible. Rechargez la page.'
 }
}
login.onsubmit=async e=>{
 e.preventDefault()
 e.submitter.disabled=true
 try{
  const result=await api('login',Object.fromEntries(new FormData(login)))
  if(result.changeRequired){location.assign('/?admin-app#dashboard');return}
  login.reset()
  await start()
 }catch(error){message.textContent=error.message}
 finally{e.submitter.disabled=false}
}
$('exit').onclick=async()=>{
 try{await api('logout');lock()}
 catch{message.textContent='Déconnexion impossible. Réessayez.'}
}
$('query').oninput=render
$('filter').onchange=render
$('reload').onclick=()=>refresh?.()
$('pushState').onclick=()=>{
 $('alerts').hidden=false
 $('settings').setAttribute('aria-expanded','true')
}
$('settings').onclick=()=>{
 $('alerts').hidden=!$('alerts').hidden
 $('settings').setAttribute('aria-expanded',String(!$('alerts').hidden))
}
list.onclick=async e=>{
 if(!e.target.matches('button'))return
 const card=e.target.closest('details')
 const order=orders.find(o=>o.id===card.id)
 const status=card.querySelector('select').value
 if(status===order.status||!confirm(number(order)+' · Passer à « '+statuses[status]+' » ?'))return
 e.target.disabled=true
 try{
  const reason=['Cancelled','Returned'].includes(status)?prompt('Motif interne (facultatif)'):undefined
  if(reason===null)return
  await api('status',{id:order.id,version:order.version||0,status,reason})
  await refresh?.()
 }catch(error){alert(error.message);await refresh?.()}
 finally{e.target.disabled=false}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh?.()})
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data==='refresh-orders')refresh?.()})
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault()
 installedPrompt=e
 $('install').hidden=false
})
$('install').onclick=async()=>{
 await installedPrompt.prompt()
 $('install').hidden=true
}
window.addEventListener('appinstalled',()=>{$('help').textContent='Application installée.'})
if('serviceWorker' in navigator)navigator.serviceWorker.register('/commandes/worker.js',{updateViaCache:'none'}).catch(()=>{})
start()
