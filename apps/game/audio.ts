// Original synthesized local motifs and feedback. Nothing is downloaded.
export type Scene='menu'|'village'|'woodland'|'archive'|'boss'|'resolution';
type Effect='step'|'work'|'attack'|'guard'|'spell'|'hurt'|'notice'|'bow'|'impact'|'heal'|'rune';
const motifs:Record<Scene,number[]>={menu:[196,247,294,392,294,247,220,196],village:[220,277,330,277,247,294,330,247],woodland:[196,233,294,233,174,220,261,220],archive:[147,175,220,196,131,156,196,175],boss:[146,146,175,155,146,196,155,130],resolution:[262,330,392,523,440,392,330,262]};
const chords:Record<Scene,number[]>={menu:[196,220],village:[110,123.5],woodland:[98,87],archive:[73.5,65.5],boss:[73,65],resolution:[131,110]};
let context:AudioContext|undefined,musicBus:GainNode|undefined,effectBus:GainNode|undefined;
let enabled=false,scene:Scene='village',beat=0;
const checkbox=document.querySelector<HTMLInputElement>('#audio-enabled')!;
const music=document.querySelector<HTMLInputElement>('#music-volume')!;
const effects=document.querySelector<HTMLInputElement>('#effects-volume')!;
for(const input of [music,effects]){const value=localStorage.getItem('infinity-'+input.id);if(value!==null&&Number.isFinite(Number(value)))input.value=String(Math.min(100,Math.max(0,Number(value))));input.addEventListener('change',()=>localStorage.setItem('infinity-'+input.id,input.value));}
function levels(){if(musicBus)musicBus.gain.value=Number(music.value)/100*.15;if(effectBus)effectBus.gain.value=Number(effects.value)/100*.18;}
async function enable(){
 if(!checkbox.checked){enabled=false;await context?.suspend();return;}
 try{
  if(!context){context=new AudioContext();musicBus=context.createGain();effectBus=context.createGain();musicBus.connect(context.destination);effectBus.connect(context.destination);}
  levels();await context.resume();enabled=true;
 }catch{enabled=false;checkbox.checked=false;}
}
checkbox.addEventListener('change',()=>void enable());music.addEventListener('input',levels);effects.addEventListener('input',levels);
document.addEventListener('visibilitychange',()=>{if(document.hidden)void context?.suspend();else if(checkbox.checked)void enable();});
window.addEventListener('infinity-suspend',()=>void context?.suspend());
window.addEventListener('infinity-resume',()=>{if(checkbox.checked&&!document.hidden)void enable();});
function tone(freq:number,duration:number,delay:number,shape:OscillatorType,bus:GainNode|undefined,volume=.7){
 if(!enabled||document.hidden||!context||!bus||context.state!=='running')return;
 const osc=context.createOscillator(),gain=context.createGain(),at=context.currentTime+delay;
 osc.type=shape;osc.frequency.value=freq;gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(volume,at+.02);gain.gain.exponentialRampToValueAtTime(.001,at+duration);
 osc.connect(gain);gain.connect(bus);osc.start(at);osc.stop(at+duration+.02);osc.onended=()=>{osc.disconnect();gain.disconnect();};
}
window.setInterval(()=>{if(!enabled||document.hidden)return;const index=beat++%8,n=motifs[scene][index],fast=scene==='boss';tone(n,fast ? .26 : .64,0,'sine',musicBus,.32);if(fast)tone(n*2,.16,.16,'triangle',musicBus,.12);if(index%4===0){const root=chords[scene][index/4];tone(root,1.25,0,'triangle',musicBus,.23);tone(root*1.5,1.1,.06,'sine',musicBus,.12);}},520);
export function audioScene(next:Scene){if(scene!==next){scene=next;beat=0;}}
export function feedback(effect:Effect){
 if(effect==='step')tone(90,.07,0,'triangle',effectBus,.3);
 if(effect==='work'){tone(180,.12,0,'triangle',effectBus);tone(130,.12,.1,'triangle',effectBus);}
 if(effect==='attack'){tone(110,.15,0,'sawtooth',effectBus,.5);tone(70,.13,.07,'triangle',effectBus);}
 if(effect==='guard')tone(310,.16,0,'triangle',effectBus,.45);
 if(effect==='spell'){tone(440,.2,0,'sine',effectBus);tone(660,.25,.1,'sine',effectBus);tone(880,.3,.2,'sine',effectBus,.4);}
 if(effect==='hurt')tone(65,.24,0,'sawtooth',effectBus,.4);
 if(effect==='notice'){tone(330,.14,0,'sine',effectBus);tone(495,.22,.12,'sine',effectBus);}
 if(effect==='bow'){tone(190,.1,0,'triangle',effectBus,.6);tone(730,.08,.1,'triangle',effectBus,.3);}
 if(effect==='impact'){tone(85,.1,0,'square',effectBus,.22);tone(120,.16,.04,'triangle',effectBus,.5);}
 if(effect==='heal'){tone(392,.23,0,'sine',effectBus);tone(523,.3,.1,'sine',effectBus);tone(659,.3,.18,'sine',effectBus,.4);}
 if(effect==='rune'){tone(147,.4,0,'triangle',effectBus);tone(220,.5,.14,'sine',effectBus);tone(294,.5,.24,'sine',effectBus,.4);}
}
