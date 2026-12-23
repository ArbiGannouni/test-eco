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

export async function notifyOrder(order){
 if(!keys||!pool)return
 const {rows}=await pool.query('SELECT endpoint,subscription FROM nuvora_push')
 await Promise.allSettled(rows.map(async ({endpoint,subscription})=>{
  try{
   await webpush.sendNotification(subscription,JSON.stringify({number:order.number}),{
    vapidDetails:{subject:'https://velnori.vercel.app',...keys},TTL:86400,urgency:'high',timeout:3500
   })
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
  await webpush.sendNotification(rows[0].subscription,JSON.stringify({test:true}),{
   vapidDetails:{subject:'https://velnori.vercel.app',...keys},TTL:60,urgency:'high',timeout:3500
  })
 }catch{
  check(false,'Envoi impossible. Réactivez les notifications et réessayez.')
 }
 return {}
}
