import {nativeAvailable} from './platform.ts';
const status = document.getElementById('offline-readiness')!;
const retry = document.getElementById('offline-retry') as HTMLButtonElement;
const protect = document.getElementById('offline-storage') as HTMLButtonElement;
const note = document.getElementById('offline-storage-note')!;
let registration: ServiceWorkerRegistration | undefined;

function show(message: string, canRetry = false) {
  status.textContent = message;
  retry.hidden = !canRetry;
}
async function check(repair = false) {
  const worker = navigator.serviceWorker.controller;
  if (!worker) { show('Offline installation pending. Keep this window open.', true); return; }
  const channel = new MessageChannel();
  try {
    const result = await new Promise<{ready: boolean; version: string}>((resolve,reject)=>{
      const timeout = window.setTimeout(()=>reject(new Error('Offline status timed out')),repair?30000:5000);
      channel.port1.onmessage = event => { window.clearTimeout(timeout); resolve(event.data); };
      worker.postMessage(repair ? 'INFINITY_OFFLINE_REPAIR' : 'INFINITY_OFFLINE_STATUS',[channel.port2]);
    });
    show(result.ready ? 'Offline ready · '+result.version.slice(0,12)+(registration?.waiting?' · Update downloaded; close all game windows to apply.':'') : 'Offline files incomplete. Reconnect and repair or reload.',!result.ready);
  } catch { show('Offline readiness could not be confirmed.',true); }
  finally { channel.port1.close(); }
}
async function install() {
  try {
    show('Downloading and verifying offline files…');
    registration = await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});
    registration.addEventListener('updatefound',()=>{
      const worker=registration?.installing;
      worker?.addEventListener('statechange',()=>{
        if(worker.state==='redundant') show('Offline download interrupted. Existing saves are unchanged.',true);
        if(worker.state==='installed'||worker.state==='activated') void check();
      });
    });
    void check();
  } catch { if(navigator.serviceWorker.controller) void check(); else show('Offline installation unavailable. Reconnect and retry.',true); }
}
async function checkBundle(){
 try{
  show('Checking installed Android content…');
  const response=await fetch('/asset-manifest.json',{cache:'no-store'});if(!response.ok)throw new Error('Missing manifest');
  const manifest=await response.json() as {version:string;assets:{path:string;sha256:string}[]};
  if(!manifest.assets.length||!manifest.assets.some(a=>a.path==='/index.html'))throw new Error('Missing content');
  for(const asset of manifest.assets){
   if(!asset.path.startsWith('/')||asset.path.startsWith('//')||asset.path.includes('..'))throw new Error('Invalid asset path');
   const file=await fetch(asset.path,{cache:'no-store'});if(!file.ok)throw new Error('Missing '+asset.path);
   const bytes=await file.arrayBuffer();const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(b=>b.toString(16).padStart(2,'0')).join('');
   if(hash!==asset.sha256)throw new Error('Integrity mismatch');
  }
  show('Offline ready · bundled '+manifest.version.slice(0,12));
 }catch{show('Installed content could not be verified. Reinstall a trusted game package.',true);}
}
if(nativeAvailable){void checkBundle();retry.onclick=()=>void checkBundle();}
else if (!import.meta.env.PROD) show('Offline installation is available in the production build.');
else if (!('serviceWorker' in navigator)) show('Offline installation requires a supported secure browser.');
else {
  navigator.serviceWorker.addEventListener('controllerchange',()=>void check());
  window.addEventListener('pageshow',()=>void check());
  retry.onclick=()=>void (async()=>{
    if(registration) {
      try { await registration.update(); } catch { /* Existing version remains usable. */ }
      if(navigator.serviceWorker.controller) { await check(true); return; }
    }
    await install();
  })();
  void install();
}
if(nativeAvailable){protect.hidden=true;note.textContent='Application-local storage. Export saves before uninstalling or clearing app data.';}
else if(navigator.storage?.persist) {
  protect.hidden=false;
  protect.onclick=()=>void (async()=>{
    try {
      const granted=await navigator.storage.persist();
      note.textContent=granted ? 'Persistent storage granted. Keep portable save exports as well.' : 'Persistent storage not granted. Export your journey regularly.';
    } catch { note.textContent='Storage protection unavailable. Export your journey regularly.'; }
  })();
  void navigator.storage.persisted().then(granted=>{
    if(granted) note.textContent='Persistent storage granted. Keep portable save exports as well.';
  }).catch(()=>{});
}
