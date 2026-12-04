import { expect, test } from './offline-fixture.ts';

test('walk, alter local history, and resume the correct timeline after reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('New journey');
  await expect(page.getByRole('button', { name: 'Offer aid' })).toBeEnabled();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#location')).toContainText('9, 5');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#location')).toContainText('9, 5');
  await page.getByRole('button', { name: 'Fork' }).click();
  await expect(page.locator('#branch')).toHaveValue('t1');
  await page.getByRole('button', { name: 'Offer aid' }).click();
  await expect(page.locator('#history')).toContainText('help');
  await page.getByRole('button', { name: 'Talk', exact: true }).click();
  await expect(page.locator('#dialogue')).toContainText('I remember your help');
  for (let day = 90; day <= 270; day += 90) {
    await page.getByRole('button', { name: 'Wait 90 days' }).click();
    await expect(page.locator('#status')).toContainText(`Day ${day}`);
  }
  await expect(page.locator('#history')).toContainText('crisis averted');
  await page.reload();
  await expect(page.locator('#branch')).toHaveValue('t1');
  await expect(page.locator('#status')).toContainText('Day 270');
  await page.locator('#branch').selectOption('root');
  await page.getByRole('button', { name: 'Enter', exact: true }).click();
  await expect(page.locator('#branch')).toHaveValue('root');
  await expect(page.locator('#history')).toContainText('crisis');
  await expect(page.locator('#history')).not.toContainText('crisis averted');
});

test('a v0.1 browser save migrates on mobile and direction buttons work', async ({ page }) => {
  const { create, command } = await import('../../packages/simulation/index.ts');
  const { bodies, ...previous } = command(create(), { type: 'train', days: 30 });
  const legacy = { ...previous, version: 1 };
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(payload => {
    if (!localStorage.getItem('infinity-production-v1')) localStorage.setItem('infinity-production-v1', payload);
  }, JSON.stringify(legacy));
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('Imported the previous browser save');
  await expect(page.locator('#status')).toContainText('Soul XP 30');
  await page.getByRole('button', { name: 'Walk east' }).click();
  await expect(page.locator('#location')).toContainText('10, 6');
  await page.reload();
  await expect(page.locator('#location')).toContainText('10, 6');
});

test('the Arcane release journey hides unreleased destinations and supports local rebirth', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('New journey');
  await expect(page.getByLabel('Destination').locator('option')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Transmigrate' })).toBeHidden();
  for (let year = 1; year <= 8; year++) {
    await page.getByRole('button', { name: 'Wait 10 years' }).click();
    await expect(page.locator('#status')).toContainText(`Day ${year * 3650} ·`);
  }
  await expect(page.locator('#body')).toContainText('Disembodied soul');
  await page.getByRole('button', { name: 'Reincarnate' }).click();
  await expect(page.locator('#body')).toContainText('Vesper Archive · Age 0');
  await page.reload();
  await expect(page.locator('#status')).toContainText('Life 2');
  await expect(page.getByRole('button', { name: 'Walk east' })).toBeDisabled();
});

test('local resident occupations and activities update and survive reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('New journey');
  await page.getByText('Local residents', { exact: true }).click();
  await expect(page.locator('#residents')).toContainText('Kael Ashford · Archive keeper');
  await expect(page.locator('#residents')).toContainText('Between activities');
  await page.getByRole('button', { name: 'Wait 90 days' }).click();
  await expect(page.locator('#status')).toContainText('Day 90 ·');
  await expect(page.locator('#residents')).not.toContainText('Between activities');
  const saved = await page.locator('#residents').textContent();
  await page.reload();
  await expect(page.locator('#status')).toContainText('Day 90 ·');
  await expect.poll(() => page.locator('#residents').textContent()).toBe(saved);
});

test('relationship panel exposes a causal memory after reload and a fork keeps its own ties', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('New journey');
  await page.getByRole('button', { name: 'Fork' }).click();
  await expect(page.locator('#branch')).toHaveValue('t1');
  await page.getByRole('button', { name: 'Dispute a decision' }).click();
  await expect(page.locator('#history')).toContainText('challenge');
  await page.reload();
  await expect(page.locator('#branch')).toHaveValue('t1');
  await page.getByText('Local residents', { exact: true }).click();
  await page.getByText('Relationships and memories · Kael Ashford', { exact: true }).click();
  await expect(page.locator('#residents')).toContainText('You · trust -18');
  await expect(page.locator('#residents')).toContainText('challenge · you · e2');
  await page.locator('#branch').selectOption('root');
  await page.getByRole('button', { name: 'Enter', exact: true }).click();
  await expect(page.locator('#residents')).toContainText('You · trust 0');
  await expect(page.locator('#residents')).not.toContainText('challenge · you');
});

test('a dependent is visible in the household after time passes and survives reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('New journey');
  await page.getByRole('button', { name: 'Offer aid' }).click();
  await expect(page.locator('#history')).toContainText('help');
  await page.getByRole('button', { name: 'Wait 10 years' }).click();
  await expect(page.locator('#household')).toContainText('Nell Beck, age');
  await page.reload();
  await expect(page.locator('#household')).toContainText('in the care of Kael Ashford');
  await page.getByRole('button', { name: 'Wait 10 years' }).click();
  await expect(page.locator('#household')).toContainText('Nell Beck ·');
});

test('settlement register shows biological ancestry after a long wait and reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('New journey');
  await page.getByRole('button', { name: 'Offer aid' }).click();
  await expect(page.locator('#history')).toContainText('help');
  await page.getByRole('button', { name: 'Wait 10 years' }).click();
  await expect(page.locator('#status')).toContainText('Day 3650');
  await page.reload();
  await expect(page.locator('#status')).toContainText('Day 3650');
  await page.getByText('Settlement family register').click();
  const select = page.locator('#lineage-resident');
  const descendant = await select.locator('option').filter({ hasText: 'Generation 1' }).first().getAttribute('value');
  await select.selectOption(descendant!);
  await expect(page.locator('#lineage-details')).toContainText(/Biological parents · Resident e\d+ and Resident e\d+/);
  await expect(page.locator('#lineage-details')).toContainText('Adoptive carer · None recorded');
});

test('gather finite timber and recover it from the warehouse after reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('New journey');
  await expect(page.getByRole('button', { name: 'Gather', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Walk west' }).click();
  await page.getByRole('button', { name: 'Gather', exact: true }).click();
  await expect(page.locator('#inventory-status')).toContainText('Timber stand 11');
  await page.getByRole('button', { name: 'Walk east' }).click();
  await page.getByRole('button', { name: 'Deposit', exact: true }).click();
  await expect(page.locator('#item-info')).toContainText('Pack 0 · Warehouse locker 1');
  await page.reload();
  await expect(page.locator('#item-info')).toContainText('Pack 0 · Warehouse locker 1');
  await page.getByRole('button', { name: 'Withdraw', exact: true }).click();
  await expect(page.locator('#item-info')).toContainText('Pack 1 · Warehouse locker 0');
});

test('visit the Vesper fields and receive a conserved wage after a three-day shift', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('New journey');
  await expect(page.locator('#realm')).toContainText('Vesper Hollow');
  const work = page.getByRole('button', { name: 'Work the Vesper fields' });
  await expect(work).toBeDisabled();
  await page.getByRole('button', { name: 'Walk south' }).click();
  await expect(work).toBeEnabled();
  await work.click();
  await expect(page.locator('#status')).toContainText('Day 3');
  await expect(page.locator('#farm-status')).toContainText('Vesper granary 22 rations · Your farm wages 2 / 12');
  await page.reload();
  await expect(page.locator('#farm-status')).toContainText('Vesper granary 22 rations · Your farm wages 2 / 12');
});

test('an unreleased destination save remains exportable without exposing unfinished gameplay', async ({ page }) => {
  const { create } = await import('../../packages/simulation/index.ts');
  await page.addInitScript(payload => localStorage.setItem('infinity-production-v1', payload),
    JSON.stringify(create(17, 'modern')));
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('Imported the previous browser save');
  await expect(page.locator('#unreleased')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Export' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Walk east' })).toBeHidden();
});

test('craft and equip a unique drawknife, then extract two lengths with one action', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('New journey');
  const walk = (dir: string) => page.getByRole('button', { name: 'Walk ' + dir }).click();
  const gather = () => page.getByRole('button', { name: 'Gather', exact: true }).click();
  await walk('west');
  await gather();
  await expect(page.locator('#item-info')).toContainText('Pack 1');
  await gather();
  await expect(page.locator('#item-info')).toContainText('Pack 2');
  await walk('east');
  await page.getByRole('button', { name: 'Make timber brace' }).click();
  await expect(page.locator('#status')).toContainText('Day 5');
  await walk('east');
  await expect(page.locator('#location')).toContainText('10, 6');
  await walk('east');
  await page.locator('#inventory-item').selectOption('stone');
  await gather();
  await expect(page.locator('#item-info')).toContainText('Pack 1');
  await walk('west');
  await expect(page.locator('#location')).toContainText('10, 6');
  await walk('west');
  await page.getByRole('button', { name: 'Make drawknife' }).click();
  await expect(page.locator('#tool-status')).toContainText('Unequipped');
  await page.getByRole('button', { name: 'Equip drawknife' }).click();
  await expect(page.locator('#tool-status')).toContainText('Condition 3 / 3');
  await page.locator('#inventory-item').selectOption('timber');
  await walk('west');
  await gather();
  await expect(page.locator('#item-info')).toContainText('Pack 2');
  await page.reload();
  await expect(page.locator('#tool-status')).toContainText('Condition 2 / 3');
  await walk('east');
  await page.getByRole('button',{name:'Repair drawknife'}).click();
  await expect(page.locator('#tool-status')).toContainText('Condition 3 / 3');
});

test('explore Alderwake, defeat its husk, recover evidence and return after reload', async ({ page }, info) => {
  test.setTimeout(90000);
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('New journey');
  await page.getByRole('button', {name:'Train 30 days'}).click();
  await expect(page.locator('#status')).toContainText('Day 30');
  const walk = async (dir: string, x: number, y: number) => {
    await page.getByRole('button', { name: 'Walk ' + dir }).click();
    await expect(page.locator('#location')).toContainText(`Position ${x}, ${y}.`);
  };
  await walk('north', 9, 5);
  for (let x = 10; x <= 15; x++) await walk('east', x, 5);
  await walk('south', 15, 6);
  await page.getByRole('button', { name: 'Enter Alderwake Wood' }).click();
  await expect(page.locator('#realm')).toContainText('Alderwake Wood');
  for (let x = 4; x <= 6; x++) await walk('east', x, 6);
  await expect(page.locator('#encounter-status')).toContainText('Preparing strike');
  const attack = page.getByRole('button', { name: 'Attack', exact: true });
  for (const health of [9, 4, 0]) {
    await attack.click();
    await expect(page.locator('#encounter-status')).toContainText(`Bramble husk ${health}/14`);
  }
  await page.getByRole('button', { name: 'Recover archive seal' }).click();
  await expect(page.locator('#history')).toContainText('Recovered a brass archive seal');
  await page.reload();
  await expect(page.locator('#encounter-status')).toContainText('Defeated');
  await expect(page.getByRole('button', { name: 'Recover archive seal' })).toBeDisabled();
  for (let x = 5; x >= 3; x--) await walk('west', x, 6);
  await page.getByRole('button', { name: 'Return to Vesper Hollow' }).click();
  await expect(page.locator('#realm')).toContainText('Vesper Hollow');
  await walk('north', 15, 5);
  for (let x = 14; x >= 9; x--) await walk('west', x, 5);
  await page.getByRole('button', { name: 'Show Kael the seal' }).click();
  await page.getByRole('button', { name: 'Learn Vesper Ward' }).click();
  await expect(page.locator('#history')).toContainText('Kael taught the Vesper Ward');
  for (let x = 10; x <= 15; x++) await walk('east', x, 5);
  await walk('south', 15, 6);
  await page.getByRole('button', { name: 'Enter Alderwake Wood' }).click();
  await page.getByRole('button', { name: 'Cast Vesper Ward' }).click();
  await expect(page.locator('#encounter-status')).toContainText('Mana 4/8');
  await page.reload();
  await expect(page.locator('#encounter-status')).toContainText('Mana 4/8');
  for(let x=4;x<=15;x++)await walk('east',x,6);
  await page.getByRole('button',{name:'Enter Forgotten Archive'}).click();
  await expect(page.locator('#realm')).toContainText('Forgotten Archive');
  await walk('north',2,5);await walk('north',2,4);
  await page.getByRole('button',{name:'Read entrance inscription'}).click();
  await expect(page.locator('#archive-lore')).toContainText('single history');
  await walk('south',2,5);await walk('south',2,6);
  for(let x=3;x<=5;x++)await walk('east',x,6);
  await page.getByRole('button',{name:'Use brass seal'}).click();
  for(let x=6;x<=7;x++)await walk('east',x,6);
  for(let y=5;y>=3;y--)await walk('north',7,y);
  await page.getByRole('button',{name:'Study witness catalogue'}).click();
  await expect(page.locator('#archive-lore')).toContainText('Ember Bolt');
  await walk('east',8,3);await walk('east',9,3);await walk('south',9,4);
  await page.getByRole('button',{name:'Activate witness rune'}).click();
  await expect(page.locator('#quest-journal')).toContainText('Hollow Archivist');
  await page.reload();await expect(page.locator('#location')).toContainText('Position 9, 4');
  await walk('north',9,3);
  for(let x=10;x<=14;x++)await walk('east',x,3);
  await page.getByRole('button',{name:'Recite witness oath'}).click();
  await expect(page.locator('#archive-hud')).toContainText('Hollow Archivist Pacified');
  await walk('east',15,3);
  for(let y=4;y<=7;y++)await walk('south',15,y);
  await page.getByRole('button',{name:'Recover Witness Ledger'}).click();
  await expect(page.locator('#quest-journal')).toContainText('Return to the village pool');
  await page.screenshot({path:info.outputPath('archive-gameplay.png'),fullPage:true});
  for(let y=6;y>=3;y--)await walk('north',15,y);
  for(let x=14;x>=7;x--)await walk('west',x,3);
  for(let y=4;y<=6;y++)await walk('south',7,y);
  for(let x=6;x>=2;x--)await walk('west',x,6);
  await page.getByRole('button',{name:'Leave the Archive'}).click();
  await expect(page.locator('#realm')).toContainText('Alderwake Wood');
  for(let x=14;x>=3;x--)await walk('west',x,6);
  await page.getByRole('button',{name:'Return to Vesper Hollow'}).click();
  await walk('north',15,5);
  for(let x=14;x>=9;x--)await walk('west',x,5);
  await page.getByRole('button',{name:'Reveal Ledger to Kael'}).click();
  await expect(page.locator('#quest-journal')).toContainText('Adventure complete');
  await page.reload();await expect(page.locator('#quest-journal')).toContainText('Kael safeguards');
  await expect(page.locator('#history')).toContainText('Kael received the Witness Ledger');
});

test('craft and equip a conventional club and keep it across reload',async({page})=>{
 await page.goto('/');await expect(page.locator('#notice')).toContainText('New journey');
 await page.getByRole('button',{name:'Walk west'}).click();
 await page.getByRole('button',{name:'Gather',exact:true}).click();
 await expect(page.locator('#item-info')).toContainText('Pack 1');
 await page.getByRole('button',{name:'Walk east'}).click();
 await page.locator('#equipment-recipe').selectOption('club');
 await page.getByRole('button',{name:'Make wooden club'}).click();
 await expect(page.locator('#tool-status')).toContainText('Condition 5 / 5');
 await page.getByRole('button',{name:'Equip wooden club'}).click();
 await expect(page.locator('#tool-status')).toContainText('Equipped');
 await page.reload();await expect(page.locator('#tool-status')).toContainText('Equipped');
 await expect(page.locator('#tool-selection')).toContainText('Wooden club');
});

test('create a named character, work for crowns, trade and resume the same wallet',async({page})=>{
 await page.goto('/');await expect(page.locator('#notice')).toContainText('New journey');
 await page.getByText('Create a new character',{exact:true}).click();
 await page.locator('#character-name').fill('Lyra');
 await page.locator('#character-seed').fill('17');
 await page.getByRole('button',{name:'Create character'}).click();
 await expect(page.locator('#body')).toContainText('Lyra');
 await page.getByRole('button',{name:'Walk south'}).click();
 await page.getByRole('button',{name:'Work the Vesper fields'}).click();
 await expect(page.locator('#market-status')).toContainText('Your wallet: 4 crowns');
 await page.getByRole('button',{name:'Walk north'}).click();
 await page.getByRole('button',{name:'Buy selected item'}).click();
 await expect(page.locator('#item-info')).toContainText('Pack 1');
 await expect(page.locator('#market-status')).toContainText('Your wallet: 0 crowns');
 await page.getByRole('button',{name:'Sell selected item'}).click();
 await expect(page.locator('#item-info')).toContainText('Pack 0');
 await expect(page.locator('#market-status')).toContainText('Your wallet: 2 crowns');
 await page.reload();
 await expect(page.locator('#body')).toContainText('Lyra');
 await expect(page.locator('#market-status')).toContainText('Your wallet: 2 crowns');
});

test('mobile HUD and optional audio and motion controls remain usable',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 await expect(page.locator('#notice')).toContainText('New journey');
 await expect(page.locator('#health-bar')).toHaveAttribute('max','20');
 await page.getByText('Settings',{exact:true}).click();
 await page.getByLabel('Reduce movement animation').check();
 await page.getByLabel('Enable local audio').check();
 await expect(page.getByLabel('Enable local audio')).toBeChecked();
 await page.getByRole('button',{name:'Walk south'}).click();
 await expect(page.locator('#location')).toContainText('Position 9, 7');
 await page.getByLabel('Enable local audio').uncheck();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('fight the Archivist with a learned bolt, weapon, and recovered healing magic',async({page},info)=>{
 test.setTimeout(90000);
 const {create,command}=await import('../../packages/simulation/index.ts');
 let s=create();
 const act=(action: 'enter'|'leave'|'attack'|'guard'|'tick'|'loot'|'report'|'learn'|'rest')=>{s=command(s,{type:'woodland',action});};
 const arc=(action:'enter'|'read'|'unseal'|'study'|'attune')=>{s=command(s,{type:'archive',action});};
 const walk=(direction:'north'|'south'|'east'|'west',n=1)=>{for(let i=0;i<n;i++)s=command(s,{type:'move',direction});};
 s=command(s,{type:'train',days:60});
 walk('west');s=command(s,{type:'resource',operation:'gather',item:'timber'});walk('east');
 s=command(s,{type:'tool',operation:'make',kind:'club'});
 const id=Object.keys(s.branches.root.worlds.arcane.inventory!.tools!)[0];
 s=command(s,{type:'tool',operation:'equip',id});
 walk('north');walk('east',6);walk('south');act('enter');walk('east',3);
 for(let i=0;i<4;i++)act('tick');
 for(let i=0;i<60&&s.branches.root.worlds.arcane.woodland!.enemy.health;i++) {act('attack');act('tick');}
 expect(s.branches.root.worlds.arcane.woodland!.enemy.health).toBe(0);
 act('loot');walk('west',3);act('leave');walk('north');walk('west',6);act('report');act('learn');
 walk('south');if(s.branches.root.worlds.arcane.woodland!.fighters[1].health<20)act('rest');
 walk('north');walk('east',6);walk('south');act('enter');walk('east',12);arc('enter');
 walk('north',2);arc('read');walk('south',2);walk('east',3);arc('unseal');
 walk('east',2);walk('north',3);arc('study');walk('east',2);walk('south');arc('attune');
 walk('north');walk('east',5);walk('north');
 await page.addInitScript(payload=>{if(!localStorage.getItem('infinity-production-v1'))localStorage.setItem('infinity-production-v1',payload);},JSON.stringify(s));
 await page.goto('/');
 await expect(page.locator('#realm')).toContainText('Forgotten Archive');
 await expect(page.locator('#archive-hud')).toContainText('Hollow Archivist 18/18');
 await expect.poll(async()=>Number(await page.locator('#health-bar').getAttribute('value'))).toBeLessThan(20);
 await page.screenshot({path:info.outputPath('archive-boss.png'),fullPage:true});
 await page.getByRole('button',{name:'Cast Ember Bolt'}).click();
 await expect(page.locator('#archive-hud')).toContainText('Hollow Archivist 12/18');
 await page.getByRole('button',{name:'Walk south'}).click();
 await expect(page.locator('#location')).toContainText('Position 14, 3');
 for(const hp of [5,0]){
  await page.getByRole('button',{name:'Archive attack'}).click();
  await expect(page.locator('#archive-hud')).toContainText('Hollow Archivist '+hp+'/18');
 }
 const step=async(dir:string,x:number,y:number)=>{await page.getByRole('button',{name:'Walk '+dir}).click();await expect(page.locator('#location')).toContainText('Position '+x+', '+y);};
 await step('east',15,3);for(let y=4;y<=7;y++)await step('south',15,y);
 await page.getByRole('button',{name:'Recover Witness Ledger'}).click();
 const injured=Number(await page.locator('#health-bar').getAttribute('value'));
 expect(injured).toBeLessThan(20);
 await page.getByRole('button',{name:'Archive Mending Light'}).click();
 await expect.poll(async()=>Number(await page.locator('#health-bar').getAttribute('value'))).toBe(Math.min(20,injured+5));
 await expect(page.locator('#archive-hud')).toContainText('Mana 2/8');
 await page.reload();await expect(page.locator('#quest-journal')).toContainText('Return to the village pool');
 await expect(page.locator('#archive-hud')).toContainText('Hollow Archivist 0/18');
});

test('record equipment beneficiary and observe one transfer after death',async({page})=>{
 test.setTimeout(90000);await page.goto('/');await expect(page.locator('#notice')).toContainText('New journey');
 await page.getByRole('button',{name:'Walk west'}).click();await page.getByRole('button',{name:'Gather',exact:true}).click();
 await expect(page.locator('#item-info')).toContainText('Pack 1');await page.getByRole('button',{name:'Walk east'}).click();
 await page.locator('#equipment-recipe').selectOption('club');await page.getByRole('button',{name:'Make wooden club'}).click();
 await expect(page.locator('#tool-status')).toContainText('Condition 5 / 5');
 await page.getByText('Equipment inheritance',{exact:true}).click();await page.locator('#will-hero').click();
 await expect(page.locator('#estate-status')).toContainText('Equipment will: Kael Ashford');
 for(let i=0;i<9;i++){
  if(await page.getByRole('button',{name:'Reincarnate'}).isEnabled())break;
  await page.getByRole('button',{name:'Wait 10 years'}).click();
  await expect(page.locator('#status')).toContainText('Day '+(2+(i+1)*3650));
 }
 await expect(page.locator('#estate-status')).toContainText('Wooden club → Kael Ashford');
 await page.getByRole('button',{name:'Reincarnate'}).click();
 await expect(page.locator('#status')).toContainText('Life 2');
 await expect(page.locator('#tool-selection').locator('option')).toHaveCount(0);
 await page.reload();await expect(page.locator('#estate-status')).toContainText('Wooden club → Kael Ashford');
});

test('craft a hunting bow, aim and fire on mobile; guidance remains disabled across reload',async({page},info)=>{
 test.setTimeout(90000);await page.setViewportSize({width:390,height:844});await page.goto('/');
 await expect(page.locator('#notice')).toContainText('New journey');
 await page.getByRole('button',{name:'Hide guidance'}).click();
 await page.reload();await expect(page.locator('#tutorial-panel')).toBeHidden();
 const walk=async(direction:string)=>{await page.getByRole('button',{name:'Walk '+direction}).click();};
 await walk('west');
 for(let n=1;n<=4;n++){await page.getByRole('button',{name:'Gather',exact:true}).click();await expect(page.locator('#item-info')).toContainText('Pack '+n);}
 await walk('east');await page.getByRole('button',{name:'Make timber brace'}).click();
 await expect(page.locator('#item-info')).toContainText('Pack 2');
 await page.locator('#equipment-recipe').selectOption('bow');
 await page.getByRole('button',{name:'Make hunting bow'}).click();await expect(page.locator('#tool-status')).toContainText('Condition 5 / 5');
 await page.getByRole('button',{name:'Equip hunting bow'}).click();await expect(page.locator('#tool-status')).toContainText('Equipped');
 await walk('east');await walk('east');await page.locator('#inventory-item').selectOption('stone');
 await page.getByRole('button',{name:'Gather',exact:true}).click();await expect(page.locator('#item-info')).toContainText('Pack 1');
 await walk('west');await walk('west');await page.getByRole('button',{name:'Craft four arrows'}).click();await expect(page.locator('#arrow-count')).toContainText('4/24');
 await walk('north');for(let i=0;i<6;i++)await walk('east');await walk('south');
 await page.getByRole('button',{name:'Enter Alderwake Wood'}).click();
 await expect(page.locator('#archery-status')).toContainText('Arrows 4');
 await page.screenshot({path:info.outputPath('mobile-archery.png'),fullPage:true});
 await page.locator('#aim').selectOption('east');
 await page.getByRole('button',{name:'Shoot arrow'}).click();
 await expect(page.locator('#archery-status')).toContainText('Arrows 3');
 await page.reload();await expect(page.locator('#archery-status')).toContainText('Arrows 3');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('customized body profile persists and specialty improves farming',async({page},info)=>{
 await page.goto('/');await expect(page.locator('#notice')).toContainText('New journey');
 await page.getByText('Create a new character',{exact:true}).click();
 await page.locator('#character-name').fill('Rowan');
 await page.locator('#profile-background').selectOption('farmhand');
 await page.locator('#profile-skin').selectOption('deep');
 await page.locator('#profile-hair').selectOption('long');
 await page.locator('#profile-clothing').selectOption('indigo');
 await page.getByRole('button',{name:'Create character'}).click();
 await expect(page.locator('#body')).toContainText('Rowan');await expect(page.locator('#body')).toContainText('farmhand');
 await page.getByRole('button',{name:'Walk south'}).click();
 for(const day of [3,6,8]){await page.getByRole('button',{name:'Work the Vesper fields'}).click();await expect(page.locator('#status')).toContainText('Day '+day);}
 await page.reload();await expect(page.locator('#body')).toContainText('farmhand');await expect(page.locator('#status')).toContainText('Day 8');
 await page.screenshot({path:info.outputPath('custom-character.png'),fullPage:true});
});

test('earn a cooperative room and retain it after reload',async({page})=>{
 await page.goto('/');await expect(page.locator('#notice')).toContainText('New journey');
 await page.getByRole('button',{name:'Walk south'}).click();
 await page.getByRole('button',{name:'Work the Vesper fields'}).click();
 await expect(page.locator('#status')).toContainText('Day 3');
 await page.getByRole('button',{name:'Walk north'}).click();
 await page.getByText('Residence',{exact:true}).click();
 await page.getByRole('button',{name:'Apply for cooperative room'}).click();
 await expect(page.locator('#residence-status')).toContainText('personal lawful occupancy');
 await page.reload();await expect(page.locator('#residence-status')).toContainText('Cooperative room');
 await expect(page.locator('#residence-claim')).toBeDisabled();
});

test('capture representative production UI latency and frame intervals',async({page},info)=>{
 const {writeFile,mkdir}=await import('node:fs/promises');
 const {dirname}=await import('node:path');
 const timings:Record<string,number|undefined>={};
 let start=performance.now();await page.goto('/');await expect(page.locator('#notice')).toContainText('New journey');timings.startupUiMs=performance.now()-start;
 start=performance.now();await page.getByRole('button',{name:'Walk south'}).click();await expect(page.locator('#location')).toContainText('Position 9, 7');timings.moveUiMs=performance.now()-start;
 start=performance.now();await page.getByRole('button',{name:'Work the Vesper fields'}).click();await expect(page.locator('#status')).toContainText('Day 3');timings.farmUiMs=performance.now()-start;
 start=performance.now();await page.getByRole('button',{name:'Save',exact:true}).click();await expect(page.locator('#notice')).toContainText('Journey saved');timings.saveUiMs=performance.now()-start;
 start=performance.now();await page.reload();await expect(page.locator('#status')).toContainText('Day 3');timings.reloadUiMs=performance.now()-start;
 const frames=await page.evaluate(async()=>{
  const samples:number[]=[];let previous=0;
  await new Promise<void>(resolve=>{function frame(now:number){if(previous)samples.push(now-previous);previous=now;if(samples.length>=30)resolve();else requestAnimationFrame(frame);}requestAnimationFrame(frame);});
  const sorted=[...samples].sort((a,b)=>a-b);
  return {meanMs:samples.reduce((a,b)=>a+b,0)/samples.length,p95Ms:sorted[Math.floor(sorted.length*.95)],sampleCount:samples.length,jsHeapBytes:(performance as Performance&{memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize};
 });
 start=performance.now();await page.getByRole('button',{name:'Wait 10 years'}).click();await expect(page.locator('#status')).toContainText('Day 3653');timings.tenYearUiMs=performance.now()-start;
 const file=info.outputPath('performance.json');await mkdir(dirname(file),{recursive:true});
 await writeFile(file,JSON.stringify({environment:'Hosted Chromium; wall-clock UI response including Playwright waits, not isolated engine or disk latency; idle requestAnimationFrame sample, not combat FPS',project:info.project.name,viewport:page.viewportSize(),timings,frames},null,2)+'\n');
});

test('interactive guidance recognizes a real move and persists skipped lessons',async({page})=>{
 await page.goto('/');await expect(page.locator('#notice')).toContainText('New journey');
 await expect(page.locator('#tutorial-progress')).toContainText('0 / 14');
 await page.getByRole('button',{name:'Walk south'}).click();await expect(page.locator('#tutorial-progress')).toContainText('1 / 14');
 await page.getByRole('button',{name:'Skip current lesson'}).click();await expect(page.locator('#tutorial-progress')).toContainText('2 / 14');
 await page.reload();await expect(page.locator('#tutorial-progress')).toContainText('2 / 14');
 await page.getByRole('button',{name:'Hide guidance'}).click();await expect(page.locator('#tutorial-panel')).toBeHidden();
 await page.getByText('How to play',{exact:true}).click();await page.getByRole('button',{name:'Show contextual guidance'}).click();await expect(page.locator('#tutorial-panel')).toBeVisible();
});
