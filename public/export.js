import {zipSync,strToU8} from './fflate.js'
import {day,costs,margin,statuses,number} from './commerce.js'
function download(data,name,type){
 const url=URL.createObjectURL(new Blob([data],{type}))
 const a=document.createElement('a')
 a.href=url;a.download='velnori-'+day()+'-'+name;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function xml(v){return String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
function workbook(rows){
 const ns='http://schemas.openxmlformats.org'
 const sheet=rows.map(row=>'<row>'+row.map(v=>typeof v==='number'?'<c><v>'+v+'</v></c>':'<c t="inlineStr"><is><t>'+xml(v)+'</t></is></c>').join('')+'</row>').join('')
 const rel=(target,type)=>strToU8(`<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/${type}" Target="${target}"/></Relationships>`)
 return zipSync({
 '[Content_Types].xml':strToU8(`<Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`),
 '_rels/.rels':rel('xl/workbook.xml','officeDocument'),
 'xl/workbook.xml':strToU8(`<workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${ns}/officeDocument/2006/relationships"><sheets><sheet name="Commandes" sheetId="1" r:id="rId1"/></sheets></workbook>`),
 'xl/_rels/workbook.xml.rels':rel('worksheets/sheet1.xml','worksheet'),
 'xl/worksheets/sheet1.xml':strToU8(`<worksheet xmlns="${ns}/spreadsheetml/2006/main"><sheetData>${sheet}</sheetData></worksheet>`)
 })
}
export function exportOrders(list,format){
 const rows=[['Commande','Date (Tunis)','Statut','Nom','Téléphone','Gouvernorat','Ville','Adresse','Articles','Devise','Total','Port facturé',...Object.values(costs),'Bénéfice','Transporteur','Suivi','Transmise à Ecomness'],...list.map(o=>[number(o),day(o.date),statuses[o.status],o.customer,o.phone,o.region,o.city,o.address,o.items.map(i=>i.q+' × '+i.name+' @ '+i.price).join(' | '),o.currency||'USD',o.total,o.fee||0,...Object.keys(costs).map(k=>o.costs?.[k]),margin(o),o.carrier,o.tracking,o.sent?'Oui':'Non'])]
 if(format==='xlsx')return download(workbook(rows),'commandes.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
 const quote=x=>'"'+String(x??'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"'
 download('\ufeff'+rows.map(row=>row.map(quote).join(';')).join('\r\n'),'commandes.csv','text/csv;charset=utf-8')
}
export async function backup(data,password){
 const json=JSON.stringify(data)
 const files={'boutique.json':strToU8(json)}
 for(const path of new Set(json.match(/\/api\/img-[a-f0-9-]{36}/g)||[])){
  const res=await fetch(path)
  if(!res.ok)throw Error('Une image est inaccessible. Sauvegarde interrompue.')
  files['media/'+path.slice(5)]=new Uint8Array(await res.arrayBuffer())
 }
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const base=await crypto.subtle.importKey('raw',strToU8(password),'PBKDF2',false,['deriveKey'])
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},base,{name:'AES-GCM',length:256},false,['encrypt'])
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,zipSync(files,{level:1}))
 download(new Blob([salt,iv,encrypted]),'boutique.zip.enc','application/octet-stream')
}
export function exportCatalog(list){
 const rows=[['Nom','Catégorie','SKU','Couleur','Taille','Stock','Prix TND','Coût TND','Fournisseur','Vérifié le','Archivé'],...list.flatMap(p=>
  (p.variants?.length?p.variants:[p]).map(v=>[p.name,p.category,v.sku,v.color,v.size,v.stock,p.price,p.cost,p.supplier,p.stockChecked,p.archived?'Oui':'Non']))]
 const quote=x=>'"'+String(x??'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"'
 download('\ufeff'+rows.map(row=>row.map(quote).join(';')).join('\r\n'),'catalogue.csv','text/csv;charset=utf-8')
}

// Decrypt locally. Only the validated store data goes to the authenticated API.
export async function readBackup(file,password){
 if(!file||file.size<45||file.size>64000000)throw Error('Fichier invalide ou supérieur à 64 Mo.')
 const bytes=new Uint8Array(await file.arrayBuffer())
 const base=await crypto.subtle.importKey('raw',strToU8(password),'PBKDF2',false,['deriveKey'])
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:bytes.slice(0,16)},base,{name:'AES-GCM',length:256},false,['decrypt'])
 const {unzipSync}=await import('./fflate.js')
 let size=0
 const decrypted=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(16,28)},key,bytes.slice(28))
 const files=unzipSync(new Uint8Array(decrypted),{filter(entry){
  size+=entry.originalSize
  if(size>96000000||entry.originalSize>3900000||!(/^(boutique\.json|media\/img-[a-f0-9-]{36})$/.test(entry.name)))throw Error('Archive incompatible.')
  return true
 }})
 const data=JSON.parse(new TextDecoder().decode(files['boutique.json']))
 delete files['boutique.json']
 return {data,files}
}
export async function restoreForm(form,api,done){
 const output=form.querySelector('[role=status]')
 const submit=form.querySelector('button')
 submit.disabled=true
 output.textContent='Validation…'
 try{
  const {data,files}=await readBackup(form.elements.archive.files[0],form.elements.password.value)
  const preview=await api('restore',{data})
  const message=[preview.products+' produits, '+preview.orders+' commandes dont '+preview.additions+' à récupérer.',
   'Fiches modifiées · '+(preview.changes.join(', ')||'aucune'),
   'Design · '+(preview.design?'remplacé':'identique')+' / Réglages · '+(preview.settings?'remplacés':'identiques'),
   Object.keys(files).length+' images vérifiées à la restauration. Les commandes existantes sont protégées.'].join('\n')
  output.textContent=message
  if(prompt(message+'\nTapez RESTAURER pour confirmer le remplacement.')!=='RESTAURER')return
  for(const [path,bytes] of Object.entries(files)){
   const key=path.slice(6)
   const existing=await fetch('/api/'+key)
   if(existing.ok)continue
   if(existing.status!==404)throw Error('Vérification des images impossible.')
   const blob=new Blob([bytes])
   const base64=await new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result.split(',')[1])
    reader.onerror=reject
    reader.readAsDataURL(blob)
   })
   await api('restore-image',{key,data:base64})
  }
  await api('restore',{data,token:preview.token,confirmation:'RESTAURER'})
  await done()
 }catch(error){output.textContent=error.name==='OperationError'?'Mot de passe incorrect ou archive altérée.':error.message}
 finally{submit.disabled=false;form.elements.password.value=''}
}
