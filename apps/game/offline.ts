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
if (!import.meta.env.PROD) show('Offline installation is available in the production build.');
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
if(navigator.storage?.persist) {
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
