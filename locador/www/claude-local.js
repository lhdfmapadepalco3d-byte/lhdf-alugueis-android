/* LHDF — dados no próprio celular (substitui o armazenamento do Claude no app Android). */
(()=>{if(window.claude)return;
const DBN='lhdf-locador',abrir=()=>new Promise((ok,er)=>{const r=indexedDB.open(DBN,1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs');r.result.createObjectStore('blobs')};r.onsuccess=()=>ok(r.result);r.onerror=()=>er(r.error)});
const pIDB=abrir();const tx=async(st,modo,f)=>{const d=await pIDB;return new Promise((ok,er)=>{const t=d.transaction(st,modo),s=t.objectStore(st);const r=f(s);t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>er(t.error)})};
const store=new Map(),subs=new Set();
const pronto=(async()=>{const d=await pIDB;await new Promise((ok,er)=>{const t=d.transaction('docs'),s=t.objectStore('docs'),c=s.openCursor();c.onsuccess=()=>{const k=c.result;if(k){store.set(k.key,k.value);k.continue()}else ok()};c.onerror=()=>er(c.error)})})();
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch{}
const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
const snapDoc=p=>{const v=store.get(p);const d=clone(v);return{id:p.split('/').pop(),exists:v!==undefined,data:()=>d,metadata:{fromCache:false,hasPendingWrites:false}}};
const colDocs=c=>{const n=c.split('/').length;return[...store.keys()].filter(k=>k.startsWith(c+'/')&&k.split('/').length===n+1).sort().map(snapDoc)};
let ag=0;const notify=()=>{if(ag)return;ag=setTimeout(()=>{ag=0;for(const s of subs)s()},0)};
const chkDoc=p=>{if(p.split('/').length%2)throw new TypeError('doc path odd: '+p)};
const chkCol=p=>{if(p.split('/').length%2===0)throw new TypeError('collection path even: '+p)};
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const grava=(p,v)=>tx('docs','readwrite',s=>v===undefined?s.delete(p):s.put(v,p));
function docRef(p){chkDoc(p);return{id:p.split('/').pop(),path:p,get:async()=>{await pronto;return snapDoc(p)},
  set:async d=>{await pronto;const v=clone(d);store.set(p,v);notify();await grava(p,v)},
  update:async d=>{await pronto;if(!store.has(p))throw{code:'not_found',message:'documento não existe: '+p};const v={...store.get(p),...clone(d)};store.set(p,v);notify();await grava(p,v)},
  delete:async()=>{await pronto;store.delete(p);notify();await grava(p,undefined)},
  onSnapshot(n){const f=()=>n(snapDoc(p));pronto.then(()=>{subs.add(f);f()});return()=>subs.delete(f)},
  collection:c=>colRef(p+'/'+c)}}
function colRef(p){chkCol(p);const snap=()=>{const docs=colDocs(p);return{docs,size:docs.length,empty:!docs.length,docChanges:()=>[],forEach:f=>docs.forEach(f),metadata:{fromCache:false,hasPendingWrites:false}}};
  return{path:p,doc:id=>docRef(p+'/'+(id||rid())),add:async d=>{const r=docRef(p+'/'+rid());await r.set(d);return r},
  get:async()=>{await pronto;return snap()},
  onSnapshot(n){const f=()=>n(snap());pronto.then(()=>{subs.add(f);f()});return()=>subs.delete(f)}}}
const db={doc:docRef,collection:colRef};
const urls=new Map();const getBlob=id=>tx('blobs','readonly',s=>s.get(id));
const assets={upload:async b=>{const id='a'+rid();await tx('blobs','readwrite',s=>s.put(b,id));return{id,url:'/_blob/'+id,sizeBytes:b.size,contentType:b.type}},
  delete:async id=>{await tx('blobs','readwrite',s=>s.delete(id));const u=urls.get(id);if(u){URL.revokeObjectURL(u);urls.delete(id)}},
  list:async()=>({assets:[],usage:0})};
const downloads={save:async({filename,data})=>{const b=data instanceof Blob?data:new Blob([data]);
  if(window.LHDF_salvar)return window.LHDF_salvar(b,filename);const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}};
const user={id:async()=>'local',isOwner:async()=>true,canEdit:async()=>true,can:async()=>true};
window.claude={use:async n=>({db,assets,downloads,user}[n]??null)};
const of=window.fetch.bind(window);window.fetch=async(u,o)=>{const s=String(u&&u.url||u);const m=s.match(/\/_blob\/([^?#]+)/);
  if(m){const b=await getBlob(decodeURIComponent(m[1]));return b?new Response(b,{headers:{'content-type':b.type||'application/octet-stream'}}):new Response('nf',{status:404})}return of(u,o)};
const fixImg=async img=>{const m=(img.getAttribute('src')||'').match(/^\/_blob\/([^?#]+)/);if(!m)return;const id=decodeURIComponent(m[1]);
  let u=urls.get(id);if(!u){const b=await getBlob(id);if(!b)return;u=URL.createObjectURL(b);urls.set(id,u)}img.dataset.blob=id;img.src=u};
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType!==1)continue;if(n.tagName==='IMG')fixImg(n);else n.querySelectorAll&&n.querySelectorAll('img[src^="/_blob/"]').forEach(fixImg)}}).observe(document.documentElement,{childList:true,subtree:true});
})();
