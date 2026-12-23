import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import handler from './handler.mjs'
import config from './vercel.json' with {type:'json'}
import {gzipSync} from 'node:zlib'
const compressed=new Map()
http.createServer(async(req,res)=>{
 for(const {key,value} of config.headers[0].headers)res.setHeader(key,value)
 try{
 const url=new URL(req.url,'http://localhost').pathname
 if(url==='/sitemap.xml'||url.startsWith('/api/')||url.startsWith('/produit/'))return await handler(req,res)
 const file=path.resolve('public','.'+(url.endsWith('/')?url+'index.html':url))
 if(!file.startsWith(path.resolve('public')+'/')||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({'.webmanifest':'application/manifest+json','.txt':'text/plain','.mp4':'video/mp4','.mp3':'audio/mpeg','.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'})[path.extname(file)]||'application/json')
 const stat=fs.statSync(file)
 const etag='"'+stat.size+'-'+stat.mtimeMs+'"'
 res.setHeader('ETag',etag)
 const image=/^\/(images|thumbs)\//.test(url)
 res.setHeader('Cache-Control',image?'public,max-age=86400':'no-cache')
 res.setHeader('Vary','Accept-Encoding')
 if(req.headers['if-none-match']===etag){res.writeHead(304);res.end();return}
 if(/\.(js|css|svg|json|html)$/.test(url)&&/\bgzip\b/.test(req.headers['accept-encoding']||'')){
   if(compressed.get(file)?.etag!==etag)compressed.set(file,{etag,data:gzipSync(fs.readFileSync(file))})
   res.setHeader('Content-Encoding','gzip')
   return res.end(compressed.get(file).data)
 }
 fs.createReadStream(file).pipe(res)
 }catch{res.writeHead(400);res.end()}
}).listen(Number(process.env.PORT||3000),'0.0.0.0')
