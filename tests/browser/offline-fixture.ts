import { test as base, expect } from '@playwright/test';
export { expect };
export const test = base.extend<{installed: void}>({
  installed: [async({context,baseURL},use,info)=>{
    if(info.project.name==='offline-journeys'){
      const boot=await context.newPage();
      await boot.goto(baseURL!);
      await expect(boot.locator('#offline-readiness')).toContainText('Offline ready',{timeout:20000});
      await expect(boot.locator('#notice')).toContainText('New journey');
      await boot.close();
      await context.setOffline(true);
    }
    await use();
  },{auto:true}],
});
