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
  position: { x: number; y: number }, hostPresent: boolean, adult: boolean, woods?: Woodland) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const [ground, wall, water] = woods ? ['#283b22', '#152c1a', '#385c71'] : palettes[realm];
  for (const [y, row] of (woods ? woodlandTerrain : realmTerrain(world)).entries()) {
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
  if (woods) {
    const { enemy } = woods;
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
