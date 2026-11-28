import test from 'node:test';import assert from 'node:assert/strict';
import {START,END,advance,shopOpen,clockText,shade,scheduledPeople} from '../src/routines.js';
import {OUTSIDE,canOccupy} from '../src/world.js';
import {freshMarket,transact} from '../src/market.js';
test('clock advances and stops at bedtime',()=>{assert.equal(clockText(START),'08:00');assert.equal(advance(START,30),540);assert.equal(advance(END,10),END);assert.equal(shopOpen(1199),true);assert.equal(shopOpen(1200),false);assert.ok(shade(END)>shade(START));});
test('pedestrian paths stay clear of solid objects all day',()=>{for(let m=START;m<=END;m++){for(const p of scheduledPeople(OUTSIDE.landmarks,m)){assert.ok(canOccupy(p.x,p.y,.22,OUTSIDE),p.id+' at '+m);}}});
test('customers move and return to morning positions',()=>{const morning=scheduledPeople(OUTSIDE.landmarks,START);const noon=scheduledPeople(OUTSIDE.landmarks,720);for(const id of ['jay','nia','mo']){const a=morning.find(p=>p.id===id),b=noon.find(p=>p.id===id);assert.notDeepEqual([a.x,a.y],[b.x,b.y]);assert.deepEqual(scheduledPeople(OUTSIDE.landmarks,END).find(p=>p.id===id),a);}});
test('rest preserves unsold inventory and refreshes demand',()=>{let s=transact(freshMarket(),'buy','disc').state;s=transact(s,'sell','disc','jay').state;const next=transact(s,'rest').state;assert.equal(next.day,2);assert.equal(next.bag.disc,2);assert.equal(next.cash,s.cash);assert.equal(next.demand.jay,3);});
