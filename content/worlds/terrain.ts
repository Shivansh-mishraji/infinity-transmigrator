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
