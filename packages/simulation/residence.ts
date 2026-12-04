import type {GameEvent} from './schema.ts';
// A renewable-by-requalification, personal occupancy right, not a deed to land.
export function residence(events:readonly GameEvent[],life:number){
 const relevant=events.filter(e=>e.world==='arcane'&&e.data.life===life);
 const claim=relevant.find(e=>e.type==='residence_claim');
 const ended=relevant.some(e=>e.type==='body_death'||e.type==='body_departure');
 return {claim,occupied:Boolean(claim&&!ended),qualified:relevant.some(e=>e.type==='farm_shift')};
}
export function validateResidences(events:readonly GameEvent[],arcaneLives:ReadonlySet<number>){
 const seen=new Set<number>(),prior=new Map<string,GameEvent>(),ended=new Set<number>();
 for(const e of events){
  const n=e.data.life;
  if(n&&(e.type==='body_death'||e.type==='body_departure'))ended.add(n);
  if(e.type==='residence_claim'){
   const wage=prior.get(e.parents[0]);
   if(e.world!=='arcane'||!n||!arcaneLives.has(n)||seen.has(n)||ended.has(n)||e.data.x!==8||e.data.y!==5||
     e.parents.length!==1||wage?.type!=='farm_shift'||wage.world!=='arcane'||wage.data.life!==n)throw new Error('Invalid cooperative occupancy');
   seen.add(n);
  }
  prior.set(e.id,e);
 }
}
