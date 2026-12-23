import {validLocationMetric} from './location.mjs'
import {isDeepStrictEqual} from 'node:util'
import {validateProducts,validateSettings,check,uuid,revision} from './commerce.mjs'
import {validDesign} from './public/design.js'
import {statuses,availableStock} from './public/commerce.js'
import {validAmount,orderTotal} from './public/money.js'

function validateOrder(o){
 check(uuid(o.id)&&uuid(o.requestId)&&/^V-[A-F0-9]{12}$/.test(o.number)&&Object.hasOwn(statuses,o.status))
 check(Number.isFinite(Date.parse(o.date))&&o.currency==='TND'&&validAmount(o.fee))
 check(['customer','address','phone','region','city'].every(k=>typeof o[k]==='string'&&o[k].length<=450))
 check(Array.isArray(o.history)&&o.history.every(h=>Object.hasOwn(statuses,h.status)&&Number.isFinite(Date.parse(h.date))))
 check(Array.isArray(o.items)&&o.items.length>0&&o.items.every(i=>typeof i.name==='string'&&typeof i.id==='string'&&validAmount(i.price)&&Number.isInteger(i.q)&&i.q>0&&i.q<=99))
 check(Math.round((orderTotal(o.items)+o.fee)*1000)/1000===o.total)
 check(o.version==null||Number.isSafeInteger(o.version))
 check(o.costs&&Object.values(o.costs).every(v=>v==null||validAmount(v)))
}
export function prepareRestore(data,current){
 check(data&&Array.isArray(data.orders)&&Array.isArray(data.products)&&data.products.length,'Archive incomplète.')
 const products=validateProducts(data.products)
 check(data.design===null||validDesign(data.design),'Design invalide.')
 const settings=validateSettings({...data.settings,deliveryCost:data.deliveryCost})
 check(Number.isSafeInteger(data.visits)&&data.visits>=0)
 const metrics={...current.metrics}
 for(const [k,n] of Object.entries(data.metrics||{})){
  check((/^\d{4}-\d\d-\d\d\/(direct|facebook|instagram|tiktok)\/(visit|product|cart)$/.test(k)||validLocationMetric(k))&&Number.isSafeInteger(n)&&n>=0)
  metrics[k]=Math.max(n,metrics[k]||0)
 }
 const indexed=new Map(data.orders.map(o=>[o.id,o]))
 check(indexed.size===data.orders.length&&new Set(data.orders.map(o=>o.requestId)).size===indexed.size)
 for(const o of current.orders){
  check(isDeepStrictEqual(indexed.get(o.id),o),'Une commande a changé ou manque dans la sauvegarde. Restauration bloquée pour protéger les réservations.')
  indexed.delete(o.id)
 }
 const additions=[...indexed.values()]
 additions.forEach(validateOrder)
 const changes=[]
 for(const p of current.products){
  const next=products.find(x=>x.id===p.id)
  check(next&&next.price===p.price&&isDeepStrictEqual(next.promo??null,p.promo??null),'Produit manquant ou prix différent. Import interrompu.')
  if(!isDeepStrictEqual(next,p)){
   const diff=[]
   if(availableStock(next)!==availableStock(p))diff.push('stock '+(availableStock(p)??'—')+' → '+(availableStock(next)??'—'))
   if(next.cost!==p.cost)diff.push('coût '+(p.cost??'—')+' → '+(next.cost??'—'))
   if(!isDeepStrictEqual(next.variants,p.variants))diff.push('variantes modifiées')
   changes.push(p.name+(diff.length?' ('+diff.join(', ')+')':''))
  }
 }
 for(const o of data.orders){
  if(['Cancelled','Returned'].includes(o.status))continue
  for(const i of o.items){
   if(!i.reserved)continue
   const p=products.find(p=>p.id===i.id)
   check(p&&(i.variant?p.variants?.some(v=>v.sku===i.variant):!p.variants?.length&&p.stock!=null),'Réservation sans stock compatible.')
  }
 }
 const state={products,design:data.design,settings,metrics,visits:Math.max(data.visits,current.visits)}
 const preview={token:revision([current,data]),changes,products:products.length,orders:data.orders.length,additions:additions.length,settings:!isDeepStrictEqual(settings,current.settings),design:!isDeepStrictEqual(data.design,current.design)}
 return {state,additions,preview}
}
