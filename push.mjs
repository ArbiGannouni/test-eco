import * as webpush from 'web-push'
import {pool,database} from './storage.mjs'
import {check} from './commerce.mjs'

const keys=JSON.parse(process.env.ORDER_PUSH_KEYS||'null')
export const pushKey=keys?.publicKey||null

export async function subscribe({subscription,remove}){
 check(keys&&pool,'Notifications indisponibles.')
 const url=new URL(subscription?.endpoint)
 const allowed=['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com']
 check(url.protocol==='https:'&&!url.port&&!url.username&&!url.password&&(allowed.includes(url.hostname)||url.hostname.endsWith('.push.apple.com'))&&url.href.length<=2048)
 await database()
 if(remove){
  await pool.query('DELETE FROM nuvora_push WHERE endpoint=$1',[url.href])
  return {}
 }
 const {p256dh,auth}=subscription.keys||{}
 check(/^[\w-]{87}$/.test(p256dh)&&/^[\w-]{22}$/.test(auth))
 await pool.query('INSERT INTO nuvora_push VALUES($1,$2) ON CONFLICT(endpoint) DO UPDATE SET subscription=excluded.subscription',[url.href,JSON.stringify({endpoint:url.href,keys:{p256dh,auth}})])
 return {}
}

// Retry transient provider failures once, keeping the same notification tag.
async function deliver(subscription,payload,TTL){
 const options={vapidDetails:{subject:'https://velnori.vercel.app',...keys},TTL,urgency:'high',timeout:3500}
 const send=()=>webpush.sendNotification(subscription,JSON.stringify(payload),options)
 try{return await send()}
 catch(error){
  if(![500,502,503,504].includes(error.statusCode)&&!['ECONNRESET','EAI_AGAIN','ETIMEDOUT'].includes(error.code))throw error
  const delay=Number(error.headers?.['retry-after']??0.5)
  if(!Number.isFinite(delay)||delay>2)throw error
  await new Promise(resolve=>setTimeout(resolve,Math.max(500,delay*1000)))
  return send()
 }
}

export async function notifyOrder(order){
 if(!keys||!pool)return
 const {rows}=await pool.query('SELECT endpoint,subscription FROM nuvora_push')
 await Promise.allSettled(rows.map(async ({endpoint,subscription})=>{
  try{
   await deliver(subscription,{number:order.number},86400)
  }catch(error){
   if([404,410].includes(error.statusCode)){
    await pool.query('DELETE FROM nuvora_push WHERE endpoint=$1',[endpoint])
   }else{
    console.error('Order notification rejected',error.statusCode||'transport error')
   }
  }
 }))
}

export async function testNotification({endpoint}){
 check(keys&&pool,'Notifications indisponibles.')
 check(typeof endpoint==='string'&&endpoint.length<=2048)
 await database()
 const {rows}=await pool.query('SELECT subscription FROM nuvora_push WHERE endpoint=$1',[endpoint])
 check(rows.length,'Activez les notifications sur cet appareil.')
 await new Promise(resolve=>setTimeout(resolve,6000))
 try{
  await deliver(rows[0].subscription,{test:true},300)
 }catch(error){
  console.error('Push test rejected',error.statusCode||'transport error')
  check(false,[401,403,404,410].includes(error.statusCode)?'Abonnement refusé. Touchez « Réparer les notifications ».':'Envoi impossible. Réessayez dans un instant.')
 }
 return {}
}
