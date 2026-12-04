import type {Command} from '../../packages/simulation/index.ts';
export const lessons=[
 ['move','Movement','Walk with arrow keys or the four direction buttons.'],
 ['talk','Meet Kael','Stand near the pool and use Talk.'],
 ['gather','Gather materials','Select timber at the western resource node and Gather.'],
 ['farm','Employment','Walk south from the warehouse and Work the Vesper fields.'],
 ['inventory','Inventory','Select a material in the inventory and inspect its pack and locker counts.'],
 ['craft','Crafting','Bring materials to the warehouse and make a brace or piece of equipment.'],
 ['equip','Equipment','Select an owned item and Equip it.'],
 ['combat','Combat','Enter Alderwake, prepare a strike or shoot an arrow.'],
 ['guard','Guarding','Guard when an enemy telegraphs its attack.'],
 ['magic','Magic','Report the brass seal to Kael, learn the ward and cast a spell when ready.'],
 ['heal','Healing','Use balm, Mending Light or warehouse rest after an injury.'],
 ['trade','Trading','Work for crowns, then buy or sell one material at the warehouse.'],
 ['save','Saving','Save or Export to preserve your journey.'],
 ['reincarnate','Reincarnation','When a life ends, reincarnate; learned soul knowledge survives.'],
] as const;
type Lesson=typeof lessons[number][0];
const key='infinity-guidance-v2';
function read():Set<string>{try{const raw=JSON.parse(localStorage.getItem(key)??'[]');return new Set(Array.isArray(raw)?raw:[]);}catch{return new Set();}}
export function guidanceMark(id:Lesson){try{const completed=read();if(!completed.has(id)){completed.add(id);localStorage.setItem(key,JSON.stringify([...completed]));}}catch{}renderGuidance();}
export function guidanceAction(c:Command){
 if(c.type==='move')guidanceMark('move');
 if(c.type==='farm')guidanceMark('farm');
 if(c.type==='trade')guidanceMark('trade');
 if(c.type==='shoot')guidanceMark('combat');
 if(c.type==='reincarnate')guidanceMark('reincarnate');
 if(c.type==='resource'){if(c.operation==='gather')guidanceMark('gather');if(c.operation==='craft')guidanceMark('craft');}
 if(c.type==='tool'){if(c.operation==='make')guidanceMark('craft');if(c.operation==='equip')guidanceMark('equip');}
 if(c.type==='arrows')guidanceMark('craft');
 if(c.type==='archive'||c.type==='woodland'){
  if(c.action==='attack')guidanceMark('combat');
  if(c.action==='guard')guidanceMark('guard');
  if(c.action==='ward'||c.action==='mending'||c.action==='ember')guidanceMark('magic');
  if(c.action==='heal'||c.action==='mending'||c.action==='rest')guidanceMark('heal');
 }
}
let rendered='';
export function renderGuidance(){
 const seen=read(),signature=JSON.stringify([...seen].sort());if(rendered===signature)return;rendered=signature;
 const next=lessons.find(([id])=>!seen.has(id)),progress=document.querySelector('#tutorial-progress')!,task=document.querySelector('#tutorial-current')!,skip=document.querySelector<HTMLButtonElement>('#tutorial-next')!;
 progress.textContent=lessons.filter(([id])=>seen.has(id)).length+' / '+lessons.length+' lessons practiced or skipped';
 task.textContent=next?next[1]+': '+next[2]:'Tutorial finished. Continue your own adventure.';
 skip.hidden=!next;skip.onclick=()=>{if(next)guidanceMark(next[0]);};
 const list=document.querySelector('#tutorial-lessons')!;
 list.replaceChildren(...lessons.map(([id,title,tip])=>{const li=document.createElement('li');li.textContent=(seen.has(id)?'✓ ':'')+title+' — '+tip;return li;}));
}
