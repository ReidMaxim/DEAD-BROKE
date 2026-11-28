export const WORLD = { width: 20, height: 18 };
export const OUTSIDE = {
  bounds: { x: 0, y: 0, w: WORLD.width, h: WORLD.height },
  solids: [
    { id: 'apartment', x: 2.2, y: 2.1, w: 5.1, h: 4.1 },
    { id: 'laundromat', x: 12.5, y: 2.4, w: 4.8, h: 3.7 },
    { id: 'corner-store', x: 13.1, y: 11.7, w: 4.1, h: 3.6 },
    { id: 'fence', x: 3.5, y: 12.5, w: 4.3, h: 0.22 },
    { id: 'dumpster', x: 8.9, y: 3.4, w: 0.9, h: 0.72 },
    { id: 'bin', x: 11.6, y: 10.7, w: 0.62, h: 0.55 },
    { id: 'garage', x: 2.1, y: 14, w: 4.8, h: 3.2 },
    { id: 'bench', x: 9.1, y: 11.5, w: 1.1, h: .45 },
    { id: 'payphone', x: 11.7, y: 6.5, w: .45, h: .45 }
  ],
  landmarks: [{id:'mart',x:15.2,y:15.65,radius:.9,name:'MERCY MART',message:'Select merchandise in your bag panel. Up to 3 per purchase.'},{id:'garage',x:4.5,y:13.65,radius:.9,name:'GARAGE 04',message:'Lease for $100. Your first workshop.'},{id:'payphone',x:11.4,y:7.2,radius:.85,name:'PAYPHONE',message:'25 cents. Receiver smells like cigarettes.'},{id:'jay',x:14.5,y:6.7,radius:.85,name:'JAY',message:'Jay collects mix discs.'},{id:'nia',x:8.4,y:9.8,radius:.85,name:'NIA',message:'Nia collects band patches.'},{id:'mo',x:17.9,y:8.4,radius:.85,name:'MO',message:'Mo collects street zines.'}],
  door: { x: 4.9, y: 6.38, radius: 0.85 },
  spawn: { x: 5.3, y: 8.15 }
};
export const INSIDE = {
  bounds: { x: 0, y: 0, w: 9, h: 8 },
  solids: [
    { id: 'west-wall', x: 0, y: 0, w: 0.25, h: 8 },
    { id: 'north-wall', x: 0, y: 0, w: 9, h: 0.25 },
    { id: 'east-wall', x: 8.75, y: 0, w: 0.25, h: 8 },
    { id: 'south-west-wall', x: 0, y: 7.75, w: 3.65, h: 0.25 },
    { id: 'south-east-wall', x: 5.3, y: 7.75, w: 3.7, h: 0.25 },
    { id: 'mattress', x: 1.1, y: 1.35, w: 2.2, h: 1.55 },
    { id: 'table', x: 5.8, y: 4.25, w: 1.25, h: 0.8 },
    { id:'crt', x:6.9,y:1.0,w:1.15,h:.75 },
    { id:'sink',x:7.6,y:2.3,w:.7,h:1.25 },
    { id:'crate',x:1.0,y:5.1,w:.7,h:.7 }
  ],
  spawn: { x: 4.5, y: 6.7 },
  exit: { x: 4.5, y: 7.2, radius: 0.85 },
  object: { x: 5.2, y: 4.5, radius: 0.8 }
};

export function overlaps(a, b, padding = 0) {
  return a.x - padding < b.x + b.w && a.x + a.w + padding > b.x &&
    a.y - padding < b.y + b.h && a.y + a.h + padding > b.y;
}

export function canOccupy(x, y, radius, world) {
  if (x - radius < world.bounds.x || y - radius < world.bounds.y ||
      x + radius > world.bounds.x + world.bounds.w || y + radius > world.bounds.y + world.bounds.h) return false;
  const body = { x: x - radius, y: y - radius, w: radius * 2, h: radius * 2 };
  return !world.solids.some(solid => overlaps(body, solid));
}

export function movePlayer(player, dx, dy, world) {
  const nextX = player.x + dx;
  if (canOccupy(nextX, player.y, player.radius, world)) player.x = nextX;
  const nextY = player.y + dy;
  if (canOccupy(player.x, nextY, player.radius, world)) player.y = nextY;
}

export function nearPoint(player, point) {
  return Math.hypot(player.x - point.x, player.y - point.y) <= point.radius;
}

export const GARAGE={bounds:{x:0,y:0,w:9,h:8},solids:[{x:0,y:0,w:9,h:.25},{x:0,y:0,w:.25,h:8},{x:8.75,y:0,w:.25,h:8},{x:1,y:1,w:2,h:.7},{x:6.5,y:1,w:1.4,h:1.2}],spawn:{x:4.5,y:6.7},exit:{x:4.5,y:7.2,radius:.85}};
