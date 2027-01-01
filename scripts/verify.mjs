import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const allowed=['.nojekyll','CNAME','archive.json','archive-ui.css','bobbyroots.png','favicon.png','footer.css','index.html','login.css','product-ui.css','robots.txt','tokens.css','unlock.js','tree-v4.js'];
assert.deepEqual(readdirSync('dist').sort(),allowed.sort());
// Only the specifically approved public branding assets are permitted.
for(const file of ['bobbyroots.png','favicon.png']){
  assert.equal(readFileSync(`dist/${file}`).subarray(0,8).toString('hex'),'89504e470d0a1a0a',`${file} must be a PNG`);
}
const p=JSON.parse(readFileSync('dist/archive.json','utf8'));
assert.equal(p.version,1);assert.equal(p.kdf,'PBKDF2-SHA256');assert.equal(p.iterations,600000);
assert.equal(Buffer.from(p.salt,'base64').length,32);assert.equal(Buffer.from(p.iv,'base64').length,12);assert.ok(Buffer.from(p.ciphertext,'base64').length>16);
execFileSync(process.execPath,['--check','dist/unlock.js']);
execFileSync(process.execPath,['--check','dist/tree-v4.js']);
execFileSync(process.execPath,['scripts/test-tree.cjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/test-ui.mjs'],{stdio:'inherit'});
assert.equal(readFileSync('dist/CNAME','utf8').trim(),'bobbyroots.robholdings.com');
console.log('Encrypted-only deployment allowlist and syntax passed.');
