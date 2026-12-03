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
  position: { x: number; y: number }, hostPresent: boolean, adult: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const [ground, wall, water] = palettes[realm];
  for (const [y, row] of realmTerrain(world).entries()) {
    for (const [x, cell] of Array.from(row).entries()) {
      ctx.fillStyle = cell === '#' ? wall : cell === '~' ? water : ground;
      ctx.fillRect(x * tile, y * tile, tile, tile);
      ctx.fillStyle = (x + y) % 2 ? '#ffffff0a' : '#00000016';
      ctx.fillRect(x * tile + 1, y * tile + 1, tile - 2, tile - 2);
      ctx.fillStyle = cell === '~' ? '#c4e2e84d' : '#101a1840';
      ctx.fillRect(x * tile + 5, y * tile + 8, cell === '~' ? 14 : 4, 2);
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
