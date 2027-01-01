/* BobbyRoots generic tree/editor extension. No family data or credentials. */
(() => {
  'use strict';
  if (typeof pages !== 'object' || typeof archive !== 'object') return;
  const style = document.createElement('style');
  style.textContent = `
  .visual-shell{height:clamp(360px,65vh,680px);max-height:none!important;overflow:auto!important}
  .br-world{width:max-content;display:block;box-sizing:content-box;touch-action:none}
  .br-world .zoom-chart{width:auto;max-width:none!important}
  .br-world .zoom-chart svg{height:auto;display:block}
  .br-family-node{cursor:pointer}.br-family-node:focus rect{stroke:#213f30;stroke-width:3}
  .br-family-legend{font-size:12px;color:var(--muted);padding:8px 14px}
  .br-actions{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
  .br-actions button{min-height:42px}.br-form-error{color:#9b3333;min-height:1.4em}
  .br-relationship-form select,.br-relationship-form input{width:100%}.br-relationship-form [hidden]{display:none!important}
  .br-links{display:grid;gap:8px}.br-link-row{display:flex;gap:8px;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line);padding:8px 0}
  @media(max-width:850px){.visual-shell{height:clamp(320px,60dvh,620px)}.br-actions button{min-height:44px}}
  `;
  document.head.append(style);
  const oldPage=pages.tree, oldDetails=details, oldRender=render;
  const parentKeys=['father','mother'];
  const parentIds=p=>parentKeys.map(k=>p?.[k]).filter(id=>id&&person(id));
  const childIds=id=>archive.people.filter(p=>parentIds(p).includes(id)).map(p=>p.id);
  const partnerIds=id=>[...new Set((archive.couples||[]).map(c=>c[0]===id?c[1]:c[1]===id?c[0]:null).filter(x=>x&&x!==id&&person(x)))];
  const siblingIds=id=>[...new Set(parentIds(person(id)).flatMap(childIds))].filter(x=>x!==id);
  const edgesFor=id=>[
    ...parentIds(person(id)).map(x=>[x,-1]),
    ...childIds(id).map(x=>[x,1]),
    ...partnerIds(id).map(x=>[x,0]),
    ...siblingIds(id).map(x=>[x,0])
  ];
  function familyGraph(center,depth){
    const found=new Map([[center,{id:center,level:0,distance:0}]]), queue=[center];
    for(let i=0;i<queue.length;i++){
      const n=found.get(queue[i]);if(n.distance>=depth)continue;
      for(const [id,delta] of edgesFor(n.id)){
        if(found.has(id))continue;
        found.set(id,{id,level:n.level+delta,distance:n.distance+1});queue.push(id);
      }
    }
    const rows=new Map();
    for(const n of found.values()){if(!rows.has(n.level))rows.set(n.level,[]);rows.get(n.level).push(n)}
    // Keep related children and spouses near each other rather than alphabetizing the whole row.
    for(const row of rows.values()){
      const pending=new Set(row.map(n=>n.id)), sorted=[];
      for(const n of row){if(!pending.delete(n.id))continue;sorted.push(n);
        for(const id of [...partnerIds(n.id),...siblingIds(n.id)])if(pending.delete(id))sorted.push(found.get(id));
      }
      row.splice(0,row.length,...sorted);
    }
    const levels=[...rows.keys()].sort((a,b)=>a-b);
    const W=Math.max(700,Math.max(...[...rows.values()].map(r=>r.length))*204+48);
    const H=Math.max(240,levels.length*155+60);
    const pos=new Map();
    levels.forEach((level,i)=>{const row=rows.get(level);row.forEach((n,j)=>pos.set(n.id,{...n,x:(W-row.length*204)/2+j*204+12,y:35+i*155}))});
    return {pos,W,H};
  }
  function ancestryDistances(id){
    const distance=new Map([[id,0]]), queue=[id];
    for(let i=0;i<queue.length;i++)for(const p of parentIds(person(queue[i])))if(!distance.has(p)){distance.set(p,distance.get(queue[i])+1);queue.push(p)}
    return distance;
  }
  function relationTo(center,id){
    if(id===center)return 'Focus person';
    if(partnerIds(center).includes(id))return 'Partner';
    const a=ancestryDistances(center),b=ancestryDistances(id),candidates=[];
    for(const [ancestor,x] of a)if(b.has(ancestor))candidates.push([x,b.get(ancestor)]);
    candidates.sort((x,y)=>x[0]+x[1]-y[0]-y[1]);
    const c=candidates[0];if(!c)return 'Relative by connection';
    const [x,y]=c;
    if(x===0)return y===1?'Child':y===2?'Grandchild':(y-2)+'× great-grandchild';
    if(y===0)return x===1?'Parent':x===2?'Grandparent':(x-2)+'× great-grandparent';
    if(x===1&&y===1)return parentIds(person(center)).filter(p=>parentIds(person(id)).includes(p)).length===2?'Sibling':'Half-sibling / sibling';
    if(x===2&&y===1)return 'Aunt / uncle';
    if(x===1&&y===2)return 'Niece / nephew';
    if(Math.min(x,y)===1)return 'Extended aunt / uncle / niece / nephew';
    const degree=Math.min(x,y)-1,removed=Math.abs(x-y);
    return (degree===1?'1st':degree===2?'2nd':degree===3?'3rd':degree+'th')+' cousin'+(removed?' · '+removed+' removed':'');
  }
  function familyChart(){
    const {pos,W,H}=familyGraph(root,gen);let lines='',nodes='';const paired=new Set();
    for(const [id,c] of pos){
      for(const pid of parentIds(person(id))){const p=pos.get(pid);if(!p)continue;const a=p.x+90,b=c.x+90,ay=p.y+66,by=c.y;
        lines+=`<path d="M ${a} ${ay} V ${(ay+by)/2} H ${b} V ${by}" fill="none" stroke="#687581" stroke-width="2"/>`;
      }
      for(const pid of partnerIds(id)){const p=pos.get(pid),k=[id,pid].sort().join('|');if(!p||paired.has(k))continue;paired.add(k);
        lines+=`<path d="M ${c.x+90} ${c.y+72} V ${c.y+82} H ${p.x+90} V ${p.y+72}" fill="none" stroke="#b88c54" stroke-width="2" stroke-dasharray="5 3"/>`;
      }
      const p=person(id),label=linesFor(p),first=label[0]||'',second=label[1]||'';
      const clip=s=>s.length>25?s.slice(0,24)+'…':s;
      nodes+=`<g class="tree-node br-family-node" role="button" tabindex="0" data-select="${esc(id)}" ${id===root?'data-br-root':''} aria-label="${esc(p.name)}"><title>${esc(p.name)}</title><rect x="${c.x}" y="${c.y}" width="180" height="66" rx="8" fill="${color(p)}" stroke="${id===root?'#355b47':'#a9b7a7'}" stroke-width="${id===root?3:1}"/><text x="${c.x+90}" y="${c.y+20}" text-anchor="middle" font-size="13" font-weight="700" fill="#263d32">${esc(clip(first))}</text><text x="${c.x+90}" y="${c.y+36}" text-anchor="middle" font-size="13" font-weight="600" fill="#263d32">${esc(clip(second))}</text><text x="${c.x+90}" y="${c.y+52}" text-anchor="middle" font-size="11" fill="#526454">${esc(clip(relationTo(root,id)))}</text></g>`;
    }
    return `<svg viewBox="0 0 ${W} ${H}" aria-label="Extended family tree">${lines+nodes}</svg>`;
  }
  pages.tree=()=>{
    const extended=treeMode==='family';
    // Reuse the ancestor page, including its profile and controls; swap only the diagram.
    const desired=treeMode;if(extended)treeMode='pedigree';
    const template=document.createElement('template');template.innerHTML=oldPage();treeMode=desired;
    const fragment=template.content,segment=fragment.querySelector('.segment');
    if(!segment)return template.innerHTML;
    const button=document.createElement('button');button.dataset.mode='family';button.textContent='Family';
    if(extended){segment.querySelectorAll('.selected').forEach(n=>n.classList.remove('selected'));button.className='selected'}
    segment.append(button);
    if(extended){
      fragment.querySelector('.zoom-chart').innerHTML=familyChart();
      fragment.querySelector('.dashboard .panel-header h3').textContent='Extended family';
      fragment.querySelector('.dashboard .panel-header .desc').textContent='Parents, siblings, partners, children and cousins through shared relatives';
      const caption=fragment.querySelector('.chart-caption');
      const legend=document.createElement('div');legend.className='br-family-legend';legend.innerHTML='<span><i class="br-legend-line" aria-hidden="true"></i>Parent / child</span><span><i class="br-legend-line br-legend-partner" aria-hidden="true"></i>Partner</span><span><i class="br-legend-focus" aria-hidden="true"></i>Focus person</span>';
      caption.before(legend);
      const select=fragment.querySelector('#generations');[...select.options].forEach(o=>o.textContent=o.value+' relationship steps');
    }
    return template.innerHTML;
  };
  details=(id,modal=false)=>{
    const html=oldDetails(id,modal);if(!person(id))return html;
    const markup=`<div class="br-actions"><button class="outline" data-br-focus="${esc(id)}">View family</button><button class="primary" data-br-link="${esc(id)}">Add or edit relationships</button></div>`;
    const list=new Map();
    const add=(other,label)=>{if(other!==id&&person(other)&&!list.has(other))list.set(other,label)};
    for(const slot of parentKeys)add(person(id)[slot],slot==='father'?'Father':'Mother');
    for(const other of childIds(id))add(other,'Child');
    for(const other of partnerIds(id))add(other,'Partner');
    for(const other of siblingIds(id))add(other,relationTo(id,other));
    const linked=list.size?'<div class="detail-section"><h3>Linked family</h3>'+[...list].map(([other,label])=>'<button class="link-row relative-row" data-person="'+esc(other)+'"><span>'+esc(person(other).name)+'</span><small>'+esc(label)+'</small></button>').join('')+'</div>':'';
    const start=html.indexOf('<div class="detail-section"><h3>Linked family</h3>'),end=html.indexOf('<div class="detail-section"><h3>Life events</h3>');
    const body=end<0?html:html.slice(0,start<0?end:start)+linked+html.slice(end);
    return body.replace('<div class="facts">',markup+'<div class="facts">');
  };
  // Padded, bounded world: blank area extends one viewport on all four sides.
  let cameraKey='',camera=null,fitNext=false;
  function worldPosition(shell){
    const scene=shell.querySelector('.zoom-chart');if(!scene)return null;
    const world=scene.parentElement;
    return {x:(shell.scrollLeft+shell.clientWidth/2-world.clientLeft-parseFloat(world.style.paddingLeft))/scene.offsetWidth,
      y:(shell.scrollTop+shell.clientHeight/2-world.clientTop-parseFloat(world.style.paddingTop))/scene.offsetHeight};
  }
  attachPan=shell=>{
    const scene=shell.querySelector('.zoom-chart'),svg=scene?.querySelector('svg');if(!svg)return;
    const world=document.createElement('div');world.className='br-world';scene.before(world);world.append(scene);
    const pad=()=>{world.style.padding=`${shell.clientHeight}px ${shell.clientWidth}px`};
    pad();scene.style.width=(svg.viewBox.baseVal.width*zoom)+'px';
    let gesture=null,suppress=false;
    const end=e=>{if(!gesture||gesture.id!==e.pointerId)return;if(gesture.dragged){suppress=true;setTimeout(()=>suppress=false,350)}gesture=null;shell.classList.remove('is-panning')};
    shell.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      suppress=false;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,left:shell.scrollLeft,top:shell.scrollTop,dragged:false};
    });
    shell.addEventListener('pointermove',e=>{
      if(!gesture||gesture.id!==e.pointerId)return;
      const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
      if(!gesture.dragged&&Math.hypot(dx,dy)<6)return;
      if(!gesture.dragged){gesture.dragged=true;try{shell.setPointerCapture(e.pointerId)}catch{}shell.classList.add('is-panning')}
      e.preventDefault();shell.scrollLeft=gesture.left-dx;shell.scrollTop=gesture.top-dy;
    },{passive:false});
    ['pointerup','pointercancel','lostpointercapture'].forEach(t=>shell.addEventListener(t,end));
    shell.addEventListener('pointerleave',e=>{if(gesture&&!gesture.dragged)end(e)});
    shell.addEventListener('click',e=>{if(suppress){e.preventDefault();e.stopImmediatePropagation();suppress=false}},true);
    shell.addEventListener('dragstart',e=>e.preventDefault());
    shell.addEventListener('keydown',e=>{if(e.target!==shell)return;const d={ArrowLeft:[-70,0],ArrowRight:[70,0],ArrowUp:[0,-70],ArrowDown:[0,70]}[e.key];if(d){e.preventDefault();shell.scrollBy(...d)}});
  };
  render=()=>{
    const old=$('chartScroll'),key=[root,treeMode,gen].join('|');
    if(old?.querySelector('.br-world')&&key===cameraKey)camera=worldPosition(old);else camera=null;
    oldRender();
    const shell=$('chartScroll'),scene=shell?.querySelector('.br-world .zoom-chart');
    if(!scene)return;
    const world=scene.parentElement;
    let target=camera||{x:.5,y:treeMode==='fan'?.8:.5};
    if(treeMode==='family'&&!camera&&!fitNext){const n=familyGraph(root,gen),p=n.pos.get(root);if(p)target={x:(p.x+90)/n.W,y:(p.y+33)/n.H}}
    if(fitNext){target={x:.5,y:.5};fitNext=false}
    shell.scrollLeft=parseFloat(world.style.paddingLeft)+target.x*scene.offsetWidth-shell.clientWidth/2;
    shell.scrollTop=parseFloat(world.style.paddingTop)+target.y*scene.offsetHeight-shell.clientHeight/2;
    cameraKey=key;
  };
  // Existing family records retain their facts/citations; only changed membership is corrected.
  function syncParentMembership(data,id){
    const p=data.people.find(p=>p.id===id);
    if(!Array.isArray(data.families))data.families=[];
    let match=null;
    for(const f of data.families){
      if((f.father||'')===(p.father||'')&&(f.mother||'')===(p.mother||'')){if(!match)match=f;continue}
      f.children=(f.children||[]).filter(c=>c!==id);
    }
    if(p.father||p.mother){
      if(!match){match={id:'family-'+crypto.randomUUID(),father:p.father||'',mother:p.mother||'',children:[],facts:[],citations:[]};data.families.push(match)}
      if(!match.children.includes(id))match.children.push(id);
    }
  }
  function validateParents(data,changed){
    const lookup=new Map(data.people.map(p=>[p.id,p]));
    for(const id of changed){const p=lookup.get(id);if(!p)throw Error('Person not found.');
      if(p.father&&p.father===p.mother)throw Error('A person cannot occupy both parent positions.');
      const visited=new Set();
      function reaches(current){if(!current)return false;if(current===id)return true;if(visited.has(current))return false;visited.add(current);const n=lookup.get(current);return reaches(n?.father)||reaches(n?.mother)}
      if(reaches(p.father)||reaches(p.mother))throw Error('That connection would create an ancestry cycle.');
    }
  }
  function changeRelationship(data,focus,other,kind,slot,remove=false){
    const a=data.people.find(p=>p.id===focus),b=data.people.find(p=>p.id===other);
    if(!a||!b||a===b)throw Error('Choose a different family member.');
    const changed=new Set();
    function assign(child,key,value){if(child[key]&&child[key]!==value)throw Error('That parent position is already linked. Unlink it first.');child[key]=value;changed.add(child.id)}
    if(kind==='parent'){if(remove){if(a[slot]!==other)throw Error('Parent link not found.');a[slot]='';changed.add(a.id)}else assign(a,slot,other)}
    else if(kind==='child'){if(remove){if(b[slot]!==focus)throw Error('Child link not found.');b[slot]='';changed.add(b.id)}else assign(b,slot,focus)}
    else if(kind==='sibling'){if(remove)throw Error('Remove the shared parent link to change a sibling relationship.');if(!a[slot])throw Error('Link the focus person’s shared parent first.');assign(b,slot,a[slot])}
    else if(kind==='partner'){
      data.couples ||= [];
      const same=c=>(c[0]===focus&&c[1]===other)||(c[1]===focus&&c[0]===other);
      if(remove){data.couples=data.couples.filter(c=>!same(c));}
      else if(!data.couples.some(same)){const pair=a.sex==='F'&&b.sex!=='F'?[other,focus]:[focus,other];data.couples.push([...pair,'']);}
    }else throw Error('Choose a relationship.');
    validateParents(data,changed);for(const id of changed)syncParentMembership(data,id);
  }
  function relationshipModal(id){
    const p=person(id);if(!p)return;
    const links=[];
    for(const slot of parentKeys){if(person(p[slot]))links.push([p[slot],'parent',slot,slot]);for(const c of archive.people.filter(c=>c[slot]===id))links.push([c.id,'child',slot,'Child']);}
    for(const x of partnerIds(id))links.push([x,'partner','father','Partner']);
    const linkRows=links.map(([other,kind,slot,label])=>`<div class="br-link-row"><button class="link-row" data-person="${esc(other)}">${esc(person(other).name)} · ${esc(label)}</button><button class="mini" data-br-unlink="${esc(id)}" data-other="${esc(other)}" data-kind="${kind}" data-slot="${slot}">Unlink</button></div>`).join('');
    const people=archive.people.filter(x=>x.id!==id).slice().sort((a,b)=>a.name.localeCompare(b.name));
    openModal(`<h2>Relationships</h2><p class="bio">${esc(p.name)}</p><div class="br-actions"><button class="outline" data-person="${esc(id)}">Back to profile</button><button class="outline" data-edit="${esc(id)}">Edit person details</button></div><h3>Current links</h3><div class="br-links">${linkRows||'<p class="note">No direct links yet.</p>'}</div><h3 style="margin-top:20px">Add a connection</h3><form id="brRelationshipForm" class="br-relationship-form" data-focus-id="${esc(id)}"><div class="form-field"><label for="brKind">Relationship</label><select id="brKind" name="kind"><option value="parent">Parent</option><option value="child">Child</option><option value="sibling">Sibling / half-sibling</option><option value="partner">Spouse / partner</option></select></div><div class="form-field" id="brSlotField"><label for="brSlot" id="brSlotLabel">Parent position</label><select id="brSlot" name="slot"><option value="father">Father</option><option value="mother">Mother</option></select></div><div class="form-field"><label for="brExisting">Person</label><select name="existing" id="brExisting"><option value="">Create a new person</option>${people.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></div><div id="brNewPerson"><div class="form-field"><label for="brName">Full name</label><input id="brName" name="name" required></div><div class="form-field"><label for="brSex">Sex (optional)</label><select id="brSex" name="sex"><option value="">Unknown</option><option value="M">Male</option><option value="F">Female</option></select></div><div class="form-field"><label for="brBorn">Birth date or year (optional)</label><input id="brBorn" name="born"></div></div><p class="note">Sibling links share the selected parent. Add both shared parents for full siblings. Changes are encrypted on this browser only; export a backup to share.</p><p class="br-form-error" role="alert"></p><button class="primary" type="submit">Save connection</button></form>`);
  }
  document.addEventListener('change',e=>{
    if(e.target.id==='brExisting'){$('brNewPerson').hidden=!!e.target.value;$('brName').required=!e.target.value}
    if(e.target.id==='brKind'){$('brSlotField').hidden=e.target.value==='partner';$('brSlotLabel').textContent=e.target.value==='sibling'?'Shared parent':e.target.value==='child'?'Focus person’s parent position':'Parent position'}
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-br-focus],[data-br-link],[data-br-unlink],[data-zoom="fit"]');if(!b)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(b.dataset.brFocus){root=selected=b.dataset.brFocus;treeMode='family';zoom=.75;if($('modal').open)$('modal').close();go('tree')}
    else if(b.dataset.brLink)relationshipModal(b.dataset.brLink);
    else if(b.dataset.brUnlink){
      if(!confirm('Remove this relationship? Both people will remain in the archive.'))return;
      try{const copy=structuredClone(archive);changeRelationship(copy,b.dataset.brUnlink,b.dataset.other,b.dataset.kind,b.dataset.slot,true);archive=copy;save();render();relationshipModal(b.dataset.brUnlink)}catch(err){alert(err.message)}
    }else {
      const shell=$('chartScroll'),v=shell.querySelector('svg').viewBox.baseVal;
      zoom=Math.min(1,(shell.clientWidth-16)/v.width,(shell.clientHeight-16)/v.height);
      fitNext=true;render();
    }
  },true);
  document.addEventListener('submit',e=>{
    if(e.target.id==='editPersonForm'){
      // Replace the existing handler, keeping related family membership consistent with changed parents.
      e.preventDefault();e.stopImmediatePropagation();
      const id=e.target.dataset.id||'person-'+crypto.randomUUID(),fd=Object.fromEntries(new FormData(e.target)),old=person(id);
      try{const copy=structuredClone(archive);const p={...old,...fd,id,sources:old?.sources||['family']};
        if(old)copy.people=copy.people.map(x=>x.id===id?p:x);else copy.people.push(p);
        validateParents(copy,[id]);if(!old||parentKeys.some(k=>(old[k]||'')!==(p[k]||'')))syncParentMembership(copy,id);
        archive=copy;save();render();personModal(id);
      }catch(err){alert(err.message)}
      return;
    }
    if(e.target.id!=='brRelationshipForm')return;e.preventDefault();
    const form=e.target,fd=Object.fromEntries(new FormData(form)),id=form.dataset.focusId;
    try{
      const copy=structuredClone(archive);let other=fd.existing;
      if(!other){if(!fd.name.trim())throw Error('Enter a full name.');other='person-'+crypto.randomUUID();copy.people.push({id:other,name:fd.name.trim(),sex:fd.sex,born:fd.born.trim(),died:'',place:'',relation:'Family member',branch:person(id).branch||'Extended',status:'Family supplied',sources:['family'],bio:'',father:'',mother:'',facts:[],citations:[],aliases:[]})}
      changeRelationship(copy,id,other,fd.kind,fd.slot);archive=copy;save();render();relationshipModal(id);
    }catch(err){form.querySelector('.br-form-error').textContent=err.message}
  },true);
  render();
})();
