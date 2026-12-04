import {z} from 'zod';
export const aims=['north','east','south','west'] as const;
export type Aim=typeof aims[number];
export const aimSchema=z.enum(aims);
const count=z.number().int().nonnegative();
export const projectileSchema=z.object({x:count.max(16),y:count.max(9),aim:aimSchema,remaining:count.min(1).max(5),windup:count.max(2),damage:count.min(3).max(6),receipt:z.string().regex(/^e[1-9]\d*$/).optional()});
export type Projectile=z.infer<typeof projectileSchema>;
export const arrowRange=5;
export function launch(point:{x:number;y:number},aim:Aim,bonus:number):Projectile{
 return {...point,aim,remaining:arrowRange,windup:2,damage:4+Math.min(2,Math.max(0,bonus))};
}
// One cell per simulation step. Walls stop arrows before target collision.
export function fly(p:Projectile,walkable:(x:number,y:number)=>boolean,hit:(x:number,y:number,damage:number)=>boolean):boolean{
 if(p.windup){p.windup--;return true;}
 const delta={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]}[p.aim];
 const x=p.x+delta[0],y=p.y+delta[1];
 if(!walkable(x,y))return false;
 p.x=x;p.y=y;
 if(hit(x,y,p.damage))return false;
 return --p.remaining>0;
}
