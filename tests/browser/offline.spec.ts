import { test, expect, chromium } from '@playwright/test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('installed production game survives a cold offline restart and save transfer', async ({ baseURL }, info) => {
  const profile = await mkdtemp(join(tmpdir(),'infinity-offline-'));
  let context = await chromium.launchPersistentContext(profile,{executablePath:process.env.INFINITY_CHROMIUM});
  try {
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
    await expect(offline.locator('#branch')).toHaveValue('t1');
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
    await expect(offline.locator('#branch')).toHaveValue('t1');
    await expect(offline.locator('#status')).toContainText('Day 3');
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
