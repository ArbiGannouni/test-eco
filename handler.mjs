import {currency,validAmount,orderTotal} from './public/money.js'
import {randomUUID} from 'node:crypto'
import {authorized, login, logout} from './auth.mjs'
import {validDesign,validImage} from './public/design.js'
import {design,publish,loadImage,saveImage,catalog,orders,replaceProducts,placeOrder,updateStatus,hosted,pool} from './storage.mjs'
const demo=process.env.LIVE_CHECKOUT!=='true'||(hosted&&!pool)
export default async function handler(req,res){
 const url=new URL(req.url,'http://localhost').pathname
 const send=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
 try{
 if(url.startsWith('/api/img-')){
 const image=await loadImage(url.slice(5))
 if(!image)return send({},404)
 res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'})
 return res.end(image)
 }
 if(url==='/api/store')return send({demo,design:await design(),products:await catalog(),admin:await authorized(req)})
 if(req.method!=='POST'||req.headers['content-type']!=='application/json'||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'))return send({},403)
 if(url==='/api/logout'){await logout(req,res);return send({})}
 if(!['/api/login','/api/order'].includes(url)&&!await authorized(req))return send({},401)
 const limit=['/api/products','/api/upload'].includes(url)?4000000:url==='/api/design'?300000:8192
 let body=req.body
 if(body===undefined){
  let raw=''
  req.setEncoding('utf8')
  for await(const part of req){raw+=part;if(raw.length>limit)return send({},413)}
  body=JSON.parse(raw)
 }
 if(!body||Buffer.byteLength(JSON.stringify(body))>limit)return send({},413)
 if(url==='/api/login'){
 const result=await login(req,res,body)
 return send(result,result.status||200)
 }
 if(url==='/api/order'){
 if(demo)return send({},403)
 const {customer,phone,address,cart}=body
 if(![customer,phone,address].every(v=>typeof v==='string'&&v.trim()&&v.length<500))throw Error()
 if(!cart||Object.keys(cart).length>100)throw Error()
 const products=await catalog()
 const items=Object.entries(cart).map(([id,q])=>{
 const p=products.find(x=>x.id===id)
 if(!p||!Number.isInteger(q)||q<1||q>99)throw Error()
 return {name:p.name,price:p.price,q,id}
 })
 if(!items.length||body.currency!==currency||orderTotal(items)!==body.total)throw Error()
 const order={currency,items,customer,phone,address,total:body.total,id:randomUUID(),status:'Pending',date:new Date()}
 await placeOrder(order);return send({id:order.id})
 }
 if(!await authorized(req))return send({},401)
 if(url==='/api/design'){
 if(!validDesign(body))return send({error:'Check your design fields and image links.'},400)
 await publish(body)
 return send({ok:true})
 }
 if(url==='/api/upload'){
 const bytes=Buffer.from(body.data,'base64')
 if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,15)!=='WEBPVP8'||bytes.readUInt32LE(4)+8!==bytes.length)return send({error:'Invalid WebP image.'},400)
 const key='img-'+randomUUID()
 await saveImage(key,bytes)
 return send({url:'/api/'+key})
 }
 if(url==='/api/products'){
 if(!Array.isArray(body)||!body.every(p=>typeof p.name==='string'&&typeof p.category==='string'&&typeof p.id==='string'&&/^[a-zA-Z0-9-]+$/.test(p.id)&&p.price>0&&validAmount(p.price)&&validAmount(p.old??0)&&p.image&&validImage(p.image)))throw Error()
 await replaceProducts(body)
 }else if(url==='/api/status'){
 if(!['Pending','Confirmed','Shipped','Delivered','Cancelled'].includes(body.status))throw Error()
 await updateStatus(body)
 }else if(url!=='/api/admin')return send({},404)
 if(url!=='/api/admin')return send({ok:true})
 const [products,list]=await Promise.all([catalog(),orders()])
 send({products,orders:list,design:await design()})
 }catch{send({error:'Check your details and refresh the store to confirm current prices.'},400)}
}
