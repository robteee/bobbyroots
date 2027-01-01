import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
const read=p=>readFileSync(p,'utf8');
const login=read('dist/index.html'),loader=read('dist/unlock.js'),tree=read('dist/tree-v4.js');
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
assert.equal(sha('dist/tokens.css'),'0abc372d85440946d12b1650d372baf9b24f4861bc6d3d8eb436060a60ad7055');
assert.equal(sha('dist/product-ui.css'),'54cacbbac8c4971906493d747ddaa0807746058ec7bd38594d026f2d755055a1');
assert.equal(sha('dist/footer.css'),'e128fd4f1604146f1702bda1c96e5d5ddbb73ab0df0405d698ab175ff43b9415');
for(const id of ['login','username','password','show','message'])assert.equal((login.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
assert.match(login,/class="primary unlock"/);
assert.match(login,/id="password"[^>]+type="password"[^>]+required/);
assert.match(login,/id="show"[^>]+aria-pressed="false"/);
assert.match(login,/id="message"[^>]+aria-live="polite"/);
assert(login.indexOf('href="tokens.css"')<login.indexOf('href="product-ui.css"'));
assert(login.indexOf('href="product-ui.css"')<login.indexOf('href="login.css"'));
assert.match(loader,/classList.remove\('product-app','br-login'\)/);
assert.match(loader,/classList.add\('br-archive'\)/);
assert.match(loader,/\['tokens.css','product-ui.css','archive-ui.css'\]/);
assert.match(loader,/aria-busy/);
assert.match(tree,/data-br-root/);
assert.match(tree,/br-legend-partner/);
assert.match(read('dist/archive-ui.css'),/prefers-reduced-motion/);
assert.match(read('dist/product-ui.css'),/prefers-reduced-motion/);
// Exercise the actual login show/hide and rejected username handler without a browser.
const input={type:'password',value:'synthetic',focus(){this.focused=true}};
const toggle={setAttribute(name,v){this[name]=v}};
const msg={dataset:{}},btn={},form={querySelector:()=>btn,setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},addEventListener(_,fn){this.submit=fn}};
const context={window:{isSecureContext:true},crypto:{subtle:{}},TextEncoder,TextDecoder,document:{getElementById:id=>({login:form,password:input,show:toggle,message:msg,username:{value:'not-family'}}[id])}};
vm.runInNewContext(loader,context);
toggle.onclick();assert.equal(input.type,'text');assert.equal(toggle['aria-pressed'],'true');
toggle.onclick();assert.equal(input.type,'password');assert.equal(toggle['aria-pressed'],'false');
await form.submit({preventDefault(){}});
assert.equal(msg.dataset.state,'error');assert.equal(input.value,'');assert.equal(btn.disabled,false);assert(input.focused);assert.equal(form['aria-busy'],undefined);
// Check generated offline preview uses only fictional data and embedded scripts, no production ciphertext.
const tmp=mkdtempSync(join(tmpdir(),'bobbyroots-ui-'));
try{
  const path=join(tmp,'preview.html');
  execFileSync(process.execPath,['scripts/build-ui-preview.mjs',path]);
  const h=read(path),cipher=JSON.parse(read('dist/archive.json')).ciphertext;
  assert.match(h,/fictional records only/);assert.match(h,/Morgan Ellis/);
  assert(!h.includes(cipher));assert(!h.includes('src="unlock.js"'));assert(!h.includes('href="product-ui.css"'));
  for(const match of h.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);
}finally{rmSync(tmp,{recursive:true,force:true})}
console.log('PASS: shared UI asset hashes, login contract/error recovery, scoped tree styles and synthetic preview isolation/syntax');
