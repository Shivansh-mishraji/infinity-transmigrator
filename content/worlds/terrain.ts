export const terrain = [
  '#################',
  '#...#...........#',
  '#...#...~~~.....#',
  '#.......~~~.....#',
  '#...............#',
  '#.##.........#..#',
  '#............#..#',
  '#....#..........#',
  '#....#..........#',
  '#################',
];
export const spawn = { x: 8, y: 5 };
export const meeting = { x: 8, y: 4 };

export function isWalkable(x: number, y: number): boolean {
  return terrain[y]?.[x] === '.';
}

// Vesper Hollow. The archive courtyard opens onto the river, timber stand and fields.
export const arcaneTerrain = [
  '#################',
  '####...#....#####',
  '###....#~~~....##',
  '##......~~~.....#',
  '#...............#',
  '#..#.........#..#',
  '#..#........##..#',
  '#..##.......#...#',
  '####...........##',
  '#################',
];
export const farm = { x: 8, y: 6 };

export function realmTerrain(realm: string) {
  return realm === 'arcane' ? arcaneTerrain : terrain;
}

export function realmWalkable(realm: string, x: number, y: number): boolean {
  return realmTerrain(realm)[y]?.[x] === '.';
}
