import {localities} from './public/localities.js'
import {randomUUID,createHash} from 'node:crypto'
import {validAmount,orderTotal} from './public/money.js'
import {variantName,sources,retail,regions,statuses,costs,number,pages,day} from './public/commerce.js'
import {validImage,socialLink} from './public/design.js'

export const revision=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
export const uuid=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
export function check(ok,message='Vérifiez les informations saisies.'){
 if(!ok)throw Object.assign(new Error(message),{business:true})
}
function text(s,n=120){return typeof s==='string'&&s.trim()&&s.length<=n}
function date(s){return /^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s}
export function validateProducts(list){
 check(Array.isArray(list)&&new Set(list.map(p=>p.id)).size===list.length)
 const skus=new Set()
 for(const p of list){
  if(p.sku){
   check(typeof p.sku==='string'&&/^[a-z0-9._-]{1,80}$/i.test(p.sku)&&!skus.has(p.sku.toLowerCase()),'Référence SKU invalide ou déjà utilisée.')
   skus.add(p.sku.toLowerCase())
  }
  for(const k of ['specs','keywords'])check(p[k]==null||(typeof p[k]==='string'&&p[k].length<=4000))
  check(p.gallery==null||(Array.isArray(p.gallery)&&p.gallery.length<=10&&p.gallery.every(x=>x&&validImage(x))),'Vérifiez les 10 images supplémentaires maximum.')
  check(!p.video||/^\/videos\/ENP-[A-Z0-9]{8}\.mp4$/.test(p.video)||(validImage(p.video)&&p.video.startsWith('https://')&&/\.(mp4|webm)([?#]|$)/i.test(p.video)),'Utilisez un lien HTTPS direct vers une vidéo MP4 ou WebM.')
  check(text(p.name,500)&&text(p.category,160)&&text(p.id)&&/^[a-zA-Z0-9-]+$/.test(p.id)&&p.price>0&&validAmount(p.price)&&validAmount(p.old??0)&&p.image&&validImage(p.image))
  check(p.stock==null||(Number.isSafeInteger(p.stock)&&p.stock>=0&&p.stock<=1e8),'Quantité en stock incorrecte.')
  check(p.cost==null||validAmount(p.cost),'Coût fournisseur incorrect.')
  check(p.description==null||typeof p.description==='string')
  check(p.archived==null||typeof p.archived==='boolean')
  check(!p.supplier||text(p.supplier,200))
  check(!p.stockChecked||date(p.stockChecked))
  check(p.lowStock==null||(Number.isSafeInteger(p.lowStock)&&p.lowStock>=0))
  check(p.variants==null||(Array.isArray(p.variants)&&p.variants.length<=100))
  const labels=new Set()
  for(const v of p.variants||[]){
   check(text(v.sku,80)&&/^[a-z0-9._-]+$/i.test(v.sku)&&!skus.has(v.sku.toLowerCase()),'SKU de variante invalide ou déjà utilisé.')
   skus.add(v.sku.toLowerCase())
   const label=variantName(v).trim().toLowerCase()
   check(label&&!labels.has(label)&&[v.color,v.size].every(x=>typeof x==='string'&&x.length<=60)&&Number.isSafeInteger(v.stock)&&v.stock>=0&&v.stock<=1e8,'Vérifiez les variantes et leurs stocks.')
   labels.add(label)
  }
  const v=p.promo
  if(v)check(validAmount(v.price)&&v.price>0&&v.price<p.price&&date(v.start)&&date(v.end)&&v.end>=v.start,'Vérifiez les dates et le prix réduit de la promotion.')
 }
 return list
}
export function config(value={}){
 const settings={
  whatsapp:process.env.SUPPORT_WHATSAPP||'',
  deliveryCost:8,packingCost:1,confirmationCost:2,confirmationUsed:true,returnCost:4.5,
  tiktok:'https://www.tiktok.com/@velnori_shop',deliveryTimeConfirmed:false,
  ...value
 }
 // The previous checkout added the legacy 8 TND charge to delivery-inclusive prices.
 settings.fee=0
 return settings
}
export function validateSettings(body){
 const settings={}
 for(const k of ['whatsapp','seller','sellerAddress','deliveryTime','facebook','instagram','tiktok',...Object.keys(pages)]){
  const value=body[k]??''
  check(typeof value==='string'&&value.length<=5000)
  settings[k]=value.trim()
 }
 for(const network of ['facebook','instagram','tiktok']){
  if(!settings[network])continue
  const url=socialLink(network,settings[network])
  check(url,network==='tiktok'?'Lien TikTok attendu https://www.tiktok.com/@votrecompte':'Lien social invalide.')
  settings[network]=url
 }
 for(const key of ['packingCost','confirmationCost','returnCost']){
  check(body[key]==null||validAmount(body[key]))
  settings[key]=body[key]??null
 }
 check(!settings.whatsapp||/^[1-9]\d{7,14}$/.test(settings.whatsapp),'Numéro WhatsApp invalide.')
 check(body.fee===0,'Frais de livraison invalides.')
 check(body.deliveryCost===null||validAmount(body.deliveryCost),'Coût de livraison invalide.')
 settings.deliveryCost=body.deliveryCost
 settings.fee=body.fee
 settings.confirmationUsed=body.confirmationUsed!==false
 settings.deliveryTimeConfirmed=Boolean(settings.deliveryTime)&&body.deliveryTimeConfirmed===true
 settings.deliveryFeeConfigured=true
 return settings
}
export function createOrder(products,settings,body){
 const {customer,phone,region,city,address,cart}=body
 check(text(customer)&&text(phone,30)&&text(city)&&text(address,450)&&regions.includes(region),'Complétez vos coordonnées de livraison.')
 check(localities[region]?.includes(city),'Choisissez une ville du gouvernorat sélectionné.')
 const tel=phone.replace(/[\s.-]/g,'').replace(/^(\+|00)216/,'')
 check(/^\d{8}$/.test(tel),'Saisissez un numéro tunisien de 8 chiffres.')
 check(cart&&typeof cart==='object'&&!Array.isArray(cart)&&Object.keys(cart).length<=100)
 const today=day()
 const reservations=[]
 const items=Object.entries(cart).map(([key,q])=>{
  const [id,sku]=key.split('~')
  const p=products.find(x=>x.id===id&&!x.archived)
  const v=p?.variants?.find(v=>v.sku===sku)
  check(p&&(p.variants?.length?v&&key===id+'~'+v.sku:key===id),'Sélectionnez une variante disponible.')
  check(p&&Number.isInteger(q)&&q>=1&&q<=99,'Vérifiez les quantités du panier.')
  const inventory=v||p
  if(inventory.stock!=null){
   check(inventory.stock>=q,'Stock insuffisant pour '+p.name+'. Actualisez votre panier.')
   reservations.push([inventory,q])
  }
  return {name:p.name+(v?' · '+variantName(v):''),variant:v?.sku,sku:v?.sku||p.sku,price:retail(p,today).price,q,id,reserved:inventory.stock!=null}
 })
 const fee=settings.fee||0
 const total=(Math.round(orderTotal(items)*1000)+Math.round(fee*1000))/1000
 check(body.fee===fee&&items.length&&body.currency==='TND'&&total===body.total,'Le total a changé. Actualisez votre panier.')
 const unit=items.map(i=>products.find(p=>p.id===i.id).cost)
 const supplier=unit.every(Number.isFinite)?items.reduce((s,i,n)=>s+Math.round(unit[n]*1000)*i.q,0)/1000:null
 for(const [record,q] of reservations)record.stock-=q
 const estimated={supplier,shipping:settings.deliveryCost??null,packing:settings.packingCost??null,confirmation:settings.confirmationUsed===false?0:settings.confirmationCost??null,returns:0}
 const id=randomUUID(),now=new Date().toISOString()
 return {id,number:'V-'+id.replaceAll('-','').slice(0,12).toUpperCase(),currency:'TND',items,fee,customer:customer.trim(),phone:tel,region,city:city.trim(),address:address.trim(),total,date:now,status:'Pending',history:[{status:'Pending',date:now}],deliveryRate:settings.deliveryCost,estimated,returnRate:settings.returnCost??null,costs:{...estimated},costsConfirmed:false,source:sources.includes(body.source)?body.source:'direct',requestId:body.requestId}
}
export function editOrder(products,o,body){
 check(o&&Object.hasOwn(statuses,body.status)&&body.version===(o.version||0),'Commande modifiée. Rechargez la liste.')
 const status=body.status
 for(const field of ['reason','notes'])if(body[field]!==undefined){
  check(typeof body[field]==='string'&&body[field].length<=2000)
  o[field]=body[field].trim()
 }
 if(status!==o.status){
  o.costsConfirmed=false
  const released=s=>['Cancelled','Returned'].includes(s)
  if(released(status)!==released(o.status)){
   for(const i of o.items){
    if(!i.reserved)continue
    const product=products.find(x=>x.id===i.id)
    const p=i.variant?product?.variants?.find(v=>v.sku===i.variant):product
    check(p&&p.stock!=null,'Stock réservé introuvable. Rétablissez le produit ou la variante.')
    if(!released(status))check(p&&p.stock!==0&&(p.stock==null||p.stock>=i.q),'Stock insuffisant pour réactiver la commande.')
    if(p?.stock!=null)p.stock+=released(status)?i.q:-i.q
   }
  }
  if(!body.costs&&o.deliveryRate!=null&&!o.history?.some(h=>h.status==='Delivered')){
   if(released(status)&&o.costs.shipping===o.deliveryRate)o.costs.shipping=0
   if(!released(status)&&released(o.status)&&o.costs.shipping===0)o.costs.shipping=o.deliveryRate
  }
  if(status==='Returned'&&o.costs?.returns===0&&!body.costs)o.costs.returns=o.returnRate??null
  o.history??=[{status:o.status,date:o.date}]
  o.history.push({status,reason:released(status)?o.reason:undefined,date:new Date().toISOString()})
  o.status=status
 }
 if(body.costs){
  o.costsConfirmed=body.costsConfirmed!==false
  o.costs={}
  for(const k of Object.keys(costs)){
   const v=body.costs[k]
   check(v===null||validAmount(v),'Coût incorrect.')
   o.costs[k]=v
  }
 }
 if(typeof body.test==='boolean')o.test=body.test
 if(typeof body.archived==='boolean')o.archived=body.archived
 if(body.sent!==undefined)o.sent=body.sent===true
 if(body.carrier!==undefined){
  check(typeof body.carrier==='string'&&body.carrier.length<=100&&typeof body.tracking==='string'&&body.tracking.length<=120)
  o.carrier=body.carrier.trim();o.tracking=body.tracking.trim()
 }
 o.version=(o.version||0)+1
 return o
}
export function tracking(o){
 check(o,'Lien de suivi introuvable.')
 return {number:number(o),status:o.status,history:(o.history||[o]).map(({status,date})=>({status,date})),carrier:o.carrier,tracking:o.tracking}
}
// The manual adapter is the only active Ecomness transport. No external API calls.
export function manualEcomness(o){
 check(o)
 return [number(o),o.customer,o.phone,[o.address,o.city,o.region].filter(Boolean).join(', '),...o.items.map(i=>i.name+(i.sku?' ('+i.sku+')':'')+' × '+i.q), 'À encaisser : '+o.total.toFixed(3)+' '+(o.currency||'USD')].join('\n')
}
