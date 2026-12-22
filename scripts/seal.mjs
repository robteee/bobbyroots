import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {randomBytes,pbkdf2Sync,createCipheriv} from 'node:crypto';
const [source, passwordFile]=process.argv.slice(2);
if(!source || !passwordFile) throw Error('Usage: node scripts/seal.mjs /path/to/original/dist /path/to/private-password-file');
const password=readFileSync(passwordFile,'utf8').trim();
if(password.length<24) throw Error('Use a high-entropy password of at least 24 characters');
const files={};
function walk(dir,prefix=''){for(const name of readdirSync(dir)){const path=join(dir,name), rel=prefix+name;if(statSync(path).isDirectory())walk(path,rel+'/');else files[rel]=readFileSync(path).toString('base64');}}
walk(source);
const salt=randomBytes(32),iv=randomBytes(12),iterations=600000;
const key=pbkdf2Sync(password,salt,iterations,32,'sha256');
const cipher=createCipheriv('aes-256-gcm',key,iv);
cipher.setAAD(Buffer.from('bobbyroots/archive/v1'));
const ciphertext=Buffer.concat([cipher.update(JSON.stringify(files),'utf8'),cipher.final(),cipher.getAuthTag()]);
writeFileSync(new URL('../dist/archive.json',import.meta.url),JSON.stringify({version:1,kdf:'PBKDF2-SHA256',iterations,salt:salt.toString('base64'),iv:iv.toString('base64'),ciphertext:ciphertext.toString('base64')}));
key.fill(0);
console.log('Encrypted '+Object.keys(files).length+' files.');
