import {productPage,sitemap} from './product-page.mjs'
import {pushKey,subscribe,notifyOrder,testNotification} from './push.mjs'
import {retail,day} from './public/commerce.js'
import {revision,config} from './commerce.mjs'
import {randomUUID} from 'node:crypto'
import {authorized, login, logout} from './auth.mjs'
import {validDesign} from './public/design.js'
import {resetStatistics,resetVisits,restore,withinLimit,mobileOrders,design,publish,loadImage,saveImage,catalog,orders,setting,change,lookup,visit,recentOrderAlerts,hosted,pool} from './storage.mjs'
const demo=process.env.LIVE_CHECKOUT!=='true'||(hosted&&!pool)
export default async function handler(req,res){
 const url=new URL(req.url,'http://localhost').pathname
 const send=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
 try{
 if(url==='/api/sitemap'||url==='/sitemap.xml')return sitemap(res,await catalog())
 if(url.startsWith('/api/img-')){
 const image=await loadImage(url.slice(5))
 if(!image)return send({},404)
 res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'})
 return res.end(image)
 }
 if(url==='/api/produit'||url.startsWith('/produit/')){
  const id=req.query?.id||new URL(req.url,'http://localhost').searchParams.get('id')||url.slice(9)
  const p=(await catalog()).find(p=>p.id===id&&!p.archived)
  return productPage(res,p&&retail(p))
 }
 res.setHeader('X-Robots-Tag','noindex, nofollow')
 if(url==='/api/store'){
 const [products,theme,settings,admin]=await Promise.all([catalog(),design(),setting('settings'),authorized(req)])
 const today=day()
 const {deliveryCost,packingCost,confirmationCost,confirmationUsed,returnCost,deliveryTime,deliveryTimeConfirmed,...visible}=config(settings)
 if(deliveryTimeConfirmed)visible.deliveryTime=deliveryTime
 return send({demo,design:theme,settings:visible,admin,products:products.filter(p=>!p.archived).map(p=>retail(p,today))})
 }
 if(req.method!=='POST'||req.headers['content-type']!=='application/json'||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'))return send({},403)
 if(req.headers.origin){
  const origin=URL.parse(req.headers.origin)
  const protocol=process.env.VERCEL||req.socket?.encrypted?'https:':'http:'
  if(!origin||origin.origin!==req.headers.origin||origin.origin!==protocol+'//'+req.headers.host)return send({},403)
 }
 const quota={'/api/order':12,'/api/track':60,'/api/visit':100,'/api/login':15}[url]
 if(quota){
  const client=process.env.VERCEL?req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']:req.socket?.remoteAddress
  if(!await withinLimit(url,String(client||'local').split(',')[0],quota))return send({error:'Trop de tentatives. Réessayez dans une minute.'},429)
 }
 if(url==='/api/logout'){await logout(req,res);return send({})}
 if(!['/api/login','/api/order','/api/track','/api/visit'].includes(url)&&!await authorized(req))return send({},401)
 const limit=['/api/products','/api/upload','/api/restore','/api/restore-image'].includes(url)?4000000:['/api/design','/api/settings'].includes(url)?300000:8192
 let body=req.body
 if(body===undefined){
  let raw=''
  req.setEncoding('utf8')
  for await(const part of req){raw+=part;if(raw.length>limit)return send({},413)}
  body=JSON.parse(raw)
 }
 if(!body||typeof body!=='object'||Array.isArray(body))return send({},400)
 if(Buffer.byteLength(JSON.stringify(body))>limit)return send({},413)
 if(url==='/api/login'){
 const result=await login(req,res,body)
 return send(result,result.status||200)
 }
 if(url==='/api/visit'){if(!await authorized(req))await visit(body,process.env.VERCEL?req.headers:{});return send({ok:true})}
 if(url==='/api/track')return send(await lookup(body.id))
 if(url==='/api/order'){
 if(demo)return send({error:'Commandes momentanément indisponibles.'},503)
 const {notify,...order}=await change('order',body)
 if(notify)await notifyOrder(order).catch(()=>console.error('Order push unavailable'))
 return send(order)
 }
 if(url==='/api/design'){
 if(!validDesign(body))return send({error:'Vérifiez les champs et les liens des images.'},400)
 await publish(body)
 return send({ok:true})
 }
 if(url==='/api/reset-statistics')return send(await resetStatistics(body))
 if(url==='/api/reset-visits')return send(await resetVisits(body))
 if(url==='/api/restore')return send(await restore(body))
 if(url==='/api/upload'||url==='/api/restore-image'){
 const bytes=Buffer.from(body.data,'base64')
 if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,15)!=='WEBPVP8'||bytes.readUInt32LE(4)+8!==bytes.length)return send({error:'Image WebP invalide.'},400)
 const key=url==='/api/upload'?'img-'+randomUUID():body.key
 if(typeof key!=='string'||!/^img-[a-f0-9-]{36}$/.test(key))return send({},400)
 await saveImage(key,bytes)
 return send({url:'/api/'+key})
 }
 if(url==='/api/manual')return send(await lookup(body.id,true))
 if(['/api/products','/api/settings','/api/status'].includes(url))return send(await change(url.slice(5),body))
 if(url==="/api/push-test")return send(await testNotification(body))
 if(url==='/api/push-key')return send({key:pushKey})
 if(url==='/api/push-subscription')return send(await subscribe(body))
 if(url==='/api/mobile-orders'){
  const list=await mobileOrders()
  const token=revision(list.map(o=>[o.id,o.version]))
  return send(body.token===token?{token}:{token,orders:list})
 }
 if(url==='/api/order-alerts')return send({orders:await recentOrderAlerts()})
 if(url!=='/api/admin')return send({},404)
 const [products,list,settings,visits,theme,metrics,visitReset,statisticsReset]=await Promise.all([catalog(),orders(),setting('settings'),setting('visits',0),design(),setting('metrics'),setting('visitReset',null),setting('statisticsReset',null)])
 const {deliveryCost,...visible}=config(settings)
 send({products,orders:list,design:theme,settings:visible,deliveryCost,visits,metrics,visitReset,statisticsReset,revision:revision(products)})
 }catch(e){send({error:e.business?e.message:'Opération impossible. Vérifiez vos informations et réessayez.'},400)}
}
