import {archiveTerrain,archiveGate,archiveEntrance,sealDoor,runeDoor,secretDoor,inscription,library,rune,secret,discovery,enemyIds,livingEnemy,type Archive} from '../../packages/combat/archive.ts';
import { balmPatch, villageGate, woodlandGate, woodlandTerrain, type Woodland } from '../../packages/combat/woodland.ts';
import { deposits, facility } from '../../packages/resources/inventory.ts';
import { farm, meeting, realmTerrain } from '../../content/worlds/terrain.ts';

const palettes = [
  ['#223f36', '#527046', '#457f82'],
  ['#323c3e', '#5e6672', '#436980'],
  ['#293e31', '#6f7561', '#356c84'],
  ['#333949', '#6d657c', '#6a7daa'],
  ['#333446', '#685a6d', '#56728b'],
  ['#242b45', '#636d89', '#4d5ea2'],
  ['#433646', '#86627d', '#8d659e'],
];
const tile = 32;

export function drawMap(canvas: HTMLCanvasElement, realm: number, world: string,
  position: { x: number; y: number }, hostPresent: boolean, adult: boolean, woods?: Woodland,archive?:Archive) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const [ground, wall, water] = archive?['#343b46','#131d2b','#456075']:woods ? ['#283b22', '#152c1a', '#385c71'] : palettes[realm];
  for (const [y, row] of (archive?archiveTerrain:woods ? woodlandTerrain : realmTerrain(world)).entries()) {
    for (const [x, cell] of Array.from(row).entries()) {
      ctx.fillStyle = cell === '#' ? wall : cell === '~' ? water : ground;
      ctx.fillRect(x * tile, y * tile, tile, tile);
      ctx.fillStyle = (x + y) % 2 ? '#ffffff0a' : '#00000016';
      ctx.fillRect(x * tile + 1, y * tile + 1, tile - 2, tile - 2);
      ctx.fillStyle = cell === '~' ? '#c4e2e84d' : '#101a1840';
      ctx.fillRect(x * tile + 5, y * tile + 8, cell === '~' ? 14 : 4, 2);
      if (woods && cell === '#') {
        ctx.fillStyle = '#415b33';
        ctx.fillRect(x * tile + 5, y * tile + 4, 21, 15);
        ctx.fillStyle = '#654f33';
        ctx.fillRect(x * tile + 13, y * tile + 18, 5, 9);
      }
    }
  }
  function figure(x: number, y: number, cloak: string) {
    ctx!.fillStyle = '#132322';
    ctx!.fillRect(x * tile + 8, y * tile + 24, 16, 4);
    ctx!.fillStyle = cloak;
    ctx!.fillRect(x * tile + 10, y * tile + 14, 12, 10);
    ctx!.fillStyle = '#e2c4a1';
    ctx!.fillRect(x * tile + 12, y * tile + 7, 8, 8);
  }
  if(archive){
    const mark=(p:{x:number;y:number},color:string,shape:string)=>{
      const x=p.x*tile,y=p.y*tile;ctx.fillStyle=color;
      ctx.fillRect(x+8,y+8,16,16);ctx.fillStyle='#111b28';ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText(shape,x+16,y+20);
    };
    for(const [p,open] of [[sealDoor,archive.sealed],[runeDoor,archive.rune],[secretDoor,archive.secret]] as const)if(!open){ctx.fillStyle='#815846';ctx.fillRect(p.x*tile+2,p.y*tile+2,28,28);}
    mark(archiveEntrance,'#dfc58a','E');mark(inscription,'#c2ad7d','I');mark(library,'#88c9b8','L');mark(rune,'#b6a0ef','R');mark(secret,'#b99469','S');mark(discovery,archive.treasure?'#54616b':'#eccb78','W');
    for(const id of enemyIds){
      const e=archive.enemies[id],x=e.x*tile,y=e.y*tile;
      if(!livingEnemy(archive,id)){mark(e,'#63766d','✓');continue;}
      if(id==='wisp'){ctx.fillStyle='#8adeea';ctx.beginPath();ctx.arc(x+16,y+14,8,0,Math.PI*2);ctx.fill();ctx.fillStyle='#385678';ctx.fillRect(x+13,y+20,6,7);}
      else if(id==='archivist'){ctx.fillStyle='#8166b2';ctx.fillRect(x+6,y+9,20,19);ctx.fillStyle='#e5cfa3';ctx.fillRect(x+10,y+3,12,9);ctx.fillStyle='#efb570';ctx.fillRect(x+12,y+6,2,3);ctx.fillRect(x+18,y+6,2,3);}
      else{ctx.fillStyle='#b58a57';ctx.fillRect(x+7,y+8,18,19);ctx.fillStyle='#21383b';ctx.fillRect(x+10,y+12,12,5);}
      if(e.windup){ctx.strokeStyle='#ffb067';ctx.lineWidth=2;ctx.strokeRect(x+2,y+2,28,28);}
    }
    if(adult)figure(position.x,position.y,'#8edac4');
    if(archive.cast){ctx.strokeStyle='#ffbd6b';ctx.lineWidth=2;ctx.beginPath();ctx.arc(position.x*tile+16,position.y*tile+16,13,0,Math.PI*2);ctx.stroke();}
    return;
  }
  if (woods) {
    const { enemy } = woods;
    ctx.fillStyle='#b6a0ef';ctx.fillRect(archiveGate.x*tile+5,archiveGate.y*tile+5,22,22);
    ctx.fillStyle='#17222a';ctx.fillRect(archiveGate.x*tile+10,archiveGate.y*tile+9,12,18);
    ctx.fillStyle = '#cfab79';
    ctx.fillRect(woodlandGate.x * tile + 6, woodlandGate.y * tile + 25, 20, 4);
    if (woods.herbs > 0) {
      ctx.fillStyle = '#cca4e4';
      ctx.fillRect(balmPatch.x * tile + 9, balmPatch.y * tile + 9, 14, 14);
    }
    ctx.fillStyle = enemy.health === 0 ? '#665c4d' : enemy.windup ? '#f3a15d' : '#b27655';
    ctx.fillRect(enemy.x * tile + 8, enemy.y * tile + 8, 16, 17);
    if (enemy.windup) {
      ctx.strokeStyle = '#ffc182';
      ctx.lineWidth = 2;
      ctx.strokeRect(enemy.x * tile + 2, enemy.y * tile + 2, 28, 28);
    }
    if (adult) figure(position.x, position.y, '#8edac4');
    return;
  }
  if (world === 'arcane') {
    ctx.fillStyle = '#cfab79';
    ctx.fillRect(villageGate.x * tile + 5, villageGate.y * tile + 25, 22, 4);
  }
  for (const [point, color] of [[deposits.timber, '#dda568'], [deposits.stone, '#b3d8e2'], [facility, '#e6c85f']] as const) {
    ctx.fillStyle = color;
    ctx.fillRect(point.x * tile + 5, point.y * tile + 25, 22, 3);
  }
  if (world === 'arcane') {
    ctx.fillStyle = '#d89f54';
    for (let row = 0; row < 3; row++) ctx.fillRect(farm.x * tile + 4, farm.y * tile + 8 + row * 5, 24, 2);
  }
  if (hostPresent) figure(meeting.x, meeting.y, '#d9b777');
  if (adult) figure(position.x, position.y, '#8edac4');
}
