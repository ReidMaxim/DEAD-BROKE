import test from 'node:test';
import assert from 'node:assert/strict';
import { OUTSIDE, INSIDE, canOccupy, movePlayer, nearPoint } from '../src/world.js';

test('outside block has traversable sidewalk and solid apartment footprint',()=>{
  assert.equal(canOccupy(5.3,8.15,.22,OUTSIDE),true);
  assert.equal(canOccupy(5,4,.22,OUTSIDE),false);
});
test('movement slides along a wall without entering the building',()=>{
  const player={x:5.3,y:6.5,radius:.22};
  movePlayer(player,0,-.5,OUTSIDE);
  assert.ok(player.y>=6.1);
  movePlayer(player,.7,0,OUTSIDE);
  assert.ok(player.x>5.3);
});
test('starter interior has a door opening and a reachable radio prompt',()=>{
  assert.equal(canOccupy(4.5,7.55,.22,INSIDE),true);
  assert.equal(nearPoint({x:5.2,y:4.5},INSIDE.object),true);
  assert.equal(canOccupy(1.8,2,.22,INSIDE),false);
});

test('new landmarks are on walkable ground and have reachable interaction radii',()=>{
  for(const p of OUTSIDE.landmarks){
    assert.equal(canOccupy(p.x,p.y,.22,OUTSIDE),true,p.id);
    assert.equal(nearPoint(p,p),true);
  }
  assert.equal(canOccupy(4.5,15,.22,OUTSIDE),false);
  assert.equal(canOccupy(11.9,6.7,.22,OUTSIDE),false);
});
test('interior furniture matches its visible footprint and leaves radio accessible',()=>{
  assert.equal(canOccupy(6.1,4.6,.22,INSIDE),false);
  assert.equal(canOccupy(6.1,1.8,.22,INSIDE),true);
  assert.equal(canOccupy(7.3,1.3,.22,INSIDE),false);
  assert.equal(canOccupy(5.2,4.5,.22,INSIDE),true);
});
test('landmarks and apartment door are connected to the spawn by walkable paths',()=>{
  const step=.1, key=(x,y)=>x+','+y;
  const sx=Math.round(OUTSIDE.spawn.x/step),sy=Math.round(OUTSIDE.spawn.y/step);
  const queue=[[sx,sy]], seen=new Set([key(sx,sy)]);
  const goals=[OUTSIDE.door,...OUTSIDE.landmarks];
  const reached=new Set();
  for(let i=0;i<queue.length;i++){
    const [x,y]=queue[i],p={x:x*step,y:y*step};
    goals.forEach((goal,j)=>{if(nearPoint(p,goal))reached.add(j)});
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx,ny=y+dy,k=key(nx,ny);
      if(!seen.has(k)&&canOccupy(nx*step,ny*step,.22,OUTSIDE)){seen.add(k);queue.push([nx,ny]);}
    }
  }
  assert.equal(reached.size,goals.length);
});
