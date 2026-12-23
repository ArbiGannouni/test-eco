import {readFileSync} from 'node:fs'
const template=readFileSync(new URL('./public/index.html',import.meta.url),'utf8')
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function productPage(res,product){
 const origin='https://velnori.vercel.app'
 res.writeHead(product?200:404,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
 if(!product)return res.end('<html lang="fr"><meta charset="utf-8"><title>Produit indisponible</title><p>Ce produit est indisponible.</p><a href="/">Retour à la boutique</a></html>')
 const url=origin+'/produit/'+product.id
 const title=escape(product.name+' · Velnori')
 const desc=escape((product.description||product.name).slice(0,190))
 const image=escape(new URL(product.image,origin).href)
 res.end(template.replace(/<title>.*?<\/title>/,()=>'<title>'+title+'</title>')
  .replace(/(<meta (?:property|name)="(og:title|description|og:description|og:url|og:image|og:type)" content=")[^"]*"/g,
   (_,prefix,key)=>prefix+({'og:title':title,description:desc,'og:description':desc,'og:url':url,'og:image':image,'og:type':'product'})[key]+'"')
  .replace(/<link rel="canonical"[^>]+>/,()=>'<link rel="canonical" href="'+url+'">'))
}
