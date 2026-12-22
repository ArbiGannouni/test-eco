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
 local=next
}
export async function schema(db){
 await db.query('CREATE TABLE IF NOT EXISTS nuvora_data (key text PRIMARY KEY, value jsonb NOT NULL)')
 await db.query('CREATE TABLE IF NOT EXISTS nuvora_orders (id uuid PRIMARY KEY, created timestamptz DEFAULT now(), value jsonb NOT NULL)')
 await db.query('CREATE TABLE IF NOT EXISTS nuvora_sessions (id text PRIMARY KEY, expires timestamptz NOT NULL)')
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
export async function replaceProducts(products){
 if(!pool)return save({...local,products})
 await pool.query("UPDATE nuvora_data SET value=$1 WHERE key='products'",[JSON.stringify(products)])
}
export async function orders(){
 if(!pool)return local.orders
 return (await pool.query('SELECT value FROM nuvora_orders ORDER BY created DESC')).rows.map(r=>r.value)
}
export async function placeOrder(order){
 if(!pool)return save({...local,orders:[order,...local.orders]})
 await pool.query('INSERT INTO nuvora_orders(id,value) VALUES($1,$2)',[order.id,JSON.stringify(order)])
}
export async function updateStatus({id,status}){
 if(!pool)return save({...local,orders:local.orders.map(o=>o.id===id?{...o,status}:o)})
 await pool.query("UPDATE nuvora_orders SET value=jsonb_set(value,'{status}',to_jsonb($2::text)) WHERE id=$1",[id,status])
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
 fs.writeFileSync('.media/'+key,bytes,{flag:'wx'})
}
export async function loadImage(key){
 if(!/^img-[a-f0-9-]{36}$/.test(key))return
 if(!pool)return !hosted&&fs.existsSync('.media/'+key)&&fs.readFileSync('.media/'+key)
 await database()
 const value=(await pool.query('SELECT value FROM nuvora_data WHERE key=$1',[key])).rows[0]?.value
 if(value)return Buffer.from(value,'base64')
}
