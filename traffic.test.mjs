import test from 'node:test'
import assert from 'node:assert/strict'
import {locationKey,validLocationMetric} from './location.mjs'
import {traffic,report,visitPanel} from './public/insights.js'
const data={visits:26,orders:[],visitReset:{baseline:24,at:'2026-02-12T12:00:00Z'},metrics:{
 '2026-02-12/facebook/visit':3,'2026-02-12/tiktok/visit':2,'2026-02-12/direct/product':8,
 '2026-02-12/geo/TN/Tunis':4,'2026-02-12/geo/ZZ/-':1,
 '2026-02-01/direct/visit':1,'2026-02-01/geo/TN/Tunis':1,'2026-01-31/direct/visit':4
}}
test('compteur indépendant des totaux, de la conversion et des dates',()=>{
 const result=traffic(data,'','','2026-02-12')
 assert.equal(result.daily,5)
 assert.equal(result.monthly,6)
 assert.equal(result.counter,2)
 assert.deepEqual(result.months,[['2026-02',6],['2026-01',4]])
 assert.deepEqual(result.places,[['ZZ/-',21],['TN/Tunis',5]])
 assert.deepEqual(report(data),report({...data,visitReset:null}))
 assert.ok(visitPanel(data).includes('id="visitCount">2'))
})
test('les lieux et visites suivent la période sélectionnée',()=>{
 const result=traffic(data,'2026-02-12','2026-02-12')
 assert.deepEqual(result.dates,[['2026-02-12',5]])
 assert.deepEqual(result.places,[['TN/Tunis',4],['ZZ/-',1]])
 assert.equal(report(data,'2026-02-12','2026-02-12').funnel[0][1],5)
})
test('seuls le pays et la ville sont retenus',()=>{
 const headers={'x-vercel-ip-country':'TN','x-vercel-ip-city':'Hammam%20Lif','x-vercel-ip-latitude':'36'}
 assert.equal(locationKey(headers),'TN/Hammam Lif')
 assert.equal(locationKey({...headers,'x-vercel-ip-city':'%zz'}),'TN/-')
 assert.equal(locationKey({}),'ZZ/-')
 assert.ok(validLocationMetric('2026-02-12/geo/TN/Hammam Lif'))
 assert.ok(!validLocationMetric('2026-02-12/geo/TN/Tunis/other'))
})

test('une nouvelle période conserve l’historique et compte les nouvelles visites et commandes',async()=>{
 const {statisticsPeriod}=await import('./public/insights.js')
 const visitKey='2026-02-12/facebook/visit'
 const reset={at:'2026-02-12T12:30:00Z',visits:26,metrics:data.metrics}
 const oldOrder={date:'2026-02-12T10:00:00Z'}
 const newOrder={date:'2026-02-12T13:00:00Z'}
 const original={...data,orders:[oldOrder],statisticsReset:reset}
 const empty=statisticsPeriod(original)
 assert.deepEqual([empty.visits,empty.metrics,empty.orders],[0,{},[]])
 const next={...original,visits:27,orders:[oldOrder,newOrder],metrics:{...data.metrics,[visitKey]:4}}
 const current=statisticsPeriod(next)
 assert.equal(current.visits,1)
 assert.deepEqual(current.metrics,{[visitKey]:1})
 assert.deepEqual(current.orders,[newOrder])
 assert.equal(statisticsPeriod(next,true),next)
})
