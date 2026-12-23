import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createOrder,editOrder,tracking,manualEcomness,validateProducts} from './commerce.mjs'
import {retail,margin} from './public/commerce.js'
const item={id:'a',name:'Test',category:'Cuisine',price:35.9,stock:2,cost:17,image:'/images/91.webp'}
const input={customer:'Test',phone:'+216 20 000 000',region:'Tunis',city:'Tunis',address:'Rue de test',requestId:randomUUID(),cart:{a:2},currency:'TND',fee:0,total:71.8}
test('réservation, rupture, retour et suivi confidentiel',()=>{
 const products=validateProducts([{...item}])
 const order=createOrder(products,{deliveryCost:8},input)
 assert.equal(products[0].stock,0)
 assert.throws(()=>createOrder(products,{},input))
 assert.equal(order.costs.supplier,34)
 assert.ok(!JSON.stringify(tracking(order)).includes('20000000'))
 assert.match(manualEcomness(order),/20000000/)
 const costs={supplier:34,packing:1,shipping:8,confirmation:0.5,returns:0}
 editOrder(products,order,{status:'Delivered',version:0,costs})
 assert.equal(margin(order),28.3)
 editOrder(products,order,{status:'Returned',version:1,costs:{...costs,supplier:0,returns:4}})
 assert.equal(margin(order),-13.5)
 assert.equal(products[0].stock,2)
 editOrder(products,order,{status:'Cancelled',version:2})
 assert.equal(products[0].stock,2)
 assert.throws(()=>editOrder(products,order,{status:'Delivered',version:1}))
})
test('promotions inclusives, prix et livraison serveur',()=>{
 const promo={start:'2026-01-01',end:'2026-01-03',price:30}
 const p={...item,promo}
 assert.equal(retail(p,promo.end).price,30)
 assert.equal(retail(p,'2026-01-04').price,35.9)
 assert.equal(retail(p).cost,undefined)
 assert.throws(()=>createOrder([{...item}],{fee:8},input))
 assert.equal(createOrder([{...item}],{fee:8},{...input,fee:8,total:79.8}).total,79.8)
 assert.throws(()=>createOrder([{...item}],{},{...input,phone:'123'}))
})
test('une seule réservation concurrente et renvoi du formulaire sans doublon',async t=>{
 if(process.env.DATABASE_URL||process.env.POSTGRES_URL||process.env.VERCEL)return t.skip('Stockage de test local requis')
 const fs=await import('node:fs')
 const cwd=process.cwd(),dir=fs.mkdtempSync('./stock-test-')
 t.after(()=>{process.chdir(cwd);fs.rmSync(dir,{recursive:true})})
 process.chdir(dir)
 fs.writeFileSync('store.json',JSON.stringify({products:[item],orders:[]}))
 const db=await import('./storage.mjs')
 const req={...input}
 const results=await Promise.allSettled([db.change('order',req),db.change('order',{...req,requestId:randomUUID()})])
 assert.deepEqual(results.map(r=>r.status),['fulfilled','rejected'])
 assert.equal((await db.change('order',req)).id,results[0].value.id)
 assert.equal((await db.orders()).length,1)
 assert.equal((await db.catalog())[0].stock,0)
})

test('la localité doit appartenir au gouvernorat et le port est inclus par défaut',()=>{
 assert.throws(()=>createOrder([{...item}],{}, {...input,city:'Sfax'}),/gouvernorat/)
 assert.equal(createOrder([{...item}],{},input).fee,0)
})

test('références uniques, recherche multilingue et vidéos',async()=>{
 const {matchesProduct}=await import('./public/commerce.js')
 const p={...item,name:'Raclette télescopique',sku:'ENP-UEHH1XZT',keywords:'مساحة زجاج',gallery:['/images/91.webp'],video:'/videos/ENP-UEHH1XZT.mp4'}
 validateProducts([p])
 for(const term of ['telescopique','enpuehh1xzt','مسّاحة الزجاج'])assert.ok(matchesProduct(p,term))
 assert.throws(()=>validateProducts([p,{...p,id:'b',sku:'enp-uehh1xzt'}]))
 assert.throws(()=>validateProducts([{...p,video:'http://example.com/file.mp4'}]))
 assert.throws(()=>validateProducts([{...p,gallery:['javascript:alert(1)']}]))
 assert.equal(retail({...p,old:60}).onSale,false)
})
test('livraison incluse et coût interne sans double facturation',()=>{
 const products=[{...item}]
 const order=createOrder(products,{deliveryCost:8},input)
 assert.equal(order.total,71.8)
 editOrder(products,order,{status:'Cancelled',version:0})
 assert.equal(order.costs.shipping,0)
 editOrder(products,order,{status:'Delivered',version:1})
 assert.equal(order.costs.shipping,8)
})
