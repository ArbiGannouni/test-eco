import {defaults,fonts,layouts,blankSlide,validDesign} from './design.js'

export async function upload(file,api){
 if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>15000000)throw Error('Choose a PNG, JPEG or WebP under 15 MB.')
 const bitmap=await createImageBitmap(file)
 const ratio=Math.min(1,2000/bitmap.width,1400/bitmap.height)
 const canvas=document.createElement('canvas')
 canvas.width=Math.max(1,Math.round(bitmap.width*ratio))
 canvas.height=Math.max(1,Math.round(bitmap.height*ratio))
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
 bitmap.close()
 const data=canvas.toDataURL('image/webp',.88)
 if(!data.startsWith('data:image/webp;')||data.length>3900000)throw Error('Try a smaller image or use an HTTPS link.')
 return (await api('upload',{data:data.split(',')[1]})).url
}

export function studio({root,theme,products,esc,api,toast,apply}){
 const key='velnori-draft'
 let draft=structuredClone(theme),index=0,panel='Banners',mobile=false,dirty=false
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(saved&&validDesign(saved)){draft=saved;dirty=true}
 }catch{}
 root.innerHTML=`<div class="tools"><div><strong>Store design</strong><span id="state" role="status"></span></div>
 <button data-do="discard">Discard</button><button data-do="publish" class="primary">Publish changes</button></div>
 <div class="studioLayout"><section class="controls"><select aria-label="Edit section" id="section">${['Banners','Brand & text','Colors & style','Layout','Categories'].map(s=>'<option>'+s+'</option>').join('')}</select><div id="fields"></div></section>
 <section class="viewer"><div class="devices"><button data-do="desktop" class="active">Desktop</button><button data-do="mobile">Mobile</button></div>
 <div class="stage"><iframe title="Store preview" src="/?designer" tabindex="-1"></iframe></div>
 <button class="reset" data-do="reset">Restore original design</button></section></div>`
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
  if(!validDesign(draft)){state.textContent='Check links and required fields';return}
  try{localStorage.setItem(key,JSON.stringify(draft));state.textContent='Draft saved on this device'}catch{state.textContent='Unpublished'}
  preview()
 }
 const input=(obj,k,label,type='text',max=100)=>`<label>${label}<input data-field="${k}" type="${type}" value="${esc(obj[k])}" maxlength="${max}"></label>`
 const toggle=(obj,k,label)=>`<label class="toggle"><input data-field="${k}" type="checkbox" ${obj[k]?'checked':''}>${label}</label>`
 const options=(obj,k,label,values)=>`<label>${label}<select data-field="${k}">${values.map(item=>{
 const [v,t]=Array.isArray(item)?item:[item,item]
 return `<option value="${esc(v)}" ${obj[k]==v?'selected':''}>${esc(t)}</option>`
 }).join('')}</select></label>`
 const image=(obj,k,label)=>`<div class="asset">${input(obj,k,label,'text',2048)}<div>${obj[k]?`<img alt="" src="${esc(obj[k])}">`:''}<label class="pick">Upload picture<input type="file" accept="image/png,image/jpeg,image/webp" data-upload="${k}"></label><button data-clear="${k}">Clear</button></div></div>`
 function draw(){
 const s=draft.slides[index]
 if(panel==='Banners'){
 fields.innerHTML=`<div class="strip">${draft.slides.map((_,i)=>`<button data-index="${i}" class="${index===i?'chosen':''}">${i+1}</button>`).join('')}<button data-do="add" ${draft.slides.length>=12?'disabled':''}>+ Add</button></div>`+
 (!s?'<p>Add a banner to start.</p>':
 `<div class="strip"><button data-do="prev" ${index?'':'disabled'}>← Earlier</button><button data-do="next" ${index<draft.slides.length-1?'':'disabled'}>Later →</button><button data-do="remove">Remove</button></div>`+
 image(s,'image','Banner image · HTTPS link or upload')+
 options(s,'layout','Picture layout',layouts)+
 '<label>Image position<input data-field="focus" type="range" min="0" max="100" value="'+s.focus+'"></label>'+
 options(s,'product','Button destination',[['','All products'],...products.map(p=>[p.id,p.name])])+
 input(s,'first','Headline', 'text',24)+input(s,'second','Accent line','text',24)+input(s,'subtitle','Subtitle','text',60)+input(s,'badge','Top label','text',28)+input(s,'button','Button text','text',23)+
 '<div class="swatches">'+input(s,'start','Gradient start','color')+input(s,'end','Gradient end','color')+input(s,'ink','Text','color')+'</div>'+
 toggle(s,'price','Show product price')+toggle(s,'rings','Show background rings'))
 }else if(panel==='Brand & text'){
 fields.innerHTML=input(draft,'name','Store name','text',35)+image(draft,'logo','Store logo')+image(draft,'icon','Browser icon')+input(draft,'title','Browser title')+input(draft,'announcement','Announcement bar')+input(draft,'heading','Products heading','text',42)+input(draft,'footer','Footer')
 }else if(panel==='Colors & style'){
 fields.innerHTML=options(draft,'font','Typeface',Object.keys(fonts))+'<div class="swatches">'+[['accent','Accent'],['background','Page'],['ink','Text'],['surface','Cards'],['button','Button'],['buttonText','Button text']].map(([k,t])=>input(draft,k,t,'color')).join('')+'</div><label>Rounded corners<input data-field="radius" type="range" value="'+draft.radius+'" min="0" max="36"></label>'
 }else if(panel==='Layout'){
 fields.innerHTML=options(draft,'columns','Desktop products per row',[2,3,4,5])+toggle(draft,'showBanner','Show banners')+toggle(draft,'showCategories','Show category tiles')+toggle(draft,'showDiscounts','Show discount badges')+toggle(draft,'motion','Enable scroll effects')
 }else{
 fields.innerHTML=[...new Set(products.map(p=>p.category))].slice(0,100).map((name,i)=>`<section data-cat="${esc(name)}">${image(draft.categories.find(c=>c.name===name)||{image:''},'image',esc(name))}</section>`).join('')
 }
 fields.scrollTop=0
 }
 function target(el){
 const section=el.closest('[data-cat]')
 if(!section)return panel==='Banners'?draft.slides[index]:draft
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
 if(k==='image'&&panel==='Banners'&&obj.image&&obj.layout==='Product'){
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
 state.textContent='Uploading…'
 root.inert=true
 try{
 obj[k]=await upload(el.files[0],api)
 if(panel==='Banners'&&obj.layout==='Product')obj.layout='Side photo'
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
 if(!validDesign(draft)){state.textContent='Check the store name and image links.';return}
 root.inert=true
 try{
 await api('design',draft)
 theme=structuredClone(draft);apply(theme)
 localStorage.removeItem(key);dirty=false;state.textContent='Published';toast('Store design published')
 }catch(err){state.textContent=err.message}
 finally{root.inert=false}
 return
 }else if(action==='discard'){
 if(dirty&&!confirm('Discard all unpublished design changes?'))return
 draft=structuredClone(theme);localStorage.removeItem(key);dirty=false;index=0;draw();preview();state.textContent='Published design';return
 }else if(action==='reset'){
 if(!confirm('Replace your draft with the original Velnori design?'))return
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
 state.textContent=dirty?'Draft restored':'Published design'
 draw();resize();preview()
}
