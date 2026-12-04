// Original synthesized local motifs and feedback. Nothing is downloaded.
type Scene='village'|'woodland'|'archive';
type Effect='step'|'work'|'attack'|'guard'|'spell'|'hurt'|'notice';
const motifs:Record<Scene,number[]>={village:[220,277,330,277,247,294,330,247],woodland:[196,233,294,233,174,220,261,220],archive:[147,175,220,196,131,156,196,175]};
let context:AudioContext|undefined,musicBus:GainNode|undefined,effectBus:GainNode|undefined;
let enabled=false,scene:Scene='village',beat=0;
const checkbox=document.querySelector<HTMLInputElement>('#audio-enabled')!;
const music=document.querySelector<HTMLInputElement>('#music-volume')!;
const effects=document.querySelector<HTMLInputElement>('#effects-volume')!;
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
function tone(freq:number,duration:number,delay:number,shape:OscillatorType,bus:GainNode|undefined,volume=.7){
 if(!enabled||document.hidden||!context||!bus||context.state!=='running')return;
 const osc=context.createOscillator(),gain=context.createGain(),at=context.currentTime+delay;
 osc.type=shape;osc.frequency.value=freq;gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(volume,at+.02);gain.gain.exponentialRampToValueAtTime(.001,at+duration);
 osc.connect(gain);gain.connect(bus);osc.start(at);osc.stop(at+duration+.02);osc.onended=()=>{osc.disconnect();gain.disconnect();};
}
window.setInterval(()=>{if(!enabled||document.hidden)return;const n=motifs[scene][beat++%8];tone(n,.62,0,'sine',musicBus,.32);if(beat%4===0)tone(n/2,1.2,0,'triangle',musicBus,.16);},680);
export function audioScene(next:Scene){if(scene!==next){scene=next;beat=0;}}
export function feedback(effect:Effect){
 if(effect==='step')tone(90,.07,0,'triangle',effectBus,.3);
 if(effect==='work'){tone(180,.12,0,'triangle',effectBus);tone(130,.12,.1,'triangle',effectBus);}
 if(effect==='attack'){tone(110,.15,0,'sawtooth',effectBus,.5);tone(70,.13,.07,'triangle',effectBus);}
 if(effect==='guard')tone(310,.16,0,'triangle',effectBus,.45);
 if(effect==='spell'){tone(440,.2,0,'sine',effectBus);tone(660,.25,.1,'sine',effectBus);tone(880,.3,.2,'sine',effectBus,.4);}
 if(effect==='hurt')tone(65,.24,0,'sawtooth',effectBus,.4);
 if(effect==='notice'){tone(330,.14,0,'sine',effectBus);tone(495,.22,.12,'sine',effectBus);}
}
