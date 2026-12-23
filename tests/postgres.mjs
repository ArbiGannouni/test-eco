import {PGlite} from '@electric-sql/pglite'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
process.env.DATABASE_URL='postgresql://localhost/test'
process.env.NUVORA_SETUP_PASSWORD=randomUUID()
process.env.ADMIN_EMAIL='owner@example.org'
const db=new PGlite()
const store=await import('../storage.mjs')
const auth=await import('../auth.mjs')
const query=async (...args)=>{
 const result=await db.query(...args)
 return {...result,rowCount:result.rows.length}
}
store.pool.query=query
store.pool.connect=async()=>({query,release(){}})
const req={headers:{}},res={appendHeader(_,c){req.headers.cookie=c.split(';')[0]}}
const login={email:'owner@example.org',password:process.env.NUVORA_SETUP_PASSWORD,newPassword:randomUUID()}
process.env.ADMIN_EMAIL='owner@example.org'
assert.equal((await auth.login(req,res,login)).ok,true)
assert.equal(await auth.authorized(req),true)
await auth.logout(req,res)
assert.equal(await auth.authorized(req),false)
const products=await store.catalog()
const {revision}=await import('../commerce.mjs')
const p={...products[0],stock:5}
await store.change('products',{products:[p,...products.slice(1)],revision:revision(products)})
const input={customer:'Test',phone:'20000000',region:'Tunis',city:'Tunis',address:'test',cart:{[p.id]:1},requestId:randomUUID(),currency:'TND',total:p.price,fee:0}
const o=await store.change('order',input)
assert.equal((await store.change('order',input)).id,o.id)
await assert.rejects(store.change('order',{...input,requestId:randomUUID()}),/identique/)
await assert.rejects(store.change('order',{...input,address:'Changement'}),/référence/)
assert.equal((await store.catalog())[0].stock,4)
await store.change('status',{id:o.id,version:0,status:'Cancelled'})
assert.equal((await store.catalog())[0].stock,5)
assert.equal((await store.lookup(o.id)).status,'Cancelled')
await store.visit({}, {'x-vercel-ip-country':'TN','x-vercel-ip-city':'Tunis'})
assert.ok(Object.keys(await store.setting('metrics')).some(k=>k.endsWith('/geo/TN/Tunis')))
await assert.rejects(store.resetVisits({}))
assert.equal((await store.resetVisits({confirm:true})).baseline,1)
await store.visit({source:"facebook",event:"product"})
assert.equal(await store.withinLimit("order","test",1),true)
assert.equal(await store.withinLimit("order","test",1),false)
assert.equal(await store.setting('visits'),1)
await store.change('settings',{fee:0,deliveryCost:8})
assert.equal((await store.setting('settings')).deliveryCost,8)
const data={settings:await store.setting('settings'),deliveryCost:8,products:await store.catalog(),orders:await store.orders(),design:null,metrics:await store.setting('metrics'),visits:1}
const confirmation='RESTAURER'
const {token}=await store.restore({data})
await assert.rejects(store.restore({data,confirmation:'NON',token}))
await store.visit()
await assert.rejects(store.restore({data,confirmation,token}),/périmé/)
assert.ok((await store.restore({data,confirmation,token:(await store.restore({data})).token})).ok)
assert.equal(await store.setting('visits'),2)
assert.equal((await store.setting('visitReset')).baseline,1)
console.log('PostgreSQL OK')
await db.close()
