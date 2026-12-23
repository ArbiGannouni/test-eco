import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createOrder,editOrder,tracking,validateProducts,config} from './commerce.mjs'
import {retail,day,margin,estimate} from './public/commerce.js'
import {report} from './public/insights.js'
import {prepareRestore} from './restore.mjs'
import {productPage,sitemap} from './product-page.mjs'

const product={id:'a',name:'Produit & test',category:'Cuisine',price:20,stock:8,cost:9,image:'/images/91.webp',supplier:'Privé'}
const settings={deliveryCost:8,packingCost:1,confirmationCost:0.5,returnCost:3,fee:0}
const input={customer:'Test',phone:'+216 20 000 000',region:'Tunis',city:'Tunis',address:'Test local',requestId:randomUUID(),cart:{a:2},currency:'TND',fee:0,total:40,source:'facebook'}

test('variantes, réservation, retour et confidentialité',()=>{
 const products=validateProducts([{...product,variants:[{color:'Bleu',size:'S',stock:3,sku:'A-S',cost:8}]}])
 assert.equal(retail(products[0]).stock,3)
 assert.ok(!JSON.stringify(retail(products[0])).includes('cost'))
 assert.equal(retail(products[0]).supplier,undefined)
 assert.throws(()=>createOrder(products,settings,input))
 const o=createOrder(products,settings,{...input,cart:{'a~A-S':2}})
 assert.equal(retail(products[0]).stock,1)
 assert.equal(estimate(o.total,o.estimated),12.5)
 editOrder(products,o,{version:0,status:'Delivered'})
 assert.equal(margin(o),null)
 editOrder(products,o,{version:1,status:'Delivered',costsConfirmed:true,costs:{...o.costs,supplier:19}})
 assert.equal(margin(o),11.5)
 editOrder(products,o,{version:2,status:'Returned',notes:'Confidentiel',reason:'Interne'})
 assert.equal(o.costs.returns,3)
 assert.equal(o.history.at(-1).reason,'Interne')
 assert.doesNotMatch(JSON.stringify(tracking(o)),/Confidentiel|Interne|20000000/)
 assert.equal(retail(products[0]).stock,3)
})

test('rejet avant réservation en cas de panier ou coordonnées invalides',()=>{
 const products=[{...product}]
 for(const invalid of [{phone:'123'},{city:'Sfax'},{fee:8},{total:1},{cart:{a:1.5}},{cart:{a:9},total:180},{cart:{}},{cart:{a:2,b:1}}]){
  assert.throws(()=>createOrder(products,settings,{...input,...invalid}))
  assert.equal(products[0].stock,8)
 }
 assert.throws(()=>createOrder([{...product,archived:true}],settings,input))
 assert.equal(config({fee:8}).fee,0)
})

test('statistiques sans tests, par date, source et étape',()=>{
 const o=createOrder([{...product}],settings,input)
 const date=day(o.date)
 const stats={orders:[{...o,status:'Delivered'},{...o,test:true}],visits:5,metrics:{[date+'/facebook/visit']:2,[date+'/facebook/product']:1}}
 const result=report(stats,date,date)
 assert.deepEqual(result.funnel.map(row=>row[1]),[2,1,0,1,1])
 assert.equal(result.products[0].value,40)
 assert.equal(result.channels.find(x=>x.source==='facebook').orders,1)
 assert.equal(report(stats,'2000-01-01','2000-01-02').orders.length,0)
})

test('référencement produit rendu côté serveur et sitemap public',()=>{
 const response={writeHead(status){this.status=status},end(html){this.html=html}}
 productPage(response,{...product,description:'<exemple> & test'})
 const schema=JSON.parse(response.html.match(/application\/ld\+json">(.+?)<\/script>/)[1])
 assert.equal(schema.offers.price,'20.000')
 assert.equal(schema.offers.priceCurrency,'TND')
 assert.equal(schema.image[0],'https://velnori.me/images/91.webp')
 assert.equal(schema.aggregateRating,undefined)
 assert.ok(response.html.includes('rel="canonical" href="https://velnori.me/produit/a"'))
 assert.ok(!response.html.includes('<exemple>'))
 sitemap(response,[product,{id:'hidden',archived:true}])
 assert.equal(response.html.match(/<loc>/g).length,2)
 assert.doesNotMatch(response.html,/hidden|dashboard|suivi/)
})

test('aperçu de restauration, conservation des commandes et verrou de prix',()=>{
 const products=[{...product}]
 const o=createOrder(products,settings,input)
 const snapshot={orders:[o],design:null,products,visits:4,metrics:{},settings}
 const data={...snapshot,deliveryCost:8}
 const {preview}=prepareRestore(data,snapshot)
 assert.equal(preview.additions,0)
 assert.equal(prepareRestore(data,{...snapshot,orders:[]}).preview.additions,1)
 assert.notEqual(prepareRestore(data,{...snapshot,visits:5}).preview.token,preview.token)
 assert.throws(()=>prepareRestore({...data,orders:[]},snapshot))
 assert.throws(()=>prepareRestore({...data,orders:[{...o,version:1}]},snapshot))
 assert.throws(()=>prepareRestore({...data,products:[{...product,price:21}]},snapshot))
})

test('validation HTTPS des liens de la boutique et des métadonnées',async()=>{
 const {validImage,socialLink}=await import('./public/design.js')
 assert.ok(validImage('https://static.example.org/photo.webp'))
 assert.ok(validImage('/images/91.webp'))
 assert.ok(!validImage('https://'))
 assert.ok(!validImage('https://user@example.org/photo.webp'))
 assert.equal(socialLink('facebook','https://www.facebook.com/velnori'),'https://www.facebook.com/velnori')
 assert.equal(socialLink('instagram','https://www.instagram.com/velnori/'),'https://www.instagram.com/velnori/')
 assert.equal(socialLink('tiktok','https://www.tiktok.com/@velnori'),'https://www.tiktok.com/@velnori')
 assert.equal(socialLink('facebook','http://www.facebook.com/velnori'),'')
 assert.equal(socialLink('facebook','https://example.org/velnori'),'')
 assert.equal(socialLink('facebook','https://www.facebook.com/l.php'),'')
 const response={writeHead(){},end(html){this.html=html}}
 productPage(response,{...product,id:'Mon produit',image:'http://example.org/photo.webp'})
 assert.ok(response.html.includes('https://velnori.me/produit/Mon%20produit'))
 assert.ok(response.html.includes('https://velnori.me/placeholder.svg'))
 assert.ok(!response.html.includes('http://example.org/photo.webp'))
})

test('tarifs Ecomness modifiables, confirmation facultative et bénéfice vérifié',()=>{
 const rates=config()
 const raclette={...product,price:33.9,cost:16}
 const request={...input,cart:{a:1},total:33.9}
 const order=createOrder([{...raclette}],rates,request)
 assert.equal(order.total,33.9)
 assert.equal(order.fee,0)
 assert.equal(estimate(order.total,order.estimated),6.9)
 assert.equal(order.returnRate,4.5)
 assert.equal(margin({...order,status:'Delivered'}),null)
 assert.equal(margin({...order,status:'Delivered',costsConfirmed:true,costs:{...order.costs,confirmation:0}}),8.9)
 assert.equal(margin({...order,status:'Returned',costsConfirmed:true,costs:{supplier:0,shipping:0,packing:1,confirmation:0,returns:5}}),-6)
 const optional=createOrder([{...raclette}],config({confirmationUsed:false,returnCost:null}),request)
 assert.equal(estimate(optional.total,optional.estimated),8.9)
 assert.equal(optional.returnRate,null)
})

test('attribution sociale et exclusion des commandes de test',()=>{
 const orders=['tiktok','facebook','instagram'].map(source=>createOrder([{...product}],settings,{...input,source}))
 const date=day(orders[0].date)
 const metrics=Object.fromEntries(orders.map((order,i)=>[date+'/'+order.source+'/visit',i+1]))
 const stats={orders:[...orders,{...orders[0],test:true}],visits:6,metrics}
 const {channels}=report(stats)
 assert.deepEqual(channels.filter(row=>row.source!=='direct').map(({visits,orders})=>[visits,orders]),[[1,1],[2,1],[3,1]])
})
