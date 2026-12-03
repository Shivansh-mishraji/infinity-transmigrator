import {worlds} from './worlds.mjs';
const clone = structuredClone;
const fail = m => {throw Error(m)};
export function create(seed=1,world="arcane"){
 if(!worlds.some(w=>w.id===world)) fail("Unknown world");
 const s={version:1,seed,seq:0,soul:{id:"player",xp:0,memories:[],life:1},active:"root",world,branches:{}};
 s.branches.root={id:"root",parent:null,forkDay:0,day:0,events:[],worlds:Object.fromEntries(worlds.map(w=>[w.id,{stage:0,npcs:[{id:w.id+":hero",name:w.hero,age:20,skill:10,alive:true,trust:0,goal:"protect "+w.faction,biography:"Raised near the seat of "+w.faction},{id:w.id+":rival",name:w.rival,age:23,skill:12,alive:true,trust:0,goal:"gain influence",biography:"Lost a livelihood during regional unrest"}]}]))};
 return s;
}
function event(s,b,world,type,data={},parents=[]){
 const e={id:"e"+(++s.seq),day:b.day,world,type,data,parents};b.events.push(e);return e.id;
}
export function command(input,c){
 const s=clone(input), b=s.branches[s.active], w=b.worlds[s.world];
 switch(c.type){
 case "fork": {const id="t"+(++s.seq);s.branches[id]={...clone(b),id,parent:b.id,forkDay:b.day};s.active=id;break;}
 case "switch": if(!Object.hasOwn(s.branches,c.id))fail("Unknown timeline");s.active=c.id;break;
 case "travel": if(!Object.hasOwn(b.worlds,c.world))fail("Unknown world");if(s.soul.xp<30)fail("Requires 30 soul XP");s.soul.memories.push({branch:b.id,world:s.world,day:b.day});s.soul.life++;s.world=c.world;event(s,b,s.world,"arrival");break;
 case "train": if(!Number.isInteger(c.days)||c.days<1||c.days>365)fail("Invalid duration");s.soul.xp+=c.days;advance(s,c.days);break;
 case "advance": if(!Number.isInteger(c.days)||c.days<1||c.days>3650)fail("Invalid duration");advance(s,c.days);break;
 case "intervene": {const n=w.npcs.find(n=>n.id===c.id);if(!n?.alive)fail("Unavailable character");if(!["help","challenge"].includes(c.action))fail("Unknown action");n.trust+=c.action==="help"?30:-30;const id=event(s,b,s.world,c.action,{npc:n.id});n.lastCause=id;break;}
 case "reincarnate": s.soul.memories.push({branch:b.id,world:s.world,day:b.day});s.soul.life++;event(s,b,s.world,"reincarnation");break;
 default: fail("Unknown command");
 }return s;
}
function advance(s,days){
 for(const b of Object.values(s.branches)){
 for(let i=0;i<days;i++){
 b.day++;
 for(const def of worlds){
 const w=b.worlds[def.id];
 for(const n of w.npcs){if(!n.alive)continue;if(b.day%30===0)n.skill++;if(b.day%365===0){n.age++;if(n.age>=85){n.alive=false;event(s,b,def.id,"death",{npc:n.id});}}}
 if(b.day%90===0 && w.stage<3){
 const hero=w.npcs[0],rival=w.npcs[1];w.stage++;
 const type=w.stage===1?"rising_tension":w.stage===2?(hero.alive&&hero.trust>=30?"negotiated_alliance":"faction_split"):(hero.alive&&hero.trust>=30?"crisis_averted":"crisis");
 w.lastEvent=event(s,b,def.id,type,{story:def.title,crisis:def.crisis,actor:hero.alive?hero.id:rival.alive?rival.id:null},[w.lastEvent,hero.lastCause].filter(Boolean));
 }
 }
 }
 }
}
