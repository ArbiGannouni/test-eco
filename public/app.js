import {defaults,fonts,validImage} from './design.js'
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
const items=()=>products.filter(p=>cart[p.id]).map(p=>({...p,q:cart[p.id]}))
const total=()=>orderTotal(items())
const price=p=>`<b>${money(p.price)}</b> ${p.old>p.price?`<s>${money(p.old)}</s>`:''}`
const photo=(p,full=false)=>{
 const src=full?p.image:p.image.replace(/^\/images\/(?=\d+\.webp$)/,'/thumbs/')
 return `<img decoding="async" ${full?'fetchpriority="high"':'loading="lazy"'} src="${esc(src)}" alt="${esc(p.name)}">`
}
function toast(msg){clearTimeout(timer);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',3000)}
function modal(title,body){
 popup.innerHTML=`<div class="row"><h2>${esc(title)}</h2><button aria-label="Close" data-action="close">${icon('x')}</button></div>${body}`
 popup.showModal();popup.scrollTop=0
}
popup.onclick=e=>{if(e.target===popup&& !popup.matches(':hover'))popup.close()}
async function api(route,data){
 const r=await fetch('/api/'+route,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
 const out=await r.json()
 if(r.status===401){admin=false;orders=[];if(mode==='Dashboard')signIn();throw Error('Please sign in again')}
 if(!r.ok)throw Error(out.error||'Could not save changes')
 return out
}
window.onunhandledrejection=e=>toast(e.reason.message)
const defaultLogo='<img class="mark" src="/velnori-mark.svg" alt=""><img class="wordmark" src="/velnori-wordmark.svg" alt="Velnori">'
function logo(){
 if(theme.logo)return `<img class="customLogo" src="${esc(theme.logo)}" alt="${esc(theme.name)}">`
 return theme.name==='Velnori'?defaultLogo:`<strong>${esc(theme.name)}</strong>`
}
function header(){
 const storefront=mode!=='Dashboard'
 document.body.classList.toggle('store',storefront)
 document.body.classList.toggle('still',storefront&&!theme.motion)
 document.title=theme.name+' — '+(storefront?theme.title:'Dashboard')
 $('#copyright').textContent=theme.footer
 $('link[rel=icon]').href=theme.icon||'/velnori-mark.svg'
 for(const [key,value] of Object.entries({accent:theme.accent,ink:theme.ink,paper:theme.background,surface:theme.surface,cta:theme.button,ctaText:theme.buttonText,round:theme.radius+'px',columns:theme.columns,type:fonts[theme.font]}))document.body.style.setProperty('--'+key,value)
 $('#announcement')?.remove()
 if(storefront&&theme.announcement){
 const bar=document.createElement('div');bar.id='announcement';bar.textContent=theme.announcement
 $('header').before(bar)
 }
 $('#bar').innerHTML=`<button class="brand" data-action="home">${logo()}</button>
 <nav>${['Shop','Categories','Deals'].map(n=>`<button class="${mode===n?'active':''}" data-action="${n}">${n} ${n==='Categories'?icon('chevron-down',15):''}</button>`).join('')}
 ${admin?` <button data-action="admin" class="${mode==='Dashboard'?'active':''}">${icon('layout-dashboard',17)} Dashboard</button>`:''}</nav>
 <label class="search">${icon('search',19)}<input type="search" value="${esc(query)}" placeholder="Search products..." data-search></label>
 <button class="fav" aria-label="Wishlist" data-action="browse:Wishlist">${icon('heart',24)}<i id="liked"></i></button>
 <button class="bag" aria-label="Shopping bag" data-action="bag">${icon('shopping-bag',23)}<i id="count"></i></button>
 <button class="mobile" aria-label="Menu" data-action="menu">${icon('menu')}</button>`
 counts()
}
function counts(){$('#count').textContent=items().reduce((n,i)=>n+i.q,0);$('#liked').hidden=!products.some(p=>likes.includes(p.id))}
function menu(){modal('Menu',`<div class="stack"><button data-action="home">Shop</button><button data-action="chooseCategory">Categories</button><button data-action="browse:Deals">Deals</button>${admin?`<button data-action="admin">Dashboard</button>`:''}</div>`)}
function home(){popup.close();location.hash='';mode='Shop';category=query=sort='';shop();scrollTo(0,0)}
function browse(m,c=''){popup.close();history.replaceState(null,'',location.pathname);mode=m;category=c;query=sort='';shop();$('#catalog').scrollIntoView()}
const categories=()=>[...new Set(products.map(p=>p.category))]
function cats(){
 return categories().map((c,i)=>{
 let p=byId(({Electronics:'103',Fashion:'90',Beauty:'10',Home:'47',Sports:'140',Accessories:'175'})[c])
 const custom=theme.categories.find(item=>item.name===c)?.image
 return `<button class="${category===c?'selected':''}" data-action="category:${i}">${photo(custom?{image:custom,name:c}:p?.category===c?p:products.find(x=>x.category===c))}${esc(c)}</button>`
 }).join('')
}
function chooseCategory(){modal('Shop by category',`<div class="cats">${cats()}</div><button class="primary" data-action="home">All products</button>`)}
function shop(){
 header()
 main.innerHTML=`<section id="hero"></section>${theme.showCategories?'<div class="cats">'+cats()+'</div>':''}<section id="catalog"></section>`
 hero();grid()
}
function hero(change=0){
 const box=$('#hero'),list=theme.slides
 box.hidden=!theme.showBanner||!list.length
 if(box.hidden)return
 slide=(slide+change+list.length)%list.length
 const s=list[slide],p=byId(s.product),src=s.image||p?.image
 const action=p?'detail:'+p.id:'catalog'
 box.className='slide'+s.product+(s.layout==='Full background'?' cover':s.layout==='Side photo'?' side':'')
 box.style.background='linear-gradient(115deg,'+s.start+','+s.end+')'
 box.style.color=s.ink
 box.style.setProperty('--focus',s.focus+'%')
 box.style.setProperty('--scale',Math.min(1,12/Math.max(s.first.length,s.second.length,1)))
 box.innerHTML=`${s.rings?'<div class="rings"></div>':''}<div class="copy">
 ${s.badge?`<small>${icon('zap',15)} ${esc(s.badge)}</small>`:''}
 <h1>${esc(s.first)}${s.second?'<br><em>'+esc(s.second)+'</em>':''}</h1><p>${esc(s.subtitle||p?.name)}</p>
 ${s.button?`<button class="primary" data-action="${action}">${esc(s.button)} ${icon('arrow-right',19)}</button>`:''}</div>
 ${src?`<button class="visual" aria-label="View featured product" data-action="${action}">${photo({image:src,name:s.first},true)}</button>`:''}
 ${s.price&&p?`<button class="tag" data-action="${action}">${price(p)}</button>`:''}
 ${list.length>1?`<div class="dots">${list.map((_,i)=>`<button aria-label="Slide ${i+1}" class="${slide===i?'on':''}" data-action="hero:${i-slide}"></button>`).join('')}</div>
 <div class="arrows"><button aria-label="Previous slide" data-action="hero:-1">${icon('arrow-left',19)}</button><button aria-label="Next slide" data-action="hero:1">${icon('arrow-right',19)}</button></div>`:''}`
}
function searchFor(v){
 if(mode==='Dashboard'){history.replaceState(null,'',location.pathname);mode='Shop';shop();$('.search input').value=v;$('.search input').focus()}
 query=v;grid();$('#catalog').scrollIntoView({behavior:'instant'})
}
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('seen');observer.unobserve(e.target)}}))
function grid(){
 observer.disconnect()
 let list=products.filter(p=>(!category||category===p.category)&&(mode!=='Deals'||p.old>p.price)&&(mode!=='Wishlist'||likes.includes(p.id))&&(p.name+' '+p.category).toLowerCase().includes(query.trim().toLowerCase()))
 if(sort)list.sort((a,b)=>sort==='low'?a.price-b.price:b.price-a.price)
 $('#catalog').innerHTML=`<div class="row"><h2>${query?'Search results':esc(category)|| (mode==='Shop'?esc(theme.heading):mode)}</h2>
 ${mode!=='Shop'||query?'<button class="link" data-action="home">Show all</button>':''}
 <label class="sort">${icon('sliders-horizontal',16)}<select aria-label="Sort products" data-sort><option value="">Featured</option><option value="low">Price low to high</option><option value="high">Price high to low</option></select>${icon('chevron-down',15)}</label></div>
 <div class="grid">${list.map(p=>`<article><button class="picture" data-action="detail:${p.id}">${photo(p)}${theme.showDiscounts&&p.old>p.price?`<span class="badge">-${Math.round((1-p.price/p.old)*100)}%</span>`:''}</button>
 <button aria-label="Save ${esc(p.name)}" class="save ${likes.includes(p.id)?'loved':''}" data-action="like:${p.id}">${icon('heart',18)}</button>
 <button class="add" aria-label="Add to bag" data-action="add:${p.id}">${icon('plus',19)}</button>
 <button class="name" data-action="detail:${p.id}">${esc(p.name)}</button><div class="cardPrice">${price(p)}</div></article>`).join('')}</div>
 ${list.length?'':'<p>No products here yet.</p><button class="primary" data-action="home">Browse all products</button>'}`
 $('.sort select').value=sort
 document.querySelectorAll('article').forEach(a=>observer.observe(a))
}
function like(id,btn){likes=likes.includes(id)?likes.filter(i=>i!==id):[...likes,id];set('likes',likes);counts();btn.classList.toggle('loved');if(mode==='Wishlist')grid()}
function detail(id){
 const p=byId(id)
 modal(p.name,`<div class="preview">${photo(p,true)}</div><h3>${price(p)}</h3><p>${esc(p.description)}</p><button class="primary" data-action="increase:${id}">${icon('shopping-bag',19)} Add to bag</button>`)
}
function add(id,n=1){cart[id]=Math.min(99,(cart[id]||0)+n);if(!cart[id])delete cart[id];set('bag',cart);counts();if(!popup.open)toast('Added to your bag')}
function bag(){
 modal('Shopping bag',items().length?`${items().map(p=>`<div class="line">${photo(p)}<div>${esc(p.name)}<br><b>${money(p.price)}</b></div><div class="qty"><button data-action="decrease:${p.id}">${icon(p.q===1?'trash-2':'minus',15)}</button>${p.q}<button data-action="increase:${p.id}">${icon('plus',15)}</button></div></div>`).join('')}
 <h3>Total · ${money(total())}</h3><button class="primary" data-action="checkout">Checkout ${icon('arrow-right',18)}</button>`:'<p>Your bag is empty.</p><button class="primary" data-action="home">Continue shopping</button>')
}
const field=(label,key,value='',type='text',required=true)=>`<label>${label}<input name="${key}" type="${type}" value="${esc(value)}" ${required?'required':''} ${type==='number'?'step=".001" min="0.001"':''}></label>`
function checkout(){
 modal('Checkout',`<p>Cash on delivery · ${money(total())}</p>${demo?'<p class="notice">Demo order only. Use sample details. Nothing will be shipped.</p>':''}<form id="checkout">${field('Full name','customer')}${field('Phone','phone','','tel')}${field('Shipping address, city and postal code','address')}<button class="primary">Place ${demo?'demo ':''}order</button></form>`)
}
async function place(e){
 e.preventDefault()
 const data={...Object.fromEntries(new FormData(e.target)),cart,currency,total:total()}
 e.submitter.disabled=true
 try{
 if(!demo)await api('order',data)
 cart={};set('bag',cart);counts()
 modal('Order received',`<p>${demo?'Demo complete. No order was sent or saved.':'Thank you! Your order is pending confirmation.'}</p><button class="primary" data-action="home">Continue shopping</button>`)
 }finally{e.submitter.disabled=false}
}
async function dashboard(t='Overview'){
 popup.close();tab=t;mode='Dashboard';query='';header();scrollTo(0,0)
 if(!admin)return signIn()
 main.innerHTML='<p>Loading dashboard…</p>'
 const result=await api('admin',{})
 if(mode!=='Dashboard'||!admin)return
 products=result.products;orders=result.orders;theme=result.design||defaults;header()
 const sales=orders.filter(o=>o.status==='Delivered'&&o.currency===currency).reduce((s,o)=>s+Math.round(o.total*1000),0)/1000
 main.innerHTML=`<section class="admin"><div class="row"><h2>Seller dashboard</h2><button class="link" data-action="password">Change password</button><button class="outline" data-action="signOut">Sign out</button></div>
 <div class="tabs">${['Overview','Products','Orders','Design'].map(n=>`<button class="${t===n?'active':''}" data-action="dashboard:${n}">${n}</button>`).join('')}</div>
 ${t==='Overview'?`<div class="stats"><div>Delivered sales (TND)<b>${money(sales)}</b></div><div>Orders<b>${orders.length}</b></div><div>Products<b>${products.length}</b></div></div><h3>Recent orders</h3>`:''}
 ${t==='Design'?'<div id="studio"></div>':t==='Products'?`<div class="row"><button class="outline" data-action="importer">${icon('upload',17)} Import CSV</button><button class="primary" data-action="edit">+ Add product</button></div>
 ${products.map(p=>`<div class="line">${photo(p)}<div><b>${esc(p.name)}</b><br>${esc(p.category)}</div>${money(p.price)}<button aria-label="Edit" data-action="edit:${p.id}">${icon('pencil',18)}</button><button aria-label="Remove" data-action="removeProduct:${p.id}">${icon('trash-2',18)}</button></div>`).join('')}`:
 orders.slice(0,t==='Overview'?5:orders.length).map(o=>`<div class="line"><div><b>${esc(o.customer)}</b> · ${new Date(o.date).toLocaleDateString()}<p>${esc(o.phone)} · ${esc(o.address)}</p>${o.items.map(i=>esc(i.name)+' × '+i.q).join(', ')}</div><b>${o.currency===currency?money(o.total):Number(o.total).toFixed(2)+' USD'}</b><select aria-label="Order status" data-status="${o.id}">${['Pending','Confirmed','Shipped','Delivered','Cancelled'].map(s=>`<option ${s===o.status?'selected':''}>${s}</option>`).join('')}</select></div>`).join('')||'<p>No orders yet.</p>'}
 </section>`
 if(t==='Design'){
 const {studio}=await import('./studio.js')
 if($('#studio'))studio({root:$('#studio'),theme,products,esc,api,toast,apply:value=>{theme=value;header()}})
 }
}
async function statusChange(id,status){
 await api('status',{id,status})
 dashboard(tab)
}
async function saveProducts(next){
 await api('products',next)
 products=next;dashboard('Products')
}
function removeProduct(id){if(confirm('Remove this product from the store?'))saveProducts(products.filter(p=>p.id!==id))}
function edit(id){
 const p=byId(id)||{}
 modal(id?'Edit product':'Add product',`<form>${field('Product name','name',p.name)}${field('Category','category',p.category)}${field('Price in TND','price',p.price,'number')}${field('Original price in TND (optional)','old',p.old||'','number',false)}${field('Image URL or upload','image',p.image)}<input id="productUpload" type="file" accept="image/png,image/jpeg,image/webp">${field('Description','description',p.description,'text',false)}<button class="primary">Save product</button><div role="alert"></div></form>`)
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
 const product=normalize(Object.fromEntries(new FormData(e.target)),id)
 await saveProducts(id?products.map(p=>p.id===id?product:p):[product,...products])
 }catch(err){$('dialog [role=alert]').textContent=err.message}
 }
}
function normalize(row,id=uid()){
 const {name,category,image,description}=row,price=Number(String(row.price).replace(',','.')),old=Number(String(row.old||0).replace(',','.'))
 if(!name?.trim()||!category?.trim()||!image||!validImage(image)||!validAmount(price)||price<=0||!validAmount(old))throw Error('Check name, category, TND prices with up to three decimal places and HTTPS image URL.')
 return {id,name:name.trim(),category:category.trim(),image,description,price,old}
}
async function importer(){
 if(!window.Papa)await new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='/csv.js';script.onload=resolve;script.onerror=()=>reject(Error('CSV importer unavailable'))
  document.head.append(script)
 })

 modal('Import products',`<p>Choose a CSV from Ecomness or another supplier. Use a header row, prices in TND and public HTTPS image links. Products will be added to your catalog.</p><input id="file" type="file" accept=".csv"><form id="mapping"></form><p role="alert"></p>`)
 $('#file').onchange=e=>{
 if(!e.target.files[0])return
 $('#mapping').innerHTML=''
 Papa.parse(e.target.files[0],{header:true,skipEmptyLines:'greedy',complete:r=>{
 const columns=r.meta.fields,alert=$('dialog [role=alert]')
 if(r.errors.length||!r.data.length){alert.textContent='Check the CSV format and header row.';return}
 alert.textContent=''
 const map={name:/name|title/i,category:/categor/i,price:/^price|sale price|selling price/i,image:/image|photo/i,old:/original|compare/i,description:/description/i}
 $('#mapping').innerHTML=Object.entries(map).map(([key,regex])=>`<label>${key==='old'?'Original price in TND (optional)':key==='description'?'Description (optional)':key}<select name="${key}" ${['old','description'].includes(key)?'':'required'}><option value="">Choose column</option>${columns.map(c=>`<option ${regex.test(c)?'selected':''}>${esc(c)}</option>`).join('')}</select></label>`).join('')+`<button class="primary">Import ${r.data.length} products</button>`
 $('#mapping').onsubmit=async ev=>{
 ev.preventDefault();let line=1
 try{
 const pairs=[...new FormData(ev.target)]
 const added=r.data.map(row=>{line++;return normalize(Object.fromEntries(pairs.map(([key,col])=>[key,col?row[col]?.trim():''])))})
 await saveProducts([...added,...products])
 }catch(err){alert.textContent='Row '+line+' · '+err.message}
 }
 }})
 }
}
function route(){if(location.hash==='#dashboard')dashboard();else if(mode==='Dashboard')home()}
window.onhashchange=route
window.addEventListener('scroll',()=>$('#hero')?.style.setProperty('--scroll',Math.min(scrollY*.105,48)+'px'),{passive:true})
api('store').then(data=>{
 demo=data.demo;products=data.products;admin=data.admin;theme=data.design||defaults
 if(window!==parent&&location.search==='?designer'){
 admin=false
 window.renderDraft=(value,index)=>{theme=value;slide=index;shop()}
 parent.postMessage('designer-ready',location.origin)
 }
 if(location.hash==='#dashboard')dashboard();else shop()
})
async function signOut(){
 await api('logout',{})
 history.replaceState(null,'','/')
 location.reload()
}
function signIn(change=false){
 popup.close();header()
 main.innerHTML=`<section class="login"><div><div class="full-logo">${logo()}</div><h2>${change?'Change password':'Admin sign-in'}</h2>
 <form method="post" id="loginForm">
 <label>Email<input name="email" type="email" autocomplete="username" required></label>
 <label>Current password<input name="password" type="password" autocomplete="current-password" maxlength="256" required></label>
 <div id="newFields"></div>
 <span role="status" id="loginMsg"></span>
 <button class="primary">Sign in</button></form>
 <button class="link" data-action="home">Return to store</button></div></section>`
 const form=$('#loginForm'),msg=$('#loginMsg')
 function askPassword(){
  $('#newFields').innerHTML='<label>New password (12–256 characters)<input name="newPassword" autocomplete="new-password" type="password" minlength="12" maxlength="256" required></label><label>Confirm new password<input name="repeat" autocomplete="new-password" type="password" required></label>'
  form.querySelector('button').textContent='Save password and sign in'
  msg.textContent='Choose a unique password for this store.'
 }
 if(change)askPassword()
 form.onsubmit=async e=>{
  e.preventDefault()
  const {email,password,newPassword,repeat}=Object.fromEntries(new FormData(form))
  if(newPassword!==repeat){msg.textContent='New passwords do not match.';return}
  e.submitter.disabled=true
  try{
   const result=await api('login',{email,password,newPassword})
   if(result.changeRequired){askPassword();form.elements.newPassword.focus();return}
   location.reload()
  }catch(error){msg.textContent=error.message}
  finally{e.submitter.disabled=false}
 }
}
window.addEventListener('pageshow',e=>{if(e.persisted&&mode==='Dashboard')location.reload()})
const actions={
 catalog:()=>$('#catalog').scrollIntoView(),
 home,Shop:home,Categories:chooseCategory,Deals:()=>browse('Deals'),chooseCategory,
 close:()=>popup.close(),admin:()=>{popup.close();location.hash='dashboard'},
 password:()=>signIn(true),category:i=>browse('Categories',categories()[i]),
 increase:id=>{add(id);bag()},decrease:id=>{add(id,-1);bag()},
 add:id=>add(id),hero:i=>hero(Number(i)),browse:m=>browse(m),detail,like,
 dashboard,edit,removeProduct,bag,checkout,menu,signOut,importer,top:()=>scrollTo(0,0)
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
 if(target.dataset.status)statusChange(target.dataset.status,target.value)
})
document.addEventListener('submit',e=>{if(e.target.id==='checkout')place(e)})
