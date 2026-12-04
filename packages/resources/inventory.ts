import { z } from 'zod';
import { equipment, unarmed, type Kind, type Slot } from '../combat/equipment.ts';
import type { GameEvent } from '../simulation/schema.ts';

export const provisionsDefinition = {
  id: 'provisions', revision: 1, name: 'Provisions', unit: 'ration', category: 'food',
  maxPersonalStack: 12, material: 'Abstract fictional ration',
} as const;

export const items = {
  timber: { name: 'Timber', massGrams: 2000, unit: 'length', category: 'raw resource',
    material: 'Fictional settlement hardwood', description: 'Straight pieces of seasoned wood.' },
  stone: { name: 'Stone', massGrams: 3000, unit: 'piece', category: 'raw resource',
    material: 'Fictional settlement quarry stone', description: 'Hand-sized pieces from the quarry spoil.' },
  brace: { name: 'Timber brace', massGrams: 4000, unit: 'brace', category: 'processed material',
    material: 'Fictional settlement hardwood', description: 'A paired timber support fitted at the warehouse bench.' },
} as const;

const count = z.number().int().nonnegative();
export const itemId = z.enum(['timber', 'stone', 'brace']);
export type Item = z.infer<typeof itemId>;
const stack = z.record(itemId, count);
export const toolDefinition=equipment.drawknife;
export const equipmentKind=z.enum(['drawknife','club','sword','spear','shield','armor','bow']);
export const toolOperation = z.enum(['make', 'equip', 'store', 'retrieve', 'repair']);
export type ToolOperation = z.infer<typeof toolOperation>;
const tools = z.record(z.string().regex(/^e[1-9]\d*$/), z.object({
  life: count.positive(), durability: count.max(5),
  custody: z.enum(['pack','locker','estate','beneficiary']), equipped: z.boolean(),kind:equipmentKind.optional(),beneficiary:z.enum(['arcane:hero','arcane:rival']).optional(),
}));
export const inventorySchema = z.object({
  timber: count.max(12), stone: count.max(10),
  packs: z.record(z.string().regex(/^[1-9]\d*$/), stack),
  lockers: z.record(z.string().regex(/^[1-9]\d*$/), stack),
  tools: tools.optional(), arrows:z.record(z.string().regex(/^[1-9]\d*$/),count.max(24)).optional(),
});
export type Inventory = z.infer<typeof inventorySchema>;
export const initialInventory = (): Inventory => ({ timber: 12, stone: 10, packs: {}, lockers: {}, tools: {} });
export const packLimitGrams = 12000;
export const facility = { x: 8, y: 5 };
export const deposits = { timber: { x: 7, y: 5 }, stone: { x: 10, y: 5 } } as const;
export type Operation = 'gather' | 'deposit' | 'withdraw' | 'craft';

export function mass(balance: Inventory['packs'][string]) {
  return items.timber.massGrams * balance.timber +
    items.stone.massGrams * balance.stone + items.brace.massGrams * balance.brace;
}

type Equipment=NonNullable<Inventory['tools']>[string];
export const definitionOf=(tool:Equipment)=>equipment[tool.kind??'drawknife'];
export function toolMass(inventory:Inventory,life:number){
 return Object.values(inventory.tools??{}).filter(t=>t.life===life&&t.custody==='pack').reduce((sum,t)=>sum+definitionOf(t).massGrams,0)+(inventory.arrows?.[life]??0)*100;
}
export function activeEquipment(inventory:Inventory,life:number,slot:Slot){
 return Object.entries(inventory.tools??{}).find(([,t])=>t.life===life&&t.custody==='pack'&&t.equipped&&t.durability>0&&definitionOf(t).slot===slot);
}
export function activeTool(inventory:Inventory,life:number){
 const t=activeEquipment(inventory,life,'main');return t&&(t[1].kind??'drawknife')==='drawknife'?t[1]:undefined;
}
export function combatEquipment(inventory:Inventory|undefined,life:number){
 const main=inventory&&activeEquipment(inventory,life,'main'),off=inventory&&activeEquipment(inventory,life,'off'),body=inventory&&activeEquipment(inventory,life,'body');
 return {main,off,body,gear:{weapon:main?definitionOf(main[1]).weapon??unarmed:unarmed,shield:Boolean(off),armor:Boolean(body)}};
}
export function canMake(pack:Inventory['packs'][string],kind:Kind){
 const recipe=equipment[kind].recipe;return pack.timber>=recipe.timber&&pack.stone>=recipe.stone&&pack.brace>=recipe.brace;
}
export function handleTool(inventory:Inventory,operation:ToolOperation,life:number,id:string,kind:Kind='drawknife'){
 const owner=String(life),pack=inventory.packs[owner]??{timber:0,stone:0,brace:0},tools=inventory.tools??={};
 if(operation==='make'){
  const d=equipment[kind],recipe=d.recipe;
  if(Object.hasOwn(tools,id)||!canMake(pack,kind))throw new Error('Missing equipment recipe components');
  const after=mass(pack)-recipe.timber*items.timber.massGrams-recipe.stone*items.stone.massGrams-recipe.brace*items.brace.massGrams;
  if(after+toolMass(inventory,life)+d.massGrams>packLimitGrams)throw new Error('Equipment exceeds pack capacity');
  pack.timber-=recipe.timber;pack.stone-=recipe.stone;pack.brace-=recipe.brace;inventory.packs[owner]=pack;
  tools[id]={life,durability:d.maxDurability,custody:'pack',equipped:false,...(kind==='drawknife'?{}:{kind})};return;
 }
 const t=Object.hasOwn(tools,id)?tools[id]:undefined;
 if(!t||t.life!==life||t.custody==='estate'||t.custody==='beneficiary')throw new Error('This physical life does not own accessible equipment');
 const d=definitionOf(t);
 switch(operation){
 case 'equip':
  if(t.custody!=='pack'||!t.durability)throw new Error('Retrieve and repair equipment before equipping it');
  for(const owned of Object.values(tools))if(owned.life===life&&definitionOf(owned).slot===d.slot)owned.equipped=false;
  t.equipped=true;break;
 case 'store':
  if(t.custody!=='pack')throw new Error('Tool already stored');
  t.equipped=false;t.custody='locker';break;
 case 'retrieve':
  if(t.custody!=='locker'||mass(pack)+toolMass(inventory,life)+d.massGrams>packLimitGrams)throw new Error('Retrieve requires locker custody and pack space');
  t.custody='pack';break;
 case 'repair':
  if(t.custody!=='pack'||t.durability>=d.maxDurability||pack.timber<1)throw new Error('Repair requires worn equipment and one length of timber');
  pack.timber--;t.durability=d.maxDurability;break;
 }
}
export function wearEquipment(inventory:Inventory,life:number,id:string){
 const t=inventory.tools?.[id];if(!t||t.life!==life||t.custody!=='pack'||!t.equipped||!t.durability)throw new Error('Invalid equipment wear');t.durability--;
}
export function holdEstate(inventory:Inventory,life:number){
 let moved=false;for(const t of Object.values(inventory.tools??{}))if(t.life===life&&(t.custody==='pack'||t.custody==='locker')){t.custody='estate';t.equipped=false;moved=true;}return moved;
}

export function inheritEquipment(inventory:Inventory,life:number,id:string,beneficiary:'arcane:hero'|'arcane:rival'){
 const t=inventory.tools?.[id];if(!t||t.life!==life||t.custody!=='estate'||t.beneficiary)throw new Error('Invalid or already transferred estate item');
 t.custody='beneficiary';t.equipped=false;t.beneficiary=beneficiary;
}

export function makeArrows(i:Inventory,life:number){
 const pack=i.packs[life];const n=i.arrows?.[life]??0;
 if(!pack||pack.timber<1||pack.stone<1||n>20)throw new Error('Four arrows require timber, stone and quiver space');
 pack.timber--;pack.stone--; (i.arrows??={})[life]=n+4;
}
export function spendArrow(i:Inventory,life:number,id:string){
 const t=i.tools?.[id];if(t?.kind!=='bow'||!i.arrows?.[life])throw new Error('Equip a usable bow and craft arrows');
 wearEquipment(i,life,id);i.arrows[life]--;
}

type Balance = { quantity: number; capacity: number };

// Resolve both sides before writing. Callers bind accounts to authorized owners and locations.
export function moveQuantity(source: Balance, destination: Balance, quantity: number) {
  if (!Number.isSafeInteger(quantity) || quantity <= 0 || source === destination ||
      !Number.isSafeInteger(source.quantity) || !Number.isSafeInteger(destination.quantity) ||
      source.quantity < quantity || destination.quantity < 0 ||
      !Number.isSafeInteger(destination.quantity + quantity) ||
      destination.quantity + quantity > destination.capacity) throw new Error('Inventory transfer rejected');
  source.quantity -= quantity;
  destination.quantity += quantity;
}

export function provisionChange(account: { provisions: number }, difference: number) {
  const resident = { quantity: account.provisions, capacity: 12 };
  const external = { quantity: Math.max(0, difference), capacity: 12 };
  if (difference > 0) moveQuantity(external, resident, difference);
  if (difference < 0) moveQuantity(resident, external, -difference);
  account.provisions = resident.quantity;
}

export function transferProvisions(source: { provisions: number }, destination: { provisions: number }, quantity: number) {
  if (source === destination) throw new Error('Cannot transfer to the same provision account');
  const from = { quantity: source.provisions, capacity: 12 };
  const to = { quantity: destination.provisions, capacity: 12 };
  moveQuantity(from, to, quantity);
  source.provisions = from.quantity;
  destination.provisions = to.quantity;
}

export function transact(inventory: Inventory, operation: Operation, item: Item, life: number,skillBonus=false) {
  const owner = String(life);
  const empty = { timber: 0, stone: 0, brace: 0 };
  const pack = inventory.packs[owner] ?? { ...empty };
  const locker = inventory.lockers[owner] ?? { ...empty };
  if (operation === 'craft') {
    if (item !== 'brace' || pack.timber < 2) throw new Error('A brace requires two lengths of timber');
    // Two 2 kg lengths are transformed into one 4 kg brace at the bench.
    pack.timber -= 2;
    pack.brace++;
    inventory.packs[owner] = pack;
    return;
  }
  const fromPack = operation === 'deposit';
  if (operation === 'gather' && item === 'brace') throw new Error('A brace must be made at the bench');
  const raw = item === 'brace' ? 0 : inventory[item];
  const source = { quantity: fromPack ? pack[item] : operation === 'withdraw' ? locker[item] : raw, capacity: 12 };
  const destination = {
    quantity: fromPack ? locker[item] : pack[item],
    capacity: fromPack ? 24 : pack[item] + Math.floor((packLimitGrams - mass(pack) - toolMass(inventory, life)) / items[item].massGrams),
  };
  const tool = operation === 'gather' && item === 'timber' ? activeTool(inventory, life) : undefined;
  const quantity = (tool||skillBonus&&operation==='gather') && source.quantity >= 2 && destination.capacity - destination.quantity >= 2 ? 2 : 1;
  moveQuantity(source, destination, quantity);
  if (tool && quantity === 2) tool.durability--;
  if (operation === 'deposit') {
    pack[item] = source.quantity;
    locker[item] = destination.quantity;
    inventory.lockers[owner] = locker;
  } else {
    pack[item] = destination.quantity;
    if (operation === 'withdraw') {
      locker[item] = source.quantity;
      inventory.lockers[owner] = locker;
    } else if (item !== 'brace') inventory[item] = source.quantity;
  }
  inventory.packs[owner] = pack;
}

export function workSite(operation: Operation, item: Item) {
  return operation === 'gather' && item !== 'brace' ? deposits[item] : facility;
}

export function tradePack(inventory:Inventory,life:number,action:'buy'|'sell',item:Item){
 const owner=String(life),pack=inventory.packs[owner]??{timber:0,stone:0,brace:0};
 if(action==='buy'){
  if(mass(pack)+toolMass(inventory,life)+items[item].massGrams>packLimitGrams)throw new Error('Not enough pack space');
  pack[item]++;
 }else{
  if(!pack[item])throw new Error('You cannot sell an item you do not own');
  pack[item]--;
 }
 inventory.packs[owner]=pack;
}
export function inventoryHistory(events: readonly GameEvent[], realm: string, lifeRealms: ReadonlyMap<number, string>) {
  const inventory = initialInventory();
  const wills=new Map<number,'arcane:hero'|'arcane:rival'|undefined>(),dead=new Set<string>(),deadBodies=new Set<number>();
  const gathered=new Map<string,number>();
  const estates=new Map<number,{id:string;day:number;beneficiary?:'arcane:hero'|'arcane:rival'}>();
  for (const event of events) {
    if (event.world !== realm) continue;
    if(event.type==='death'&&event.data.npc)dead.add(event.data.npc);
    if(event.type==='body_death'&&event.data.life)deadBodies.add(event.data.life);
    if(event.type==='equipment_will'){
      const {life,npc,x,y}=event.data;
      if(realm!=='arcane'||!life||lifeRealms.get(life)!==realm||deadBodies.has(life)||x!==facility.x||y!==facility.y||event.parents.length||npc!==undefined&&(npc!=='arcane:hero'&&npc!=='arcane:rival'||dead.has(npc)))throw new Error('Invalid equipment will');
      wills.set(life,npc as 'arcane:hero'|'arcane:rival'|undefined);continue;
    }
    if(event.type==='equipment_inheritance'){
      const {life,npc,tool}=event.data;const estate=life?estates.get(life):undefined;
      if(!life||!npc||!tool||!estate||!estate.beneficiary||estate.beneficiary!==npc||estate.day!==event.day||dead.has(npc)||event.parents.length!==2||!event.parents.includes(estate.id)||!event.parents.includes(tool))throw new Error('Invalid inheritance receipt');
      inheritEquipment(inventory,life,tool,estate.beneficiary);continue;
    }
    if(event.type==='market_event'&&event.data.marketAction!=='wage'){
      const {life,item,marketAction}=event.data;
      if(realm!=='arcane'||!life||lifeRealms.get(life)!==realm||!item||(marketAction!=='buy'&&marketAction!=='sell'))throw new Error('Invalid trade receipt');
      tradePack(inventory,life,marketAction,item);continue;
    }
    if(event.type==='arrow_craft'||event.type==='arrow_shot'){
      const {life,tool,x,y}=event.data;
      if(realm!=='arcane'||!life||lifeRealms.get(life)!==realm||deadBodies.has(life))throw new Error('Invalid arrow owner');
      if(event.type==='arrow_craft'){
       if(x!==facility.x||y!==facility.y||event.parents.length)throw new Error('Invalid arrow crafting site');
       makeArrows(inventory,life);
      }else{
       if(!tool||event.parents.length!==1||event.parents[0]!==tool)throw new Error('Invalid arrow shot receipt');
       spendArrow(inventory,life,tool);
      }
      continue;
    }
    if(event.type==='equipment_wear'){
      const {life,tool}=event.data;
      if(realm!=='arcane'||!life||!tool||lifeRealms.get(life)!==realm||!event.parents.includes(tool))throw new Error('Invalid wear receipt');
      wearEquipment(inventory,life,tool);continue;
    }
    if(event.type==='equipment_estate'){
      const {life}=event.data;
      if(!life||lifeRealms.get(life)!==realm||estates.has(life)||!events.some(death=>event.parents.includes(death.id)&&death.type==='body_death'&&death.data.life===life&&death.world===realm)||!holdEstate(inventory,life))throw new Error('Invalid or duplicate estate');
      const beneficiary=wills.get(life);estates.set(life,{id:event.id,day:event.day,beneficiary:beneficiary&&!dead.has(beneficiary)?beneficiary:undefined});
      continue;
    }
    if (event.type === 'tool_transaction') {
      const { toolAction, tool, life, x, y, toolKind } = event.data;
      if (realm !== 'arcane' || !toolAction || !life || lifeRealms.get(life) !== realm ||
          (toolAction !== 'equip' && (x !== facility.x || y !== facility.y)) ||
          (toolAction !== 'make' && (!tool||toolKind))) throw new Error('Invalid equipment receipt');
      handleTool(inventory, toolAction, life, toolAction === 'make' ? event.id : tool!,toolKind);
      continue;
    }
    if (event.type !== 'resource_transaction') continue;
    const { item, operation, life } = event.data;
    if (!item || !operation || !life || lifeRealms.get(life) !== realm) throw new Error('Invalid resource owner or operation');
    const site = workSite(operation, item);
    if (event.data.x !== site.x || event.data.y !== site.y) throw new Error('Invalid resource location');
    const key=life+':'+item,prior=gathered.get(key)??0;
    if(event.data.skillBonus&&(realm!=='arcane'||operation!=='gather'||prior<6))throw new Error('Invalid extraction mastery');
    transact(inventory, operation, item, life,Boolean(event.data.skillBonus));
    if(operation==='gather')gathered.set(key,prior+1);
  }
  for(const [life,estate] of estates)if(estate.beneficiary&&Object.values(inventory.tools??{}).some(t=>t.life===life&&t.custody==='estate'))throw new Error('Incomplete beneficiary transfer');
  return inventory;
}
