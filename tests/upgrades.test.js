import test from 'node:test';
import assert from 'node:assert/strict';
import {freshMarket,transact,capacity,validMarket,readMarket,writeMarket,MARKET_KEY} from '../src/market.js';
import {GARAGE,canOccupy,nearPoint} from '../src/world.js';
function earned(){let s=freshMarket();for(let d=0;d<12;d++){for(const [item,customer] of [['disc','jay'],['patch','nia'],['zine','mo']]){s=transact(s,'buy',item).state;while(s.bag[item])s=transact(s,'sell',item,customer).state;}s=transact(s,'rest').state;}return s;}
test('cannot buy upgrades without funds',()=>{const s=freshMarket();assert.equal(transact(s,'upgrade','bag').ok,false);});
test('duffel doubles capacity and charges once',()=>{let s=earned();const cash=s.cash;s=transact(s,'upgrade','bag').state;assert.equal(s.cash,cash-35);assert.equal(capacity(s),12);assert.equal(transact(s,'upgrade','bag').ok,false);assert.ok(validMarket(s));});
test('all upgrades persist and old saves migrate',()=>{let s=earned();for(const id of ['bag','bed','garage'])s=transact(s,'upgrade',id).state;assert.deepEqual(s.upgrades,{bag:true,bed:true,garage:true});const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};assert.ok(writeMarket(storage,s));assert.deepEqual(readMarket(storage),s);const old=freshMarket();delete old.upgrades;m.set(MARKET_KEY,JSON.stringify(old));assert.deepEqual(readMarket(storage).upgrades,{bag:false,bed:false,garage:false});});
test('garage spawn and exit are reachable and fixtures solid',()=>{assert.ok(canOccupy(GARAGE.spawn.x,GARAGE.spawn.y,.22,GARAGE));assert.ok(nearPoint(GARAGE.spawn,GARAGE.exit));assert.equal(canOccupy(1.5,1.3,.22,GARAGE),false);});
