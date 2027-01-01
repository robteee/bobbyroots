/* Optional browser smoke checks: requires an already-installed Chrome/Chromium.
   No packages, private data, production credentials or network services are used. */
import {readFileSync,writeFileSync,mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const browser=process.env.BROWSER_BIN;
if(!browser)throw Error('Set BROWSER_BIN to an installed Chrome or Chromium binary.');
const tmp=mkdtempSync(join(tmpdir(),'bobbyroots-browser-'));
const output=resolve(process.argv[2]||'ui-review-screenshots');
mkdirSync(output,{recursive:true});
const args=['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-networking','--no-first-run'];
function run(path,dims,extras){
  const profile=mkdtempSync(join(tmp,'profile-'));
  return execFileSync(browser,[...args,'--user-data-dir='+profile,'--window-size='+dims,'--virtual-time-budget=3000',...extras,pathToFileURL(path).href],{encoding:'utf8',maxBuffer:5*1024*1024,timeout:30000});
}
try{
  const preview=join(tmp,'preview.html');
  execFileSync(process.execPath,['scripts/build-ui-preview.mjs',preview]);
  const base=readFileSync(preview,'utf8');
  const smoke=join(tmp,'smoke.html');
  const script=`<script>
  window.addEventListener('load',()=>{
    const check=(x,message)=>{if(!x)throw Error(message)};
    try{
      check(document.documentElement.scrollWidth<=window.innerWidth+1,'workspace overflow at start');
      check(!!document.querySelector('.br-family-node[data-br-root]'),'direct workspace opened');
      document.getElementById('archiveLock').click();
      check(document.getElementById('signin-preview').open,'sign-in design dialog');
      const toggle=document.getElementById('show'),password=document.getElementById('password');
      const action=document.querySelector('.unlock'),cta=getComputedStyle(action);
      check(cta.backgroundColor==='rgb(30, 229, 154)','primary button must have green fill');
      check(cta.color==='rgb(11, 13, 16)','primary button text contrast');
      check(action.getBoundingClientRect().height>=44,'primary button tap target');
      toggle.click();check(password.type==='text','show password');toggle.click();check(password.type==='password','hide password');
      document.querySelector('.unlock').click();
      check(!!document.querySelector('.br-family-node[data-br-root]'),'family chart rendered');
      check(document.querySelectorAll('.br-family-node').length>3,'synthetic family chart');
      check(getComputedStyle(document.querySelector('.br-family-node[data-br-root] rect')).stroke==='rgb(30, 229, 154)','focus node accent');
      const chart=document.getElementById('chartScroll');
      check(chart.clientWidth>0&&chart.scrollWidth>chart.clientWidth,'pan canvas');
      document.querySelector('[data-zoom="fit"]').click();
      check(!!document.querySelector('.br-family-node[data-br-root]'),'fit redraw');
      document.querySelector('[data-select="b"]').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
      check(document.querySelector('.profile h2').textContent==='Daniel Ellis','keyboard selection');
      document.querySelector('[data-br-link]').click();
      check(document.getElementById('modal').open,'relationship dialog');
      check(!!document.getElementById('brRelationshipForm'),'relationship form');
      document.getElementById('demo-close').click();
      check(!document.getElementById('modal').open,'close dialog');
      check(document.documentElement.scrollWidth<=window.innerWidth+1,'workspace overflow');
      document.body.dataset.smoke='pass';
    }catch(error){ document.body.dataset.smoke='fail';document.body.dataset.reason=error.message; }
  });
  </script>`;
  writeFileSync(smoke,base.replace('</body>',script+'</body>'));
  const login=join(tmp,'login.html');
  writeFileSync(login,base.replace('</body>','<script>window.addEventListener("load",()=>document.getElementById("archiveLock").click())</script></body>'));
  for(const [name,dims] of [['desktop','1440,900'],['mobile','390,844']]){
    const dom=run(smoke,dims,['--dump-dom','--force-prefers-reduced-motion']);
    assert.match(dom,/<body[^>]+data-smoke="pass"/,name+' smoke: '+(dom.match(/data-reason="[^"]+"/)||['unknown'])[0]);
    run(login,dims,['--screenshot='+join(output,name+'-login.png')]);
    run(preview,dims,['--screenshot='+join(output,name+'-family.png')]);
    console.log('PASS '+name+': login, family render, keyboard selection, fit, relationship dialog, no page overflow');
  }
}finally{rmSync(tmp,{recursive:true,force:true})}
