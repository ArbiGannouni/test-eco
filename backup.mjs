// Usage: node backup.mjs fichier.zip.enc sortie.zip
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createDecipheriv,pbkdf2Sync} from 'node:crypto'
import {createInterface} from 'node:readline/promises'
const [input,output]=process.argv.slice(2)
if(!output||!process.stdin.isTTY)throw Error('Utilisation dans un terminal : node backup.mjs sauvegarde.zip.enc sortie.zip')
const data=fs.readFileSync(input)
const rl=createInterface({input:process.stdin,terminal:false})
let pass
process.stdout.write('Mot de passe de sauvegarde : ')
try{
 execFileSync('stty',['-echo'],{stdio:'inherit'})
 pass=await rl.question('')
}finally{execFileSync('stty',['echo'],{stdio:'inherit'});rl.close();console.log()}
const key=pbkdf2Sync(pass,data.subarray(0,16),600000,32,'sha256')
const decipher=createDecipheriv('aes-256-gcm',key,data.subarray(16,28))
decipher.setAuthTag(data.subarray(-16))
fs.writeFileSync(output,Buffer.concat([decipher.update(data.subarray(28,-16)),decipher.final()]),{flag:'wx',mode:0o600})
