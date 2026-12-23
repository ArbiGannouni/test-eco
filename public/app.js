import {translate} from './arabic.js'
const arabic=localStorage.getItem('velnori-language')==='ar'
if(arabic){
 const translations=new MutationObserver(records=>{
  for(const record of records)translate(record.target)
 })
 translations.observe(document.body,{childList:true,subtree:true})
}
import {localities} from './localities.js'
import {variantName,availableStock,estimate,sources,matchesProduct,availability,regions,pages,retail,statuses,costs,day,number,margin} from './commerce.js'
import {mountAlerts} from './alerts.js'
let settings={},adminData={},rawProducts=[]
const frenchTheme=t=>({bannerInterval:defaults.bannerInterval,...t,title:t.title==='Shop everyday essentials'?'Les essentiels du quotidien':t.title,heading:t.heading==='Trending now'?'Tendances du moment':t.heading})
import {defaults,fonts,validImage,socialLink} from './design.js'
let theme=defaults
const $=s=>document.querySelector(s), main=$('#main'),popup=$('#popup')
const icon=(n,size=21)=>`<svg width="${size}" height="${size}" aria-hidden="true"><use href="/icons.svg#${n}"/></svg>`
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
import {currency,money,validAmount,orderTotal} from './money.js'
const get=(k,d)=>JSON.parse(localStorage.getItem(k)??'null')??d
const set=(k,v)=>localStorage.setItem(k,JSON.stringify(v))
const uid=()=>crypto.randomUUID()
let products=[],orders=[],demo=true,admin=false,slide=0,category='',mode='Shop',query='',sort='',tab='Overview',timer
let cart=get('bag',{}),likes=get('likes',[])
const byId=id=>products.find(p=>p.id===id)
const origin='https://velnori.me'
function canonical(path='/'){
 $('link[rel=canonical]').href=origin+path
 $('meta[property="og:url"]').content=origin+path
}
let source='direct'
function measure(event){
 if(admin||demo||window!==parent||location.hash==='#dashboard'||location.hash.startsWith('#suivi'))return
 try{
  const incoming=new URLSearchParams(location.search).get('utm_source')?.toLowerCase()
  source=sessionStorage.getItem('source')||(sources.includes(incoming)?incoming:'direct')
  sessionStorage.setItem('source',source)
  const key='measured-'+day()+'-'+event
  if(sessionStorage.getItem(key))return
  sessionStorage.setItem(key,'1')
  api('visit',{event,source}).catch(()=>sessionStorage.removeItem(key))
 }catch{}
}
function selection(key){
 const [id,sku]=key.split('~'),p=byId(id)
 if(!p)return
 if(!p.variants?.length)return sku?undefined:p
 const v=p.variants.find(v=>v.sku===sku)
 return v&&{...p,id:key,stock:v.stock,name:p.name+' · '+variantName(v),sku:v.sku}
}
const items=(basket=cart)=>Object.entries(basket).flatMap(([id,q])=>{
 const p=selection(id)
 return p&&Number.isInteger(q)&&q>0&&q<=99?[{...p,q}]:[]
})
const total=basket=>orderTotal(items(basket))
const price=p=>`<b>${money(p.price)}</b> ${p.onSale&&p.old>p.price?`<s>${money(p.old)}</s>`:''}`
const photo=(p,full=false)=>{
 const image=p.image&&validImage(p.image)?p.image:'/placeholder.svg'
 const src=full?image:image.replace(/^\/images\/(?=\d+\.webp$)/,'/thumbs/')
 return `<img decoding="async" ${full?'fetchpriority="high"':'loading="lazy"'} src="${esc(src)}" alt="${esc(p.name)}">`
}
function toast(msg){clearTimeout(timer);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',3000)}
function modal(title,body){
 popup.innerHTML=`<div class="row"><h2>${esc(title)}</h2><button aria-label="Fermer" data-action="close">${icon('x')}</button></div>${body}`
 popup.showModal();popup.scrollTop=0
}
popup.onclick=e=>{if(e.target===popup&& !popup.matches(':hover'))popup.close()}
async function api(route,data){
 const r=await fetch('/api/'+route,data?{keepalive:route==='push-test',method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{signal:AbortSignal.timeout(15000)})
 const out=await r.json().catch(()=>({error:'Réponse indisponible. Réessayez.'}))
 if(r.status===401){admin=false;orders=[];rawProducts=[];adminData={};if(mode==='Dashboard')signIn();throw Error('Veuillez vous reconnecter.')}
 if(!r.ok)throw Error(out.error||'Enregistrement impossible.')
 return out
}
window.onunhandledrejection=e=>toast(e.reason.message)
const labels={Shop:'Boutique',Categories:'Catégories',Deals:'Promotions',Wishlist:'Favoris'}
const defaultLogo='<img class="mark" src="/velnori-mark.svg" alt=""><img class="wordmark" src="/velnori-wordmark.svg" alt="Velnori">'
function logo(){
 if(theme.logo)return `<img class="customLogo" src="${esc(theme.logo)}" alt="${esc(theme.name)}">`
 return theme.name==='Velnori'?defaultLogo:`<strong>${esc(theme.name)}</strong>`
}
function header(){
 footer()
 canonical()
 const storefront=mode!=='Dashboard'
 document.documentElement.lang=arabic&&storefront?'ar':'fr'
 document.documentElement.dir=arabic&&storefront?'rtl':'ltr'
 document.body.classList.toggle('store',storefront)
 document.body.classList.toggle('still',storefront&&!theme.motion)
 document.title=theme.name+' — '+(storefront?theme.title:'Administration')
 $('#copyright').textContent=theme.footer
 $('link[rel=icon]').href=theme.icon&&validImage(theme.icon)?theme.icon:'/velnori-mark.svg'
 for(const [key,value] of Object.entries({accent:theme.accent,ink:theme.ink,paper:theme.background,surface:theme.surface,cta:theme.button,ctaText:theme.buttonText,round:theme.radius+'px',columns:theme.columns,type:fonts[theme.font]}))document.body.style.setProperty('--'+key,value)
 $('#announcement')?.remove()
 if(storefront){
 const bar=document.createElement('div');bar.id='announcement';bar.textContent=[theme.announcement,!fee()?'Livraison incluse':'','Paiement à la livraison'].filter(Boolean).join(' · ')
 const language=document.createElement('button')
 language.id='language'
 language.textContent=arabic?'FR':'العربية'
 language.onclick=()=>{localStorage.setItem('velnori-language',arabic?'fr':'ar');location.reload()}
 bar.append(language)
 $('header').before(bar)
 }
 $('#bar').innerHTML=`<button class="brand" data-action="home">${logo()}</button>
 <nav>${['Shop','Categories','Deals'].filter(n=>n!=='Deals'||products.some(p=>p.onSale)).map(n=>`<button class="${mode===n?'active':''}" data-action="${n}">${labels[n]} ${n==='Categories'?icon('chevron-down',15):''}</button>`).join('')}
 ${admin?` <button data-action="admin" class="${mode==='Dashboard'?'active':''}">${icon('layout-dashboard',17)} Administration</button>`:''}</nav>
 <label class="search">${icon('search',19)}<input type="search" value="${esc(query)}" placeholder="Rechercher un produit…" data-search></label>
 <button class="fav" aria-label="Favoris" data-action="browse:Wishlist">${icon('heart',24)}<i id="liked"></i></button>
 <button class="bag" aria-label="Panier" data-action="bag">${icon('shopping-bag',23)}<i id="count"></i></button>
 <button class="mobile" aria-label="Menu" data-action="menu">${icon('menu')}</button>`
 counts()
}
function counts(){$('#count').textContent=items().reduce((n,i)=>n+i.q,0);$('#liked').hidden=!products.some(p=>likes.includes(p.id))}
function menu(){modal('Menu',`<div class="stack"><button data-action="home">Boutique</button><button data-action="chooseCategory">Catégories</button>${products.some(p=>p.onSale)?'<button data-action="browse:Deals">Promotions</button>':''}${admin?`<button data-action="admin">Administration</button>`:''}</div>`)}
function home(){$('meta[name=robots]')?.remove();popup.close();history.replaceState(null,'','/');mode='Shop';category=query=sort='';shop();scrollTo(0,0)}
function browse(m,c=''){popup.close();history.replaceState(null,'','/');mode=m;category=c;query=sort='';shop();$('#catalog').scrollIntoView()}
const categories=()=>[...new Set(products.map(p=>p.category))]
function cats(){
 return categories().map((c,i)=>{
 let p=byId(({Electronics:'103',Fashion:'90',Beauty:'10',Home:'47',Sports:'140',Accessories:'175'})[c])
 const custom=theme.categories.find(item=>item.name===c)?.image
 return `<button class="${category===c?'selected':''}" data-action="category:${i}">${photo(custom?{image:custom,name:c}:p?.category===c?p:products.find(x=>x.category===c))}${esc(c)}</button>`
 }).join('')
}
function chooseCategory(){modal('Parcourir les catégories',`<div class="cats">${cats()}</div><button class="primary" data-action="home">Tous les produits</button>`)}
let shopFilter={}
function shop(){
 header()
 main.innerHTML=`<section id="hero"></section>${theme.showCategories?'<div class="cats">'+cats()+'</div>':''}<details class="refine"><summary>Filtrer les produits</summary>
 <div class="filterBar"><label>Catégorie<select id="categoryFilter"><option value="">Toutes</option>${categories().map(c=>`<option>${esc(c)}</option>`).join('')}</select></label>
 <label>Prix minimum<input id="minimum" type="number" min="0" step="0.001" inputmode="decimal"></label>
 <label>Prix maximum<input id="maximum" type="number" min="0" step="0.001" inputmode="decimal"></label>
 <label>Disponibilité<select id="available"><option value="">Toutes</option><option value="yes">En stock</option><option value="no">Épuisé</option><option value="unknown">À confirmer</option></select></label>
 <button class="outline" id="clearFilters">Réinitialiser</button></div></details>
 <section id="catalog"></section>
 <section class="faq"><h2>Questions fréquentes</h2>
 <details><summary>Quand vais-je recevoir ma commande ?</summary><p>${delivery()}</p></details>
 <details><summary>Comment payer ?</summary><p>Payez à la livraison. Le prix affiché inclut la livraison en Tunisie.</p></details>
 <details><summary>Comment suivre ou retourner ma commande ?</summary><p>Utilisez votre <a href="/#suivi">lien de suivi privé</a> ou consultez les <a href="/#retours">conditions de retour</a>.</p></details></section>`
 shopFilter={}
 $('#categoryFilter').value=category
 $('.refine').oninput=()=>{
  category=$('#categoryFilter').value
  shopFilter={min:$('#minimum').value,max:$('#maximum').value,available:$('#available').value}
  grid()
 }
 $('#clearFilters').onclick=()=>{category='';shop();$('.refine').open=true}
 hero();grid()
}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let rotationTimer,rotationPaused=reducedMotion.matches
function scheduleRotation(){
 clearTimeout(rotationTimer)
 const box=$('#hero')
 if(!box||box.hidden||rotationPaused||document.hidden||!theme.bannerInterval||theme.slides.length<2)return
 rotationTimer=setTimeout(()=>{
  if(!box.isConnected)return
  const bounds=box.getBoundingClientRect()
  if(popup.open||bounds.bottom<=0||bounds.top>=innerHeight||box.querySelector(':focus-visible:not([data-rotation])')){
   scheduleRotation()
   return
  }
  hero(1)
 },theme.bannerInterval*1000)
}
function rotationControl(){
 const button=$('#hero [data-rotation]')
 if(!button)return
 button.setAttribute('aria-label',rotationPaused?'Reprendre le défilement':'Suspendre le défilement')
 button.innerHTML=rotationPaused?'<span aria-hidden="true">▶</span>':'<span aria-hidden="true">❚❚</span>'
}
document.addEventListener('visibilitychange',scheduleRotation)
reducedMotion.addEventListener('change',()=>{
 rotationPaused=reducedMotion.matches
 rotationControl()
 scheduleRotation()
})
function hero(change=0){
 clearTimeout(rotationTimer)
 const box=$('#hero'),list=theme.slides
 box.hidden=!theme.showBanner||!list.length
 if(box.hidden)return
 slide=(slide+change+list.length)%list.length
 const focused=box.querySelector(':focus-visible')
 const focusIndex=focused?[...box.querySelectorAll('button')].indexOf(focused):-1
 const s=list[slide],p=byId(s.product)||(!s.product&&products.find(item=>item.name===s.subtitle)),src=s.image||p?.image
 const action=p?'detail:'+p.id:'catalog'
 box.dataset.first=String(slide===0)
 box.className='slide'+s.product+(s.layout==='Full background'?' cover':s.layout==='Side photo'?' side':'')
 box.style.background='linear-gradient(115deg,'+s.start+','+s.end+')'
 box.style.color=s.ink
 box.style.setProperty('--focus',s.focus+'%')
 box.style.setProperty('--scale',Math.min(1,12/Math.max(s.first.length,s.second.length,1)))
 box.innerHTML=`${s.rings?'<div class="rings"></div>':''}<div class="copy">
 ${s.badge?`<small>${icon('zap',15)} ${esc(s.badge)}</small>`:''}
 <h1>${esc(s.first)}${s.second?'<br><em>'+esc(s.second)+'</em>':''}</h1><p>${esc(s.subtitle||p?.name)}</p>
 ${s.button?`<button class="primary" data-action="${esc(action)}">${esc(s.button)} ${icon('arrow-right',19)}</button>`:''}</div>
 ${src?`<button class="visual" aria-label="Découvrir la sélection" data-action="${esc(action)}">${photo({image:src,name:s.first},true)}</button>`:''}
 ${s.price&&p?`<button class="tag" data-action="${esc(action)}">${price(p)}</button>`:''}
 ${list.length>1?`<div class="dots">${list.map((_,i)=>`<button aria-label="Bannière ${i+1}" class="${slide===i?'on':''}" data-action="hero:${i-slide}"></button>`).join('')}</div>
 <div class="arrows">${theme.bannerInterval?'<button data-rotation data-action="rotation"></button>':''}<button aria-label="Bannière précédente"  data-action="hero:-1">${icon('arrow-left',19)}</button><button aria-label="Bannière suivante" data-action="hero:1">${icon('arrow-right',19)}</button></div>`:''}`
 rotationControl()
 if(focusIndex>=0)box.querySelectorAll('button')[focusIndex]?.focus({preventScroll:true})
 if(change&&theme.motion&&!reducedMotion.matches){
  for(const el of box.querySelectorAll('.copy,.visual img')){
   el.animate([{opacity:0,translate:(change>0?'24px':'-24px')+' 0'},{opacity:1,translate:'0 0'}],{duration:360,easing:'ease-out'})
  }
 }
 scheduleRotation()
}
function searchFor(v){
 if(mode==='Dashboard'||mode==='Info'){history.replaceState(null,'','/');mode='Shop';shop();$('.search input').value=v;$('.search input').focus()}
 query=v;grid();$('#catalog').scrollIntoView({behavior:'instant'})
}
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('seen');observer.unobserve(e.target)}}))
function grid(){
 observer.disconnect()
 let list=products.filter(p=>(!category||category===p.category)&&(mode!=='Deals'||p.onSale)&&(mode!=='Wishlist'||likes.includes(p.id))&&matchesProduct(p,query))
 const {min,max,available}=shopFilter
 list=list.filter(p=>(!min||p.price>=Number(min))&&(!max||p.price<=Number(max))&&(!available||(p.stock==null?'unknown':p.stock?'yes':'no')===available))
 if(sort)list.sort((a,b)=>sort==='low'?a.price-b.price:b.price-a.price)
 $('#catalog').innerHTML=`<div class="row"><h2>${query?'Résultats de recherche':esc(category)|| (mode==='Shop'?esc(theme.heading):labels[mode])}</h2>
 ${mode!=='Shop'||query?'<button class="link" data-action="home">Tout afficher</button>':''}
 <label class="sort">${icon('sliders-horizontal',16)}<select aria-label="Trier les produits" data-sort><option value="">Sélection</option><option value="low">Prix croissant</option><option value="high">Prix décroissant</option></select>${icon('chevron-down',15)}</label></div>
 <div class="grid">${list.map(p=>`<article><button class="picture" data-action="detail:${esc(p.id)}">${photo(p)}${theme.showDiscounts&&p.onSale&&p.old>p.price?`<span class="badge">-${Math.round((1-p.price/p.old)*100)}%</span>`:''}</button>
 <button aria-pressed="${likes.includes(p.id)}" aria-label="${likes.includes(p.id)?'Retirer des':'Ajouter aux'} favoris · ${esc(p.name)}"  class="save ${likes.includes(p.id)?'loved':''}" data-action="like:${esc(p.id)}">${icon('heart',18)}</button>
 <button class="add" ${p.stock===0?'disabled':''} aria-label="Ajouter au panier" data-action="add:${esc(p.id)}">${icon('plus',19)}</button>
 <button class="name" data-action="detail:${esc(p.id)}">${esc(p.name)}</button><span class="stock">${availability(p)}</span><div class="cardPrice">${price(p)}</div></article>`).join('')}</div>
 ${list.length?'':`<p>${mode==='Deals'?'Aucune promotion en cours. Retrouvez tous nos produits dans la boutique.':'Aucun produit à afficher.'}</p><button class="primary" data-action="home">Tous les produits</button>`}`
 $('.sort select').value=sort
 document.querySelectorAll('article').forEach(a=>observer.observe(a))
}
function like(id,btn){likes=likes.includes(id)?likes.filter(i=>i!==id):[...likes,id];set('likes',likes);counts();const saved=btn.classList.toggle('loved');btn.setAttribute('aria-pressed',String(saved));btn.setAttribute('aria-label',(saved?'Retirer des':'Ajouter aux')+' favoris · '+byId(id).name);if(mode==='Wishlist')grid()}
const description=p=>fee()?(p.description||'').replace(/Prix de lancement, livraison comprise\./gi,'Prix de lancement.').replace(/Prix livraison comprise\.\s*/gi,''):p.description
function delivery(){
 return esc((settings.deliveryTimeConfirmed!==false&&settings.deliveryTime)?'Délai estimé · '+settings.deliveryTime:'Délai à confirmer selon votre ville.')+
 ((!settings.deliveryTime||settings.deliveryTimeConfirmed===false)&&settings.whatsapp?' <a href="https://wa.me/'+esc(settings.whatsapp)+'?text=Bonjour%2C%20quel%20est%20le%20d%C3%A9lai%20de%20livraison%20pour%20ma%20ville%20%3F" target="_blank" rel="noopener noreferrer">Demander le délai avant de commander</a>':'')
}
function detail(id){
 const p=byId(id)
 if(!p)return toast('Produit indisponible')
 measure('product')
 const path='/produit/'+id
 if(location.pathname!==path)history.pushState({product:id},'',path)
 canonical(path)
 document.title=p.name+' · '+theme.name
 const photos=[...new Set([p.image,...(p.gallery||[])])]
 const related=products.filter(x=>x.id!==id&&x.stock!==0).sort((a,b)=>Number(b.category===p.category)-Number(a.category===p.category)||Math.abs(a.price-p.price)-Math.abs(b.price-p.price)).slice(0,3)
 const gallery=`<div class="gallery">${photos.map((src,i)=>`<button aria-label="Photo ${i+1}" data-photo="${i}" aria-pressed="${i===0}"><img loading="lazy" decoding="async" src="${esc(src)}" alt=""></button>`).join('')}<button data-photo="zoom" aria-pressed="false">Zoom +</button>${p.video?'<button data-photo="video" aria-pressed="false">▶ Vidéo</button>':''}</div>`
 modal(p.name,`<div class="preview">${photo(p,true)}</div>${gallery}
 <div class="row"><h3>${price(p)}</h3><button class="outline" id="share">Partager</button></div>
 ${p.sku?`<small>Réf. SKU · ${esc(p.sku)}</small>`:''}
 <p>${esc(p.sku?(description(p)||'').replace(/\s*Réf\.\s*ENP-[A-Z0-9]+$/i,''):description(p))}</p>
 ${p.specs?`<details open><summary>Caractéristiques</summary><ul>${p.specs.split('\n').filter(Boolean).map(s=>'<li>'+esc(s)+'</li>').join('')}</ul></details>`:''}
 <p>${availability(p)} · ${fee()?'Livraison par commande '+money(fee()):'Livraison incluse'} · Paiement à la livraison</p><p>${delivery()}</p>
 <div class="purchase">
 ${p.variants?.length?`<label>Couleur / taille<select id="option">${p.variants.map(v=>`<option value="${esc(v.sku)}" ${!v.stock?'disabled':''}>${esc(variantName(v))} · ${esc(v.sku)}${!v.stock?' · Épuisé':''}</option>`).join('')}</select></label>`:''}
 <label>Quantité<input id="units" type="number" min="1" step="1" required value="1"></label>
 <button id="buyNow" class="primary">Commander maintenant</button>
 <button class="outline" id="toCart">${icon('shopping-bag',19)} Ajouter au panier</button></div>
 ${related.length?'<h3>Produits similaires</h3><div class="similar">'+related.map(x=>`<button data-action="detail:${esc(x.id)}">${photo(x)}${esc(x.name)}<b>${money(x.price)}</b></button>`).join('')+'</div>':''}`)
 const option=$('#option'),units=$('#units')
 const chosen=()=>option?selection(id+'~'+option.value):p
 function refreshUnits(){
  const row=chosen()
  units.max=Math.min(99,row?.stock??99)
  units.value='1'
  units.disabled=$('#buyNow').disabled=$('#toCart').disabled=!row||row.stock===0
 }
 if(option)option.onchange=refreshUnits
 refreshUnits()
 $('#buyNow').onclick=()=>{
  if(!units.reportValidity())return
  measure('cart')
  checkout({[chosen().id]:Number(units.value)})
 }
 $('#toCart').onclick=()=>{
  if(!units.reportValidity())return
  if(add(chosen().id,Number(units.value)))bag()
 }
 let selected=0
 const galleryBox=$('.gallery')
 if(galleryBox)galleryBox.onclick=e=>{
  const btn=e.target.closest('[data-photo]')
  if(!btn)return
  for(const child of galleryBox.children)child.setAttribute('aria-pressed',String(child===btn))
  const index=btn.dataset.photo
  if(index!=='zoom')selected=index==='video'?photos.length:Number(index)
  if(index==='zoom'&&selected>=photos.length)selected=0
  const zoom=index==='zoom'&&!$('.preview').classList.contains('zoomed')
  $('.preview').classList.toggle('zoomed',zoom)
  galleryBox.querySelector('[data-photo=zoom]').textContent=zoom?'Zoom −':'Zoom +'
  if(index==='zoom'&&!zoom)return galleryBox.querySelector('[data-photo="'+selected+'"]').click()

  $('.preview').innerHTML=index==='video'?`<video controls playsinline preload="metadata" src="${esc(p.video)}"></video>`:photo({...p,image:photos[selected]},true)
 }
 const preview=$('.preview')
 let start
 preview.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null}
 preview.ontouchend=e=>{
  if(!start||preview.classList.contains('zoomed')||e.target.tagName==='VIDEO')return
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
  if(Math.abs(dx)<40||Math.abs(dx)<=Math.abs(dy))return
  const media=[...galleryBox.querySelectorAll('button:not([data-photo=zoom])')]
  media[(selected+(dx<0?1:-1)+media.length)%media.length]?.click()
 }
 $('#share').onclick=async()=>{
  const url=origin+path
  try{if(navigator.share)return await navigator.share({title:p.name,url})}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(url);$('#share').textContent='Lien copié'}catch{prompt('Copier ce lien',url)}
 }
}
popup.addEventListener('close',()=>{
 if(popup.open)return
 popup.querySelector('video')?.pause()
 if(location.pathname.startsWith('/produit/')&&!location.hash){
  history.replaceState(null,'','/')
  canonical()
  document.title=theme.name+' — '+theme.title
 }
})
function add(id,n=1){
 if(byId(id)?.variants?.length){detail(id);return}
 if(n>0&&(cart[id]||0)+n>Math.min(99,selection(id)?.stock??99)){toast('Quantité indisponible');return}
 if(n>0)measure('cart')
 cart[id]=Math.min(99,(cart[id]||0)+n);if(!cart[id])delete cart[id];set('bag',cart);counts();if(!popup.open)toast('Ajouté au panier');return true}
function bag(){
 const validKeys=new Set(items().map(item=>item.id))
 const missing=Object.keys(cart).filter(key=>!validKeys.has(key))
 if(missing.length){
  for(const key of missing)delete cart[key]
  set('bag',cart);counts()
  toast('Un article indisponible a été retiré du panier.')
 }
 modal('Panier',items().length?`${items().map(p=>`<div class="line">${photo(p)}<div>${esc(p.name)}<br><b>${money(p.price)}</b><br>${availability(p)}</div><div class="qty"><button aria-label="Retirer" data-action="decrease:${esc(p.id)}">${icon(p.q===1?'trash-2':'minus',15)}</button>${p.q}<button aria-label="Ajouter" ${p.q>=(p.stock??99)?'disabled':''} data-action="increase:${esc(p.id)}">${icon('plus',15)}</button></div></div>`).join('')}
 ${summary()}${items().some(p=>p.stock!=null&&p.q>p.stock)?'<p role="alert">Réduisez la quantité ou retirez le produit indisponible.</p>':''}<button class="primary" ${demo||items().some(p=>p.stock!=null&&p.q>p.stock)?'disabled':''} data-action="checkout">${demo?'Commandes indisponibles':'Commander'} ${icon('arrow-right',18)}</button>`:'<p>Votre panier est vide.</p><button class="primary" data-action="home">Continuer mes achats</button>')
}
const field=(label,key,value='',type='text',required=true)=>`<label>${label}<input name="${key}" type="${type}" value="${esc(value)}" ${required?'required':''} ${type==='number'?'step=".001" min="0.001"':''}></label>`
const fee=()=>settings.fee||0
const due=basket=>Math.round((total(basket)+fee())*1000)/1000
function summary(basket=cart){
 return `<div class="receipt"><span>Articles</span><b>${money(total(basket))}</b><span>Livraison</span><b>${fee()?money(fee()):'Incluse'}</b><strong>Total à payer</strong><strong>${money(due(basket))}</strong></div>`
}
function checkout(basket=cart){
 if(!items(basket).length||demo)return toast('Les commandes sont momentanément indisponibles.')
 const regionsList=regions.map(r=>`<option>${r}</option>`).join('')
 modal('Votre commande',`<form id="checkout">
 <div>${items(basket).map(p=>`<div class="line">${photo(p)}<div>${esc(p.name)}<br><b>${money(p.price)}</b></div><label>Quantité<input aria-label="Quantité de ${esc(p.name)}" type="number" data-quantity="${esc(p.id)}" required min="1" max="${Math.min(99,p.stock??99)}" value="${p.q}"></label></div>`).join('')}</div>
 <div id="summary">${summary(basket)}</div>
 <strong>Paiement à la livraison</strong><div>${delivery()}</div>
 <label>Nom et prénom<input autocomplete="name" name="customer" maxlength="120" required></label>
 <label>Téléphone<input type="tel" autocomplete="tel" name="phone" placeholder="+216 XX XXX XXX" maxlength="30" required></label>
 <label>Gouvernorat<select required name="region" autocomplete="address-level1"><option value="">Choisir un gouvernorat</option>${regionsList}</select></label>
 <label>Ville<select name="city" autocomplete="address-level2" required><option value="">Choisir le gouvernorat d’abord</option></select></label>
 <label>Adresse complète<input name="address" autocomplete="street-address" maxlength="450" required></label>
 <div>En validant, vous acceptez les <a href="/#cgv" target="_blank" rel="noopener">conditions de vente</a>. <a href="/#retours" target="_blank" rel="noopener">Retours</a> · <a href="/#confidentialite" target="_blank" rel="noopener">Confidentialité</a></div>
 <span role="alert"></span><button class="primary">Confirmer la commande</button></form>`)
 const checkoutForm=$('#checkout')
 checkoutForm.basket=basket
 checkoutForm.elements.region.onchange=()=>{
  const cities=localities[checkoutForm.elements.region.value]||[]
  checkoutForm.elements.city.innerHTML='<option value="">Choisir une ville</option>'+cities.map(city=>'<option>'+esc(city)+'</option>').join('')
 }
 $('#checkout').oninput=e=>{
  const input=e.target
  if(input.dataset.quantity&&input.validity.valid){
   basket[input.dataset.quantity]=Number(input.value)
   if(basket===cart){set('bag',cart);counts()};$('#summary').innerHTML=summary(basket)
  }
 }
}
async function place(e){
 e.preventDefault()
 const form=e.target,button=form.querySelector('button')
 if(button.disabled||demo)return
 const basket=form.basket
 const data={...Object.fromEntries(new FormData(form)),cart:basket,source,currency,fee:fee(),total:due(basket)}
 const fingerprint=JSON.stringify([basket,data.total])
 // Keep personal details out of persistent storage while separating different checkouts.
 button.disabled=true
 try{
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)))
  const identity=Array.from(new Uint8Array(digest)).join('-')
  const pending=get('pendingOrder',{})
  const requestId=pending.identity===identity?pending.requestId:uid()
  set('pendingOrder',{requestId,identity})
  const result=await api('order',{...data,requestId})
  localStorage.removeItem('pendingOrder')
  const lines=items(basket).map(p=>`<p>${p.q} × ${esc(p.name)} · ${money(p.q*p.price)}</p>`).join('')
  const view=summary(basket)
  if(basket===cart){cart={};set('bag',cart);counts()}
  set('lastOrder',result.id)
  modal('Commande reçue',`<h3>${esc(result.number)}</h3><p>Nous vous contacterons pour confirmer la livraison.</p>${lines}${view}<a class="primary" href="/#suivi/${result.id}">Suivre ma commande</a><p>Conservez le lien de suivi. Il est privé.</p>`)
  api('store').then(data=>{products=data.products;settings=data.settings;if($('#catalog'))grid()})
 }catch(err){
  form.querySelector('[role=alert]').textContent=err.message
  try{
   const fresh=await api('store')
   products=fresh.products;settings=fresh.settings
   if($('#catalog'))grid()
   if(fingerprint!==JSON.stringify([basket,due(basket)])||items(basket).some(p=>p.stock!=null&&p.stock<p.q)||items(basket).length!==Object.keys(basket).length){
    if(basket===cart)bag();else detail(Object.keys(basket)[0].split('~')[0])
    popup.querySelector('.row').insertAdjacentHTML('afterend','<p role="alert">Le prix ou la disponibilité a changé. Vérifiez le panier.</p>')
   }
  }catch{}
 }
 finally{button.disabled=false}
}
function whatsapp(){
 return settings.whatsapp?`<a class="support" href="https://wa.me/${esc(settings.whatsapp)}?text=Bonjour%20Velnori" target="_blank" rel="noopener noreferrer">WhatsApp</a>`:''
}
function footer(){
 $('#links').innerHTML=`<a href="#suivi">Suivi de commande</a>${Object.entries(pages).map(([id,title])=>`<a href="#${id}">${title}</a>`).join('')}${['Facebook','Instagram','TikTok'].map(label=>{const url=socialLink(label.toLowerCase(),settings[label.toLowerCase()]);return url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`:''}).join('')}${whatsapp()}`
}
function info(key,id){
 popup.close();mode='Info';query='';header();scrollTo(0,0)
 const title=pages[key]||'Suivi de commande'
 document.title=title+' · '+theme.name
 const texts={
 livraison:`Livraison en Tunisie. ${fee()?'Frais par commande : '+money(fee())+'.':'Les frais de livraison sont inclus dans les prix affichés.'} Vous payez à la réception. Nous confirmons la disponibilité, l’adresse et le délai par téléphone avant l’expédition. Consultez votre lien de suivi pour connaître le dernier statut communiqué par la boutique.`,
 retours:'Pour demander un retour, écrivez-nous sur WhatsApp ou contactez-nous par téléphone en indiquant votre numéro de commande. Dites-nous si vous souhaitez vous rétracter ou si le produit présente un problème. Conservez une preuve de votre demande et de votre envoi. Contactez-nous pour connaître l’adresse de retour et le mode de remboursement.',
 confidentialite:'Nous utilisons vos nom, téléphone, adresse et articles commandés pour confirmer, livrer et suivre votre commande et traiter les retours. Les données nécessaires à la livraison peuvent être communiquées au fournisseur et au transporteur. La boutique est hébergée par Vercel et utilise Neon pour les commandes. Le panier, les favoris et le dernier lien de suivi sont conservés dans votre navigateur. Nous comptons les visites, les consultations de produits et les intentions d’achat par session, sans identifiant personnel dans ces compteurs. Nous conservons aussi la source de campagne avec la commande (TikTok, Facebook, Instagram ou trafic direct et autres). La ville et le pays estimés par Vercel sont comptés par jour sans conserver votre adresse IP dans ces statistiques. La protection contre les abus utilise temporairement une empreinte de connexion. WhatsApp est un service externe accessible à votre initiative. Contactez-nous pour demander l’accès, la correction ou la suppression de vos données, sous réserve des obligations légales de conservation.',
 cgv:'Les prix sont en dinars tunisiens. Le récapitulatif indique les quantités, les frais éventuels et le total avant validation. Le paiement se fait à la livraison. La commande est soumise à confirmation de disponibilité et de livraison par téléphone. Pour demander une modification ou une annulation, contactez-nous rapidement avec la référence. Les conditions de retour et les garanties prévues par la loi restent applicables.'
 }
 main.innerHTML=`<section class="info"><button data-action="home">← Boutique</button><h1>${title}</h1><div id="pageText"></div><p>${esc([settings.seller||theme.name,settings.sellerAddress].filter(Boolean).join(' · '))}${settings.whatsapp?` · <a href="tel:+${esc(settings.whatsapp)}">+${esc(settings.whatsapp)}</a>`:''}</p>${whatsapp()}</section>`
 const box=$('#pageText')
 if(key!=='suivi'){
  box.innerHTML=`<p>${esc(texts[key])}</p><p>${esc(settings[key])}</p>${key==='livraison'?`<p>${delivery()}</p>`:''}`
  if(key==='retours')box.insertAdjacentHTML('beforeend',`
   <h2>Changement d’avis</h2>
   <p>Sauf exception légale, vous disposez de 10 jours ouvrables à compter de la réception pour nous notifier votre rétractation. Les frais de renvoi sont à votre charge. Le montant payé est remboursé dans les 10 jours ouvrables suivant le retour du produit.</p>
   <h2>Produit non conforme ou livré en retard</h2>
   <p>Si le produit ne correspond pas à la commande ou si le délai de livraison convenu n’a pas été respecté, vous pouvez le restituer en l’état dans les 10 jours ouvrables suivant la livraison. Le prix payé et les frais associés sont remboursés dans les 10 jours ouvrables suivant la restitution.</p>
   <h2>Exceptions</h2>
   <p>La rétractation peut être exclue notamment pour des produits personnalisés, non réexpédiables ou périssables. Vos droits en cas de défaut apparent ou caché restent applicables.</p>
   <a href="https://www.justice.gov.tn/fileadmin/medias/Textes_et_documents/References_juridiques/L_2000-83_fr.pdf" target="_blank" rel="noopener">Loi tunisienne n° 2000-83, articles 30 à 32</a>`)
  return
 }
 const last=get('lastOrder','')
 if(!id){
  box.innerHTML=`<p>Ouvrez le lien privé fourni lors de votre commande ou collez-le ici.</p><form><label>Lien de suivi<input required name="link"></label><button class="primary">Consulter</button></form>${last?`<p><a href="/#suivi/${esc(last)}">Dernière commande sur cet appareil</a></p>`:''}`
  box.querySelector('form').onsubmit=e=>{e.preventDefault();location.hash='suivi/'+encodeURIComponent(e.target.elements.link.value.trim().split('/').pop())}
  return
 }
 box.textContent='Recherche de votre commande…'
 api('track',{id}).then(o=>{
 box.innerHTML=`<h3>${esc(o.number)} · ${statuses[o.status]}</h3>${o.history.map(h=>`<p>${new Date(h.date).toLocaleString('fr-FR',{timeZone:'Africa/Tunis'})} — ${statuses[h.status]}</p>`).join('')}<p>${esc(o.carrier)} ${esc(o.tracking)}</p><button class="outline" id="copyLink">Copier le lien privé</button>`
 $('#copyLink')?.addEventListener('click',async()=>{await navigator.clipboard.writeText(origin+'/'+location.hash);toast('Lien copié')})
 }).catch(()=>{box.textContent='Commande introuvable. Vérifiez le lien ou contactez le service client.'})
}
const tabs={Overview:'Vue d’ensemble',Orders:'Commandes',Products:'Produits',Categories:'Catégories',Design:'Design',Settings:'Réglages'}
let filters={kind:'real',search:'',status:'',from:'',to:'',sent:'',archive:'active'}
const statusOptions=status=>Object.entries(statuses).map(([k,s])=>`<option value="${k}" ${status===k?'selected':''}>${s}</option>`).join('')
const amountField=(label,k,v)=>`<label>${label}<input type="number" name="${k}" value="${esc(v)}" min="0" step="0.001"></label>`
import {visitPanel,insights,statisticsPeriod} from './insights.js'
function statisticsScope(showHistory=false){
 const reset=adminData.statisticsReset
 if(!reset||showHistory)return 'Historique complet'
 const date=new Date(reset.at).toLocaleString('fr-TN',{timeZone:'Africa/Tunis'})
 return 'Statistiques depuis le '+date+' · heure de Tunis'
}
function overview(){
 return `<section id="visitPanel">${visitPanel(adminData)}</section><h3>Statistiques par période</h3>
 <div class="filterBar" id="period">
  <label>Du<input id="from" type="date"></label>
  <label>Au<input id="to" type="date"></label>
  <button type="button" class="outline" id="resetPeriod">Effacer les dates</button>
 </div>
 <div class="counterActions">
  <button type="button" class="outline" id="resetStatistics">Remettre les statistiques à zéro</button>
  <button type="button" class="link" id="statisticsHistory" ${adminData.statisticsReset?'':'hidden'}>Voir l’historique</button>
 </div>
 <p id="statisticsScope" role="status">${statisticsScope()}</p>
 <div id="insights">${insights(statisticsPeriod(adminData),esc)}</div>
 <p>${orders.filter(o=>o.test).length} commande(s) de test exclue(s).</p>
 <p>${rawProducts.filter(low).length} article(s) en stock faible.</p>
 <p>${rawProducts.filter(p=>p.stock==null).length} stocks et ${rawProducts.filter(p=>p.cost==null).length} coûts fournisseur à compléter. <button class="link" data-action="dashboard:Products">Gérer le catalogue</button></p>
 ${adminData.deliveryCost==null?'<p>Coût de livraison à renseigner dans les <button class="link" data-action="dashboard:Settings">réglages</button>.</p>':''}
 <h3>Dernières commandes</h3>`
}
function filtered(){
 const f=filters
 return orders.filter(o=>(f.kind==='all'||!!o.test===(f.kind==='test'))&&(f.archive==='all'||Boolean(o.archived)===(f.archive==='archived'))&&(!f.status||o.status===f.status)&&(!f.from||day(o.date)>=f.from)&&(!f.to||day(o.date)<=f.to)&&(!f.sent||Boolean(o.sent)===(f.sent==='yes'))&&[number(o),o.customer,o.phone,o.city,o.region,...o.items.map(i=>i.name)].join(' ').toLowerCase().includes(f.search.trim().toLowerCase()))
}
function orderList(list){
 return list.map(o=>`<div class="line order"><div><b>${esc(number(o))} · ${esc(o.customer)}</b><p>${new Date(o.date).toLocaleString('fr-FR',{timeZone:'Africa/Tunis'})} · ${esc(o.phone)} · ${esc(o.city)}</p>${o.items.map(i=>esc(i.name)+' × '+Number(i.q)).join(', ')}<p>${o.sent?'Transmise à Ecomness':'Non transmise'} · <span class="order-status" data-order-status="${esc(o.status)}">${statuses[o.status]}</span>${o.test?' · Test':''}</p></div><b>${o.currency===currency?money(o.total):Number(o.total).toFixed(2)+' USD'}</b><button class="outline" data-action="manage:${esc(o.id)}">Gérer</button><button class="outline" data-action="archive:${esc(o.id)}" aria-label="${o.archived?'Restaurer':'Retirer'} la commande">${o.archived?'Restaurer':icon('trash-2',18)}</button></div>`).join('')||'<p>Aucune commande.</p>'
}
async function archiveOrder(id){
 const order=orders.find(o=>o.id===id)
 if(!order)return
 const cancel=!order.archived&&['Pending','Confirmed'].includes(order.status)
 if(!confirm(order.archived?'Restaurer cette commande dans la liste ?':cancel?'Annuler cette commande et la retirer de la liste ?':'Retirer cette commande de la liste ?'))return
 const reason=cancel?prompt('Motif interne (facultatif)'):undefined
 if(reason===null)return
 await api('status',{id,version:order.version||0,reason,status:cancel?'Cancelled':order.status,archived:!order.archived})
 await dashboard(tab)
}
function orderTools(){
 const waiting=orders.filter(o=>!o.test&&!o.archived&&!o.sent&&o.status==='Confirmed')
 return `<details class="refine"><summary>À transmettre manuellement à Ecomness · ${waiting.length}</summary>${orderList(waiting)}</details>
 <div class="filters"><label>Type<select name="kind">${[['real','Réelles'],['test','Tests'],['all','Toutes']].map(([k,v])=>`<option value="${k}" ${filters.kind===k?'selected':''}>${v}</option>`).join('')}</select></label><label>Liste<select name="archive">${[['active','Actives'],['archived','Archivées'],['all','Toutes']].map(([value,label])=>`<option value="${value}" ${filters.archive===value?'selected':''}>${label}</option>`).join('')}</select></label><label>Rechercher<input type="search" name="search" placeholder="Nom, téléphone, référence…" value="${esc(filters.search)}"></label><label>Statut<select name="status"><option value="">Tous</option>${statusOptions(filters.status)}</select></label><label>Du<input type="date" name="from" value="${esc(filters.from)}"></label><label>Au<input type="date" name="to" value="${esc(filters.to)}"></label><label>Ecomness<select name="sent"><option value="">Toutes</option><option value="yes" ${filters.sent==='yes'?'selected':''}>Transmises</option><option value="no" ${filters.sent==='no'?'selected':''}>Non transmises</option></select></label><button class="outline" data-action="download:csv">CSV</button><button class="outline" data-action="download:xlsx">Excel</button></div><p>Les exports contiennent les coordonnées des clients. Conservez-les en lieu sûr.</p><div id="orderList">${orderList(filtered())}</div>`
}
async function download(format){
 await api('order-alerts',{})
 const {exportOrders}=await import('./export.js')
 exportOrders(filtered(),format)
}
async function copyText(text){await navigator.clipboard.writeText(text);toast('Copié')}
function manage(id){
 const o=orders.find(x=>x.id===id)
 modal(number(o),`<p>${esc(o.customer)} · ${esc(o.phone)}<br>${esc([o.address,o.city,o.region].filter(Boolean).join(', '))}</p>
 ${o.items.map(i=>`<p>${Number(i.q)} × ${esc(i.name)} · ${money(i.price*i.q)}</p>`).join('')}
 <p>Port facturé · ${money(o.fee||0)}<br><b>Total · ${money(o.total)}</b></p>
 <div class="strip"><button id="manual">Copier pour Ecomness</button><button id="trackLink">Copier le suivi</button></div>
 <p id="copyResult">Transmission manuelle uniquement. Collez la fiche dans Ecomness.</p>
 <form id="manage"><label class="toggle"><input name="test" type="checkbox" ${o.test?'checked':''}>Commande de test · exclure des statistiques</label><label class="toggle"><input type="checkbox" name="sent" ${o.sent?'checked':''}>Transmise à Ecomness</label>
 <label>Statut<select name="status">${statusOptions(o.status)}</select></label>
 <span>Une annulation ou un retour remet les quantités réservées en stock. Pour un retour, vérifiez d’abord la réception et l’état des produits.</span>
 ${field('Transporteur','carrier',o.carrier,'text',false)}${field('Référence de livraison','tracking',o.tracking,'text',false)}
 <label>Motif d’annulation ou de retour<input maxlength="2000" name="reason" value="${esc(o.reason)}"></label>
 <label>Notes internes<textarea name="notes" maxlength="2000">${esc(o.notes)}</textarea></label>
 <details><summary>Historique</summary>${(o.history||[o]).map(h=>`<p>${new Date(h.date).toLocaleString('fr-FR',{timeZone:'Africa/Tunis'})} · ${statuses[h.status]} ${esc(h.reason)}</p>`).join('')}</details>
 <strong>Marge estimée si livrée · ${estimate(o.total,o.estimated)==null?'non renseignée':money(estimate(o.total,o.estimated))}</strong>
 <strong>Coûts en TND · estimations à vérifier</strong><span>Indiquez 0 si un coût est nul. Déduisez les remboursements du fournisseur. Les annulations et retours comptent pour 0 de recettes.</span>
 <div class="pairs">${Object.entries(costs).map(([k,label])=>amountField(label,k,o.costs?.[k])).join('')}</div>
 <label class="toggle"><input type="checkbox" name="costsConfirmed" ${o.costsConfirmed?'checked':''}>Coûts réels vérifiés</label>
 <b id="profit"></b><span role="alert"></span><button class="primary">Enregistrer</button></form>`)
 const form=$('#manage')
 const copy=async text=>{
  try{await copyText(text);$('#copyResult').textContent='Copié dans le presse-papiers.'}
  catch{$('#copyResult').textContent=text}
 }
 $('#manual').onclick=async()=>copy((await api('manual',{id})).message)
 $('#trackLink').onclick=()=>copy(origin+'/#suivi/'+id)
 const values=()=>{
  const d=Object.fromEntries(new FormData(form))
  return {id,version:o.version||0,status:d.status,notes:d.notes,reason:d.reason,costsConfirmed:!!d.costsConfirmed,tracking:d.tracking,carrier:d.carrier,sent:!!d.sent,test:!!d.test,costs:Object.fromEntries(Object.keys(costs).map(k=>[k,d[k]===''?null:Number(d[k])]))}
 }
 form.elements.status.onchange=()=>{
  form.elements.costsConfirmed.checked=false
  if(o.deliveryRate!=null&&!o.history?.some(h=>h.status==='Delivered')){
   const noDelivery=['Cancelled','Returned'].includes(form.elements.status.value)
   if(noDelivery&&Number(form.elements.shipping.value)===o.deliveryRate)form.elements.shipping.value='0'
   if(!noDelivery&&form.elements.shipping.value==='0')form.elements.shipping.value=String(o.deliveryRate)
  }
  if(form.elements.status.value==='Returned'&&o.status!=='Returned'&&form.elements.returns.value==='0')form.elements.returns.value=o.returnRate??''
  form.oninput()
 }
 form.oninput=()=>{
  const profit=margin({...o,...values()})
  $('#profit').textContent='Bénéfice réel · '+(profit==null?'en attente du statut final et des coûts':money(profit))
 }
 form.oninput()
 submit(form,async()=>{await api('status',values());await dashboard(tab)})
}
function submit(form,fn){
 form.onsubmit=async e=>{
  e.preventDefault()
  const b=form.querySelector('button[type=submit],button.primary')
  b.disabled=true
  try{await fn(Object.fromEntries(new FormData(form)))}
  catch(err){form.querySelector('[role=alert]').textContent=err.message}
  finally{b.disabled=false}
 }
}
function settingsPanel(){
 return `<section class="settings"><h3>Service client et livraison</h3>
 <form id="config">${field('WhatsApp avec indicatif','whatsapp',settings.whatsapp,'tel',false)}<p>Coûts indicatifs Ecomness. La livraison est incluse dans le prix public.</p>${amountField('Coût par livraison réussie (TND)','deliveryCost',adminData.deliveryCost)}
 ${amountField('Emballage (TND)','packingCost',settings.packingCost)}
 ${amountField('Confirmation (TND)','confirmationCost',settings.confirmationCost)}
 <label class="toggle"><input type="checkbox" name="confirmationUsed" ${settings.confirmationUsed!==false?'checked':''}>Inclure la confirmation dans les estimations</label>
 ${amountField('Retour indicatif, à confirmer auprès d’Ecomness (TND)', 'returnCost',settings.returnCost)}
 ${field('Facebook','facebook',settings.facebook,'url',false)}
 ${field('Instagram','instagram',settings.instagram,'url',false)}
 ${field('Identité légale du vendeur','seller',settings.seller,'text',false)}
 ${field('Adresse publique du vendeur','sellerAddress',settings.sellerAddress,'text',false)}
 ${field('Délai de livraison estimé (visible avant la commande)','deliveryTime',settings.deliveryTime,'text',false)}
 <label class="toggle"><input type="checkbox" name="deliveryTimeConfirmed" ${settings.deliveryTimeConfirmed?'checked':''}>Délai confirmé par Ecomness, afficher dans la boutique</label>
 ${field('Profil TikTok · https://www.tiktok.com/@votrecompte','tiktok',settings.tiktok,'url',false)}
 <h3>Compléments aux pages de la boutique</h3>
 ${Object.entries(pages).map(([k,t])=>`<label>${t}<textarea name="${k}" maxlength="5000" placeholder="${k==='retours'?'Délai, état accepté, procédure, frais, adresse de retour, mode et délai de remboursement':''}">${esc(settings[k])}</textarea></label>`).join('')}
 <span role="alert"></span><button class="primary">Enregistrer les réglages</button></form>
 <h3>Sauvegarde chiffrée</h3><p>Catalogue, images téléversées référencées, commandes, statistiques et réglages. Gardez le fichier et son mot de passe séparément. Aucun mot de passe de connexion n’est exporté.</p>
 <form id="backup"><label>Mot de passe de sauvegarde<input type="password" autocomplete="new-password" required minlength="12"></label><span role="alert"></span><button class="primary">Télécharger la sauvegarde</button></form>
 <h3>Restaurer une sauvegarde</h3>
 <p>Téléchargez une sauvegarde actuelle avant de continuer. Le déchiffrement se fait sur cet appareil.</p>
 <form id="restore"><label>Archive chiffrée<input type="file" name="archive" accept=".enc" required></label>
 <label>Mot de passe de sauvegarde<input type="password" name="password" autocomplete="off" required></label>
 <span role="status"></span><button class="outline">Prévisualiser la restauration</button></form></section>`
}
function categoryPanel(){
 return `<h3>Catégories</h3><p>Créez une catégorie en saisissant son nom dans la fiche produit. Pour la supprimer, déplacez ses produits ou fusionnez-la avec une autre catégorie.</p>${categories().map((c,i)=>`<div class="line"><div>${esc(c)} · ${products.filter(p=>p.category===c).length}</div><button class="outline" data-action="rename:${i}">Renommer ou fusionner</button></div>`).join('')}`
}
function rename(i){
 const current=categories()[i]
 modal('Modifier la catégorie',`<form>${field('Nom de la catégorie','category',current)}<span role="alert"></span><button class="primary">Enregistrer</button></form>`)
 submit($('dialog form'),async({category})=>{
  category=category.trim()
  if(categories().includes(category)&&category!==current&&!confirm('Fusionner ces catégories ?'))return
  await saveProducts(rawProducts.map(p=>p.category===current?{...p,category}:p))
 })
}
async function dashboard(t='Overview'){
 if(!$('link[rel=manifest]')){
  const manifest=document.createElement('link')
  manifest.rel='manifest'
  manifest.href='/admin.webmanifest'
  document.head.append(manifest)
  navigator.serviceWorker?.register('/admin-worker.js').catch(()=>{})
 }
 popup.close();tab=t;mode='Dashboard';query='';header();scrollTo(0,0)
 if(!admin)return signIn()
 main.innerHTML='<p>Chargement du tableau de bord…</p>'
 const result=await api('admin',{})
 if(mode!=='Dashboard'||!admin||t!==tab)return
 adminData=result;rawProducts=result.products;products=rawProducts.filter(p=>!p.archived).map(p=>retail(p));orders=result.orders;theme=frenchTheme(result.design||defaults);settings=result.settings;header()
 main.innerHTML=`<section class="admin"><div class="row"><h2>Tableau de bord</h2><button class="link" data-action="password">Mot de passe</button><button class="outline" data-action="signOut">Déconnexion</button></div>
 <div id="orderAlerts"></div><div class="tabs">${Object.entries(tabs).map(([n,label])=>`<button class="${t===n?'active':''}" data-action="dashboard:${n}">${label}</button>`).join('')}</div>
 ${t==='Overview'?overview()+orderList(orders.filter(o=>!o.archived&&!o.test).slice(0,5)):t==='Orders'?orderTools():t==='Settings'?settingsPanel():t==='Categories'?categoryPanel():t==='Design'?'<div id="studio"></div>':`<div class="row"><button class="outline" data-action="importer">${icon('upload',17)} Importer un CSV</button><button class="primary" data-action="edit">+ Ajouter un produit</button></div>
 <details class="inventory"><summary>Modifier les stocks et les coûts fournisseur</summary><form id="inventory">
 <p>Quantités disponibles chez le fournisseur. Laissez vide si la valeur est inconnue. Un stock de 0 bloque la vente.</p>
 ${rawProducts.map((p,i)=>`<label>${esc(p.name)} · ${esc(p.sku)}</label><div class="pairs"><label>Stock<input type="number" name="stock${i}" ${p.variants?.length?'disabled':''} min="0" max="100000000" step="1" value="${esc(p.stock)}"></label>${amountField('Coût unitaire (TND)','cost'+i,p.cost)}</div>`).join('')}
 <span role="alert"></span><button class="primary">Enregistrer les stocks et coûts</button></form></details>
 <div id="catalogTools"></div>`}
 </section>`
 mountAlerts($('#orderAlerts'),api,()=>dashboard('Orders'))
 if(t==='Overview')$('#visitPanel').onclick=async e=>{
  if(e.target.id!=='resetVisits'||!confirm('Remettre le compteur de visites à zéro ? Les statistiques par date, la conversion et les commandes seront conservées.'))return
  e.target.disabled=true
  try{
   await api('reset-visits',{confirm:true})
   if(e.target.isConnected)await dashboard('Overview')
  }finally{e.target.disabled=false}
 }
 if(t==='Overview'){
  const from=$('#from'),to=$('#to')
  const history=$('#statisticsHistory')
  const reset=$('#resetStatistics')
  let showHistory=false
  const renderPeriod=()=>{
   $('#statisticsScope').textContent=statisticsScope(showHistory)
   history.textContent=showHistory?'Voir la période en cours':'Voir l’historique'
   $('#insights').innerHTML=insights(statisticsPeriod(adminData,showHistory),esc,from.value,to.value)
  }
  history.onclick=()=>{
   showHistory=!showHistory
   renderPeriod()
  }
  reset.onclick=async()=>{
   if(!confirm('Commencer une nouvelle période à zéro ? L’historique reste consultable.'))return
   reset.disabled=true
   try{
    const checkpoint=await api('reset-statistics',{confirm:true})
    if(!reset.isConnected)return
    adminData.statisticsReset=checkpoint
    from.value=''
    to.value=''
    showHistory=false
    history.hidden=false
    renderPeriod()
    toast('Nouvelle période démarrée')
   }catch(error){toast(error.message)}
   finally{reset.disabled=false}
  }
  $('#period').oninput=renderPeriod
  $('#resetPeriod').onclick=()=>{
   from.value=''
   to.value=''
   renderPeriod()
  }
 }
 if(t==='Products')catalogTools()
 if(t==='Products')submit($('#inventory'),async data=>{
  const value=k=>data[k]===''?null:Number(data[k])
  await saveProducts(rawProducts.map((p,i)=>({...p,stock:p.variants?.length?p.stock:value('stock'+i),cost:value('cost'+i)})))
  toast('Stocks et coûts enregistrés')
 })
 if(t==='Orders')$('.filters').oninput=e=>{filters[e.target.name]=e.target.value;$('#orderList').innerHTML=orderList(filtered())}
 if(t==='Settings'){
  submit($('#config'),async d=>{
   for(const k of ['deliveryCost','packingCost','confirmationCost','returnCost'])d[k]=d[k]===''?null:Number(d[k])
   await api('settings',{...d,confirmationUsed:!!d.confirmationUsed,deliveryTimeConfirmed:!!d.deliveryTimeConfirmed,fee:0,whatsapp:d.whatsapp.replace(/[+\s-]/g,'')})
   await dashboard(t);toast('Réglages enregistrés')
  })
  $('#restore').onsubmit=async e=>{
   e.preventDefault()
   const {restoreForm}=await import('./export.js')
   await restoreForm($('#restore'),api,async()=>{await dashboard('Settings');toast('Restauration terminée')})
  }
  submit($('#backup'),async()=>{
   const {backup}=await import('./export.js')
   await backup(await api('admin',{}),$('#backup input').value)
   $('#backup').reset();toast('Sauvegarde prête')
  })
 }
 if(t==='Design'){
  const {studio}=await import('./studio.js')
  if($('#studio'))studio({root:$('#studio'),theme,products,esc,api,toast,apply:value=>{theme=frenchTheme(value);header()}})
 }
}
async function saveProducts(next){
 await api('products',{products:next,revision:adminData.revision})
 await dashboard('Products')
}
function low(p){
 return !p.archived&&(p.variants?.length?p.variants:[p]).some(x=>x.stock!=null&&x.stock<=(p.lowStock??5))
}
function catalogTools(){
 const box=$('#catalogTools')
 box.innerHTML=`<div class="filterBar"><label>Recherche<input type="search" id="productQuery"></label>
 <label>Catégorie<select id="productCat"><option value="">Toutes</option>${[...new Set(rawProducts.map(p=>p.category))].map(c=>'<option>'+esc(c)+'</option>').join('')}</select></label>
 <label>État<select id="productState"><option value="active">Actifs</option><option value="low">Stock faible</option><option value="archived">Archivés</option><option value="all">Tous</option></select></label></div>
 <div class="strip"><button id="selectAll">Tout sélectionner</button><button id="archiveItems">Archiver</button><button id="activateItems">Réactiver</button><button id="catalogCSV">Exporter CSV</button></div>
 <div id="catalogRows"></div>`
 let rows=[]
 function render(){
  const state=$('#productState').value,cat=$('#productCat').value
  rows=rawProducts.filter(p=>(!cat||cat===p.category)&&matchesProduct({...p,keywords:[p.keywords,p.supplier,...(p.variants||[]).map(v=>v.sku)].join(' ')},$('#productQuery').value)&&(state==='all'||(state==='low'?low(p):!!p.archived===(state==='archived'))))
  $('#catalogRows').innerHTML=rows.map(p=>{
   const value=estimate(retail(p).price,{supplier:p.cost,shipping:adminData.deliveryCost,packing:settings.packingCost,confirmation:settings.confirmationUsed===false?0:settings.confirmationCost})
   return `<div class="line"><input type="checkbox" value="${esc(p.id)}" aria-label="Sélectionner ${esc(p.name)}">${photo(p)}<div><b>${esc(p.name)}</b> ${p.archived?'· Archivé':''}
   <br>${esc(p.sku)} · ${esc(p.category)} · Stock ${availableStock(p)??'inconnu'} ${low(p)?'<strong class="low">Stock faible</strong>':''}
   <br>Coût ${p.cost==null?'—':money(p.cost)} · Marge estimée ${value==null?'à compléter':money(value)}
   <br>${esc(p.supplier)} ${p.stockChecked?'· Vérifié le '+esc(p.stockChecked):''}
   ${p.promo?'<br>Promotion du '+esc(p.promo.start)+' au '+esc(p.promo.end)+' · '+money(p.promo.price):''}</div>${money(p.price)}
   <button aria-label="Modifier" data-action="edit:${esc(p.id)}">${icon('pencil',18)}</button></div>`
  }).join('')||'<p>Aucun produit.</p>'
 }
 box.querySelector('.filterBar').oninput=render
 const boxes=()=>[...box.querySelectorAll('input[type=checkbox]')]
 const chosen=()=>boxes().filter(el=>el.checked).map(el=>el.value)
 $('#selectAll').onclick=()=>{const all=boxes().every(el=>el.checked);boxes().forEach(el=>el.checked=!all)}
 for(const [selector,archived] of [['#archiveItems',true],['#activateItems',false]]){
  $(selector).onclick=async()=>{
   const ids=chosen()
   if(!ids.length)return toast('Sélectionnez des produits.')
   if(confirm((archived?'Archiver':'Réactiver')+' '+ids.length+' produit(s) ?'))await saveProducts(rawProducts.map(p=>ids.includes(p.id)?{...p,archived}:p))
  }
 }
 $('#catalogCSV').onclick=async()=>{
  await api('order-alerts',{})
  const ids=chosen()
  const {exportCatalog}=await import('./export.js')
  exportCatalog(ids.length?rows.filter(p=>ids.includes(p.id)):rows)
 }
 render()
}
function edit(id){
 const p=rawProducts.find(x=>x.id===id)||{}
 modal(id?'Modifier le produit':'Ajouter un produit',`<form>${field('Nom du produit','name',p.name)}${field('Catégorie','category',p.category)}${field('Prix en TND','price',p.price,'number')}${field('Ancien prix en TND (facultatif)','old',p.old||'','number',false)}<label>Stock (vide si inconnu)<input name="stock" type="number" min="0" step="1" value="${esc(p.stock)}"></label>${amountField('Coût fournisseur unitaire (TND)','cost',p.cost)}
 ${field('Source fournisseur','supplier',p.supplier,'text',false)}
 ${field('Vérification du stock','stockChecked',p.stockChecked,'date',false)}
 <label>Seuil de stock faible<input type="number" name="lowStock" min="0" step="1" value="${esc(p.lowStock??5)}"></label>
 <label>Variantes · une par ligne (couleur | taille | SKU | stock)<textarea name="variants" placeholder="Noir | M | REF-M | 10">${esc((p.variants||[]).map(v=>[v.color,v.size,v.sku,v.stock].join(' | ')).join('\n'))}</textarea></label>
 <small>Les stocks des variantes remplacent le stock global pour la vente.</small>
 ${field('Référence SKU','sku',p.sku,'text',false)}
 <label>Caractéristiques · une par ligne<textarea name="specs" maxlength="4000">${esc(p.specs)}</textarea></label>
 ${field('Mots-clés en français et en arabe','keywords',p.keywords,'text',false)}
 <strong>Promotion · heure de Tunis</strong>${amountField('Prix réduit (vide pour désactiver)','sale',p.promo?.price)}<div class="pairs">${field('Du','start',p.promo?.start,'date',false)}${field('Au inclus','end',p.promo?.end,'date',false)}</div>
 ${field('Lien ou fichier image','image',p.image)}<input id="productUpload" type="file" accept="image/png,image/jpeg,image/webp">${field('Description','description',description(p),'text',false)}<label>Galerie · 10 photos supplémentaires maximum, un lien par ligne<textarea name="gallery" rows="4">${esc(p.gallery?.join('\n'))}</textarea></label>
 <label>Ajouter des photos d’utilisation<input type="file" id="galleryUpload" accept="image/png,image/jpeg,image/webp" multiple></label>
 ${field('Vidéo MP4 ou WebM · lien HTTPS ou fichier du catalogue','video',p.video,'text',false)}
 <button class="primary">Enregistrer</button><div role="alert"></div></form>`)
 $('#galleryUpload').onchange=async e=>{
  const form=e.target.form,files=[...e.target.files],area=form.elements.gallery
  const error=form.querySelector('[role=alert]')
  error.textContent=''
  form.querySelector('button').disabled=true
  try{
   if(files.length+area.value.split('\n').filter(Boolean).length>10)throw Error('10 photos supplémentaires maximum.')
   const {upload}=await import('./studio.js')
   for(const file of files){
    const url=await upload(file,api)
    area.value=[area.value.trim(),url].filter(Boolean).join('\n')
   }
  }catch(err){error.textContent=err.message}
  finally{form.querySelector('button').disabled=false;e.target.value=''}
 }
 $('#productUpload').onchange=async e=>{
 const form=e.target.form
 form.querySelector('button').disabled=true
 try{
 const {upload}=await import('./studio.js')
 form.elements.image.value=await upload(e.target.files[0],api)
 }catch(err){form.querySelector('[role=alert]').textContent=err.message}
 finally{form.querySelector('button').disabled=false}
 }
 $('dialog form').onsubmit=async e=>{
 e.preventDefault()
 try{
 const data=Object.fromEntries(new FormData(e.target))
 const variants=data.variants.split('\n').filter(line=>line.trim()).map(line=>{
  const parts=line.split('|').map(s=>s.trim())
  if(parts.length!==4||!/^\d+$/.test(parts[3]))throw Error('Utilisez couleur | taille | SKU | stock pour chaque variante.')
  const [color,size,sku,stock]=parts
  return {color,size,sku,stock:Number(stock)}
 })
 const product={...p,...normalize(data,id),variants,supplier:data.supplier.trim(),stockChecked:data.stockChecked,lowStock:data.lowStock===''?5:Number(data.lowStock),sku:data.sku.trim(),specs:data.specs.trim(),keywords:data.keywords.trim(),video:data.video.trim(),gallery:data.gallery.split('\n').map(x=>x.trim()).filter(Boolean),stock:data.stock===''?null:Number(data.stock),cost:data.cost===''?null:Number(data.cost),promo:data.sale?{price:Number(data.sale),start:data.start,end:data.end}:null}
 if(id&&product.price!==p.price&&!confirm('Modifier le prix de '+money(p.price)+' à '+money(product.price)+' ?'))return
 await saveProducts(id?rawProducts.map(p=>p.id===id?product:p):[product,...rawProducts])
 }catch(err){$('dialog [role=alert]').textContent=err.message}
 }
}
function normalize(row,id=uid()){
 const {name,category,image,description}=row,price=Number(String(row.price).replace(',','.')),old=Number(String(row.old||0).replace(',','.'))
 if(!name?.trim()||!category?.trim()||!image||!validImage(image)||!validAmount(price)||price<=0||!validAmount(old))throw Error('Vérifiez le nom, la catégorie, le prix en TND (3 décimales maximum) et le lien HTTPS de l’image.')
 return {id,name:name.trim(),category:category.trim(),image,description,price,old}
}
async function importer(){
 if(!window.Papa)await new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='/csv.js';script.onload=resolve;script.onerror=()=>reject(Error('Import CSV indisponible'))
  document.head.append(script)
 })

 modal('Importer des produits',`<p>Choisissez un CSV avec en-têtes, prix en TND et liens HTTPS publics pour les images. Les produits seront ajoutés au catalogue.</p><input id="file" type="file" accept=".csv"><form id="mapping"></form><p role="alert"></p>`)
 $('#file').onchange=e=>{
 if(!e.target.files[0])return
 $('#mapping').innerHTML=''
 Papa.parse(e.target.files[0],{header:true,skipEmptyLines:'greedy',complete:r=>{
 const columns=r.meta.fields,alert=$('dialog [role=alert]')
 if(r.errors.length||!r.data.length){alert.textContent='Vérifiez le format CSV et les en-têtes.';return}
 alert.textContent=''
 const map={name:/name|title|nom|titre/i,category:/cat[eé]gor/i,price:/^price|sale price|selling price|^prix/i,image:/image|photo/i,old:/original|compare/i,description:/description/i}
 $('#mapping').innerHTML=Object.entries(map).map(([key,regex])=>`<label>${key==='old'?'Ancien prix en TND (facultatif)':key==='description'?'Description (facultative)':({name:'Nom',price:'Prix',category:'Catégorie',image:'Image'})[key]}<select name="${key}" ${['old','description'].includes(key)?'':'required'}><option value="">Choisir la colonne</option>${columns.map(c=>`<option ${regex.test(c)?'selected':''}>${esc(c)}</option>`).join('')}</select></label>`).join('')+`<button class="primary">Importer ${r.data.length} produits</button>`
 $('#mapping').onsubmit=async ev=>{
 ev.preventDefault();let line=1
 try{
 const pairs=[...new FormData(ev.target)]
 const added=r.data.map(row=>{line++;return normalize(Object.fromEntries(pairs.map(([key,col])=>[key,col?row[col]?.trim():''])))})
 await saveProducts([...added,...rawProducts])
 }catch(err){alert.textContent='Ligne '+line+' · '+err.message}
 }
 }})
 }
}
function route(){
 const [key,id]=location.hash.slice(1).split('/')
 let robots=$('meta[name=robots]')
 if(!robots){robots=document.createElement('meta');robots.name='robots';document.head.append(robots)}
 robots.content=['dashboard','suivi'].includes(key)?'noindex,nofollow':'index,follow'
 if(key==='dashboard')dashboard()
 else if(key==='suivi'||Object.hasOwn(pages,key))info(key,id)
 else if(location.pathname.startsWith('/produit/')){
  mode='Shop';shop();detail(location.pathname.slice(9))
 }
 else if(mode!=='Shop'||!$('#catalog'))home()
 else if(popup.open)popup.close()
}
window.onpopstate=route
window.addEventListener('scroll',()=>$('#hero')?.style.setProperty('--scroll',Math.min(scrollY*.105,48)+'px'),{passive:true})
api('store').then(data=>{
 demo=data.demo;products=data.products;admin=data.admin;theme=frenchTheme(data.design||defaults);settings=data.settings||{}
 measure('visit')
 if(window!==parent&&location.search==='?designer'){
 demo=true
 admin=false
 window.renderDraft=(value,index)=>{theme=value;slide=index;shop()}
 parent.postMessage('designer-ready',location.origin)
 }
 route()
}).catch(()=>{
 main.innerHTML='<section class="info"><h1>Boutique momentanément indisponible</h1><p>Impossible de charger le catalogue.</p><button class="primary" id="retry-store">Réessayer</button></section>'
 $('#retry-store').onclick=()=>location.reload()
})
async function signOut(){
 await api('logout',{})
 history.replaceState(null,'','/')
 location.reload()
}
function signIn(change=false){
 popup.close();header()
 main.innerHTML=`<section class="login"><div><div class="full-logo">${logo()}</div><h2>${change?'Modifier le mot de passe':'Connexion administrateur'}</h2>
 <form method="post" id="loginForm">
 <label>Email<input name="email" type="email" autocomplete="username" required></label>
 <label>Mot de passe actuel<input name="password" type="password" autocomplete="current-password" maxlength="256" required></label>
 <div id="newFields"></div>
 <span role="status" id="loginMsg"></span>
 <button class="primary">Se connecter</button></form>
 <button class="link" data-action="home">Retour à la boutique</button></div></section>`
 const form=$('#loginForm'),msg=$('#loginMsg')
 function askPassword(){
  $('#newFields').innerHTML='<label>Nouveau mot de passe (12 à 256 caractères)<input name="newPassword" autocomplete="new-password" type="password" minlength="12" maxlength="256" required></label><label>Confirmer le nouveau mot de passe<input name="repeat" autocomplete="new-password" type="password" required></label>'
  form.querySelector('button').textContent='Enregistrer et se connecter'
  msg.textContent='Choisissez un mot de passe unique.'
 }
 if(change)askPassword()
 form.onsubmit=async e=>{
  e.preventDefault()
  const {email,password,newPassword,repeat}=Object.fromEntries(new FormData(form))
  if(newPassword!==repeat){msg.textContent='Les deux mots de passe ne correspondent pas.';return}
  e.submitter.disabled=true
  try{
   const result=await api('login',{email,password,newPassword})
   if(result.changeRequired){askPassword();form.elements.newPassword.focus();return}
   location.reload()
  }catch(error){msg.textContent=error.message}
  finally{e.submitter.disabled=false}
 }
}
document.addEventListener('visibilitychange',async()=>{
 if(!document.hidden&&admin&&mode==='Dashboard'){
  try{if((await api('store')).admin)return}catch{}
  location.reload()
 }
})
window.addEventListener('pageshow',e=>{if(e.persisted&&mode==='Dashboard')location.reload()})
const actions={
 rotation:()=>{rotationPaused=!rotationPaused;rotationControl();scheduleRotation()},
 manage,download,rename,archive:archiveOrder,
 catalog:()=>$('#catalog').scrollIntoView(),
 home,Shop:home,Categories:chooseCategory,Deals:()=>browse('Deals'),chooseCategory,
 close:()=>popup.close(),admin:()=>{popup.close();history.pushState(null,'','/#dashboard');route()},
 password:()=>signIn(true),category:i=>browse('Categories',categories()[i]),
 increase:id=>{add(id);bag()},decrease:id=>{add(id,-1);bag()},
 add:id=>add(id),hero:i=>hero(Number(i)),browse:m=>browse(m),detail,like,
 dashboard,edit,bag,checkout:()=>checkout(),menu,signOut,importer,top:()=>scrollTo(0,0)
}
document.addEventListener('click',event=>{
 const button=event.target.closest('button[data-action]')
 if(!button)return
 const [action,value]=button.dataset.action.split(':')
 if(Object.hasOwn(actions,action))actions[action](value,button)
})
document.addEventListener('error',({target})=>{
 if(target instanceof HTMLImageElement && !target.src.endsWith('/placeholder.svg'))target.src='/placeholder.svg'
},true)
document.addEventListener('input',({target})=>{if(target.hasAttribute('data-search'))searchFor(target.value)})
document.addEventListener('change',({target})=>{
 if(target.hasAttribute('data-sort')){sort=target.value;grid()}

})
document.addEventListener('submit',e=>{if(e.target.id==='checkout')place(e)})
