import {day,margin,sources} from './commerce.js'
import {money} from './money.js'

const sum=rows=>rows.reduce((n,o)=>n+Math.round(o.total*1000),0)/1000
const ratio=(a,b)=>b?(100*a/b).toFixed(1)+' %':'—'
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
  if(!within(date))continue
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
  ['Visites',visits],['Commandes',orders.length],['Conversion',ratio(orders.length,visits)],
  ['CA livré',money(revenue)],['Bénéfice réel renseigné',known.length?money(known.reduce((n,o)=>n+margin(o),0)):'—'],
  ['Coûts à vérifier',completed.length-known.length],['Panier moyen livré',sales.length?money(revenue/sales.length):'—'],
  ['Livraison',ratio(delivered.length,orders.length)],['Retour',ratio(returns.length,orders.length)]
 ]
 return {cards,channels,products:[...products.values()].sort((a,b)=>b.value-a.value),orders,
  funnel:[['Visites',visits],['Fiches vues',counts.product],['Panier ou achat direct',counts.cart],['Commandes',orders.length],['Livrées',delivered.length]]}
}
export function insights(data,esc,from,to){
 const {cards,channels,products,funnel}=report(data,from,to)
 function bars(rows){
  const max=Math.max(1,...rows.map(r=>r[1]))
  return rows.map(([label,n,right])=>`<div class="metric"><span>${esc(label)}</span><progress max="${max}" value="${n}"></progress><b>${esc(right??n)}</b></div>`).join('')
 }
 return `<div class="stats">${cards.map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')}</div>
 <h3>Parcours</h3>${bars(funnel)}
 <p>Étapes agrégées, sans identifiant personnel. Les trois premières sont comptées une fois par session et par jour. La conversion rapporte les commandes aux visites. Les taux de livraison et de retour portent sur toutes les commandes passées pendant la période.</p>
 <h3>Ventes livrées par produit</h3>${bars(products.map(p=>[p.name+' × '+p.q,p.value,money(p.value)]))||'<p>Aucune vente livrée en TND.</p>'}
 <h3>Sources · visites et commandes</h3>${bars(channels.map(c=>[c.source==='direct'?'Direct / autres':c.source,c.visits,c.visits+' / '+c.orders]))}
 <p>Les visites historiques sans date restent dans le total global. Les sources et étapes détaillées commencent à la mise en service. Les montants excluent les tests et les bénéfices sans coûts réels complets.</p>`
}
