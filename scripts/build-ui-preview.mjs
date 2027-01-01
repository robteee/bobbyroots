import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import vm from 'node:vm';
const read=p=>readFileSync(p,'utf8');
const style=['tokens.css','product-ui.css','footer.css','login.css','archive-ui.css'].map(p=>read('dist/'+p)).join('\n');
const icon='data:image/png;base64,'+readFileSync('dist/favicon.png').toString('base64');
const source=read('dist/index.html');
const login=source.match(/<main class="login">([\s\S]*?)<\/main>/)[1]
 .replace('src="favicon.png"', 'src="'+icon+'"')
 .replace('Sign in with the shared family credentials to access the tree and records.','This preview contains fictional records only. Do not enter your real family password.')
 .replace('value="family"','value="family" readonly')
 .replace('autocomplete="current-password" required','autocomplete="off" required readonly value="sample-preview"')
 .replace('Unlock archive</button>','Return to sample archive</button>');
const fixture=read('scripts/ui-preview-fixture.js'),extension=read('dist/tree-v4.js');
const demoStyle=read('scripts/ui-preview.css');
// Render the initial chart and profile using the real family extension at build time.
// This preserves a meaningful, visible preview in viewers that block browser JS.
const stub={document:{getElementById:()=>({}),addEventListener:()=>{},createElement:()=>({}),head:{append:()=>{}}},structuredClone};
vm.createContext(stub);
vm.runInContext(fixture,stub);
const staticExt=extension.replace(/  render\(\);\n\}\)\(\);\s*$/,'  globalThis.staticPreview={chart:familyChart(),profile:details(root)};\n})();');
vm.runInContext(staticExt,stub);
if(!stub.staticPreview?.chart||!stub.staticPreview?.profile) throw new Error('Static preview render failed');
const {chart,profile}=stub.staticPreview;
const staticWorkspace='<div class="dashboard"><section class="tree-panel"><div class="panel-header"><div><h3>Extended family</h3><p class="desc">Parents, siblings, partners, children and cousins through shared relatives</p></div><div class="segment"><button class="selected">Family</button></div></div><div class="tree-controls"><label for="generations">Depth</label><select id="generations"><option>2 relationship steps</option></select><button aria-label="Zoom out">−</button><button aria-label="Zoom in">+</button><button>Fit chart</button></div><div id="chartScroll" class="visual-shell"><div class="zoom-chart static-chart">'+chart+'</div></div><div class="br-family-legend"><span><i class="br-legend-line"></i>Parent / child</span><span><i class="br-legend-line br-legend-partner"></i>Partner</span><span><i class="br-legend-focus"></i>Focus person</span></div><p class="chart-caption">The initial tree is available even if your viewer blocks JavaScript. Open in Chrome or Edge for interactive controls.</p></section><aside class="profile">'+profile+'</aside></div>';
const markup='<header class="demo-banner"><strong>Bobby<span>Roots</span></strong><span>UI preview · fictional data · edits never touch the real archive</span><button id="archiveLock">Sign-in design</button></header><main id="demo-workspace">'+staticWorkspace+'</main><p id="demo-status" role="status">Sample tree shown directly. Interactive controls require JavaScript.</p><dialog id="modal"><button id="demo-close" aria-label="Close dialog">Close</button><div id="modal-content"></div></dialog><dialog id="signin-preview" class="product-app br-login"><button id="signin-close" aria-label="Close sign-in design">Close</button>'+login+'</dialog>';
const setup='const signin=document.getElementById("signin-preview"),pw=document.getElementById("password"),toggle=document.getElementById("show");toggle.onclick=()=>{const show=pw.type==="password";pw.type=show?"text":"password";toggle.textContent=show?"Hide":"Show";toggle.setAttribute("aria-pressed",String(show))};document.getElementById("login").addEventListener("submit",e=>{e.preventDefault();signin.close()});document.getElementById("signin-close").onclick=()=>signin.close();document.getElementById("archiveLock").onclick=()=>signin.showModal();document.getElementById("demo-status").textContent="Interactive sample archive · select a family member or open the relationship editor.";';
const safeScript=s=>s.replace(/<\/script/gi,'<\\/script');
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>BobbyRoots — UI preview</title><style>'+style+'\n'+demoStyle+'</style></head><body class="br-archive demo">'+markup+'<script>'+safeScript(fixture)+'</script><script>'+safeScript(extension)+'</script><script>'+safeScript(setup)+'</script></body></html>';
const output=resolve(process.argv[2]||'bobbyroots-ui-preview.html');
writeFileSync(output,html);
console.log('Synthetic offline preview: '+output);
