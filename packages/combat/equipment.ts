// Fictional Arcane combat parameters.
export type Slot='main'|'off'|'body';
export type Kind='drawknife'|'club'|'sword'|'spear'|'shield'|'armor'|'bow';
export type Profile={reach:number;windup:number;recovery:number;stamina:number;damage:number;ranged?:boolean};
type Definition={name:string;label:string;slot:Slot;massGrams:number;maxDurability:number;strength:number;days:number;recipe:{timber:number;stone:number;brace:number};weapon?:Profile};
export const unarmed:Profile={reach:1,windup:2,recovery:3,stamina:3,damage:3};
export const equipment:Record<Kind,Definition>={
 drawknife:{name:'Stone drawknife',label:'drawknife',slot:'main',massGrams:7000,maxDurability:3,strength:0,days:3,recipe:{timber:0,stone:1,brace:1},weapon:{...unarmed,damage:5}},
 club:{name:'Wooden club',label:'wooden club',slot:'main',massGrams:2000,maxDurability:5,strength:5,days:1,recipe:{timber:1,stone:0,brace:0},weapon:{reach:1,windup:2,recovery:2,stamina:3,damage:5}},
 sword:{name:'Stone-edged sword',label:'sword',slot:'main',massGrams:7000,maxDurability:5,strength:10,days:3,recipe:{timber:0,stone:1,brace:1},weapon:{reach:1,windup:1,recovery:3,stamina:4,damage:6}},
 spear:{name:'Stone-tipped spear',label:'spear',slot:'main',massGrams:5000,maxDurability:4,strength:7,days:2,recipe:{timber:1,stone:1,brace:0},weapon:{reach:2,windup:2,recovery:4,stamina:4,damage:4}},
 shield:{name:'Timber shield',label:'shield',slot:'off',massGrams:4000,maxDurability:4,strength:5,days:2,recipe:{timber:0,stone:0,brace:1}},
 bow:{name:'Hunting bow',label:'hunting bow',slot:'main',massGrams:3000,maxDurability:5,strength:5,days:2,recipe:{timber:1,stone:0,brace:1},weapon:{reach:5,windup:2,recovery:4,stamina:4,damage:4,ranged:true}},
 armor:{name:'Wooden guard vest',label:'armor',slot:'body',massGrams:6000,maxDurability:5,strength:10,days:2,recipe:{timber:1,stone:0,brace:1}},
};
export type Gear={weapon:Profile;shield:boolean;armor:boolean};
export const basicGear:Gear={weapon:unarmed,shield:false,armor:false};
export const attackCost=(gear:Gear)=>gear.weapon.stamina+Number(gear.armor);
