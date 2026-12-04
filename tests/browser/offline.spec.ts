import { test, expect, chromium } from '@playwright/test';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

test.beforeEach(async({context})=>{await context.addInitScript(()=>localStorage.setItem('infinity-layout','classic'));});

test('installed production game survives a cold offline restart and save transfer', async ({ baseURL }, info) => {
  const profile = await mkdtemp(join(tmpdir(),'infinity-offline-'));
  let context = await chromium.launchPersistentContext(profile,{executablePath:process.env.INFINITY_CHROMIUM});
  try {
    await context.addInitScript(()=>localStorage.setItem('infinity-layout','classic'));
    const page = context.pages()[0]!;
    await page.goto(baseURL!);
    await expect(page.locator('#offline-readiness')).toContainText('Offline ready',{timeout:20000});
    await expect(page.locator('#notice')).toContainText('New journey');
    await page.getByRole('button',{name:'Walk south'}).click();
    await page.getByRole('button',{name:'Work the Vesper fields'}).click();
    await expect(page.locator('#status')).toContainText('Day 3');
    await context.close();
    context = await chromium.launchPersistentContext(profile,{executablePath:process.env.INFINITY_CHROMIUM,offline:true});
    const offline = context.pages()[0]!;
    const external: string[] = [];
    context.on('request',request=>{if(!request.url().startsWith(baseURL!+'/')&&!request.url().startsWith('blob:')) external.push(request.url());});
    await offline.goto(baseURL!);
    await expect(offline.locator('#status')).toContainText('Day 3');
    await expect(offline.locator('#offline-readiness')).toContainText('Offline ready');
    await offline.getByRole('button',{name:'Fork'}).click();
    await expect(offline.locator('#branch')).not.toHaveValue('root');
    const fork = await offline.locator('#branch').inputValue();
    const download = offline.waitForEvent('download');
    await offline.getByRole('button',{name:'Export',exact:true}).click();
    const save = join(profile,'journey.json');
    await (await download).saveAs(save);
    await offline.getByRole('button',{name:'Wait 90 days'}).click();
    await expect(offline.locator('#status')).toContainText('Day 93');
    offline.once('dialog',dialog=>dialog.accept());
    await offline.locator('#import').setInputFiles(save);
    await expect(offline.locator('#status')).toContainText('Day 3');
    await offline.reload();
    await expect(offline.locator('#branch')).toHaveValue(fork);
    await expect(offline.locator('#status')).toContainText('Day 3');
    expect(await offline.evaluate(async()=>{try { await fetch('/not-cached-offline-probe'); return false; } catch { return true; }})).toBe(true);
    expect(external).toEqual([]);
    await offline.screenshot({path:info.outputPath('offline-gameplay.png'),fullPage:true});
  } finally {
    await context.close();
    await rm(profile,{recursive:true,force:true});
  }
});

test('failed update keeps active cache and local journey',async({page,context})=>{
  await page.goto('/');
  await expect(page.locator('#offline-readiness')).toContainText('Offline ready',{timeout:20000});
  await expect(page.locator('#notice')).toContainText('New journey');
  await page.getByRole('button',{name:'Fork'}).click();
  await expect(page.locator('#branch')).toHaveValue('t1');
  // An update cannot be downloaded while disconnected. Existing install and saves stay usable.
  await context.setOffline(true);
  await page.evaluate(async()=>{
    const registration=await navigator.serviceWorker.getRegistration();
    if(!registration)throw new Error('Missing installation');
    try { await registration.update(); } catch { /* Offline update rejection expected. */ }
  });
  await page.reload();
  await expect(page.locator('#offline-readiness')).toContainText('Offline ready');
  await expect(page.locator('#branch')).toHaveValue('t1');
});

test('integrity failure during a new version install keeps the previous game and save',async({page,context})=>{
  const root = join(process.cwd(),'dist');
  const manifest = JSON.parse(await readFile(join(root,'asset-manifest.json'),'utf8')) as {version:string;assets:{path:string;sha256:string}[]};
  const worker=await readFile(join(root,'sw.js'),'utf8');
  const known=new Set(manifest.assets.map(a=>a.path));
  let update=false, interrupted=0;
  const server=createServer(async(req,res)=>{
    try {
      const path=new URL(req.url!,'http://127.0.0.1').pathname;
      const asset=path==='/'?'/index.html':path;
      res.setHeader('Cache-Control','no-store');
      if(asset==='/sw.js'){
        res.setHeader('Content-Type','text/javascript');
        res.end(update?worker.replace(manifest.version,manifest.version+'-candidate'):worker);return;
      }
      if(update&&asset==='/icons/infinity-512.png'){interrupted++;res.writeHead(503);res.end('Interrupted');return;}
      if(!known.has(asset)){res.writeHead(404);res.end();return;}
      const ext=asset.split('.').at(-1);
      const types: Record<string,string>={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'};
      res.setHeader('Content-Type',types[ext!]||'application/octet-stream');
      res.end(await readFile(join(root,asset.slice(1))));
    }catch{res.writeHead(500);res.end();}
  });
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    const origin='http://127.0.0.1:'+(server.address() as AddressInfo).port;
    await page.goto(origin);
    await expect(page.locator('#offline-readiness')).toContainText('Offline ready',{timeout:20000});
    await expect(page.locator('#notice')).toContainText('New journey');
    await page.getByRole('button',{name:'Fork'}).click();
    await expect(page.locator('#branch')).toHaveValue('t1');
    update=true;
    await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r!.update();});
    await expect.poll(()=>interrupted).toBeGreaterThan(0);
    await expect.poll(()=>page.evaluate(async()=>({
      keys:(await caches.keys()).filter(k=>k.startsWith('infinity-release-')),
      installing:Boolean((await navigator.serviceWorker.getRegistration())?.installing),
      waiting:Boolean((await navigator.serviceWorker.getRegistration())?.waiting),
    }))).toEqual({keys:['infinity-release-'+manifest.version],installing:false,waiting:false});
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('#branch')).toHaveValue('t1');
    await expect(page.locator('#offline-readiness')).toContainText('Offline ready');
  }finally{
    await context.setOffline(false);
    server.closeAllConnections();
    await new Promise<void>(resolve=>server.close(()=>resolve()));
  }
});
