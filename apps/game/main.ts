import {nativeAvailable,nativeFile,nativeSuspended} from './platform.ts';
import {initShell,refreshShell,refreshShortcuts,drawerOpen,combatMessage} from './shell.ts';
import {guidanceAction,guidanceMark,renderGuidance} from './tutorial.ts';
import {residence} from '../../packages/simulation/residence.ts';
import {profileSchema,talents,skinTones,hairstyles,hairColors,outfits,backgrounds,type Profile} from '../../packages/souls/profile.ts';
import {draw} from '../../packages/souls/index.ts';
import {skills,practice,mastery,craftDays,guardCost,manaDiscount,type Skill} from '../../packages/simulation/skills.ts';
import {type Aim} from '../../packages/combat/projectile.ts';
import {audioScene,feedback} from './audio.ts';
import {initialMarket,prices,priceFor,wallet,stockLimit} from '../../packages/resources/market.ts';
import {archiveGate,archiveEntrance,sealDoor,inscription,library,rune,secret,discovery,archiveRoom,archiveStory,enemies,enemyIds,livingEnemy,target,near,same,ember} from '../../packages/combat/archive.ts';
import type {ArchiveCommand} from '../../packages/simulation/index.ts';
import { balmPatch, combatStepMs, distance, enemyName, villageGate, woodlandGate } from '../../packages/combat/woodland.ts';
import { isActiveRealm } from '../../content/worlds/availability.ts';
import { farm } from '../../content/worlds/terrain.ts';
import { attackCost,equipment,type Kind } from '../../packages/combat/equipment.ts';
import { deposits, facility, items, mass, definitionOf,toolMass,combatEquipment,canMake, type ToolOperation, packLimitGrams, workSite, type Item, type Operation } from '../../packages/resources/inventory.ts';
import { names } from '../../packages/families/household.ts';
import { localGreeting } from '../../packages/ai/dialogue.ts';
import { occupations } from '../../content/worlds/occupations.ts';
import './style.css';
import { create, command, type Command } from '../../packages/simulation/index.ts';
import { openSaves, slots, exportSave, importSave, importLegacy, type Slot } from '../../packages/persistence/index.ts';
import { currentLife, daysPerYear, embodiedAdult, vesselEligibility } from '../../packages/souls/index.ts';
import { origins } from '../../content/worlds/lives.ts';
import { worlds } from '../../content/worlds/index.ts';
import { meeting, spawn } from '../../content/worlds/terrain.ts';
import { drawMap } from './map.ts';

const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const destination = element<HTMLSelectElement>('world');
const timelines = element<HTMLSelectElement>('branch');
const slotControl = element<HTMLSelectElement>('slot');
const talk = element<HTMLButtonElement>('talk');
const dialogue = element('dialogue');
const help = element<HTMLButtonElement>('help');
const alert = element('error');
const notice = element('notice');
const files = element<HTMLInputElement>('import');
const map = element<HTMLCanvasElement>('map');
const development = import.meta.env.DEV && new URLSearchParams(location.search).has('development');
const accessible = (id: string) => development || isActiveRealm(id);
for (const world of worlds.filter(world => accessible(world.id))) destination.add(new Option(world.title, world.id));
for (const [index, slot] of slots.entries()) slotControl.add(new Option('Journey ' + (index + 1), slot));
destination.value = 'arcane';
element('travel').hidden = !development;
element('vessel').hidden = !development;

let state = create();
let slot: Slot = slots[0];
let revision = 0;
let recovered = false;
let busy = false;
let pendingAction: Command | undefined;
let visualActivity:'gather'|'farm'|'craft'|undefined;
const database = openSaves();
void database.catch(() => {}); // Commands report database failures through perform().

function renderVessel() {
  const origin = origins[destination.value];
  const reason = vesselEligibility(state, destination.value) ??
    (!currentLife(state).death && !embodiedAdult(state) ? 'Available at adulthood' : undefined);
  element('vessel').textContent = `${origin.vessel} · ${reason ?? 'Available'}`;
  element<HTMLButtonElement>('travel').disabled = Boolean(reason);
}
destination.onchange = renderVessel;

const toolSelection = element<HTMLSelectElement>('tool-selection');
const recipeSelection=element<HTMLSelectElement>('equipment-recipe');
recipeSelection.replaceChildren(...Object.entries(equipment).map(([id,d])=>new Option(d.name,id)));
const toolActions = ['make', 'equip', 'store', 'retrieve', 'repair'] as const;
const inventoryItem = element<HTMLSelectElement>('inventory-item');
const operations = ['gather', 'deposit', 'withdraw', 'craft'] as const;
inventoryItem.replaceChildren(...Object.entries(items).map(([id, item]) => new Option(item.name, id)));

function renderInventory() {
  const world = state.branches[state.active].worlds[state.world];
  const inventory = world.inventory;
  if (!inventory) return;
  const position = world.position ?? spawn;
  const grain = world.granary;
  element('farm-status').hidden = !grain;
  element('farm').hidden = !grain;
  if (grain) {
    const rations = world.farmPouches?.[state.soul.life] ?? 0;
    element('farm-status').textContent = `Vesper granary ${grain.stock} rations · Your farm wages ${rations} / 12 · Fields at 9, 7`;
    element<HTMLButtonElement>('farm').disabled = !embodiedAdult(state) ||
      position.x !== farm.x || position.y !== farm.y || grain.stock === 0 || rations >= 12;
  }
  const item = inventoryItem.value as Item;
  const owner = String(state.soul.life);
  const empty = { timber: 0, stone: 0, brace: 0 };
  const pack = inventory.packs[owner] ?? empty;
  const locker = inventory.lockers[owner] ?? empty;
  const carriedMass = mass(pack) + toolMass(inventory, state.soul.life);
  const atBench = position.x === facility.x && position.y === facility.y;
  const branch=state.branches[state.active];
  const beneficiary=branch.events.findLast(e=>e.type==='equipment_will'&&e.data.life===state.soul.life&&e.world==='arcane')?.data.npc;
  const inherited=Object.values(inventory.tools??{}).filter(t=>t.custody==='beneficiary');
  element('estate-panel').hidden=state.world!=='arcane';
  element('estate-status').textContent='Equipment will: '+(world.npcs.find(n=>n.id===beneficiary)?.name??'Unclaimed estate')+(inherited.length?' · Inherited gear: '+inherited.map(t=>definitionOf(t).name+' → '+(world.npcs.find(n=>n.id===t.beneficiary)?.name??'Unknown')).join(', '):'');
  for(const [id,n] of [['hero',world.npcs[0]],['rival',world.npcs[1]]] as const){
   const button=element<HTMLButtonElement>('will-'+id);button.textContent='Name '+n.name;button.disabled=!atBench||!embodiedAdult(state)||!n.alive;
  }
  element<HTMLButtonElement>('will-clear').disabled=!atBench||!embodiedAdult(state)||!beneficiary;
  const market=world.market??initialMarket();
  element('market-panel').hidden=state.world!=='arcane';
  element('market-status').textContent=`Your wallet: ${wallet(market,state.soul.life)} crowns · Merchant purse: ${market.merchant} · Wage treasury: ${market.treasury}`;
  const sale=priceFor(item,'sell',mastery(branch.events,state.soul.life,'trading')>0);
  element('market-price').textContent=`${items[item].name} · Stock ${market.stock[item]} · Buy ${prices[item].buy} / Sell ${sale} crowns`;
  element<HTMLButtonElement>('market-buy').disabled=!atBench||!embodiedAdult(state)||market.stock[item]===0||wallet(market,state.soul.life)<prices[item].buy||carriedMass+items[item].massGrams>packLimitGrams;
  element<HTMLButtonElement>('market-sell').disabled=!atBench||!embodiedAdult(state)||pack[item]===0||market.merchant<sale||market.stock[item]>=stockLimit;
  const home=residence(state.branches[state.active].events,state.soul.life);
  element('residence-status').textContent=home.occupied?'Cooperative room · personal lawful occupancy · warehouse locker · rest in one day':home.claim?'Former occupancy ended with this physical life.':'No private room yet. Complete one field shift to qualify.';
  element<HTMLButtonElement>('residence-claim').disabled=!atBench||!embodiedAdult(state)||home.occupied||!home.qualified||Boolean(home.claim);
  const arrows=inventory.arrows?.[state.soul.life]??0;
  element('arrow-count').textContent='Quiver: '+arrows+'/24 arrows (four per timber and stone)';
  element<HTMLButtonElement>('make-arrows').disabled=!atBench||!embodiedAdult(state)||pack.timber<1||pack.stone<1||arrows>20;
  const events=state.branches[state.active].events;
  element('skill-list').replaceChildren(...Object.entries(skills).map(([id,def])=>{const li=document.createElement('li');li.textContent=def.name+' · Level '+(1+mastery(events,state.soul.life,id as Skill,currentLife(state).profile?.background))+' · '+practice(events,state.soul.life,id as Skill)+' activities. '+def.effect;return li;}));
  const physical=document.createElement('li');physical.textContent='Physical conditioning · Strength '+currentLife(state).strength+' · Training raises strength, equipment eligibility and impact damage.';element('skill-list').append(physical);
  const previous=toolSelection.value;
  const owned=Object.entries(inventory.tools??{}).filter(([,t])=>t.life===state.soul.life&&(t.custody==='pack'||t.custody==='locker'));
  toolSelection.replaceChildren(...owned.map(([id,t])=>new Option(`${definitionOf(t).name} ${id} · ${t.durability}/${definitionOf(t).maxDurability} · ${t.custody}`,id)));
  if(owned.some(([id])=>id===previous))toolSelection.value=previous;
  const tool=inventory.tools?.[toolSelection.value],d=tool?definitionOf(tool):undefined;
  const kind=recipeSelection.value as Kind,recipe=equipment[kind];
  element('equipment-recipe-info').textContent=Object.entries(recipe.recipe).filter(([,n])=>n>0).map(([id,n])=>n+' '+id).join(' + ')+` · ${craftDays(recipe.days,events,state.soul.life,currentLife(state).profile?.background)} day(s) · ${recipe.massGrams/1000} kg · Strength ${recipe.strength} to equip.`;
  element('tool-status').textContent=tool&&d?`${tool.equipped?'Equipped':'Unequipped'} · ${tool.durability===0?'Broken':`Condition ${tool.durability} / ${d.maxDurability}`} · ${tool.custody} · ${d.slot}`:'No equipment owned yet.';
  const toolAllowed={make:canMake(pack,kind),equip:tool?.custody==='pack'&&tool.durability>0&&!tool.equipped&&currentLife(state).strength>=d!.strength,store:tool?.custody==='pack',retrieve:tool?.custody==='locker'&&carriedMass+d!.massGrams<=packLimitGrams,repair:tool?.custody==='pack'&&tool.durability<d!.maxDurability&&pack.timber>=1};
  for(const operation of toolActions){
    const button=element<HTMLButtonElement>('tool-'+operation);
    button.textContent=operation[0].toUpperCase()+operation.slice(1)+' '+(operation==='make'?recipe.label:d?.label??recipe.label);
    button.disabled=!embodiedAdult(state)||!toolAllowed[operation]||(operation!=='equip'&&!atBench);
  }
  const kg = (grams: number) => `${grams / 1000} kg`;
  element('inventory-status').textContent =
    `Pack ${kg(carriedMass)} / ${kg(packLimitGrams)} · Timber stand ${inventory.timber} · Quarry ${inventory.stone}`;
  element('item-info').textContent =
    `${items[item].description} ${kg(items[item].massGrams)} per ${items[item].unit}. Pack ${pack[item]} · Warehouse locker ${locker[item]}.`;
  for (const operation of operations) {
    const site = workSite(operation, item);
    const available = {
      gather: item !== 'brace' && inventory[item] > 0 && carriedMass + items[item].massGrams <= packLimitGrams,
      deposit: pack[item] > 0 && locker[item] < 24,
      withdraw: locker[item] > 0 && carriedMass + items[item].massGrams <= packLimitGrams,
      craft: pack.timber >= 2,
    };
    element<HTMLButtonElement>(operation).disabled =
      !embodiedAdult(state) || position.x !== site.x || position.y !== site.y || !available[operation];
  }
}

function render() {
  const active = accessible(state.world);
  element('realm-play').hidden = !active;
  element('realm-records').hidden = !active;
  element('unreleased').hidden = active;
  if (!active) {
    element('realm').textContent = 'Unreleased realm';
    element('status').textContent = `Life ${state.soul.life} · Soul XP ${state.soul.xp}`;
    element('body').textContent = '';
    element('settlement-inventory').hidden=true;
    return;
  }
  renderInventory();
  const branch = state.branches[state.active];
  const instance = branch.worlds[state.world];
  const host = instance.npcs[0];
  const body = currentLife(state);
  const adult = embodiedAdult(state);
  const woods = instance.woodland;
  const inWoods = !body.death&&woods?.visitor === body.number;
  const fighter = woods?.fighters[body.number];
  const archive=instance.archive;
  const inArchive=!body.death&&archive?.visitor===body.number;
  const position = inArchive?archive!.position:inWoods ? woods!.position : instance.position ?? spawn;
  const scene=inArchive?(archive&&!archive.pacified&&archive.enemies.archivist.health>0&&position.x>=11&&position.y<=5?'boss':'archive'):inWoods?'woodland':archive?.outcome?'resolution':'village';
  audioScene(drawerOpen()?'menu':scene);
  element<HTMLProgressElement>('health-bar').value=fighter?.health??20;
  element<HTMLProgressElement>('mana-bar').value=fighter?.magic?.mana??8;
  element<HTMLProgressElement>('stamina-bar').value=fighter?.stamina??10;
  const realm = worlds.findIndex(world => world.id === state.world);
  const adjacent = !inWoods && distance(position, meeting) <= 1;
  element('realm').textContent = worlds[realm].title;
  if (state.world === 'arcane') element('realm').textContent += inArchive?' · The Forgotten Archive':inWoods ? ' · Alderwake Wood' : ' · Vesper Hollow';
  element('status').textContent = `Day ${branch.day} · Life ${state.soul.life} · Soul XP ${state.soul.xp}`;
  element('location').textContent = `Position ${position.x + 1}, ${position.y + 1}. ` + (inArchive?archiveRoom(position):inWoods
    ? 'West trail: 3, 6. Balm patch: 7, 8. Ruined arch: 15, 6.'
    : host.alive ? adjacent ? `${host.name} is within speaking distance.` : `${host.name} awaits by the pool.` : `${host.name} has died.`);
  const age = Math.floor(body.ageDays / daysPerYear);
  element('body').textContent = body.death ? 'Disembodied soul · Choose your next life.' :
    `${state.soul.name?state.soul.name+' · ':''}${origins[body.world].birthplace} · Age ${age} · Physical strength ${body.strength}${body.profile?' · '+body.profile.background:''}`;
  help.disabled = !adult || !adjacent || !host.alive;
  talk.disabled = help.disabled;
  element<HTMLButtonElement>('challenge').disabled = help.disabled;
  dialogue.hidden = true;
  element<HTMLButtonElement>('train').disabled = !adult || inWoods;
  element<HTMLButtonElement>('advance').disabled = inWoods;
  element<HTMLButtonElement>('years').disabled = inWoods;
  element<HTMLButtonElement>('death').disabled = !body.death;
  for (const button of element('directions').querySelectorAll('button')) button.disabled = !adult;
  renderVessel();
  element('settlement-inventory').hidden = inWoods;
  const loadout=combatEquipment(instance.inventory,body.number);
  const defenseCost=guardCost(branch.events,body.number),manaSaving=manaDiscount(branch.events,body.number);
  const bow=loadout.main?.[1].kind==='bow';
  const arrows=instance.inventory?.arrows?.[body.number]??0;
  element('archery').hidden=!inWoods||!bow;
  element('archery-status').textContent='Arrows '+arrows+' · '+(fighter?.projectile?(fighter.projectile.windup?'Drawing bow…':'Arrow in flight'):'Select a direction and shoot');
  element<HTMLButtonElement>('shoot').disabled=!adult||!inWoods||!bow||!arrows||!fighter||Boolean(fighter.projectile||fighter.swing||fighter.guard||fighter.cooldown||archive?.cast)||fighter.stamina<attackCost(loadout.gear);
  const combatStatus = element('encounter-status');
  combatStatus.hidden = !inWoods||inArchive;
  if (inWoods && !inArchive && woods && fighter) {
    const condition = woods.enemy.health === 0 ? 'Defeated' : woods.enemy.windup ? 'Preparing strike' :
      woods.enemy.cooldown ? 'Recovering' : 'Alert';
    const wielded=loadout.main?definitionOf(loadout.main[1]).name:'Unarmed';
    combatStatus.textContent = `Health ${fighter.health}/20 · Stamina ${fighter.stamina}/10 · ${wielded} · Reach ${loadout.gear.weapon.reach}${loadout.off?' · Shield':''}${loadout.body?' · Armor':''} · Balm ${fighter.balm} · Mana ${fighter.magic?.mana ?? 8}/8 · ${fighter.magic?.mending ? "Casting Mending Light · " : fighter.magic?.preparing ? "Preparing ward · " : fighter.magic?.remaining ? "Ward active · " : ""}${enemyName} ${woods.enemy.health}/14 · ${condition}`;
  }
  const gate = element<HTMLButtonElement>('woods-enter');
  gate.hidden = inWoods || state.world !== 'arcane';
  gate.disabled = !adult || distance(position, villageGate) !== 0;
  const actions = {
    leave: inWoods && distance(position, woodlandGate) === 0,
    attack: inWoods && !bow && Boolean(woods?.enemy.health) && !fighter?.swing && !fighter?.cooldown && (fighter?.stamina ?? 0) >= attackCost(loadout.gear),
    ward: inWoods && Boolean(state.soul.wardLesson && fighter?.magic &&
      fighter.magic.mana >= 4-manaSaving && !fighter.magic.recovery && !fighter.magic.remaining && !fighter.magic.preparing),
    mending:inWoods&&Boolean(state.soul.mendingLesson&&body.strength>=5&&fighter&&fighter.health<20&&fighter.magic&&fighter.magic.mana>=3-manaSaving&&!fighter.magic.recovery),
    guard: inWoods && Boolean(woods?.enemy.health) && !fighter?.guard && !fighter?.swing && (fighter?.stamina ?? 0) >= defenseCost,
    loot: inWoods && Boolean(woods && woods.enemy.health === 0 && !woods.loot && distance(position, woods.enemy) <= 1),
    forage: inWoods && distance(position, balmPatch) === 0 && Boolean(woods?.herbs),
    heal: inWoods && Boolean(fighter && fighter.balm && fighter.health < 20),
  };
  for (const [action, allowed] of Object.entries(actions)) {
    const button = element<HTMLButtonElement>('woods-' + action);
    button.hidden = !inWoods||inArchive;
    button.disabled = !adult || !allowed;
  }
  element('woods-report').hidden = inWoods || !adjacent || !host.alive || woods?.loot !== body.number ||
    branch.events.some(event => event.type === 'woodland_report');
  element('woods-learn').hidden = inWoods || !adult || !adjacent || !host.alive || host.trust < 30 ||
    Boolean(state.soul.wardLesson) || !branch.events.some(event => event.type === 'woodland_report' && event.data.life === body.number);
  element('woods-rest').textContent=residence(branch.events,body.number).occupied?'Rest in your room':'Rest at the warehouse';
  element('woods-rest').hidden = inWoods || !adult || distance(position, facility) !== 0 || !fighter || (fighter.health === 20 && (fighter.magic?.mana ?? 8) === 8);
  const a=archive;
  const tip=element('tutorial-tip');
  const learned=branch.events;
  const seen=(type:string)=>learned.some(e=>e.type===type&&e.world==='arcane');
  tip.textContent=body.death?'Reincarnate to begin another physical life. Your soul remembers learned spells.':inArchive?'Explore the inscription, seal door, library and rune. Orange borders warn of enemy attacks. Retreat via E.':inWoods?'Guard when the enemy prepares a strike. Use balm if injured; with a bow select a direction and shoot.':!seen('farm_shift')?'Walk south to the fields and work a shift for food and crowns.':!seen('resource_transaction')?'Return north to the bench, then west to the timber stand. Select timber and Gather.':!seen('tool_transaction')?'Return to the warehouse bench, choose a recipe and craft an item. Equip it in Owned equipment.':!seen('woodland_discovered')?'Train and talk to Kael at the pool. Prepare before following the eastern road to Alderwake.':a?.outcome?'Adventure complete! Work, trade, train, build relationships, or explore a different timeline. Export a backup before starting another journey.':'Use the Adventure journal for the next objective. Save or export at any time.';
  element('tutorial-panel').hidden=localStorage.getItem('infinity-tutorial-off')==='1';
  renderGuidance();
  element('region-discovery').textContent='Vesper Hollow'+(woods?' → Alderwake Wood':' → Undiscovered east trail')+(a?' → Forgotten Archive':'');
  const archivePanel=element('archive-panel');
  archivePanel.hidden=state.world!=='arcane'||(!inArchive&&!(inWoods&&same(position,archiveGate))&&!(a?.treasure&& !inWoods));
  const legacy=branch.events.findLast(e=>e.type==='archive_legacy');
  element('journal-aftermath').textContent=legacy?.data.summary??(a?.outcome?'The consequences will develop over the coming month.':'');
  const journal=element('quest-journal');
  journal.textContent=state.world!=='arcane'?'':a?.outcome?'Adventure complete · '+({reveal:'Kael safeguards the warning.',private:'The witness knowledge remains yours.',institution:'The public archive safeguards the Ledger.'}[a.outcome]):a?.treasure?'Return to the village pool and decide the fate of the Witness Ledger.':a?.pacified||a?.enemies.archivist.health===0?'Recover the Witness Ledger in the vault.':a?.rune?'Overcome the Hollow Archivist, or recite the witness oath.':a?.document?'Activate the witness rune or find the lower passage.':a?.sealed?'Study the library catalogue.':a?'Read the inscription and open the witness door.':woods?.loot?'Show the seal to Kael, prepare, then explore the ruined eastern arch.':'Investigate the woodland disturbance. Train and prepare at the village before you leave.';
  element('archive-lore').textContent=a?.treasure?archiveStory.treasure:a?.rune?archiveStory.rune:a?.document?archiveStory.document:a?.inscription?archiveStory.inscription:'The ruined arch opens into a buried witness hall.';
  const hud=element('archive-hud');hud.hidden=!inArchive;
  if(inArchive&&a&&fighter){
   hud.textContent='Health '+fighter.health+'/20 · Stamina '+fighter.stamina+'/10 · Mana '+(fighter.magic?.mana??8)+'/8 · '+(loadout.main?definitionOf(loadout.main[1]).name:'Unarmed')+(a.cast?' · Casting Ember Bolt':fighter.magic?.mending?' · Casting Mending Light':fighter.magic?.remaining?' · Ward '+fighter.magic.remaining+' steps':'')+' · '+enemyIds.map(id=>enemies[id].name+' '+(id==='archivist'&&a.pacified?'Pacified':a.enemies[id].health+'/'+enemies[id].hp+(id==='archivist'&&a.enemies[id].health>0&&a.enemies[id].health<=9?' · Phase II: close pulse':'')+(a.enemies[id].windup?' · Telegraph':''))).join(' | ');
  }
  const allowed:Record<string,boolean>={
   enter:inWoods&&!inArchive&&same(position,archiveGate)&&Boolean(a?.sealed||woods?.loot===body.number),
   leave:inArchive&&same(position,archiveEntrance),
   read:inArchive&&Boolean(a&&!a.inscription&&near(position,inscription)),
   unseal:inArchive&&Boolean(a?.inscription&&!a.sealed&&near(position,sealDoor)&&woods?.loot===body.number),
   study:inArchive&&Boolean(a?.sealed&&!a.document&&near(position,library)),
   attune:inArchive&&Boolean(a?.document&&!a.rune&&near(position,rune)),
   find:inArchive&&Boolean(a?.document&&!a.secret&&near(position,secret)),
   attack:inArchive&&!bow&&Boolean(a&&fighter&&!fighter.swing&&!fighter.cooldown&&!a.cast&&fighter.stamina>=attackCost(loadout.gear)&&target(a,loadout.gear.weapon.reach)),
   guard:inArchive&&Boolean(fighter&&!fighter.guard&&!fighter.swing&&fighter.stamina>=defenseCost),
   ward:inArchive&&Boolean(state.soul.wardLesson&&fighter?.magic&&fighter.magic.mana>=4-manaSaving&&!fighter.magic.recovery&&!fighter.magic.remaining&&!fighter.magic.preparing),
   ember:inArchive&&Boolean(a&&state.soul.emberLesson&&body.strength>=5&&fighter?.magic&&fighter.magic.mana>=ember.cost-manaSaving&&!fighter.magic.recovery&&!fighter.swing&&!a.cast&&target(a,ember.reach)),
   mending:inArchive&&Boolean(state.soul.mendingLesson&&body.strength>=5&&fighter&&fighter.health<20&&fighter.magic&&fighter.magic.mana>=3-manaSaving&&!fighter.magic.recovery),
   heal:inArchive&&Boolean(fighter&&fighter.balm&&fighter.health<20),
   pacify:inArchive&&Boolean(a?.rune&&!a.pacified&&livingEnemy(a,'archivist')&&near(position,a.enemies.archivist)),
   claim:inArchive&&Boolean(a&&!a.treasure&&(a.pacified||!a.enemies.archivist.health)&&near(position,discovery)),
   reveal:!inWoods&&adjacent&&Boolean(a?.treasure===body.number&&!a.outcome&&host.alive),
   private:!inWoods&&adjacent&&Boolean(a?.treasure===body.number&&!a.outcome),
   institution:!inWoods&&adjacent&&Boolean(a?.treasure===body.number&&!a.outcome&&instance.npcs[1].alive),
  };
  for(const [action,enabled] of Object.entries(allowed)){const button=element<HTMLButtonElement>('archive-'+action);button.hidden=!enabled;button.disabled=!adult||!enabled;}
  const household = element('household');
  household.hidden = !instance.household;
  household.textContent = `Shared household · ${instance.npcs.map(npc => npc.name).join(' and ')}`;
  const child = instance.dependent;
  if (child) {
    const guardian = instance.npcs.find(npc => npc.id === child.guardian)?.name ?? 'the settlement';
    const resident = instance.resident;
    household.textContent += resident ?
      ` · ${names[state.world]} · ${resident.occupation} · ` +
      (resident.died !== undefined ? 'Deceased' :
        `Age ${Math.floor((branch.day - resident.birthDay) / 365)} · ${resident.separated ? 'Separate residence' : 'Lives with household'} · ` +
        `${resident.activity.last?.action ?? 'Awaiting first shift'} · Conditioning ${resident.skill} · ${resident.activity.provisions} provisions`) :
      ` · ${names[state.world]}, age ${2 + Math.floor((branch.day - child.admitted) / 365)}, in the care of ${guardian}`;
    if (resident) household.textContent += ` · Adoptive household · Former guardian ${guardian} · Education ${resident.education} · ${resident.species}`;
  }
  element('residents').replaceChildren(...instance.npcs.map((resident, index) => {
    const item = document.createElement('li');
    const name = document.createElement('strong');
    name.textContent = `${resident.name} · ${occupations[state.world][index]}`;
    const activity = resident.activity;
    const summary = document.createElement('p');
    const actions = { work: 'Working', train: 'Training', recover: 'Recovering' };
    summary.textContent = resident.alive ?
      `${activity?.last ? actions[activity.last.action] : 'Between activities'} · ` +
      `Physical conditioning ${resident.skill} · ${activity?.provisions ?? 0} provisions · ${activity?.fatigue ?? 0}% fatigue` :
      'Deceased';
    const biography = document.createElement('p');
    biography.textContent = resident.biography;
    item.append(name, summary, biography);
    const social = instance.social?.resident[resident.id];
    if (social) {
      const details = document.createElement('details');
      const title = document.createElement('summary');
      title.textContent = `Relationships and memories · ${resident.name}`;
      details.append(title);
      for (const [id, tie] of Object.entries(social.ties)) {
        const row = document.createElement('p');
        const target = id === 'player' ? 'You' : instance.npcs.find(npc => npc.id === id)?.name;
        row.textContent = `${target} · ${Object.entries(tie).map(([axis, value]) => `${axis} ${value}`).join(' · ')}`;
        details.append(row);
      }
      const knowledge = document.createElement('p');
      knowledge.textContent = `Knowledge gained through mentorship ${social.knowledge}`;
      details.append(knowledge);
      const history = document.createElement('ol');
      for (const memory of social.memories.slice().reverse()) {
        const row = document.createElement('li');
        const target = memory.about === 'player' ? 'you' : instance.npcs.find(npc => npc.id === memory.about)?.name;
        row.textContent = `Day ${memory.day} · ${memory.kind.replaceAll('_', ' ')} · ${target} · ${memory.id}`;
        history.append(row);
      }
      details.append(history);
      item.append(details);
    }
    return item;
  }));
  const lineage = element<HTMLSelectElement>('lineage-resident');
  const selected = lineage.value;
  const localPeople = [...(instance.population?.active ?? []), ...(instance.population?.archive ?? [])];
  const byId = new Map(localPeople.map(person => [person.id, person]));
  const label = (id: string) => `Resident ${id}`;
  lineage.replaceChildren(...localPeople.map(person => new Option(
    `${label(person.id)} · Generation ${person.generation} · ${person.died === undefined ? 'Living' : 'Deceased'}`, person.id,
  )));
  if (byId.has(selected)) lineage.value = selected;
  const renderLineage = () => {
    const resident = byId.get(lineage.value);
    element('lineage-details').replaceChildren();
    if (!resident) {
      element('lineage-details').textContent = 'No residents are recorded in this settlement register yet.';
      return;
    }
    const children = localPeople.filter(person => person.parents.includes(resident.id));
    const siblings = localPeople.filter(person => person.id !== resident.id &&
      person.parents.some(id => resident.parents.includes(id)));
    const ancestors = new Set<string>();
    const frontier = [...resident.parents];
    while (frontier.length) {
      const id = frontier.pop()!;
      if (ancestors.has(id)) continue;
      ancestors.add(id);
      frontier.push(...(byId.get(id)?.parents ?? []));
    }
    const rows = [
      `Biological parents · ${resident.parents.map(label).join(' and ') || 'Unrecorded'}`,
      `Adoptive carer · ${resident.adoptive ? label(resident.adoptive) : 'None recorded'}`,
      `Recorded ancestors · ${[...ancestors].map(label).join(', ') || 'None'}`,
      `Known siblings · ${siblings.map(person => label(person.id)).join(', ') || 'None'}`,
      `Recorded children · ${children.map(person => label(person.id)).join(', ') || 'None'}`,
      `Generation ${resident.generation} · Born day ${resident.born}`,
    ];
    for (const description of rows) {
      const row = document.createElement('li');
      row.textContent = description;
      element('lineage-details').append(row);
    }
  };
  lineage.onchange = renderLineage;
  renderLineage();

  element('lives').replaceChildren(...state.bodies.slice(0, -1).reverse().map(life => {
    const line = document.createElement('li');
    const origin = origins[life.world];
    line.textContent = `Life ${life.number} · ${origin.birthplace} · ${life.branch} · ` +
      (life.death ? `Died on day ${life.death.day} in ${life.death.branch}` :
        `Departed on day ${life.departure?.day}. The former body lives on.`);
    if (life.independent) line.textContent += ` · ${life.independent.last?.action ?? 'Awaiting first shift'} · ${life.independent.provisions} provisions`;
    return line;
  }));
  timelines.replaceChildren(...Object.keys(state.branches).map(id => new Option(id, id)));
  timelines.value = state.active;
  const recent = branch.events.slice(-25).reverse();
  const causes = recent.some(event => event.parents.length)
    ? new Map(branch.events.map(event => [event.id, event])) : undefined;
  element('history').replaceChildren(...recent.map(event => {
    const line = document.createElement('li');
    line.textContent = `Day ${event.day} · ${event.world} · ${event.type.replaceAll('_', ' ')}` +
      (event.data.summary ? ` · ${event.data.summary}` : '');
    for (const id of event.parents) {
      const cause = causes?.get(id);
      if (!cause) continue;
      const caption = document.createElement('small');
      caption.textContent = ` Day ${cause.day} · ${cause.type.replaceAll('_', ' ')}`;
      line.append(caption);
    }
    return line;
  }));
  drawMap(map, realm, state.world, position, host.alive && !inWoods, adult, inWoods&&!inArchive ? woods : undefined,inArchive?archive:undefined,fighter,body.profile,loadout.main?.[1].kind??(loadout.main?'drawknife':undefined),Boolean(loadout.off),Boolean(loadout.body),visualActivity,Boolean(body.death));
  visualActivity=undefined;
  refreshShell({woods:inWoods,archive:inArchive,adult,bow,scene,learned:{ward:Boolean(state.soul.wardLesson),ember:Boolean(state.soul.emberLesson),mending:Boolean(state.soul.mendingLesson)},resource:!inWoods&&adult?(same(position,deposits.timber)?'timber':same(position,deposits.stone)?'stone':undefined):undefined});
}

async function perform(operation: () => Promise<void>) {
  if (busy) return;
  busy = true;
  alert.textContent = '';
  notice.textContent = '';
  try {
    await operation();
    render();
  } catch (error) {
    alert.textContent = error instanceof Error ? error.message : String(error);
  } finally {
    busy = false;
    if (pendingAction) {
      const next = pendingAction;
      pendingAction = undefined;
      run(next);
    }
  }
}

async function persist(next: typeof state) {
  revision = await (await database).save(slot, next, revision, recovered);
  recovered = false;
  state = next;
}

async function load(nextSlot: Slot) {
  const loaded = await (await database).load(nextSlot);
  slot = nextSlot;
  revision = loaded?.revision ?? 0;
  recovered = loaded?.recovered ?? false;
  state = loaded?.state ?? create(1, destination.value);
  if (recovered) notice.textContent = 'Recovered the previous save from backup.';
  else notice.textContent = loaded ? 'Journey loaded.' : 'New journey started in the selected destination.';
}

function run(action: Command) {
  if (busy) {
    if (!((action.type === 'woodland'||action.type==='archive') && action.action === 'tick')) pendingAction ??= action;
    return;
  }
  if (!accessible(state.world) || ((action.type === 'travel' || action.type === 'reincarnate') &&
      action.world && !accessible(action.world))) return;
  void perform(async () => {
    const previous=state;
    const next = command(state, action);
    if (next !== state){
      const before=previous.branches[previous.active].worlds[previous.world].woodland?.fighters[previous.soul.life];
      const after=next.branches[next.active].worlds[next.world].woodland?.fighters[next.soul.life];
      await persist(next);
      guidanceAction(action);
      if(action.type==='farm')visualActivity='farm';else if(action.type==='resource'&&action.operation==='gather')visualActivity='gather';else if(action.type==='arrows'||action.type==='resource'&&action.operation==='craft'||action.type==='tool'&&['make','repair'].includes(action.operation))visualActivity='craft';
      if(before&&after&&after.health<before.health){feedback('hurt');combatMessage('−'+(before.health-after.health)+' health · move or guard');}
      if(before&&after&&after.health>before.health){feedback('heal');combatMessage('+'+(after.health-before.health)+' health restored');}
      if((action.type==='woodland'||action.type==='archive')&&action.action==='tick'){
        const oldArea=previous.branches[previous.active].worlds[previous.world],newArea=next.branches[next.active].worlds[next.world];
        const hits:string[]=[];
        if(action.type==='woodland'&&oldArea.woodland&&newArea.woodland&&newArea.woodland.enemy.health<oldArea.woodland.enemy.health)hits.push('−'+(oldArea.woodland.enemy.health-newArea.woodland.enemy.health)+' enemy HP');
        if(action.type==='archive'&&oldArea.archive&&newArea.archive)for(const id of enemyIds){const damage=oldArea.archive.enemies[id].health-newArea.archive.enemies[id].health;if(damage>0)hits.push(enemies[id].name+' −'+damage+' HP');}
        if(hits.length){feedback('impact');combatMessage(hits.join(' · '));}
        else if(before?.projectile&&!after?.projectile)combatMessage('Arrow missed or struck a wall');
        else if(before?.swing&&!after?.swing)combatMessage('Swing missed · get within reach');
        if(before?.magic?.preparing&&after?.magic?.remaining){feedback('rune');combatMessage('Ward active · incoming damage reduced');}
        const latest=next.branches[next.active].events.slice(previous.branches[previous.active].events.length);
        if(latest.some(e=>e.type==='guard_practice')){feedback('guard');combatMessage('Blocked a strike');}
        for(const [id,item] of Object.entries(newArea.inventory?.tools??{}))if(item.durability===0&&(oldArea.inventory?.tools?.[id]?.durability??0)>0)combatMessage(definitionOf(item).name+' broke · repair at the warehouse');
      }
      if(action.type==='move')feedback('step');
      else if(action.type==='shoot'){feedback('bow');combatMessage('Drawing bow · arrow committed');}
      else if(action.type==='arrows'||action.type==='resource'||action.type==='tool'||action.type==='farm'||action.type==='trade')feedback('work');
      else if(action.type==='archive'||action.type==='woodland'){
        if(action.action==='attack')feedback('attack');
        else if(action.action==='guard')feedback('guard');
        else if(action.action==='ward'||action.action==='ember'||action.action==='mending')feedback('spell');
        else if(action.action==='heal'||action.action==='rest')feedback('heal');
        else if(action.action==='unseal'||action.action==='attune'||action.action==='find')feedback('rune');
        else if(action.action!=='tick')feedback('notice');
      }else feedback('notice');
    }else if((action.type==='woodland'||action.type==='archive')&&action.action!=='tick')combatMessage('Action not ready · check range, mana, stamina and cooldown.');
  });
}

element('load').onclick = () => void perform(() => load(slotControl.value as Slot));
const profileFields={skin:skinTones,hair:hairstyles,hairColor:hairColors,clothing:outfits,background:backgrounds};
function readProfile():Profile{return profileSchema.parse(Object.fromEntries(Object.keys(profileFields).map(id=>[id,element<HTMLSelectElement>('profile-'+id).value])));}
function describeProfile(){const p=readProfile();element('profile-effect').textContent=talents[p.background].description+' Specialties reach each mastery threshold after two activities instead of three.';}
for(const [id,choices] of Object.entries(profileFields)){
 const control=element<HTMLSelectElement>('profile-'+id);control.replaceChildren(...choices.map(x=>new Option(x,x)));
 if(id==='skin')control.value='warm';
 control.onchange=describeProfile;
}
element('profile-random').onclick=()=>{
 const seed=element<HTMLInputElement>('character-seed').valueAsNumber;if(!Number.isSafeInteger(seed))return;
 for(const [id,choices] of Object.entries(profileFields))element<HTMLSelectElement>('profile-'+id).value=choices[draw(seed,'profile:'+id)%choices.length];
 describeProfile();
};
describeProfile();
element('new-game').onclick=()=>void perform(async()=>{
 const name=element<HTMLInputElement>('character-name').value.trim();
 const seed=element<HTMLInputElement>('character-seed').valueAsNumber;
 const next=create(seed,'arcane',name,readProfile());
 const target=slotControl.value as Slot;
 const previous=await (await database).load(target);
 if(previous&&!confirm('Replace this save slot with a new character? Export the old journey first.'))return;
 slot=target;revision=previous?.revision??0;recovered=previous?.recovered??false;
 await persist(next);notice.textContent='New journey created for '+name+'.';
});
element('save').onclick = () => void perform(async () => {
  await persist(state);
  guidanceMark('save');notice.textContent = 'Journey saved.';
});
element('export').onclick = () => void perform(async () => {
  const data=await exportSave(state);
  if(nativeAvailable){const result=await nativeFile('write',data);if(!result.cancelled){guidanceMark('save');notice.textContent='Journey exported to the selected document.';}return;}
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'infinity-journey.json';
  link.click();guidanceMark('save');
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
if(nativeAvailable){
 const label=files.closest('label');if(label)label.hidden=true;
 const button=document.createElement('button');button.id='native-import';button.textContent='Import';button.type='button';label?.after(button);
 button.onclick=()=>void perform(async()=>{const result=await nativeFile('read');if(result.cancelled||typeof result.data!=='string'||!confirm('Replace the loaded journey with this save?'))return;await persist(await importSave(result.data));notice.textContent='Journey imported.';});
}
files.onchange = () => {
  const file = files.files?.[0];
  files.value = '';
  if (!file || !confirm('Replace the loaded journey with this save?')) return;
  void perform(async () => {
    if (file.size > 10 * 1024 * 1024 + 128) throw new Error('Save export is too large');
    await persist(await importSave(await file.text()));
    notice.textContent = 'Journey imported.';
  });
};
toolSelection.onchange = renderInventory;
recipeSelection.onchange=renderInventory;
for (const operation of toolActions) {
  element('tool-' + operation).onclick = () => run({
    type: 'tool', operation: operation as ToolOperation, id: operation === 'make' ? undefined : toolSelection.value,...(operation==='make'?{kind:recipeSelection.value as Kind}:{}),
  });
}
element('residence-claim').onclick=()=>run({type:'residence'});
element('tutorial-skip').onclick=()=>{localStorage.setItem('infinity-tutorial-off','1');element('tutorial-panel').hidden=true;refreshShortcuts();};
element('tutorial-enable').onclick=()=>{localStorage.removeItem('infinity-tutorial-off');element('tutorial-panel').hidden=false;refreshShortcuts();};
element('make-arrows').onclick=()=>run({type:'arrows'});
element('shoot').onclick=()=>run({type:'shoot',aim:element<HTMLSelectElement>('aim').value as Aim});
inventoryItem.onchange = ()=>{renderInventory();guidanceMark('inventory');refreshShortcuts();};
element('will-hero').onclick=()=>run({type:'will',npc:'arcane:hero'});
element('will-rival').onclick=()=>run({type:'will',npc:'arcane:rival'});
element('will-clear').onclick=()=>run({type:'will'});
for(const action of ['buy','sell'] as const)element('market-'+action).onclick=()=>run({type:'trade',action,item:inventoryItem.value as Item});
for (const operation of operations) {
  element(operation).onclick = () => run({
    type: 'resource',
    operation: operation as Operation,
    item: operation === 'craft' ? 'brace' : inventoryItem.value as Item,
  });
}
for (const action of ['enter', 'leave', 'attack', 'guard', 'loot', 'rest', 'forage', 'heal', 'report', 'learn', 'ward','mending'] as const) {
  element('woods-' + action).onclick = () => run({ type: 'woodland', action });
}
for(const action of ['enter','leave','read','unseal','study','attune','find','attack','guard','ward','ember','mending','heal','pacify','claim','reveal','private','institution'] as const){element('archive-'+action).onclick=()=>run({type:'archive',action:action as ArchiveCommand});}
window.setInterval(() => {
  if (document.hidden || nativeSuspended() || drawerOpen() || state.world !== 'arcane' || currentLife(state).death) return;
  if(state.branches[state.active].worlds.arcane.archive?.visitor===state.soul.life){run({type:'archive',action:'tick'});return;}
  if (state.branches[state.active].worlds.arcane.woodland?.visitor === state.soul.life) {
    run({ type: 'woodland', action: 'tick' });
  }
}, combatStepMs);
element('farm').onclick = () => run({ type: 'farm' });
element('train').onclick = () => run({ type: 'train', days: 30 });
element('advance').onclick = () => run({ type: 'advance', days: 90 });
element('years').onclick = () => run({ type: 'advance', days: 3650 });
element('death').onclick = () => run({ type: 'reincarnate', world: destination.value });
element('travel').onclick = () => run({ type: 'travel', world: destination.value });
element('fork').onclick = () => run({ type: 'fork' });
element('switch').onclick = () => run({ type: 'switch', id: timelines.value });
talk.onclick = () => {
  const host = state.branches[state.active].worlds[state.world].npcs[0];
  const area=state.branches[state.active].worlds[state.world];
  const shared=area.archive?.outcome==='reveal'?' The Ledger warns against a single enforced future. I am preparing a lesson for the village.':area.archive?.outcome==='institution'?' The steward is responsible for the public Ledger; its records belong to the settlement.':'';
  dialogue.textContent = `${host.name} · ${localGreeting(state, host.id)}${shared}`;
  dialogue.hidden = false;guidanceMark('talk');
};
help.onclick = () => run({ type: 'intervene', id: state.world + ':hero', action: 'help' });
element('challenge').onclick = () => run({ type: 'intervene', id: state.world + ':hero', action: 'challenge' });
const directions = { ArrowUp: 'north', ArrowDown: 'south', ArrowLeft: 'west', ArrowRight: 'east' } as const;
element('directions').onclick = ({ target }) => {
  if (!(target instanceof HTMLButtonElement)) return;
  const direction = target.dataset.direction as typeof directions[keyof typeof directions];
  run({ type: 'move', direction });
};
document.addEventListener('keydown', event => {
  if(drawerOpen())return;
  if (event.target instanceof HTMLElement && event.target.closest('select,input,textarea,summary,[contenteditable=true]')) return;
  if(event.code==='Space'&&!(event.target instanceof HTMLButtonElement)&&!element<HTMLButtonElement>('shoot').disabled&&!element('archery').hidden){event.preventDefault();run({type:'shoot',aim:element<HTMLSelectElement>('aim').value as Aim});return;}
  if (!Object.hasOwn(directions, event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  run({ type: 'move', direction: directions[event.key as keyof typeof directions] });
});

initShell();
render();
void perform(async () => {
  await load(slots[0]);
  if (revision !== 0) return;
  const legacy = localStorage.getItem('infinity-production-v1');
  if (!legacy) return;
  await persist(importLegacy(legacy));
  notice.textContent = 'Imported the previous browser save into Journey 1.';
});
