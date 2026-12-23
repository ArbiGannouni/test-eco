import fs from 'node:fs'
import {Pool} from 'pg'

const url=process.env.DATABASE_URL || process.env.POSTGRES_URL
export const hosted=Boolean(process.env.VERCEL||url)
export const pool=url?new Pool({connectionString:url,max:3,idleTimeoutMillis:10000,connectionTimeoutMillis:6000}):null
const seed=JSON.parse(fs.readFileSync(process.env.VERCEL?'public/catalog.json':new URL('./public/catalog.json',import.meta.url),'utf8'))
let local=hosted?null:fs.existsSync('store.json')?JSON.parse(fs.readFileSync('store.json')):{products:seed,orders:[]}
function save(next){
 fs.writeFileSync('store.json.new',JSON.stringify(next),{mode:0o600})
 fs.renameSync('store.json.new','store.json')
 local=JSON.parse(JSON.stringify(next))
}
export async function schema(db){
 await db.query('CREATE TABLE IF NOT EXISTS nuvora_data (key text PRIMARY KEY, value jsonb NOT NULL)')
 await db.query('CREATE TABLE IF NOT EXISTS nuvora_orders (id uuid PRIMARY KEY, created timestamptz DEFAULT now(), value jsonb NOT NULL)')
 await db.query('CREATE TABLE IF NOT EXISTS nuvora_push (endpoint text PRIMARY KEY, subscription jsonb NOT NULL)')
 await db.query('CREATE TABLE IF NOT EXISTS nuvora_sessions (id text PRIMARY KEY, expires timestamptz NOT NULL)')
 await db.query('CREATE TABLE IF NOT EXISTS velnori_limits (bucket text PRIMARY KEY, hits int NOT NULL, expires timestamptz NOT NULL)')
 await db.query("INSERT INTO nuvora_data VALUES ('products',$1) ON CONFLICT DO NOTHING",[JSON.stringify(seed)])
}
let ready
export async function database(){
 if(!pool)return
 ready??=schema(pool).catch(e=>{ready=null;throw e})
 await ready
}
export async function catalog(){
 if(!pool)return local?.products??seed
 await database()
 return (await pool.query("SELECT value FROM nuvora_data WHERE key='products'")).rows[0].value
}
export async function orders(){
 if(!pool)return local.orders
 return (await pool.query('SELECT value FROM nuvora_orders ORDER BY created DESC')).rows.map(r=>r.value)
}
export async function design(){
 if(!pool)return local?.design??null
 await database()
 return (await pool.query("SELECT value FROM nuvora_data WHERE key='design'")).rows[0]?.value??null
}
export async function publish(value){
 if(!pool)return save({...local,design:value})
 await pool.query("INSERT INTO nuvora_data VALUES('design',$1) ON CONFLICT(key) DO UPDATE SET value=excluded.value",[JSON.stringify(value)])
}
export async function saveImage(key,bytes){
 if(pool)return pool.query('INSERT INTO nuvora_data VALUES($1,$2)',[key,JSON.stringify(bytes.toString('base64'))])
 fs.mkdirSync('.media',{recursive:true})
 fs.writeFileSync('.media/'+key,bytes,{flag:'wx',mode:0o600})
}
export async function loadImage(key){
 if(!/^img-[a-f0-9-]{36}$/.test(key))return
 if(!pool)return !hosted&&fs.existsSync('.media/'+key)&&fs.readFileSync('.media/'+key)
 await database()
 const value=(await pool.query('SELECT value FROM nuvora_data WHERE key=$1',[key])).rows[0]?.value
 if(value)return Buffer.from(value,'base64')
}

import {config,check,uuid,revision,createOrder,editOrder,validateProducts,validateSettings,tracking,manualEcomness} from './commerce.mjs'
export async function setting(key,fallback={}){
 if(!pool)return local?.[key]??fallback
 await database()
 return (await pool.query('SELECT value FROM nuvora_data WHERE key=$1',[key])).rows[0]?.value??fallback
}
import {day,sources} from './public/commerce.js'
const buckets=new Map()
export async function withinLimit(route,client,limit){
 await database()
 const now=Math.floor(Date.now()/60000)
 const bucket=revision([now,route,client])
 if(!pool){
  for(const [k,v] of buckets)if(v.minute!==now)buckets.delete(k)
  const hits=(buckets.get(bucket)?.hits||0)+1
  buckets.set(bucket,{minute:now,hits})
  return hits<=limit
 }
 await pool.query('DELETE FROM velnori_limits WHERE expires<now()')
 const result=await pool.query("INSERT INTO velnori_limits VALUES($1,1,now()+interval '2 minutes') ON CONFLICT(bucket) DO UPDATE SET hits=velnori_limits.hits+1 RETURNING hits",[bucket])
 return result.rows[0].hits<=limit
}
import {locationKey} from './location.mjs'
export async function visit({event='visit',source='direct'}={},headers){
 check(['visit','product','cart'].includes(event)&&sources.includes(source))
 const date=day(),keys=[[date,source,event].join('/')]
 if(event==='visit')keys.push(date+'/geo/'+locationKey(headers))
 if(!pool){
  if(hosted)return
  const metrics={...local.metrics}
  for(const key of keys)metrics[key]=(metrics[key]||0)+1
  save({...local,metrics,visits:(local.visits||0)+Number(event==='visit')})
  return
 }
 await database()
 // Update date, location and lifetime counts together, even with concurrent visits.
 await pool.query(`WITH counted AS (
   INSERT INTO nuvora_data VALUES('metrics',(SELECT jsonb_object_agg(k,1) FROM unnest($1::text[]) AS k))
   ON CONFLICT(key) DO UPDATE SET value=nuvora_data.value ||
     (SELECT jsonb_object_agg(k,coalesce((nuvora_data.value->>k)::bigint,0)+1) FROM unnest($1::text[]) AS k)
   RETURNING key
  )
  INSERT INTO nuvora_data SELECT 'visits','1'::jsonb FROM counted WHERE $2::boolean
  ON CONFLICT(key) DO UPDATE SET value=to_jsonb(nuvora_data.value::bigint+1)`,[keys,event==='visit'])
}
export async function resetVisits({confirm}){
 check(confirm===true,'Confirmation requise.')
 const at=new Date().toISOString()
 if(!pool){
  const visitReset={at,baseline:local.visits||0}
  save({...local,visitReset})
  return visitReset
 }
 await database()
 const result=await pool.query(`INSERT INTO nuvora_data VALUES('visitReset',jsonb_build_object(
  'at',$1::text,'baseline',coalesce((SELECT value::bigint FROM nuvora_data WHERE key='visits'),0)))
  ON CONFLICT(key) DO UPDATE SET value=excluded.value RETURNING value`,[at])
 return result.rows[0].value
}
export async function resetStatistics({confirm}){
 check(confirm===true,'Confirmation requise.')
 const at=new Date().toISOString()
 if(!pool){
  const statisticsReset={at,visits:local.visits||0,metrics:local.metrics||{}}
  save({...local,statisticsReset})
  return statisticsReset
 }
 await database()
 const result=await pool.query(`INSERT INTO nuvora_data VALUES('statisticsReset',jsonb_build_object(
  'at',statement_timestamp(),
  'visits',coalesce((SELECT value FROM nuvora_data WHERE key='visits'),'0'::jsonb),
  'metrics',coalesce((SELECT value FROM nuvora_data WHERE key='metrics'),'{}'::jsonb)))
  ON CONFLICT(key) DO UPDATE SET value=excluded.value RETURNING value`)
 return result.rows[0].value
}
export async function lookup(id,manual=false){
 check(uuid(id),'Lien de suivi invalide.')
 await database()
 const o=pool?(await pool.query('SELECT value FROM nuvora_orders WHERE id=$1',[id])).rows[0]?.value:local?.orders.find(x=>x.id===id)
 return manual?{message:manualEcomness(o)}:tracking(o)
}
// A single lock serializes reservations, stock corrections and order transitions.
export async function change(action,body){
 await database()
 const db=pool?await pool.connect():null
 try{
  let products,settings,order
  const creating=action==='order'
  if(creating)check(uuid(body.requestId),'Actualisez la page pour valider la commande.')
  if(action==='status')check(uuid(body.id))
  if(db){
   await db.query('BEGIN')
   products=(await db.query("SELECT value FROM nuvora_data WHERE key='products' FOR UPDATE")).rows[0].value
   settings=(await db.query("SELECT value FROM nuvora_data WHERE key='settings'")).rows[0]?.value||{}
   if(creating)order=(await db.query("SELECT value FROM nuvora_orders WHERE value->>'requestId'=$1",[body.requestId])).rows[0]?.value
   if(action==='status')order=(await db.query('SELECT value FROM nuvora_orders WHERE id=$1',[body.id])).rows[0]?.value
  }else{
   products=structuredClone(local.products)
   settings=local.settings||{}
   order=structuredClone(local.orders.find(o=>creating?o.requestId===body.requestId:o.id===body.id))
  }
  const before=revision(products)
  if(creating&&order){
   const keys=order.items.map(i=>i.variant?i.id+'~'+i.variant:i.id)
   const tel=String(body.phone).replace(/[\s.-]/g,'').replace(/^(\+|00)216/,'')
   check(order.phone===tel&&order.customer===body.customer?.trim()&&order.address===body.address?.trim()
    &&order.city===body.city&&order.region===body.region&&order.total===body.total&&order.currency===body.currency&&order.fee===body.fee
    &&Object.keys(body.cart||{}).length===keys.length&&keys.every((key,i)=>body.cart[key]===order.items[i].q),
    'Cette référence a déjà été utilisée. Consultez votre suivi avant de recommencer.')
   if(db)await db.query('COMMIT')
   return {id:order.id,...tracking(order)}
  }
  if(creating){
   order=createOrder(products,config(settings),body)
   const recent=db?(await db.query("SELECT value FROM nuvora_orders WHERE created>now()-interval '2 minutes' AND value->>'phone'=$1",[order.phone])).rows.map(r=>r.value)
     :local.orders.filter(o=>o.phone===order.phone&&Date.now()-Date.parse(o.date)<120000)
   const signature=o=>JSON.stringify(o.items.map(i=>[i.id,i.variant,i.q]).sort())
   check(!recent.some(o=>!o.test&&['Pending','Confirmed'].includes(o.status)&&o.address.trim().toLowerCase()===order.address.toLowerCase()&&o.city===order.city&&signature(o)===signature(order)),'Une commande identique vient d’être reçue. Vérifiez votre suivi avant de recommencer.')
  }
  if(action==='status')order=editOrder(products,order,body)
  if(action==='products'){
   check(body.revision===before,'Le catalogue ou le stock a changé. Rechargez les produits avant de modifier.')
   const next=validateProducts(body.products)
   for(const p of products){
    const updated=next.find(x=>x.id===p.id)
    check(updated,'Archivez le produit au lieu de le supprimer.')
    if(p.variants?.some(v=>!updated.variants?.some(n=>n.sku===v.sku))||(!p.variants?.length&&updated.variants?.length)){
     const list=db?(await db.query("SELECT value FROM nuvora_orders WHERE value->>'status' NOT IN ('Cancelled','Returned')")).rows.map(r=>r.value):local.orders
     check(!list.some(o=>!['Cancelled','Returned'].includes(o.status)&&o.items.some(i=>i.id===p.id&&i.reserved&&!updated.variants?.some(v=>v.sku===i.variant))),'Une réservation utilise encore ce stock.')
    }
   }
   products=next
  }
  if(action==='settings')settings=validateSettings(body)
  if(db){
   if(revision(products)!==before)await db.query("UPDATE nuvora_data SET value=$1 WHERE key='products'",[JSON.stringify(products)])
   if(action==='settings')await db.query("INSERT INTO nuvora_data VALUES('settings',$1) ON CONFLICT(key) DO UPDATE SET value=excluded.value",[JSON.stringify(settings)])
   if(creating)await db.query('INSERT INTO nuvora_orders(id,value) VALUES($1,$2)',[order.id,JSON.stringify(order)])
   if(action==='status')await db.query('UPDATE nuvora_orders SET value=$1 WHERE id=$2',[JSON.stringify(order),order.id])
   await db.query('COMMIT')
  }else{
   save({...local,products,settings,orders:creating?[order,...local.orders]:action==='status'?local.orders.map(o=>o.id===order.id?order:o):local.orders})
  }
  return creating?{notify:!order.test,id:order.id,...tracking(order)}:{ok:true}
 }catch(error){
  if(db)await db.query('ROLLBACK')
  throw error
 }finally{db?.release()}
}

export async function recentOrderAlerts(){
 await database()
 if(!pool)return (local?.orders||[]).filter(o=>!o.test&&!o.archived).slice(0,100).map(({id,number})=>({id,number}))
 return (await pool.query("SELECT id, value->>'number' AS number FROM nuvora_orders WHERE value->>'test' IS DISTINCT FROM 'true' AND value->>'archived' IS DISTINCT FROM 'true' ORDER BY created DESC, id DESC LIMIT 100")).rows
}

export async function mobileOrders(){
 await database()
 const list=pool?(await pool.query(`SELECT value FROM nuvora_orders
   WHERE value->>'archived' IS DISTINCT FROM 'true' AND value->>'test' IS DISTINCT FROM 'true'
   ORDER BY created DESC, id DESC LIMIT 100`)).rows.map(r=>r.value)
   :local.orders.filter(o=>!o.archived&&!o.test).slice(0,100)
 return list.map(({id,number,version,date,status,customer,phone,region,city,address,total,currency,items})=>({
   id,number,version,date,status,customer,phone,region,city,address,total,currency,
   items:items.map(({name,q})=>({name,q}))
 }))
}

import {prepareRestore} from './restore.mjs'
export async function restore({data,token,confirmation}){
 await database()
 const db=pool?await pool.connect():null
 try{
  let snapshot=local
  if(db){
   await db.query('BEGIN')
   // Use the same lock order as checkout; no credentials or push keys are restored.
   await db.query("SELECT key FROM nuvora_data WHERE key='products' FOR UPDATE")
   const rows=await db.query("SELECT key,value FROM nuvora_data WHERE key IN ('products','settings','design','visits','metrics') ORDER BY key FOR UPDATE")
   snapshot=Object.fromEntries(rows.rows.map(r=>[r.key,r.value]))
   snapshot.orders=(await db.query('SELECT value FROM nuvora_orders ORDER BY id')).rows.map(r=>r.value)
  }
  const {products,orders,settings={},design=null,metrics={},visits=0}=snapshot
  const {state,preview,additions}=prepareRestore(data,{products,orders,settings,design,metrics,visits})
  if(!token){
   if(db)await db.query('ROLLBACK')
   return preview
  }
  check(confirmation==='RESTAURER'&&token===preview.token,'Aperçu périmé ou confirmation incorrecte. Recommencez.')
  const media=new Set(JSON.stringify([data.products,data.design]).match(/\/api\/img-[a-f0-9-]{36}/g)||[])
  for(const path of media){
   const exists=db?(await db.query('SELECT 1 FROM nuvora_data WHERE key=$1',[path.slice(5)])).rows.length:fs.existsSync('.media/'+path.slice(5))
   check(exists,'Image manquante dans la sauvegarde.')
  }
  if(db){
   for(const [k,v] of Object.entries(state))await db.query('INSERT INTO nuvora_data VALUES($1,$2) ON CONFLICT(key) DO UPDATE SET value=excluded.value',[k,JSON.stringify(v)])
   for(const o of additions)await db.query('INSERT INTO nuvora_orders(id,created,value) VALUES($1,$2,$3)',[o.id,o.date,JSON.stringify(o)])
   await db.query('COMMIT')
  }else save({...local,...state,orders:[...orders,...additions].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))})
  return {ok:true}
 }catch(error){
  if(db)await db.query('ROLLBACK')
  throw error
 }finally{db?.release()}
}
