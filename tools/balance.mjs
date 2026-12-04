import {create,command} from '../packages/simulation/index.ts';
import {equipment,basicGear} from '../packages/combat/equipment.ts';
import {initialWoodland,initialFighter,startSwing,startGuard,stepWoodland} from '../packages/combat/woodland.ts';
import {initialArchive,beginArchiveAttack,stepArchive} from '../packages/combat/archive.ts';
import {prices} from '../packages/resources/market.ts';
let s=create();
const act=c=>{s=command(s,c);};const walk=direction=>act({type:'move',direction});
walk('west');act({type:'resource',operation:'gather',item:'timber'});walk('east');act({type:'tool',operation:'make',kind:'club'});
const clubDays=s.branches.root.day,id=Object.keys(s.branches.root.worlds.arcane.inventory.tools)[0];act({type:'tool',operation:'equip',id});
walk('south');const before=s.branches.root.day;act({type:'farm'});
const wage={days:s.branches.root.day-before,crowns:s.branches.root.worlds.arcane.market.wallets[1],rations:s.branches.root.worlds.arcane.farmPouches[1]};
function fight(kind,boss){
 const player=initialFighter(),area=boss?initialArchive():initialWoodland(),weapon=kind==='unarmed'?basicGear.weapon:equipment[kind].weapon,gear={...basicGear,weapon};
 if(boss){area.sealed=area.document=area.rune=true;area.position={x:13,y:2};}else area.position={x:9,y:5};
 const enemy=boss?area.enemies.archivist:area.enemy;let steps=0,attacks=0,guards=0;
 while(enemy.health&&player.health&&steps<120){
  if(enemy.windup===1&&!player.swing){if(startGuard(player))guards++;}
  else if(boss?beginArchiveAttack(area,player,gear):startSwing(player,gear))attacks++;
  if(boss)stepArchive(area,player,30,gear);else stepWoodland(area,player,30,gear);steps++;
 }
 return {kind,scenario:boss?'Hollow Archivist':'Bramble husk',steps,simulatedSeconds:steps*.25,attacks,guards,playerHealth:player.health,enemyHealth:enemy.health};
}
console.log(JSON.stringify({method:'Deterministic command and combat-policy samples, not human playtesting. No balance changes inferred solely from these samples.',initialClub:{gathers:1,days:clubDays},wage,prices,recipes:Object.fromEntries(Object.entries(equipment).map(([k,v])=>[k,{days:v.days,recipe:v.recipe,durability:v.maxDurability,strength:v.strength,weapon:v.weapon}])),duels:['unarmed','club','sword','spear'].flatMap(k=>[fight(k,false),fight(k,true)])},null,2));
