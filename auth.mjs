import {pool,hosted,database} from "./storage.mjs"
import {createHash,randomUUID,randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import fs from 'node:fs'
import {promisify} from 'node:util'

const owner = process.env.ADMIN_EMAIL?.trim().toLowerCase()
const sessions = new Map()
const hour = 3600

function cookie(req, key) {
  return (req.headers.cookie || '').split(';').map(s=>s.trim())
    .find(s=>s.startsWith(key+'='))?.slice(key.length+1)
}

function setCookie(res, key, value, seconds) {
  res.appendHeader('Set-Cookie', `${key}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict`)
}

function digest(value){return createHash('sha256').update(value).digest('hex')}
export async function authorized(req) {
  const id=cookie(req,'__Host-admin')
  if(!id)return false
  if(pool){
    await database()
    return (await pool.query('SELECT 1 FROM nuvora_sessions WHERE id=$1 AND expires>now()',[digest(id)])).rowCount===1
  }
  return sessions.get(cookie(req,'__Host-admin')) > Date.now()
}

export async function logout(req,res) {
  if(pool && cookie(req,'__Host-admin')){
    await database()
    await pool.query('DELETE FROM nuvora_sessions WHERE id=$1',[digest(cookie(req,'__Host-admin'))])
  }
  sessions.delete(cookie(req,'__Host-admin'))
  setCookie(res,'__Host-admin','',0)
}

const derive = promisify(scrypt)
const file = '.admin.json'
const temporaryFile = 'Admin-password.txt'
const options = {N:32768,r:8,p:3,maxmem:67108864}

async function storePassword(password,temporary){
  const salt=randomBytes(24).toString('hex')
  const hash=(await derive(password,salt,64,options)).toString('hex')
  const record={salt,hash,temporary}
  if(hosted)return record
  fs.writeFileSync(file+'.new',JSON.stringify(record),{mode:0o600})
  fs.renameSync(file+'.new',file)
  return record
}
async function initialize(){
  if(fs.existsSync(file))return JSON.parse(fs.readFileSync(file))
  const password=randomBytes(24).toString('base64url')
  fs.writeFileSync(temporaryFile,password+'\n',{mode:0o600,flag:'wx'})
  return storePassword(password,true)
}
let account=hosted?null:await initialize()
let attempts=[]
let busy=false
export async function login(req,res,body){
 if(!owner)return {status:503,error:'Adresse de connexion non configurée.'}
 if(!hosted)return verify(req,res,body)
 if(!pool)return {status:503,error:'Base de données non configurée.'}
 await database()
 const db=await pool.connect()
 try{
  await db.query('BEGIN')
  await db.query("SELECT pg_advisory_xact_lock(82742)")
  const row=(await db.query("SELECT value FROM nuvora_data WHERE key='admin'")).rows[0]
  if(!row){
   const initial=process.env.NUVORA_SETUP_PASSWORD
   if(!initial || initial.length<20 || initial.length>256){
    await db.query('ROLLBACK')
    return {status:503,error:'Configuration incomplète.'}
   }
   account=await storePassword(initial,true)
   attempts=[]
  }else{
   account=row.value.account
   attempts=row.value.attempts
  }
  const result=await verify(req,res,body,db)
  await db.query("INSERT INTO nuvora_data VALUES('admin',$1) ON CONFLICT(key) DO UPDATE SET value=excluded.value",[JSON.stringify({account,attempts})])
  await db.query('COMMIT')
  return result
 }catch(e){await db.query('ROLLBACK');throw e}
 finally{db.release()}
}
async function verify(req,res,{email,password,newPassword},db){
  const now=Date.now()
  attempts=attempts.filter(time=>time>now-60000)
  if(busy||attempts.length>=8)return {status:429,error:'Patientez une minute avant de réessayer.'}
  attempts.push(now)
  busy=true
  try{
    const valid=typeof password==='string' && password.length<=256
    const hash=await derive(valid?password:'',account.salt,64,options)
    if(!valid || !timingSafeEqual(hash,Buffer.from(account.hash,'hex')) ||
       typeof email!=='string'||email.trim().toLowerCase()!==owner){
      return {status:403,error:'Adresse ou mot de passe incorrect.'}
    }
    if(account.temporary || newPassword!==undefined){
      if(newPassword===undefined)return {changeRequired:true}
      if(typeof newPassword!=='string'||newPassword.trim().length<12||newPassword.length>256||newPassword===password)
        return {status:400,error:'Choisissez un autre mot de passe de 12 à 256 caractères.'}
      const first=account.temporary
      account=await storePassword(newPassword,false)
      sessions.clear()
      if(db)await db.query("DELETE FROM nuvora_sessions")
      if(!hosted && first && fs.existsSync(temporaryFile))fs.unlinkSync(temporaryFile)
    }
    attempts=[]
    const id=randomUUID()
    sessions.delete(cookie(req,'__Host-admin'))
    if(db){
      await db.query("DELETE FROM nuvora_sessions WHERE expires<=now() OR id=$1",[digest(cookie(req,'__Host-admin')||'')])
      await db.query("INSERT INTO nuvora_sessions VALUES($1,now()+interval '1 hour')",[digest(id)])
    }else{
      sessions.set(id,Date.now()+hour*1000)
      setTimeout(()=>sessions.delete(id),hour*1000).unref()
    }
    setCookie(res,'__Host-admin',id,hour)
    return {ok:true}
  }finally{busy=false}
}
