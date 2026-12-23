// Only read Vercel's geolocation headers. Don't retain IP addresses or coordinates.
const cityPattern=/^[\p{L}\p{M} .’'()-]{1,72}$/u
export function locationKey(headers={}){
 const country=headers['x-vercel-ip-country']
 if(typeof country!=='string'||!/^[A-Z]{2}$/.test(country))return 'ZZ/-'
 let city=''
 try{city=decodeURIComponent(String(headers['x-vercel-ip-city']||'').replaceAll('+',' ')).normalize().trim()}catch{}
 return country+'/'+(cityPattern.test(city)?city:'-')
}
export function validLocationMetric(key){
 const [date,type,country,city,...extra]=key.split('/')
 return /^\d{4}-\d\d-\d\d$/.test(date)&&type==='geo'&&/^[A-Z]{2}$/.test(country)&&!!city&&cityPattern.test(city)&&!extra.length
}
