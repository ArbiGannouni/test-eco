const template=`<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="preload" href="/inter.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/api/store" as="fetch" crossorigin><link rel="icon" type="image/svg+xml" href="/velnori-mark.svg"><meta property="og:site_name" content="Velnori"><title>Velnori — Les essentiels du quotidien</title><link rel="stylesheet" href="/style.css"><meta name="description" content="Découvrez les accessoires pour la maison, la cuisine et le quotidien sur Velnori. Livraison en Tunisie et paiement à la réception."><meta property="og:title" content="Velnori — Les essentiels du quotidien"><meta property="og:url" content="https://velnori.me/"><meta property="og:type" content="website"><meta property="og:locale" content="fr_TN"><meta property="og:image" content="https://velnori.me/api/img-6ef07a46-6c7f-4476-8cc6-23c2a494921b"><meta name="twitter:card" content="summary_large_image"><meta property="og:description" content="Découvrez les accessoires pour la maison, la cuisine et le quotidien sur Velnori. Livraison en Tunisie et paiement à la réception."><link rel="canonical" href="https://velnori.me/"></head>
<body><header><div class="wrap" id="bar"></div></header>
<main class="wrap" id="main"><section class="store-loader">
 <div role="status" aria-label="Chargement de Velnori">
  <img src="/velnori-mark.svg" width="108" height="77" alt="" fetchpriority="high">
  <img src="/velnori-wordmark.svg" width="158" height="47" alt="Velnori" fetchpriority="high">
  <span class="load-track" aria-hidden="true"></span>
 </div>
 <a href="" class="load-retry">Chargement trop long ? Réessayer</a>
 <noscript>Activez JavaScript pour consulter le catalogue et commander.</noscript>
</section></main>
<footer class="wrap"><div id="links"></div><span id="copyright">© 2026 Velnori</span> <button data-action="top">Retour en haut ↑</button></footer>
<dialog id="popup"></dialog><div role="status" id="toast"></div>
<script type="module" src="/app.js"></script></body></html>
`
import {validImage} from './public/design.js'

const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function productPage(res,product){
 const origin='https://velnori.me'
 res.writeHead(product?200:404,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
 if(!product)return res.end('<html lang="fr"><meta charset="utf-8"><title>Produit indisponible</title><p>Ce produit est indisponible.</p><a href="/">Retour à la boutique</a></html>')
 const url=origin+'/produit/'+encodeURIComponent(product.id)
 const title=escape(product.name+' · Velnori')
 const desc=escape((product.description||product.name).slice(0,190))
 const src=new URL(product.image&&validImage(product.image)?product.image:'/placeholder.svg',origin).href
 const image=escape(src)
 const structured={
  '@context':'https://schema.org','@type':'Product',name:product.name,url,
  image:[src,...(product.gallery||[]).filter(path=>path&&validImage(path)).map(path=>new URL(path,origin).href)],
  description:product.description||product.name,sku:product.sku||undefined,
  offers:{'@type':'Offer',url,price:product.price.toFixed(3),priceCurrency:'TND',
   availability:product.stock==null?undefined:'https://schema.org/'+(product.stock?'InStock':'OutOfStock')}
 }
 const json=JSON.stringify(structured).replaceAll('<','\\u003c')
 res.end(template.replace('</head>',()=>'<script type="application/ld+json">'+json+'</script></head>').replace(/<title>.*?<\/title>/,()=>'<title>'+title+'</title>')
  .replace(/(<meta (?:property|name)="(og:title|description|og:description|og:url|og:image|og:type)" content=")[^"]*"/g,
   (_,prefix,key)=>prefix+({'og:title':title,description:desc,'og:description':desc,'og:url':url,'og:image':image,'og:type':'product'})[key]+'"')
  .replace(/<link rel="canonical"[^>]+>/,()=>'<link rel="canonical" href="'+url+'">'))
}

export function sitemap(res,products){
 const paths=['/',...products.filter(p=>!p.archived).map(p=>'/produit/'+encodeURIComponent(p.id))]
 res.writeHead(200,{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=300'})
 res.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+
 paths.map(path=>'<url><loc>https://velnori.me'+escape(path)+'</loc></url>').join('')+'</urlset>')
}
