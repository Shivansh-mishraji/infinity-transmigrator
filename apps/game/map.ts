import {type Profile} from '../../packages/souls/profile.ts';
import {archiveTerrain,archiveGate,archiveEntrance,sealDoor,runeDoor,secretDoor,inscription,library,rune,secret,discovery,enemyIds,livingEnemy,trapTile,type Archive} from '../../packages/combat/archive.ts';
import {balmPatch,villageGate,woodlandGate,woodlandTerrain,type Woodland,type Fighter} from '../../packages/combat/woodland.ts';
import {deposits,facility} from '../../packages/resources/inventory.ts';
import {farm,meeting,realmTerrain} from '../../content/worlds/terrain.ts';

const tile=32;
type Point={x:number;y:number};
const palettes=[['#314f3d','#48683d','#426f79'],['#323c3e','#5e6672','#436980'],['#293e31','#6f7561','#356c84'],['#333949','#6d657c','#6a7daa'],['#333446','#685a6d','#56728b'],['#242b45','#636d89','#4d5ea2'],['#433646','#86627d','#8d659e']];
const sprites={
 person:[
 '................','.....oooooo.....','....ohhhhhh o....'.replace(' ',''),'....ohsssho.....','....ossssoo.....','.....osss o......'.replace(' ',''),'....occccco.....','...occccccco....','...ocgccc gco....'.replace(' ',''),'...osccccsso....','....occccco.....','....occccco.....','....obbb bbo.....'.replace(' ',''),'....ob..bo......','....ob..bo......','...ooo..ooo.....'],
 husk:[
 '................','.....oo..oo.....','....oggoo ggo....'.replace(' ',''),'..oogggggggoo...','..ogggggggggo...','...ogyygyygo....','...ogggggggo....','..oogbbbbggoo...','.ogggbbbbggggo..','.ogggbbbbggggo..','..oo gbbbbg oo...'.replaceAll(' ',''),'....obbbbo......','....obbbbo......','...obboobbo.....','...ooo..ooo.....','................'],
 indexer:[
 '................','.....oooooo.....','....obbbbbbo....','....obyyyybo....','....obbbbbbo....','.....oooooo.....','...oobbbbboo....','..obbbbbbbbbo...','..obbggggbbbo...','..obbggggbbbo...','...obbbbbbo.....','....obbbbo......','....obbbbo......','...obb oobbo.....'.replace(' ',''),'...ooo..ooo.....','................'],
 wisp:[
 '................','.......gg.......','.....ggssgg.....','....gssssssg....','...gssyyyyssg...','...gsyyyyysgg...','...gssyyyyssg...','....gssssssg....','.....gsssgg.....','......gsg.......','.....ggg........','....gg..........','....g...........','................','................','................'],
 archivist:[
 '......o..o......','.....ob..bo.....','....obbbbbo.....','...obbbbbbo.....','...obsyysbo.....','....osssso......','..oocccccoo.....','.occcccccccco...','.occcgcccccco...','..occcccccco....','...occcccco.....','...occcccco.....','..occcccc cco....'.replace(' ',''),'..occccccccco...','.ooooooooooooo..','................'],
};
const personPalette={o:'#152923',h:'#634c38',s:'#eac69a',c:'#5eaa91',g:'#d5b568',b:'#3c514e'};
const spriteColors:Record<string,Record<string,string>>={
 husk:{o:'#1a241a',g:'#70824b',y:'#efc16b',b:'#805d3e'},
 indexer:{o:'#1b2429',b:'#be9257',y:'#f0d68a',g:'#587f7d'},
 wisp:{g:'#539cab',s:'#9be2e0',y:'#e3faf1'},
 archivist:{o:'#1c2030',b:'#b2a0d2',s:'#ead9ba',y:'#f9bc78',c:'#665689',g:'#d5b568'},
};
const animation=new WeakMap<HTMLCanvasElement,{x:number;y:number;region:string;health:number;frame?:number}>();
export function drawMap(canvas:HTMLCanvasElement,realm:number,world:string,position:Point,hostPresent:boolean,adult:boolean,woods?:Woodland,archive?:Archive,fighter?:Fighter,profile?:Profile){
 const context=canvas.getContext('2d');if(!context)return;const ctx=context;
 const region=archive?'archive':woods?'woodland':world;
 const old=animation.get(canvas);if(old?.frame!==undefined)cancelAnimationFrame(old.frame);
 const palette=profile?{...personPalette,s:{light:'#f4d9b4',warm:'#eac69a',brown:'#b98558',deep:'#795037'}[profile.skin],h:{chestnut:'#634c38',black:'#24252b',silver:'#bbc2c6',copper:'#b96f43'}[profile.hairColor],c:{moss:'#5eaa91',indigo:'#777cbe',ochre:'#ba8f4f'}[profile.clothing]}:personPalette;
 const health=fighter?.health??20,hit=Boolean(old&&old.region===region&&health<old.health);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches||Boolean(document.querySelector<HTMLInputElement>('#reduce-motion')?.checked);
 const moving=Boolean(!reduce&&old&&old.region===region&&Math.abs(old.x-position.x)+Math.abs(old.y-position.y)===1);
 const next={x:position.x,y:position.y,region,health,frame:undefined as number|undefined};
 animation.set(canvas,next);
 const terrain=archive?archiveTerrain:woods?woodlandTerrain:realmTerrain(world);
 const [ground,wall,water]=archive?['#4a4d55','#28333f','#456075']:woods?['#344a30','#243c2d','#3a6470']:palettes[realm];
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
 function sprite(p:Point,kind:keyof typeof sprites,palette:Record<string,string>,step=0){
  const x=Math.round(p.x*tile),y=Math.round(p.y*tile);
  rect(x+6,y+27,20,3,'#101b20aa');
  for(const [row,line] of sprites[kind].entries())for(const [col,char] of Array.from(line).entries()){
   const color=palette[char];if(color)rect(x+col*2,y+row*2+(row>=12&&step&&col%2?1:0),2,2,color);
  }
 }
 function tree(x:number,y:number,variant:number){
  rect(x+13,y+17,6,13,'#72503b');rect(x+7,y+8,20,15,'#172b23');
  rect(x+3,y+5,24,15,variant?'#355940':'#416c42');rect(x+8,y+1,16,21,'#426744');
  rect(x+11,y+3,10,5,'#65905a');rect(x+5,y+12,8,4,'#52784c');rect(x+20,y+16,6,3,'#294a36');
 }
 function label(p:Point,text:string,color='#dfc78a'){
  const x=p.x*tile,y=p.y*tile;rect(x+21,y+2,10,12,'#16212be8');
  ctx.fillStyle=color;ctx.font='bold 9px monospace';ctx.textAlign='center';ctx.fillText(text,x+26,y+11);
 }
 function marker(p:Point,color:string,kind:string,used=false){
  const x=p.x*tile,y=p.y*tile;const c=used?'#7c8584':color;
  if(kind==='book'){rect(x+5,y+11,22,15,'#18262c');rect(x+7,y+8,9,15,c);rect(x+17,y+8,9,15,'#b1b6a1');rect(x+16,y+8,1,15,'#524b40');for(let k=0;k<3;k++){rect(x+9,y+12+k*3,5,1,'#675d4c');rect(x+19,y+12+k*3,5,1,'#675d4c');}}
  else if(kind==='door'){rect(x+5,y+2,22,28,'#242d33');rect(x+8,y+5,16,25,c);rect(x+11,y+6,10,23,'#323943');rect(x+20,y+18,3,3,'#d5b568');}
  else if(kind==='rune'){rect(x+5,y+6,22,22,'#242c36');ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+16,y+6);ctx.lineTo(x+26,y+16);ctx.lineTo(x+16,y+26);ctx.lineTo(x+6,y+16);ctx.closePath();ctx.stroke();rect(x+14,y+14,4,4,c);}
  else if(kind==='chest'){rect(x+5,y+11,22,16,'#322a27');rect(x+7,y+7,18,9,c);rect(x+7,y+17,18,8,'#805a3d');rect(x+14,y+15,4,5,'#e9c275');}
  else {rect(x+7,y+4,18,24,'#292c33');rect(x+9,y+6,14,20,c);for(let i=0;i<4;i++)rect(x+12,y+9+i*4,8,1,'#544d45');}
 }
 function paint(t:number){
  for(const [y,row] of terrain.entries())for(const [x,cell] of Array.from(row).entries()){
   const px=x*tile,py=y*tile,n=(x*17+y*31)%7;
   rect(px,py,tile,tile,cell==='#'?wall:cell==='~'?water:ground);
   if(archive){
    if(cell==='#'){rect(px+1,py+1,30,10,'#46525e');rect(px+1,py+12,30,8,'#394653');rect(px+1,py+21,30,10,'#1b2631');rect(px+15,py+1,1,10,'#25303a');rect(px+8,py+12,1,8,'#232c36');}
    else{rect(px+1,py+1,30,30,n%2?'#52545b':'#484d53');rect(px+1,py+28,30,3,'#333e47');rect(px+3+n,py+6+n,7,1,'#6b6a65');rect(px+18,py+13+n,4,2,'#373f46');}
   }else if(cell==='#'){
    if(woods||x===0||y===0||x===16||y===9)tree(px,py,n%2);
    else{rect(px+2,py+5,28,24,'#665640');for(let i=0;i<4;i++)rect(px+3,py+5+i*6,26,4,i%2?'#8c6748':'#76563f');rect(px+5,py+2,22,5,'#ad8256');rect(px+14,py+17,5,12,'#3c382e');}
   }else if(cell==='~'){rect(px+4+n,py+8,16,2,'#77a6ad');rect(px+8,py+23-n,15,2,'#5c8a91');}
   else {rect(px+3+n,py+4+n,3,2,'#6d8051');rect(px+22,py+23-n,2,5,'#263e2e');if(n===3){rect(px+11,py+17,2,3,'#a9a060');}}
  }
  if(archive){
   for(const [p,open] of [[sealDoor,archive.sealed],[runeDoor,archive.rune],[secretDoor,archive.secret]] as const)if(!open)marker(p,'#a87850','door');
   marker(archiveEntrance,'#a48a63','door');label(archiveEntrance,'E');
   marker(inscription,'#c5aa82','tablet',archive.inscription);label(inscription,'I');
   marker(library,'#83b7a8','book',archive.document);label(library,'L');
   marker(rune,'#b9a2e8','rune',archive.rune);label(rune,'R');
   marker(secret,'#b9906a','tablet',archive.secret);label(secret,'S');
   marker(discovery,'#dfc17a','chest',Boolean(archive.treasure));label(discovery,'W');
   if(!archive.rune&&!archive.trapSprung){marker(trapTile,'#dc8c70','rune');label(trapTile,'!','#ffb084');}
   for(const id of enemyIds){
    const e=archive.enemies[id];
    if(!livingEnemy(archive,id)){marker(e,'#61796b','rune',true);continue;}
    const kind=id==='sentinel'?'indexer':id;sprite(e,kind,spriteColors[kind]);
    if(e.windup){ctx.strokeStyle='#f4a766';ctx.lineWidth=2;ctx.strokeRect(e.x*tile+2,e.y*tile+2,28,28);}
    rect(e.x*tile+5,e.y*tile+30,22,2,'#18242b');rect(e.x*tile+5,e.y*tile+30,22*e.health/(id==='archivist'?18:id==='sentinel'?9:6),2,'#d58d69');
   }
  }else if(woods){
   marker(archiveGate,'#9a86be','door');label(archiveGate,'A');label(woodlandGate,'E');
   if(woods.herbs){const x=balmPatch.x*tile,y=balmPatch.y*tile;rect(x+14,y+12,3,16,'#699a60');rect(x+8,y+10,16,6,'#b99be0');rect(x+13,y+5,6,16,'#d1b2eb');}
   if(woods.enemy.health){sprite(woods.enemy,'husk',spriteColors.husk);if(woods.enemy.windup){ctx.strokeStyle='#f4a766';ctx.lineWidth=2;ctx.strokeRect(woods.enemy.x*tile+2,woods.enemy.y*tile+2,28,28);}}
   else marker(woods.enemy,'#73876a','rune',true);
  }else if(world==='arcane'){
   label(villageGate,'E');marker(facility,'#d2af71','chest');label(facility,'B');
   const tx=deposits.timber.x*tile,ty=deposits.timber.y*tile;rect(tx+5,ty+12,24,13,'#78553d');rect(tx+4,ty+10,11,15,'#b58a58');rect(tx+7,ty+13,5,8,'#77533e');
   const sx=deposits.stone.x*tile,sy=deposits.stone.y*tile;rect(sx+5,sy+15,12,13,'#84918f');rect(sx+14,sy+8,13,20,'#687d7c');rect(sx+17,sy+9,7,5,'#b6c6b8');
   const fx=farm.x*tile,fy=farm.y*tile;rect(fx+2,fy+2,28,28,'#69553a');for(let i=0;i<3;i++){rect(fx+6+i*9,fy+5,2,22,'#d6b967');rect(fx+3+i*9,fy+8,8,5,'#c8a557');rect(fx+3+i*9,fy+19,8,4,'#b78d4b');}
  }
  if(fighter?.projectile&&!fighter.projectile.windup){const p=fighter.projectile;rect(p.x*tile+10,p.y*tile+14,12,3,'#efd8a2');}
  if(hostPresent&&!woods&&!archive)sprite(meeting,'person',{...personPalette,c:'#ad8a5c',h:'#85887e'});
  if(adult){
   const p=moving&&old?{x:old.x+(position.x-old.x)*t,y:old.y+(position.y-old.y)*t}:position;
   if(fighter?.guard){ctx.strokeStyle='#b9d2d8';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x*tile+16,p.y*tile+16,14,0,Math.PI*2);ctx.stroke();}
   if(fighter?.magic?.remaining||fighter?.magic?.preparing){ctx.strokeStyle='#88c9e7';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x*tile+16,p.y*tile+16,15,0,Math.PI*2);ctx.stroke();}
   if(archive?.cast){ctx.strokeStyle='#ffbd6b';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x*tile+16,p.y*tile+16,13,0,Math.PI*2);ctx.stroke();}
   sprite(p,'person',hit&&t<.7?{...palette,c:'#e68a75'}:palette,moving?Math.floor(t*4)%2:0);
   if(profile?.hair==='long'){rect(Math.round(p.x*tile)+7,Math.round(p.y*tile)+7,3,10,palette.h);rect(Math.round(p.x*tile)+21,Math.round(p.y*tile)+7,3,10,palette.h);}
   if(profile?.hair==='cropped')rect(Math.round(p.x*tile)+10,Math.round(p.y*tile)+5,12,3,palette.s);
   if(fighter?.projectile?.windup){ctx.strokeStyle='#d3ae79';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x*tile+18,p.y*tile+14,8,-1.4,1.4);ctx.stroke();}
   if(fighter?.swing){ctx.strokeStyle='#edd8a4';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x*tile+16,p.y*tile+16,14,-1.2,1.2);ctx.stroke();}
  }
 }
 if(reduce||(!moving&&!hit)||document.hidden){paint(1);return;}
 const start=performance.now(),duration=160;
 function frame(now:number){const t=Math.min(1,(now-start)/duration);paint(t);if(t<1&&!document.hidden)next.frame=requestAnimationFrame(frame);}
 paint(0);next.frame=requestAnimationFrame(frame);
}
