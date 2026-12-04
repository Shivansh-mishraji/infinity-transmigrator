import {expect,test} from './offline-fixture.ts';
test.use({compact:true,hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
test('default adventure layout uses actual touch, nearby work and accessible menus',async({page},info)=>{
 await page.goto('/');await expect(page.locator('#notice')).toContainText('New journey');
 await expect(page.locator('body')).toHaveClass(/adventure-layout/);
 await expect(page.locator('#map')).toBeVisible();await expect(page.locator('#settlement-inventory')).not.toBeVisible();
 await page.getByRole('button',{name:'Walk south'}).tap();
 await expect(page.locator('#location')).toContainText('Position 9, 7');
 await page.locator('#near-farm').tap();await expect(page.locator('#status')).toContainText('Day 3');
 await page.getByRole('button',{name:'Walk north'}).tap();
 await page.getByRole('button',{name:'Walk west'}).tap();
 await page.locator('#near-gather').tap();
 await page.locator('#open-pack').tap();await expect(page.locator('#game-drawer')).toBeVisible();
 await expect(page.locator('#item-info')).toContainText('Pack 1');
 await page.locator('#drawer-close').tap();await expect(page.locator('#game-drawer')).not.toBeVisible();
 await page.locator('#open-journal').tap();await expect(page.locator('#tutorial-progress')).toBeVisible();
 await page.locator('#drawer-close').tap();
 await page.locator('#open-journey').tap();await page.getByRole('button',{name:'Save',exact:true}).tap();
 await expect(page.locator('#drawer-notice')).toContainText('Journey saved');
 await page.locator('#drawer-close').tap();
 const geometry=await page.evaluate(()=>{
  const map=document.querySelector('#map')!.getBoundingClientRect(),pad=document.querySelector('#directions')!.getBoundingClientRect(),nav=document.querySelector('#game-menu')!.getBoundingClientRect();
  return {horizontal:document.documentElement.scrollWidth<=innerWidth,separated:pad.top>=map.bottom,controlsOnScreen:pad.bottom<=innerHeight,menuOnScreen:nav.bottom<=innerHeight+1};
 });
 expect(geometry.horizontal).toBe(true);expect(geometry.separated).toBe(true);expect(geometry.controlsOnScreen).toBe(true);expect(geometry.menuOnScreen).toBe(true);
 await page.screenshot({path:info.outputPath('adventure-mobile.png')});
 await page.reload();await expect(page.locator('#status')).toContainText('Day 4');await expect(page.locator('#location')).toContainText('Position 8, 6');
});
test('landscape touch movement and pause preserve the game view',async({page},info)=>{
 await page.setViewportSize({width:844,height:390});await page.goto('/');
 await expect(page.locator('#notice')).toContainText('New journey');
 await page.getByRole('button',{name:'Walk east'}).tap();
 await expect(page.locator('#location')).toContainText('Position 10, 6');
 await page.locator('#open-journey').tap();await page.locator('#tab-settings').tap();
 await expect(page.getByText('Enable local audio',{exact:true})).toBeVisible();
 await page.locator('#drawer-close').tap();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:info.outputPath('adventure-landscape.png')});
});
