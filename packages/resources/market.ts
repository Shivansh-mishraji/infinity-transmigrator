import {z} from 'zod';
import type {GameEvent} from '../simulation/schema.ts';
import {facility,type Item} from './inventory.ts';

export const prices={timber:{buy:4,sell:2},stone:{buy:6,sell:3},brace:{buy:9,sell:5}} as const;
export const openingTreasury=48,openingMerchant=36,stockLimit=24;
const count=z.number().int().nonnegative();
export const marketActionSchema=z.enum(['buy','sell','wage']);
export type MarketAction=z.infer<typeof marketActionSchema>;
export const marketSchema=z.object({
 treasury:count.max(84),merchant:count.max(84),
 stock:z.object({timber:count.max(stockLimit),stone:count.max(stockLimit),brace:count.max(stockLimit)}),
 wallets:z.record(z.string().regex(/^[1-9]\d*$/),count.max(84)),
});
export type Market=z.infer<typeof marketSchema>;
export const initialMarket=():Market=>({treasury:openingTreasury,merchant:openingMerchant,stock:{timber:4,stone:4,brace:2},wallets:{}});
export const wallet=(m:Market,life:number)=>m.wallets[life]??0;
export function wageAmount(m:Market,rations:number){return Math.min(m.treasury,2*rations);}
export function payCoins(m:Market,life:number,rations:number){
 const amount=wageAmount(m,rations);
 if(amount){m.treasury-=amount;m.wallets[life]=wallet(m,life)+amount;}
 return amount;
}
export const priceFor=(item:Item,action:'buy'|'sell',bonus=false)=>prices[item][action]+Number(action==='sell'&&bonus);
export function exchange(m:Market,life:number,action:'buy'|'sell',item:Item,bonus=false){
 const cost=priceFor(item,action,bonus),balance=wallet(m,life);
 if(action==='buy'){
  if(balance<cost||!m.stock[item])throw new Error('Not enough coins or merchant stock');
  m.wallets[life]=balance-cost;m.merchant+=cost;m.stock[item]--;
 }else{
  if(m.merchant<cost||m.stock[item]>=stockLimit)throw new Error('Merchant cannot buy more of this item');
  m.wallets[life]=balance+cost;m.merchant-=cost;m.stock[item]++;
 }
 return cost;
}
export function marketHistory(events:readonly GameEvent[],lives:ReadonlyMap<number,string>){
 let m:Market|undefined;
 const shifts=new Map<string,GameEvent>(),paid=new Set<string>(),trades=new Map<number,number>();
 for(const e of events){
  if(e.type==='farm_shift')shifts.set(e.id,e);
  if(e.type!=='market_event')continue;
  const {life,marketAction,item,amount,x,y}=e.data;
  if(e.world!=='arcane'||!life||lives.get(life)!=='arcane'||!marketAction||!amount)throw new Error('Invalid market receipt');
  m??=initialMarket();
  if(marketAction==='wage'){
   const shift=e.parents.length===1?shifts.get(e.parents[0]):undefined;
   if(!shift||shift.world!=='arcane'||shift.data.life!==life||shift.day!==e.day||!shift.data.amount||paid.has(shift.id)||item||amount!==wageAmount(m,shift.data.amount))throw new Error('Invalid or duplicate wage');
   paid.add(shift.id);payCoins(m,life,shift.data.amount);
  }else{
   const prior=trades.get(life)??0,bonus=Boolean(e.data.skillBonus);
   if(!item||x!==facility.x||y!==facility.y||e.parents.length||bonus&&(marketAction!=='sell'||prior<6)||amount!==priceFor(item,marketAction,bonus))throw new Error('Invalid trade location or price');
   exchange(m,life,marketAction,item,bonus);trades.set(life,prior+1);
  }
 }
 return m;
}
