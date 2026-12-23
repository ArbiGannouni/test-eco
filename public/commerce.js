export const regions=['Ariana','Béja','Ben Arous','Bizerte','Gabès','Gafsa','Jendouba','Kairouan','Kasserine','Kébili','Le Kef','Mahdia','La Manouba','Médenine','Monastir','Nabeul','Sfax','Sidi Bouzid','Siliana','Sousse','Tataouine','Tozeur','Tunis','Zaghouan']
export const statuses={Pending:'Nouvelle',Confirmed:'Confirmée',Shipped:'Expédiée',Delivered:'Livrée',Cancelled:'Annulée',Returned:'Retournée'}
export const costs={supplier:'Fournisseur',shipping:'Livraison',packing:'Emballage',confirmation:'Confirmation',returns:'Retours'}
export const pages={livraison:'Livraison',retours:'Retours',confidentialite:'Confidentialité',cgv:'Conditions générales de vente'}
export const day=(date=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Tunis'}).format(new Date(date))
export function retail(p,today=day()){
 const {promo}=p
 const item=Object.fromEntries(['id','sku','name','category','image','description','specs','keywords','gallery','video','price','old'].filter(k=>Object.hasOwn(p,k)).map(k=>[k,p[k]]))
 if(p.variants?.length)item.variants=p.variants.map(({sku,color,size,stock})=>({sku,color,size,stock}))
 item.stock=availableStock(p)
 if(promo&&promo.price>0&&promo.price<p.price&&promo.start<=today&&today<=promo.end)return {...item,onSale:true,price:promo.price,old:p.price}
 return {...item,onSale:false}
}
export function margin(order){
 if(order.costsConfirmed===false||!["Delivered","Returned","Cancelled"].includes(order.status)||order.currency!=='TND')return null
 const amounts=Object.keys(costs).map(k=>order.costs?.[k])
 if(!amounts.every(Number.isFinite))return null
 return (Math.round((order.status==='Delivered'?order.total:0)*1000)-amounts.reduce((s,x)=>s+Math.round(x*1000),0))/1000
}
export const number=o=>o.number||'V-'+o.id.slice(0,8).toUpperCase()
export const availability=p=>p.stock==null?'Disponibilité à confirmer':p.stock===0?'Rupture de stock':'En stock'

export function normalizeSearch(value){
 return String(value??'').toLowerCase().normalize('NFKD').replace(/\p{M}|ـ/gu,'')
  .replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/œ/g,'oe')
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim()
}
export function matchesProduct(p,query){
 const words=normalizeSearch(query).split(' ')
 const text=normalizeSearch([p.name,p.category,p.sku,p.description,p.specs,p.keywords,...(p.variants||[]).flatMap(v=>[v.sku,v.color,v.size])].join(' '))
 const compact=text.replaceAll(' ','')
 return words.every(w=>compact.includes(w)||(w.startsWith('ال')&&w.length>3&&compact.includes(w.slice(2))))
}

export function variantName(v){return [v.color,v.size].filter(Boolean).join(' / ')}
export function availableStock(p){
 return p.variants?.length?p.variants.reduce((n,v)=>n+v.stock,0):p.stock
}
export function estimate(price,expenses){
 const values=['supplier','shipping','packing','confirmation'].map(k=>expenses?.[k])
 return values.every(Number.isFinite)?(Math.round(price*1000)-values.reduce((n,v)=>n+Math.round(v*1000),0))/1000:null
}
export const sources=['tiktok','facebook','instagram','direct']
