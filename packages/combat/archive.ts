import {fly} from './projectile.ts';
import {z} from 'zod';
import {distance,type Fighter,startGuard,startSwing} from './woodland.ts';
import {type Gear} from './equipment.ts';
import {tickMagic,wardDefinition} from './magic.ts';

// Coordinates are zero-based here; the player-facing map is one-based.
export const archiveGate={x:14,y:5};
export const archiveEntrance={x:1,y:5};
export const sealDoor={x:5,y:5};
export const runeDoor={x:10,y:2};
export const secretDoor={x:10,y:6};
export const inscription={x:2,y:3};
export const library={x:7,y:2};
export const rune={x:8,y:4};
export const secret={x:9,y:6};
export const discovery={x:14,y:7};
export const trapTile={x:8,y:5};
export const archiveTerrain=[
 '#################',
 '#....#....#.....#',
 '#....#..........#',
 '#....#....#.....#',
 '#....#....#.....#',
 '#.........#.....#',
 '#....#..........#',
 '#....#....#.....#',
 '#....#....#.....#',
 '#################',
] as const;
const count=z.number().int().nonnegative();
const point=z.object({x:count,y:count});
export const enemyIds=['sentinel','wisp','archivist'] as const;
export type EnemyId=typeof enemyIds[number];
export const enemies={
 sentinel:{name:'Brass Indexer',origin:'A clockwork attendant that guarded the catalogues.',hp:9,reach:1,detect:3,windup:3,recovery:4,damage:3,mobile:false},
 wisp:{name:'Ink Wisp',origin:'A stray fragment of memory caught in the archive wards.',hp:6,reach:2,detect:3,windup:2,recovery:5,damage:2,mobile:true},
 archivist:{name:'Hollow Archivist',origin:'Keeper Ilyra bound her last memory to the vault to prevent the throne from being used again.',hp:18,reach:2,detect:3,windup:4,recovery:5,damage:4,mobile:false},
} as const;
const enemyState=point.extend({health:count.max(18),windup:count.max(4),cooldown:count.max(6)});
export const archiveActions=['discover','inscription','seal','document','rune','secret','hazard','sentinel','wisp','archivist','pacify','treasure','reveal','private','institution'] as const;
export const archiveActionSchema=z.enum(archiveActions);
export type ArchiveAction=z.infer<typeof archiveActionSchema>;
export const archiveSchema=z.object({
 visitor:count.positive().optional(),position:point,
 inscription:z.boolean(),sealed:z.boolean(),document:z.boolean(),rune:z.boolean(),secret:z.boolean(),
 enemies:z.object({sentinel:enemyState,wisp:enemyState,archivist:enemyState}),
 pacified:z.boolean(),trapSprung:z.boolean().optional(),treasure:count.positive().optional(),outcome:z.enum(['reveal','private','institution']).optional(),
 cast:z.object({target:z.enum(enemyIds),steps:count.min(1).max(2)}).optional(),
});
export type Archive=z.infer<typeof archiveSchema>;
export const initialArchive=():Archive=>({
 position:{...archiveEntrance},inscription:false,sealed:false,document:false,rune:false,secret:false,pacified:false,trapSprung:false,
 enemies:{sentinel:{x:7,y:6,health:9,windup:0,cooldown:0},wisp:{x:9,y:8,health:6,windup:0,cooldown:0},archivist:{x:13,y:3,health:18,windup:0,cooldown:0}},
});
export const same=(a:{x:number;y:number},b:{x:number;y:number})=>distance(a,b)===0;
export const near=(a:{x:number;y:number},b:{x:number;y:number})=>distance(a,b)<=1;
export function archiveWalkable(a:Archive,x:number,y:number){
 if(archiveTerrain[y]?.[x]!=='.')return false;
 const p={x,y};
 return (!same(p,sealDoor)||a.sealed)&&(!same(p,runeDoor)||a.rune)&&(!same(p,secretDoor)||a.secret);
}
export function livingEnemy(a:Archive,id:EnemyId){return a.enemies[id].health>0&&!(id==='archivist'&&a.pacified);}
export function enemyAt(a:Archive,x:number,y:number){return enemyIds.some(id=>livingEnemy(a,id)&&same(a.enemies[id],{x,y}));}
function line(a:Archive,p:{x:number;y:number},q:{x:number;y:number},range:number){
 const gap=distance(p,q);
 if(gap===0||gap>range||p.x!==q.x&&p.y!==q.y)return false;
 const dx=Math.sign(q.x-p.x),dy=Math.sign(q.y-p.y);
 for(let i=1;i<gap;i++)if(!archiveWalkable(a,p.x+i*dx,p.y+i*dy))return false;
 return true;
}
export function target(a:Archive,range:number):EnemyId|undefined{
 return enemyIds.filter(id=>livingEnemy(a,id)&&line(a,a.position,a.enemies[id],range))
  .sort((l,r)=>distance(a.position,a.enemies[l])-distance(a.position,a.enemies[r]))[0];
}
export function archiveRoom(p:{x:number;y:number}){
 return p.x<5?'Entrance of the Drowned Archive':p.x<10?(p.y<4?'Ancient library':p.y<6?'Rune chamber':'Lower stacks'):p.y<6?'Guardian chamber':'Throne records vault';
}
export const ember={name:'Ember Bolt',cost:3,windup:2,cooldown:8,reach:4,damage:6} as const;
export function castEmber(a:Archive,p:Fighter,learned:boolean,strength:number,manaDiscount=0,cooldownDiscount=0){
 const t=target(a,ember.reach);
 if(!learned||strength<5||!t||!p.magic||p.magic.mana<ember.cost-manaDiscount||p.magic.recovery||p.swing||p.projectile||a.cast)return false;
 p.magic.mana-=ember.cost-manaDiscount;p.magic.recovery=ember.cooldown-cooldownDiscount;a.cast={target:t,steps:ember.windup};return true;
}
export function beginArchiveAttack(a:Archive,p:Fighter,g:Gear){
 return !a.cast&&Boolean(target(a,g.weapon.reach))&&startSwing(p,g);
}
export function beginArchiveGuard(p:Fighter,cost=2){return startGuard(p,cost);}
export function stepArchive(a:Archive,p:Fighter,strength:number,g:Gear){
 const defeated:EnemyId[]=[];
 let weaponHit=false,shieldHit=false,armorHit=false,guardedHit=false;
 const hit=(id:EnemyId,n:number)=>{
  const e=a.enemies[id];
  if(!livingEnemy(a,id))return;
  e.health=Math.max(0,e.health-n);
  if(!e.health){e.windup=0;e.cooldown=0;defeated.push(id);}
 };
 const mending=p.magic?.mending===1;
 const warded=p.magic?tickMagic(p.magic):false;
 if(mending)p.health=Math.min(20,p.health+5);
 if(p.cooldown)p.cooldown--;
 if(p.projectile&&!fly(p.projectile,(x,y)=>archiveWalkable(a,x,y),(x,y,damage)=>{
  const id=enemyIds.find(id=>livingEnemy(a,id)&&same(a.enemies[id],{x,y}));if(!id)return false;hit(id,damage);return true;
 }))delete p.projectile;
 if(p.swing&&--p.swing===0){
  p.cooldown=g.weapon.recovery;
  const id=target(a,g.weapon.reach);
  if(id){weaponHit=true;hit(id,g.weapon.damage+Math.min(2,Math.floor(strength/20)));}
 }
 if(a.cast&&--a.cast.steps===0){
  const id=a.cast.target;delete a.cast;
  if(livingEnemy(a,id)&&line(a,a.position,a.enemies[id],ember.reach))hit(id,ember.damage+(id==='wisp'?2:0));
 }
 const guarded=p.guard>0;
 if(p.guard)p.guard--;
 if(!guarded&&!p.swing)p.stamina=Math.min(10,p.stamina+1);
 for(const id of enemyIds){
  if(!livingEnemy(a,id)||p.health===0)continue;
  const e=a.enemies[id],def=enemies[id],gap=distance(a.position,e);
  const phase=id==='archivist'&&e.health<=9;
  // Phase two is a faster, closer pulse. Wisps fire along corridors; the Indexer holds its station.
  const reach=phase?1:def.reach;
  if(e.windup){
   if(--e.windup===0){
    if(line(a,e,a.position,reach)){
     if(guarded)guardedHit=true;
     let damage=Math.max(0,(guarded?1:def.damage+(phase?1:0))-(warded?wardDefinition.absorption:0));
     if(guarded&&g.shield&&damage){damage=0;shieldHit=true;}
     if(!guarded&&g.armor&&damage){damage=Math.max(0,damage-2);armorHit=true;}
     p.health=Math.max(0,p.health-damage);
    }
    e.cooldown=phase?3:def.recovery;
   }
  }else if(e.cooldown)e.cooldown--;
  else if(line(a,e,a.position,reach))e.windup=phase?2:def.windup;
  else if(def.mobile&&gap<=def.detect){
   const dx=Math.sign(a.position.x-e.x),dy=Math.sign(a.position.y-e.y);
   for(const q of [{x:e.x+dx,y:e.y},{x:e.x,y:e.y+dy}]){
    if(!same(q,e)&&!same(q,a.position)&&archiveWalkable(a,q.x,q.y)&&!enemyAt(a,q.x,q.y)){Object.assign(e,q);break;}
   }
  }
 }
 return {defeated,weaponHit,shieldHit,armorHit,guardedHit,died:p.health===0};
}
export const archiveStory={
 inscription:'Ilyra, last Archivist of the River Court: the throne was a device for enforcing a single history, not a crown. The seal opens the witness hall.',
 document:'The First Witnesses recorded the lives erased by the throne. Ilyra ordered the guardians to preserve evidence, not obey a ruler. Ember Bolt was their emergency lantern and defense.',
 rune:'The witness rune releases the guardian chamber when the catalogue is understood. The hidden lower passage bypasses the Indexer.',
 treasure:'The Witness Ledger proves the court tried to bind every possible future to one sovereign. The Forgotten Throne is a warning, not a prize. The Ledger also preserves Mending Light, an emergency healing technique.',
};
export function validateArchive(a:Archive){
 return archiveWalkable(a,a.position.x,a.position.y)&&(!a.cast||Boolean(a.visitor))&&
 enemyIds.every(id=>a.enemies[id].health<=enemies[id].hp&&archiveWalkable(a,a.enemies[id].x,a.enemies[id].y))&&
 (!a.rune||a.document)&&(!a.secret||a.document)&&(!a.treasure||a.pacified||a.enemies.archivist.health===0)&&(!a.outcome||Boolean(a.treasure));
}
