import {audioScene,type Scene} from './audio.ts';
// Presentation only: every shortcut invokes an existing authoritative command handler.
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
export const classicLayout=localStorage.getItem('infinity-layout')==='classic';
let dialog:HTMLDialogElement|undefined;
let regions:{woods:boolean;archive:boolean;adult:boolean;bow:boolean;scene:Scene;resource?:'timber'|'stone';learned?:Readonly<Record<string,boolean>>}={woods:false,archive:false,adult:true,bow:false,scene:'village'};
let signature='';
const tabs=['Pack','Journal','People','Journey','Settings'] as const;
type Tab=typeof tabs[number];
const controls=(id:string)=>el<HTMLButtonElement>(id);
const ready=(id:string)=>{const b=controls(id);return Boolean(b&&!b.hidden&&!b.disabled);};
const click=(id:string)=>{if(ready(id))controls(id).click();};
const text=(id:string,value:string)=>{const node=el(id);if(node.textContent!==value)node.textContent=value;};
const node=(tag:string,id:string)=>{const n=document.createElement(tag);n.id=id;return n;};
const button=(id:string,label:string)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=label;return b;};
export function drawerOpen(){return Boolean(dialog?.open);}
function panel(tab:Tab){return el('drawer-'+tab.toLowerCase());}
function selectTab(tab:Tab){
 if(!dialog)return;
 for(const name of tabs){
  panel(name).hidden=name!==tab;
  el('tab-'+name.toLowerCase()).setAttribute('aria-pressed',String(name===tab));
 }
 el('drawer-scroll').scrollTop=0;
}
function open(tab:Tab){if(!dialog)return;selectTab(tab);if(!dialog.open){dialog.showModal();audioScene('menu');}}
function moveTo(parent:HTMLElement,...items:(Element|null|undefined)[]){for(const item of items)if(item)parent.append(item);}
export function initShell(){
 if(classicLayout){
  const b=button('use-compact','Return to adventure layout');
  b.onclick=()=>{localStorage.removeItem('infinity-layout');location.reload();};
  document.querySelector('header')!.append(b);return;
 }
 document.body.classList.add('adventure-layout');
 const main=document.querySelector('main')!,play=el('realm-play');
 const woods=document.querySelector('[aria-label="Alderwake Wood"]')!;
 const journey=document.querySelector('[aria-label="Journey"]')!;
 const saves=document.querySelector('[aria-label="Saves"]')!;
 const records=el('realm-records');
 const settings=Array.from(main.querySelectorAll(':scope > details')).find(x=>x.querySelector('#audio-enabled'));
 const character=Array.from(main.querySelectorAll(':scope > details')).find(x=>x.querySelector('#character-name'));
 const journal=el('quest-journal').parentElement!;
 dialog=document.createElement('dialog');dialog.id='game-drawer';dialog.setAttribute('aria-labelledby','drawer-title');dialog.addEventListener('close',()=>audioScene(regions.scene));
 const top=node('div','drawer-header');const heading=node('h2','drawer-title');heading.textContent='Your journey';
 const close=button('drawer-close','Close');close.onclick=()=>dialog?.close();top.append(heading,close);dialog.append(top);
 const nav=node('nav','drawer-tabs');nav.setAttribute('aria-label','Journey menus');
 const scroll=node('div','drawer-scroll');
 for(const name of tabs){const b=button('tab-'+name.toLowerCase(),name);b.onclick=()=>selectTab(name);nav.append(b);const section=node('section','drawer-'+name.toLowerCase());section.setAttribute('aria-label',name);scroll.append(section);}
 dialog.append(nav,scroll);main.append(dialog);
 // Preserve the existing hidden flags and event handlers by moving actual nodes.
 moveTo(panel('Pack'),el('settlement-inventory'));
 moveTo(panel('People'),records);
 moveTo(panel('Journal'),el('tutorial-panel'),journal,el('archive-panel'));
 moveTo(panel('Journey'),journey,character,saves,el('body'));
 moveTo(panel('Settings'),settings,el('offline-storage'),el('offline-retry'),el('offline-storage-note'));
 if(settings instanceof HTMLDetailsElement)settings.open=true;
 const diagnostic=button('use-classic','Expanded accessibility / diagnostic layout');
 diagnostic.onclick=()=>{localStorage.setItem('infinity-layout','classic');location.reload();};
 panel('Settings').append(diagnostic);
 const backup=node('p','drawer-notice');backup.setAttribute('role','status');panel('Journey').append(backup);
 // Keep original combat controls available inside the Journal drawer.
 moveTo(panel('Journal'),woods,el('archery'));
 const menu=node('nav','game-menu');menu.setAttribute('aria-label','Game menus');
 for(const [tab,label] of [['Pack','Pack'],['Journal','Journal'],['People','People'],['Journey','Pause']] as const){const b=button('open-'+tab.toLowerCase(),label);b.onclick=()=>open(tab);menu.append(b);}
 main.insertBefore(menu,dialog);
 const objective=node('p','quick-objective');play.insertBefore(objective,el('map'));
 const combat=node('p','quick-combat');combat.setAttribute('aria-live','off');el('map').after(combat);
 const feedback=node('p','combat-feedback');feedback.setAttribute('role','status');feedback.hidden=true;combat.after(feedback);
 const pad=node('div','action-deck');el('directions').before(pad);pad.append(el('directions'));
 const actions=node('div','quick-actions');
 for(const [id,label] of [['attack','Attack'],['guard','Guard'],['cast','Cast'],['heal','Heal']] as const)actions.append(button('quick-'+id,label));
 const spell=document.createElement('select');spell.id='quick-spell';spell.setAttribute('aria-label','Quick spell');
 for(const [id,name] of [['ward','Ward'],['ember','Ember'],['mending','Mending']] as const)spell.add(new Option(name,id));
 const aim=document.createElement('select');aim.id='quick-aim';aim.setAttribute('aria-label','Arrow direction');
 for(const [id,name] of [['north','↑ North'],['east','→ East'],['south','↓ South'],['west','← West']])aim.add(new Option(name,id));
 aim.value='east';aim.onchange=()=>{el<HTMLSelectElement>('aim').value=aim.value;};actions.append(spell,aim);
 pad.append(actions);
 const context=node('div','context-actions');context.setAttribute('aria-label','Nearby interactions');pad.after(context);
 const help=node('p','quick-tip');help.setAttribute('aria-live','off');context.after(help);
 controls('quick-attack').onclick=()=>click(regions.bow?'shoot':regions.archive?'archive-attack':'woods-attack');
 controls('quick-guard').onclick=()=>click(regions.archive?'archive-guard':'woods-guard');
 controls('quick-heal').onclick=()=>click(regions.archive?'archive-heal':'woods-heal');
 controls('quick-cast').onclick=()=>click((regions.archive?'archive-':'woods-')+spell.value);
 spell.onchange=()=>refreshShell(regions);
 const observer=new MutationObserver(()=>{text('drawer-notice',el('error').textContent||el('notice').textContent||'');});
 observer.observe(el('notice'),{subtree:true,childList:true,characterData:true});observer.observe(el('error'),{subtree:true,childList:true,characterData:true});
 // The menu remains accessible for an imported unreleased save.
 selectTab('Journey');
}
export function refreshShell(next:typeof regions){
 if(classicLayout||!dialog)return;
 regions=next;
 const {woods,archive,adult,bow}=next;
 const base=archive?'archive-':'woods-';
 text('quick-objective',el('quest-journal').textContent||'');
 const combat=archive?el('archive-hud').textContent:woods?el('encounter-status').textContent:'';
 text('quick-combat',(combat||'')+(woods&&bow?' · '+el('archery-status').textContent:''));
 el('quick-combat').hidden=!woods;
 if(!woods)el('combat-feedback').hidden=true;
 const attack=controls('quick-attack');attack.textContent=bow?'Shoot':'Attack';attack.disabled=!woods||!ready(bow?'shoot':base+'attack');attack.title=attack.disabled?'Wait for recovery, check stamina, range and ammunition.':'Attack with equipped weapon';
 controls('quick-guard').disabled=!woods||!ready(base+'guard');
 controls('quick-heal').disabled=!woods||!ready(base+'heal');
 const spell=el<HTMLSelectElement>('quick-spell');
 const chosen=spell.value;
 for(const option of spell.options){const unavailable=!next.learned?.[option.value]||(!archive&&option.value==='ember');option.disabled=unavailable;option.textContent=({ward:'Ward',ember:'Ember',mending:'Mending'}[option.value]??option.value)+(unavailable?' (locked)':'');}
 if(spell.selectedOptions[0]?.disabled)spell.value=Array.from(spell.options).find(o=>!o.disabled)?.value??'ward';
 controls('quick-cast').disabled=!woods||!next.learned?.[spell.value]||!ready(base+(spell.value||chosen));controls('quick-cast').title='Requires learned spell, sufficient mana and recovery time';
 el('quick-aim').hidden=!woods||!bow;
 spell.disabled=!woods;
 el('quick-actions').hidden=!woods;
 const candidates=archive?['archive-read','archive-unseal','archive-study','archive-attune','archive-find','archive-pacify','archive-claim','archive-leave']:
 woods?['woods-loot','woods-forage','archive-enter','woods-leave']:
 ['death','farm','gather','talk','help','challenge','woods-report','woods-learn','woods-rest','woods-enter','archive-reveal','archive-private','archive-institution','residence-claim'];
 const available=candidates.filter(id=>id!=='gather'&&ready(id));
 const resource=next.resource;
 const key=available.map(id=>id+':'+controls(id).textContent).join('|')+';resource='+resource+';adult='+adult;
 if(signature!==key){
  signature=key;
  const list=el('context-actions');list.replaceChildren();
  if(resource){const b=button('near-gather','Gather '+resource);b.onclick=()=>{const choice=el<HTMLSelectElement>('inventory-item');choice.value=resource;choice.dispatchEvent(new Event('change'));if(ready('gather'))click('gather');else combatMessage('Deposit materials or return when the resource is available.');};list.append(b);}
  for(const id of available){const b=button('near-'+id,controls(id).textContent||'Interact');b.onclick=()=>click(id);list.append(b);}
  if(!available.length&&!resource){const p=document.createElement('span');p.textContent=adult?'Move closer to an interactive location.':'Open Pause to manage your next life.';list.append(p);}
 }
 text('quick-tip',el('tutorial-panel').hidden?'':el('tutorial-tip').textContent||'');
 el('quick-tip').hidden=el('tutorial-panel').hidden;
}
export function refreshShortcuts(){refreshShell(regions);}
let feedbackTimer:number|undefined;
export function combatMessage(message:string){
 if(classicLayout||!dialog)return;
 const p=el('combat-feedback');p.textContent=message;p.hidden=false;
 if(feedbackTimer!==undefined)window.clearTimeout(feedbackTimer);
 feedbackTimer=window.setTimeout(()=>{p.hidden=true;},1800);
}
