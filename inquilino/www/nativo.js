/* LHDF — ponte Android (Capacitor). Só age dentro do app instalado. */
(()=>{const C=window.Capacitor;if(!(C&&C.isNativePlatform&&C.isNativePlatform()))return;
const P=C.Plugins||{},FS=P.Filesystem,SH=P.Share;window.LHDF_NATIVO=true;
const limpa=n=>String(n||'arquivo').replace(/[\\/:*?"<>|]+/g,'-').slice(0,120);
const b64=b=>new Promise((ok,er)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=er;r.readAsDataURL(b)});
async function gravar(blob,nome){const w=await FS.writeFile({path:limpa(nome),data:await b64(blob),directory:'CACHE'});return w.uri}
async function compartilhar({files=[],text='',title=''}={}){const uris=[];for(const f of files)uris.push(await gravar(f,f.name));
  const o={dialogTitle:title||'Enviar'};if(title)o.title=title;if(text)o.text=text;if(uris.length)o.files=uris;
  try{await SH.share(o)}catch(e){if(/cancel/i.test(String(e&&e.message||e)))throw new DOMException('cancelado','AbortError');throw e}}
window.LHDF_salvar=async(blob,nome)=>{try{await compartilhar({files:[new File([blob],nome,{type:blob.type})],title:nome})}catch(e){if(e.name!=='AbortError')throw e}};
navigator.canShare=()=>true;navigator.share=compartilhar;
const externo=u=>/^(https?:|mailto:|tel:|whatsapp:|intent:)/i.test(u)&&!/^https?:\/\/localhost(\/|$)/i.test(u);
const abrirFora=u=>{location.assign(u)};
const wo=window.open.bind(window);window.open=(u,...r)=>{u=String(u||'');if(externo(u)){abrirFora(u);return null}return wo(u,...r)};
if(navigator.serviceWorker)try{navigator.serviceWorker.register=()=>Promise.resolve({})}catch{}
document.addEventListener('click',async e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a)return;const h=a.getAttribute('href')||'';
  if(externo(h)){e.preventDefault();abrirFora(a.href);return}
  if(/^blob:/.test(h)||/^\/_blob\//.test(h)){e.preventDefault();
    try{const b=await (await fetch(a.href)).blob();const ext=(b.type.split('/')[1]||'bin').replace('jpeg','jpg').split(';')[0];
      let nome=a.getAttribute('download')||a.textContent.trim()||'arquivo';if(!/\.[a-z0-9]{2,5}$/i.test(nome))nome+='.'+ext;
      await window.LHDF_salvar(b,nome)}catch(err){console.error(err);alert('Não consegui abrir o arquivo: '+(err&&err.message||err))}}},true);
})();
