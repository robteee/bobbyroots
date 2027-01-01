/* Offline synthetic adapter for the public v4 tree extension. Not the private archive app. */
'use strict';
const previewPeople=[
  {id:'a',name:'Morgan Ellis',father:'b',mother:'c',born:'1986'},
  {id:'b',name:'Daniel Ellis',father:'d',mother:'e',born:'1957'},
  {id:'c',name:'Evelyn Lane',father:'',mother:'',born:'1961'},
  {id:'d',name:'Arthur Ellis',father:'',mother:'',born:'1931'},
  {id:'e',name:'June Baker',father:'',mother:'',born:'1936'},
  {id:'f',name:'Casey Ellis',father:'b',mother:'c',born:'1989'},
  {id:'g',name:'Avery Cole',father:'',mother:'',born:'1988'},
  {id:'h',name:'Jamie Ellis',father:'a',mother:'g',born:'2017'},
  {id:'i',name:'Robin Ellis',father:'d',mother:'e',born:'1963'},
  {id:'j',name:'Taylor Reed',father:'',mother:'i',born:'1992'},
];
let archive={people:structuredClone(previewPeople),couples:[['a','g','']],families:[]};
let root='a',selected='a',treeMode='family',gen=2,zoom=.75;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const person=id=>archive.people.find(p=>p.id===id);
const linesFor=p=>{const words=p.name.split(' ');return [words.shift(),words.join(' ')]};
const color=()=> '#e7ece8';
const save=()=>{ $('demo-status').textContent='Sample edit saved for this preview session only.' };
const go=()=>render();
const openModal=html=>{ $('modal-content').innerHTML=html; if(!$('modal').open)$('modal').showModal() };
const personModal=id=>openModal(details(id,true));
let attachPan=()=>{};
let details=id=>{
  const p=person(id);
  if(!p)return '';
  return '<p class="profile-kicker">Selected person</p><h2>'+esc(p.name)+'</h2><p class="bio">'+esc(p.born?'Born '+p.born:'Birth year unknown')+'</p><div class="facts"><span>Family archive example</span></div><div class="detail-section"><h3>Life events</h3><p>Fictional record for UI review.</p></div>';
};
const pages={tree:()=>'<div class="dashboard"><section class="tree-panel"><div class="panel-header"><div><h3>Tree</h3><p class="desc"></p></div><div class="segment"></div></div><div class="tree-controls"><label for="generations">Depth</label><select id="generations"><option value="1">1 generation</option><option value="2">2 generations</option><option value="3">3 generations</option><option value="4">4 generations</option></select><button data-zoom="out" aria-label="Zoom out">−</button><button data-zoom="in" aria-label="Zoom in">+</button><button data-zoom="fit">Fit chart</button></div><div id="chartScroll" class="visual-shell" tabindex="0" aria-label="Scrollable family tree"><div class="zoom-chart"></div></div><p class="chart-caption">Drag the canvas to pan, use Fit chart to recenter, or select a person to see their profile.</p></section><aside class="profile">'+details(selected)+'</aside></div>'};
let render=()=>{
  $('demo-workspace').innerHTML=pages.tree();
  $('generations').value=String(gen);
  attachPan($('chartScroll'));
};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-select], [data-person], [data-zoom], [data-mode], [data-edit]');
  if(!b)return;
  if(b.dataset.select||b.dataset.person){selected=b.dataset.select||b.dataset.person;if($('modal').open)$('modal').close();render();}
  else if(b.dataset.zoom==='in'||b.dataset.zoom==='out'){zoom=Math.max(.2,Math.min(2,zoom+(b.dataset.zoom==='in'?.15:-.15)));render()}
  else if(b.dataset.edit){$('modal-content').innerHTML='<h2>Person details</h2><p>This sample fixture demonstrates relationship editing. The original person editor is encrypted and is not reproduced here.</p><button data-person="'+esc(b.dataset.edit)+'">Back to profile</button>'}
});
document.addEventListener('keydown',e=>{const node=e.target.closest('[data-select]');if(node&&(e.key==='Enter'||e.key===' ')){ e.preventDefault();node.dispatchEvent(new MouseEvent('click',{bubbles:true})) }});
document.addEventListener('change',e=>{if(e.target.id==='generations'){gen=Number(e.target.value);render()}});
$('demo-close').onclick=()=>$('modal').close();
$('archiveLock').onclick=()=>location.reload();
