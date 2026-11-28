import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,trade,load,save,valid,objective,KEY} from '../src/economy.js';
test('first trade earns three dollars per disc',()=>{let s=trade(fresh(),'buy').state;assert.equal(s.cash,5);assert.equal(s.stock,3);s=trade(s,'sell').state;assert.equal(s.cash,13);assert.equal(s.stock,2);assert.equal(s.sold,1);assert.ok(valid(s));});
test('partial purchase respects cash and bag capacity',()=>{let s=trade(fresh(),'buy').state;s=trade(s,'buy').state;assert.equal(s.cash,0);assert.equal(s.stock,4);assert.equal(trade(s,'buy').ok,false);for(let i=0;i<4;i++)s=trade(s,'sell').state;s=trade(trade(s,'buy').state,'buy').state;assert.equal(s.stock,6);assert.equal(trade(s,'buy').ok,false);});
test('selling empty inventory never creates cash',()=>{const s=fresh();const t=trade(s,'sell');assert.equal(t.ok,false);assert.deepEqual(t.state,s);});
test('repeatable loop can reach first $50',()=>{let s=fresh();for(let i=0;i<4;i++){s=trade(s,'buy').state;while(s.stock)s=trade(s,'sell').state;}assert.ok(s.cash>=50);assert.match(objective(s),/First \$50 earned/);});
test('save round trip and invalid data fallback',()=>{const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};const s=trade(fresh(),'buy').state;assert.ok(save(storage,s));assert.deepEqual(load(storage),s);m.set(KEY,'{"version":1,"cash":999,"stock":0,"sold":0,"earned":0}');assert.deepEqual(load(storage),fresh());m.set(KEY,'bad json');assert.deepEqual(load(storage),fresh());});
test('storage denied does not crash',()=>{const storage={getItem(){throw Error()},setItem(){throw Error()}};assert.deepEqual(load(storage),fresh());assert.equal(save(storage,fresh()),false);});
