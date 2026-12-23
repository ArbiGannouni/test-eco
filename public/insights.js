import {day,margin,sources} from './commerce.js'
import {money} from './money.js'

const sum=rows=>rows.reduce((n,o)=>n+Math.round(o.total*1000),0)/1000
const ratio=(a,b)=>b?(100*a/b).toFixed(1)+' %':'—'
export function traffic(data,from='',to='',today=day()){
 const dates=new Map(),months=new Map(),places=new Map()
 const add=(map,key,n)=>map.set(key,(map.get(key)||0)+n)
 let daily=0,monthly=0,located=0,dated=0
 for(const [key,n] of Object.entries(data.metrics||{})){
  const [date,type,event,city]=key.split('/')
  const selected=(!from||date>=from)&&(!to||date<=to)
  if(type==='geo'){
   if(selected){add(places,event+'/'+city,n);located+=n}
  }else if(event==='visit'){
   if(date===today)daily+=n
   if(date.slice(0,7)===today.slice(0,7))monthly+=n
   if(selected){
    add(dates,date,n)
    add(months,date.slice(0,7),n)
    dated+=n
   }
  }
 }
 const unlocated=(from||to?dated:data.visits)-located
 if(unlocated>0)add(places,'ZZ/-',unlocated)
 const recent=map=>[...map].sort(([a],[b])=>b.localeCompare(a))
 return {daily,monthly,counter:Math.max(0,data.visits-(data.visitReset?.baseline||0)),
  dates:recent(dates),months:recent(months),places:[...places].sort((a,b)=>b[1]-a[1])}
}
export function visitPanel(data){
 const {daily,monthly,counter}=traffic(data)
 const since=data.visitReset?new Date(data.visitReset.at).toLocaleString('fr-FR',{timeZone:'Africa/Tunis'}):''
 return `<h3>Visites de la boutique</h3>
 <div class="stats traffic"><div>Aujourd’hui<b>${daily}</b></div><div>Ce mois-ci<b>${monthly}</b></div><div>Compteur<b id="visitCount">${counter}</b></div></div>
 <div class="counterActions"><small>${since?'Depuis le '+since:'Depuis le début'} · Heure de Tunis</small>
 <button class="outline" id="resetVisits">Réinitialiser les visites</button></div>
 <p>Une visite par session et par jour. Un même visiteur peut revenir plusieurs fois. La remise à zéro concerne uniquement le compteur.</p>`
}
const regions=new Intl.DisplayNames(['fr'],{type:'region'})
function placeLabel(key){
 const [country,city]=key.split('/')
 if(country==='ZZ')return 'Lieu inconnu'
 const name=regions.of(country)||country
 return city==='-'?name:city+' · '+name
}
export function report(data,from='',to=''){
 const within=date=>(!from||date>=from)&&(!to||date<=to)
 const orders=data.orders.filter(o=>!o.test&&within(day(o.date)))
 const delivered=orders.filter(o=>o.status==='Delivered')
 const returns=orders.filter(o=>o.status==='Returned')
 const completed=orders.filter(o=>['Delivered','Returned','Cancelled'].includes(o.status)&&o.currency==='TND')
 const known=completed.filter(o=>margin(o)!=null)
 const sales=delivered.filter(o=>o.currency==='TND')
 const revenue=sum(sales)
 const counts={visit:0,product:0,cart:0}
 const channels=sources.map(source=>({source,visits:0,orders:orders.filter(o=>o.source===source).length}))
 for(const [key,n] of Object.entries(data.metrics||{})){
  const [date,source,event]=key.split('/')
  if(source==='geo'||!within(date))continue
  counts[event]+=n
  if(event==='visit')channels.find(c=>c.source===source).visits+=n
 }
 const visits=from||to?counts.visit:data.visits
 const products=new Map()
 for(const o of sales)for(const i of o.items){
  const key=i.sku||i.id||i.name
  const row=products.get(key)||{name:i.name,q:0,value:0}
  row.q+=i.q
  row.value+=i.price*i.q
  products.set(key,row)
 }
 const cards=[
  [from||to?'Visites filtrées':'Visites cumulées',visits],['Commandes',orders.length],['Conversion',ratio(orders.length,visits)],
  ['CA livré',money(revenue)],['Bénéfice réel renseigné',known.length?money(known.reduce((n,o)=>n+margin(o),0)):'—'],
  ['Coûts à vérifier',completed.length-known.length],['Panier moyen livré',sales.length?money(revenue/sales.length):'—'],
  ['Livraison',ratio(delivered.length,orders.length)],['Retour',ratio(returns.length,orders.length)]
 ]
 return {cards,channels,products:[...products.values()].sort((a,b)=>b.value-a.value),orders,
  funnel:[['Visites',visits],['Fiches vues',counts.product],['Panier ou achat direct',counts.cart],['Commandes',orders.length],['Livrées',delivered.length]]}
}
export function statisticsPeriod(data,showHistory=false){
 const reset=data.statisticsReset
 if(!reset||showHistory)return data
 const since=new Date(reset.at)
 const firstDay=day(since)
 const metrics={}
 for(const [key,total] of Object.entries(data.metrics||{})){
  if(key.slice(0,10)<firstDay)continue
  const count=Math.max(0,total-(reset.metrics[key]||0))
  if(count)metrics[key]=count
 }
 return {...data,metrics,visits:Math.max(0,data.visits-reset.visits),
  orders:data.orders.filter(order=>Date.parse(order.date)>since.getTime())}
}
export function insights(data,esc,from,to){
 const {cards,channels,products,funnel}=report(data,from,to)
 const {dates,months,places}=traffic(data,from,to)
 function bars(rows){
  const max=Math.max(1,...rows.map(r=>r[1]))
  return rows.map(([label,n,right])=>`<div class="metric"><span>${esc(label)}</span><progress max="${max}" value="${n}"></progress><b>${esc(right??n)}</b></div>`).join('')
 }
 return `<div class="stats">${cards.map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')}</div>
 <h3>Visites sur la période</h3>
 <details class="refine" open><summary>Villes et pays estimés</summary>
 <p>Localisation approximative fournie par Vercel. Les visites sans localisation sont regroupées sous « Lieu inconnu ».</p>
 <div class="trafficRows">${bars(places.map(([k,n])=>[placeLabel(k),n]))||'Aucune visite sur cette période.'}</div></details>
 <details class="refine"><summary>Par jour</summary><div class="trafficRows">${bars(dates.map(([k,n])=>[k.split('-').reverse().join('/'),n]))||'Aucune visite datée.'}</div></details>
 <details class="refine"><summary>Par mois</summary><div class="trafficRows">${bars(months.map(([k,n])=>[k.split('-').reverse().join('/'),n]))||'Aucune visite datée.'}</div></details>
 <h3>Parcours</h3>${bars(funnel)}
 <p>Étapes agrégées, sans identifiant personnel. Les trois premières sont comptées une fois par session et par jour. La conversion rapporte les commandes aux visites. Les taux de livraison et de retour portent sur toutes les commandes passées pendant la période.</p>
 <h3>Ventes livrées par produit</h3>${bars(products.map(p=>[p.name+' × '+p.q,p.value,money(p.value)]))||'<p>Aucune vente livrée en TND.</p>'}
 <h3>Sources · visites et commandes</h3>${bars(channels.map(c=>[c.source==='direct'?'Direct / autres':c.source,c.visits,c.visits+' / '+c.orders]))}
 <p>Les visites historiques sans date restent dans le total global. Les sources et étapes détaillées commencent à la mise en service. Les montants excluent les tests et les bénéfices sans coûts réels complets.</p>`
}
