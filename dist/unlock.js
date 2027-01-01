(() => {
  'use strict';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const bytes = str => Uint8Array.from(atob(str), c=>c.charCodeAt(0));
  const b64 = buf => {const arr=new Uint8Array(buf);let s='';for(let i=0;i<arr.length;i+=8192)s+=String.fromCharCode(...arr.subarray(i,i+8192));return btoa(s);};
  const form=document.getElementById('login'), pw=document.getElementById('password'), msg=document.getElementById('message');
  const toggle=document.getElementById('show');
  toggle.onclick=()=>{const show=pw.type==='password';pw.type=show?'text':'password';toggle.textContent=show?'Hide':'Show';toggle.setAttribute('aria-pressed',String(show));};
  const saveSlot='bobbyroots-encrypted-edits-v1';
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(!window.isSecureContext || !crypto.subtle){msg.dataset.state='error';msg.textContent='HTTPS is required to unlock the archive.';return;}
    const btn=form.querySelector('.unlock');btn.disabled=true;form.setAttribute('aria-busy','true');msg.dataset.state='busy';msg.textContent='Unlocking…';
    let key, files, saved=null;
    try{
      if(document.getElementById('username').value.trim().toLowerCase()!=='family')throw Error('login');
      const res=await fetch('archive.json',{cache:'no-store'});if(!res.ok)throw Error('archive');
      const p=await res.json();
      if(p.version!==1 || p.kdf!=='PBKDF2-SHA256' || p.iterations!==600000)throw Error('format');
      const material=await crypto.subtle.importKey('raw',enc.encode(pw.value),'PBKDF2',false,['deriveKey']);
      key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:bytes(p.salt),iterations:p.iterations,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
      const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(p.iv),additionalData:enc.encode('bobbyroots/archive/v1')},key,bytes(p.ciphertext));
      files=JSON.parse(dec.decode(raw));
      pw.value='';
    }catch{msg.dataset.state='error';msg.textContent='Unable to unlock. Check your login and try again.';pw.value='';btn.disabled=false;form.removeAttribute('aria-busy');pw.focus();return;}
    try{
      const cached=localStorage.getItem(saveSlot);
      if(cached){const s=JSON.parse(cached);saved=dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(s.iv),additionalData:enc.encode('bobbyroots/edits/v1')},key,bytes(s.data)));}
    }catch{alert('Saved changes could not be decrypted. They have not been applied.');}
    try{
      let queue=Promise.resolve();
      window.BR_PRIVATE={
        saved,
        save(value){queue=queue.then(async()=>{const iv=crypto.getRandomValues(new Uint8Array(12));const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('bobbyroots/edits/v1')},key,enc.encode(value));localStorage.setItem(saveSlot,JSON.stringify({iv:b64(iv),data:b64(encrypted)}));}).catch(()=>alert('Unable to save changes on this device. Export a backup before leaving.'));},
        async lock(){await queue;location.reload();},
        original(){const a=document.createElement('a');const url=URL.createObjectURL(new Blob([bytes(files['ancestry-export.ged'])],{type:'text/plain'}));a.href=url;a.download='Taylor-Family-Tree-corrected.ged';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
      };
      const read=name=>dec.decode(bytes(files[name]));
      const doc=new DOMParser().parseFromString(read('index.html'),'text/html');
      const names=[...doc.querySelectorAll('script[src]')].map(s=>s.getAttribute('src'));
      doc.querySelectorAll('script,link[rel=stylesheet]').forEach(n=>n.remove());
      const css=document.createElement('style');css.textContent=read('style.css')+'\n#archiveLock{margin-top:12px;width:100%;background:#3c594b;color:white;border:1px solid #718b79;border-radius:6px;padding:9px}';
      // Pin local shared styles before the document is replaced; never load a remote asset.
      const brandStyles=['tokens.css','product-ui.css','archive-ui.css'].map(path=>{
        const link=document.createElement('link');link.rel='stylesheet';link.href=new URL(path,location.href).href;return link;
      });
      document.head.replaceChildren(...Array.from(doc.head.childNodes).map(n=>document.importNode(n,true)),css);
      document.body.classList.remove('product-app','br-login');
      document.body.classList.add('br-archive');
      document.body.replaceChildren(...Array.from(doc.body.childNodes).map(n=>document.importNode(n,true)));
      const lock=document.createElement('button');lock.id='archiveLock';lock.textContent='Lock archive';lock.onclick=()=>window.BR_PRIVATE.lock();document.querySelector('.sidebar-bottom').append(lock);
      for(const name of names){
        let code=read(name);
        if(name==='app.js'){
          const oldRead='localStorage.getItem(STORAGE)',oldWrite='localStorage.setItem(STORAGE,JSON.stringify({archive,completed}))';
          if(!code.includes(oldRead)||!code.includes(oldWrite))throw Error('unsupported application version');
          code=code.replace(oldRead,'window.BR_PRIVATE.saved').replace(oldWrite,'window.BR_PRIVATE.save(JSON.stringify({archive,completed}))');
          const originalExport='const a=document.createElement("a");a.href="ancestry-export.ged";a.download="Taylor-Family-Tree-corrected.ged";a.click()';
          if(!code.includes(originalExport))throw Error('unsupported export version');
          code=code.replace(originalExport,'window.BR_PRIVATE.original()');
        }
        const script=document.createElement('script');script.textContent=code;document.body.append(script);
      }
      // The generic tree extension contains no family records and runs only after unlock.
      const extension=await fetch('tree-v4.js',{cache:'no-store'});
      if(!extension.ok)throw Error('tree extension unavailable');
      const extensionScript=document.createElement('script');
      extensionScript.textContent=await extension.text();
      document.body.append(extensionScript);
      document.head.append(...brandStyles);
      window.BR_PRIVATE.saved=null;
      window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
    }catch{alert('The archive could not be opened. Reloading the login.');location.reload();}
  });
})();
