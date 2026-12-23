import {bannerIntervals,defaults,fonts,layouts,blankSlide,validDesign} from './design.js'

export async function upload(file,api){
 if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>15000000)throw Error('Choisissez un fichier PNG, JPEG ou WebP de moins de 15 Mo.')
 const bitmap=await createImageBitmap(file)
 const ratio=Math.min(1,2000/bitmap.width,1400/bitmap.height)
 const canvas=document.createElement('canvas')
 canvas.width=Math.max(1,Math.round(bitmap.width*ratio))
 canvas.height=Math.max(1,Math.round(bitmap.height*ratio))
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
 bitmap.close()
 const data=canvas.toDataURL('image/webp',.88)
 if(!data.startsWith('data:image/webp;')||data.length>3900000)throw Error('Utilisez une image plus petite ou un lien HTTPS.')
 return (await api('upload',{data:data.split(',')[1]})).url
}

export function studio({root,theme,products,esc,api,toast,apply}){
 const key='velnori-draft'
 let draft=structuredClone(theme),index=0,panel='Bannières',mobile=false,dirty=false
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(saved&&validDesign(saved)){draft={bannerInterval:defaults.bannerInterval,...saved};dirty=true}
 }catch{}
 root.innerHTML=`<div class="tools"><div><strong>Design de la boutique</strong><span id="state" role="status"></span></div>
 <button data-do="discard">Annuler</button><button data-do="publish" class="primary">Publier</button></div>
 <div class="studioLayout"><section class="controls"><select aria-label="Modifier la section" id="section">${['Bannières','Identité et textes','Couleurs et style','Disposition','Catégories'].map(s=>'<option>'+s+'</option>').join('')}</select><div id="fields"></div></section>
 <section class="viewer"><div class="devices"><button data-do="desktop" class="active">Ordinateur</button><button data-do="mobile">Mobile</button></div>
 <div class="stage"><iframe title="Aperçu de la boutique" src="/?designer" tabindex="-1"></iframe></div>
 <button class="reset" data-do="reset">Restaurer le design original</button></section></div>`
 const $=s=>root.querySelector(s),frame=$('iframe'),fields=$('#fields'),state=$('#state')
 const preview=()=>frame.contentWindow?.renderDraft?.(structuredClone(draft),index)
 function resize(){
  const width=mobile?390:1320,scale=Math.min(1,$('.stage').clientWidth/width)
  frame.style.width=width+'px'
  frame.style.height=(mobile?844:1050)+'px'
  frame.style.transform='scale('+scale+')'
  $('.stage').style.height=Math.ceil(scale*(mobile?844:1050))+'px'
 }
 const observer=new ResizeObserver(resize)
 observer.observe($('.stage'))
 const ready=e=>{if(e.source===frame.contentWindow&&e.origin===location.origin&&e.data==='designer-ready')preview()}
 window.addEventListener('message',ready)
 const cleanup=new MutationObserver(()=>{
  if(!root.isConnected){observer.disconnect();cleanup.disconnect();window.removeEventListener('message',ready)}
 })
 cleanup.observe(document.querySelector('main'),{childList:true})
 function update(){
  dirty=true
  if(!validDesign(draft)){state.textContent='Vérifiez les liens et les champs obligatoires';return}
  try{localStorage.setItem(key,JSON.stringify(draft));state.textContent='Brouillon enregistré sur cet appareil'}catch{state.textContent='Non publié'}
  preview()
 }
 const input=(obj,k,label,type='text',max=100)=>`<label>${label}<input data-field="${k}" type="${type}" value="${esc(obj[k])}" maxlength="${max}"></label>`
 const toggle=(obj,k,label)=>`<label class="toggle"><input data-field="${k}" type="checkbox" ${obj[k]?'checked':''}>${label}</label>`
 const options=(obj,k,label,values)=>`<label>${label}<select data-field="${k}">${values.map(item=>{
 const [v,t]=Array.isArray(item)?item:[item,({Product:'Produit','Side photo':'Photo latérale','Full background':'Plein écran',Classic:'Classique',Modern:'Moderne',Rounded:'Arrondie',Mono:'Chasse fixe'})[item]||item]
 return `<option value="${esc(v)}" ${obj[k]==v?'selected':''}>${esc(t)}</option>`
 }).join('')}</select></label>`
 const image=(obj,k,label)=>`<div class="asset">${input(obj,k,label,'text',2048)}<div>${obj[k]?`<img alt="" src="${esc(obj[k])}">`:''}<label class="pick">Importer une image<input type="file" accept="image/png,image/jpeg,image/webp" data-upload="${k}"></label><button data-clear="${k}">Effacer</button></div></div>`
 function draw(){
 const s=draft.slides[index]
 if(panel==='Bannières'){
 fields.innerHTML=options(draft,'bannerInterval','Défilement automatique',bannerIntervals.map(n=>[n,n?'Toutes les '+n+' secondes':'Désactivé']))+
 `<div class="strip">${draft.slides.map((_,i)=>`<button data-index="${i}" class="${index===i?'chosen':''}">${i+1}</button>`).join('')}<button data-do="add" ${draft.slides.length>=12?'disabled':''}>+ Ajouter</button></div>`+
 (!s?'<p>Ajoutez une bannière pour commencer.</p>':
 `<div class="strip"><button data-do="prev" ${index?'':'disabled'}>← Avancer</button><button data-do="next" ${index<draft.slides.length-1?'':'disabled'}>Reculer →</button><button data-do="remove">Supprimer</button></div>`+
 image(s,'image','Image de bannière · lien HTTPS ou fichier')+
 options(s,'layout','Disposition de l’image',layouts)+
 '<label>Position de l’image<input data-field="focus" type="range" min="0" max="100" value="'+s.focus+'"></label>'+
 options(s,'product','Destination du bouton',[['','Tous les produits'],...products.map(p=>[p.id,p.name])])+
 input(s,'first','Titre', 'text',24)+input(s,'second','Deuxième ligne','text',24)+input(s,'subtitle','Sous-titre','text',60)+input(s,'badge','Étiquette','text',28)+input(s,'button','Texte du bouton','text',23)+
 '<div class="swatches">'+input(s,'start','Début du dégradé','color')+input(s,'end','Fin du dégradé','color')+input(s,'ink','Texte','color')+'</div>'+
 toggle(s,'price','Afficher le prix')+toggle(s,'rings','Afficher les cercles'))
 }else if(panel==='Identité et textes'){
 fields.innerHTML=input(draft,'name','Nom de la boutique','text',35)+image(draft,'logo','Logo de la boutique')+image(draft,'icon','Icône du navigateur')+input(draft,'title','Titre du navigateur')+input(draft,'announcement','Bandeau d’annonce')+input(draft,'heading','Titre du catalogue','text',42)+input(draft,'footer','Pied de page')
 }else if(panel==='Couleurs et style'){
 fields.innerHTML=options(draft,'font','Police',Object.keys(fonts))+'<div class="swatches">'+[['accent','Accent'],['background','Page'],['ink','Texte'],['surface','Cartes'],['button','Bouton'],['buttonText','Texte du bouton']].map(([k,t])=>input(draft,k,t,'color')).join('')+'</div><label>Coins arrondis<input data-field="radius" type="range" value="'+draft.radius+'" min="0" max="36"></label>'
 }else if(panel==='Disposition'){
 fields.innerHTML=options(draft,'columns','Produits par ligne sur ordinateur',[2,3,4,5])+toggle(draft,'showBanner','Afficher les bannières')+toggle(draft,'showCategories','Afficher les catégories')+toggle(draft,'showDiscounts','Afficher les réductions')+toggle(draft,'motion','Activer les effets de défilement')
 }else{
 fields.innerHTML=[...new Set(products.map(p=>p.category))].slice(0,100).map((name,i)=>`<section data-cat="${esc(name)}">${image(draft.categories.find(c=>c.name===name)||{image:''},'image',esc(name))}</section>`).join('')
 }
 fields.scrollTop=0
 }
 function target(el){
 if(el.dataset.field==='bannerInterval')return draft
 const section=el.closest('[data-cat]')
 if(!section)return panel==='Bannières'?draft.slides[index]:draft
 const name=section.dataset.cat
 let entry=draft.categories.find(c=>c.name===name)
 if(!entry){entry={name,image:''};draft.categories.push(entry)}
 return entry
 }
 $('#section').onchange=e=>{panel=e.target.value;draw()}
 fields.oninput=e=>{
 const el=e.target,k=el.dataset.field
 if(!k)return
 const obj=target(el)
 obj[k]=el.type==='checkbox'?el.checked:typeof obj[k]==='number'?Number(el.value):el.value
 if(k==='image'&&panel==='Bannières'&&obj.image&&obj.layout==='Product'){
 obj.layout='Side photo';$('[data-field=layout]').value=obj.layout
 }
 update()
 }
 fields.onchange=async e=>{
 const el=e.target,k=el.dataset.upload
 if(el.closest('.asset')&&el.dataset.field&&validDesign(draft)){
  const item=el.closest('.asset')
  item.querySelector('img')?.remove()
  if(el.value){const img=new Image();img.src=el.value;item.querySelector('div').prepend(img)}
 }
 if(!k||!el.files[0])return
 const obj=target(el)
 state.textContent='Importation…'
 root.inert=true
 try{
 obj[k]=await upload(el.files[0],api)
 if(panel==='Bannières'&&obj.layout==='Product')obj.layout='Side photo'
 draw();update()
 }catch(err){state.textContent=err.message}
 finally{root.inert=false}
 }
 root.onclick=async e=>{
 const el=e.target.closest('button')
 if(!el)return
 const action=el.dataset.do
 if(el.dataset.index!==undefined){index=Number(el.dataset.index);draw();preview();return}
 if(el.dataset.clear)target(el)[el.dataset.clear]=''
 else if(action==='mobile'||action==='desktop'){
 mobile=action==='mobile'
 $('.devices .active').classList.remove('active');el.classList.add('active');resize();return
 }else if(action==='publish'){
 if(!validDesign(draft)){state.textContent='Vérifiez le nom et les liens des images.';return}
 root.inert=true
 try{
 await api('design',draft)
 theme=structuredClone(draft);apply(theme)
 localStorage.removeItem(key);dirty=false;state.textContent='Publié';toast('Design de la boutique publié')
 }catch(err){state.textContent=err.message}
 finally{root.inert=false}
 return
 }else if(action==='discard'){
 if(dirty&&!confirm('Supprimer toutes les modifications non publiées ?'))return
 draft=structuredClone(theme);localStorage.removeItem(key);dirty=false;index=0;draw();preview();state.textContent='Design publié';return
 }else if(action==='reset'){
 if(!confirm('Remplacer le brouillon par le design initial de Velnori ?'))return
 draft=structuredClone(defaults);index=0
 }else if(action==='add'){draft.slides.push({...blankSlide});index=draft.slides.length-1}
 else if(action==='remove'){draft.slides.splice(index,1);index=Math.max(0,index-1)}
 else if(action==='prev'||action==='next'){
 const other=index+(action==='prev'?-1:1)
 ;[draft.slides[index],draft.slides[other]]=[draft.slides[other],draft.slides[index]]
 index=other
 }else return
 draw();update()
 }
 state.textContent=dirty?'Brouillon restauré':'Design publié'
 draw();resize();preview()
}
