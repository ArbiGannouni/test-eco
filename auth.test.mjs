import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'

test('admin setup, login and logout',async t=>{
 if(process.env.DATABASE_URL||process.env.POSTGRES_URL||process.env.VERCEL) return t.skip('Local storage test only')
 const cwd=process.cwd()
 const dir=fs.mkdtempSync('./auth-test-')
 t.after(()=>{process.chdir(cwd);fs.rmSync(dir,{recursive:true})})
 process.chdir(dir)
 const email='owner@example.com'
 process.env.ADMIN_EMAIL=email
 const {login,authorized,logout}=await import('./auth.mjs')
 const password=fs.readFileSync('Admin-password.txt','utf8').trim()
 const newPassword=randomUUID()
 let cookie=''
 const req=()=>({headers:{cookie}})
 const res={appendHeader(_,v){cookie=v.split(';')[0]}}
 assert.equal((await login(req(),res,{email:'other@example.org',password})).status,403)
 assert.equal((await login(req(),res,{email,password})).changeRequired,true)
 assert.equal(await authorized(req()),false)
 assert.equal((await login(req(),res,{email,password,newPassword})).ok,true)
 assert.equal(fs.existsSync('Admin-password.txt'),false)
 const signed=req()
 assert.equal(await authorized(signed),true)
 await logout(signed,res)
 assert.equal(await authorized(signed),false)
 assert.equal((await login(req(),res,{email,password})).status,403)
 assert.equal((await login(req(),res,{email,password:newPassword})).ok,true)
})
