import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const read=p=>readFileSync(p,'utf8');
const style=['tokens.css','product-ui.css','footer.css','login.css','archive-ui.css'].map(p=>read('dist/'+p)).join('\n');
const icon='data:image/png;base64,'+readFileSync('dist/favicon.png').toString('base64');
let html=read('dist/index.html');
html=html.replace(/<link[^>]+(?:rel="stylesheet"|rel="icon")[^>]+>/g,'')
 .replace('src="favicon.png"', 'src="'+icon+'"')
 .replace('<title>BobbyRoots — Private family archive</title>','<title>BobbyRoots — UI review (fictional data)</title>')
 .replace(/<meta (?:property="og:|name="twitter:)[^>]+>\s*/g,'')
 .replace('Sign in with the shared family credentials to access the tree and records.','This offline preview contains fictional records only. Do not enter your real family password.')
 .replace('value="family"','value="family" readonly')
 .replace('autocomplete="current-password" required','autocomplete="off" required readonly value="sample-preview"')
 .replace('Unlock archive</button>','Open sample archive</button>')
 .replace('<script src="unlock.js" defer></script>','');
const fixture=read('scripts/ui-preview-fixture.js'),extension=read('dist/tree-v4.js');
const demoStyle=read('scripts/ui-preview.css');
const demoMarkup='<header class="demo-banner"><strong>Bobby<span>Roots</span></strong><span>UI preview · fictional data · edits never touch the real archive</span><button id="archiveLock">Return to sign-in</button></header><main id="demo-workspace"></main><p id="demo-status" role="status"></p><dialog id="modal"><button id="demo-close" aria-label="Close dialog">Close</button><div id="modal-content"></div></dialog>';
// Use JSON serialization for embedded code. The static preview does not call fetch or unlock.js.
const script='const login=document.getElementById("login"),pw=document.getElementById("password"),toggle=document.getElementById("show");toggle.onclick=()=>{const show=pw.type==="password";pw.type=show?"text":"password";toggle.textContent=show?"Hide":"Show";toggle.setAttribute("aria-pressed",String(show))};login.addEventListener("submit",e=>{e.preventDefault();document.body.className="br-archive demo";document.body.innerHTML='+JSON.stringify(demoMarkup)+';for(const source of ['+JSON.stringify(fixture)+','+JSON.stringify(extension)+']){const s=document.createElement("script");s.textContent=source;document.body.append(s)}});';
html=html.replace('</head>','<style>'+style+'\n'+demoStyle+'</style></head>').replace('</body>','<script>'+script.replace(/<\/script/gi,'<\\/script')+'</script></body>');
const output=resolve(process.argv[2]||'bobbyroots-ui-preview.html');
writeFileSync(output,html);
console.log('Synthetic offline preview: '+output);
