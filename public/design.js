export const fonts={Inter:'Inter, Arial, sans-serif',Classic:'Georgia, serif',Modern:'Arial, sans-serif',Rounded:'"Trebuchet MS", sans-serif',Mono:'monospace'}
export const layouts=['Product','Side photo','Full background']
export const blankSlide={product:'',first:'Nouveautés',second:'',subtitle:'',badge:'SÉLECTION',button:'Découvrir',image:'',layout:'Side photo',start:'#f3f1ff',end:'#b4a2f7',ink:'#181720',price:true,rings:true,focus:50}
export const bannerIntervals=[0,3,5,7,10]
export const defaults={
 name:'Velnori',logo:'',icon:'',title:'Les essentiels du quotidien',announcement:'',footer:'© 2026 Velnori',
 accent:'#6944ec',background:'#ffffff',ink:'#181720',surface:'#f5f5f7',button:'#181720',buttonText:'#ffffff',
 font:'Inter',radius:19,columns:4,heading:'Tendances du moment',showBanner:true,bannerInterval:5,showCategories:true,showDiscounts:true,motion:true,
 categories:[],
 slides:[
 {...blankSlide,product:'101',first:'Big sound.',second:'Zero noise.',subtitle:'Apple AirPods Max in Silver',badge:'OFFRE DU JOUR',layout:'Product'},
 {...blankSlide,product:'91',first:'Step up.',second:'Stand out.',badge:'OFFRE DU JOUR',layout:'Product',start:'#fff5ec',end:'#ffc6b3'},
 {...blankSlide,product:'10',first:'In full',second:'bloom.',badge:'OFFRE DU JOUR',layout:'Product',start:'#fff1f7',end:'#efaeca'}
 ]
}
export function validImage(s){
 return typeof s==='string'&&s.length<2049&&(!s||/^https:\/\/[^\s"<>]+$/i.test(s)||/^\/api\/img-[a-f0-9-]{36}$/.test(s)||/^\/images\/[\w-]+\.webp$/.test(s))
}
export function validDesign(d){
 function check(v,model){
  return v && Object.keys(v).every(k=>Object.hasOwn(model,k))&&Object.entries(model).every(([k,sample])=>{
    const value=v[k]
    if(Array.isArray(sample))return Array.isArray(value)
    if(typeof value!==typeof sample)return false
    if(typeof value!=='string')return true
    if(['image','logo','icon'].includes(k))return validImage(value)
    return sample.startsWith('#')?/^#[\da-f]{6}$/i.test(value):value.length<=160
  })
 }
 if(!d||typeof d!=='object'||Array.isArray(d))return false
 const interval=Object.hasOwn(d,'bannerInterval')?d.bannerInterval:defaults.bannerInterval
 return bannerIntervals.includes(interval)&&check({bannerInterval:interval,...d},defaults)&&d.name.trim()&&Object.hasOwn(fonts,d.font)&&[2,3,4,5].includes(d.columns)&&d.radius>=0&&d.radius<=36&&
 d.categories.length<=100&&d.categories.every(c=>check(c,{name:'',image:''}))&&
 d.slides.length<=12&&d.slides.every(s=>check(s,blankSlide)&&layouts.includes(s.layout)&&s.focus>=0&&s.focus<=100&&/^[\w-]*$/.test(s.product))
}
