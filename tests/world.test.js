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
