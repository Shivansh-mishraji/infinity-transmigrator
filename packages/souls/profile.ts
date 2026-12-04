import {z} from 'zod';
export const skinTones=['light','warm','brown','deep'] as const;
export const hairstyles=['short','long','cropped'] as const;
export const hairColors=['chestnut','black','silver','copper'] as const;
export const outfits=['moss','indigo','ochre'] as const;
export const backgrounds=['wanderer','farmhand','artisan','hunter'] as const;
export const profileSchema=z.object({skin:z.enum(skinTones),hair:z.enum(hairstyles),hairColor:z.enum(hairColors),clothing:z.enum(outfits),background:z.enum(backgrounds)});
export type Profile=z.infer<typeof profileSchema>;
export type Background=Profile['background'];
export const defaultProfile:Profile={skin:'warm',hair:'short',hairColor:'chestnut',clothing:'moss',background:'wanderer'};
export const talents={
 wanderer:{strength:0,skill:undefined,description:'Balanced starting body; no specialty.'},
 farmhand:{strength:2,skill:'farming',description:'Two additional strength; faster farming mastery.'},
 artisan:{strength:-1,skill:'crafting',description:'One less initial strength; faster crafting mastery.'},
 hunter:{strength:0,skill:'archery',description:'Faster archery mastery; no starting equipment.'},
} as const;
