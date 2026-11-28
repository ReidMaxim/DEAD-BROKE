// Abstract game-only market for ordinary fictional merchandise.
export const PRODUCTS=Object.freeze({disc:{name:'Mix discs',cost:5},patch:{name:'Band patches',cost:4},zine:{name:'Street zines',cost:3}});
export const CUSTOMERS=Object.freeze({jay:{name:'Jay',prices:{disc:8,patch:5,zine:4}},nia:{name:'Nia',prices:{disc:6,patch:7,zine:4}},mo:{name:'Mo',prices:{disc:6,patch:5,zine:6}}});
export const MARKET_KEY='dead-broke-market-v2';
export function freshMarket(){return {version:2,cash:20,bag:{disc:0,patch:0,zine:0},sales:0,spent:0,revenue:0,day:1,demand:{jay:3,nia:3,mo:3}};}
export const count=s=>Object.values(s.bag).reduce((a,b)=>a+b,0);
export function validMarket(s){const nn=x=>Number.isSafeInteger(x)&&x>=0;return !!s&&s.version===2&&['cash','sales','spent','revenue','day'].every(k=>nn(s[k]))&&s.day>=1&&s.bag&&Object.keys(s.bag).length===3&&Object.keys(PRODUCTS).every(k=>nn(s.bag[k]))&&count(s)<=6&&s.demand&&Object.keys(s.demand).length===3&&Object.keys(CUSTOMERS).every(k=>nn(s.demand[k])&&s.demand[k]<=3)&&s.cash===20+s.revenue-s.spent;}
export function readMarket(storage,old){try{const raw=storage?.getItem(MARKET_KEY);if(raw!==null&&raw!==undefined){const s=JSON.parse(raw);return validMarket(s)?s:freshMarket();}}catch{return freshMarket();}
const s=freshMarket();if(old&&old.version===1){s.cash=old.cash;s.bag.disc=old.stock;s.sales=old.sold;s.revenue=old.earned;s.spent=(old.sold+old.stock)*5;}return validMarket(s)?s:freshMarket();}
export function writeMarket(storage,s){try{if(!storage||!validMarket(s))return false;storage.setItem(MARKET_KEY,JSON.stringify(s));return true;}catch{return false;}}
export function transact(s,action,item,customer){const fail=message=>({ok:false,state:s,message});if(!validMarket(s))return fail('Invalid ledger.');const p=PRODUCTS[item];let n;
if(action==='rest'){if(count(s))return fail('Sell your remaining stock before resting.');n={...s,day:s.day+1,demand:{jay:3,nia:3,mo:3}};return validMarket(n)?{ok:true,state:n,message:'New day. Customers refreshed.'}:fail('Day limit reached.');}
if(!Object.hasOwn(PRODUCTS,item))return fail('Unknown merchandise.');
if(action==='buy'){const qty=Math.min(3,6-count(s),Math.floor(s.cash/p.cost));if(!qty)return fail('Bag full or insufficient cash.');n={...s,cash:s.cash-qty*p.cost,spent:s.spent+qty*p.cost,bag:{...s.bag,[item]:s.bag[item]+qty}};return validMarket(n)?{ok:true,state:n,message:'Bought '+qty+' '+p.name+' for $'+qty*p.cost}:fail('Ledger limit reached.');}
if(action==='sell'&&Object.hasOwn(CUSTOMERS,customer)){if(!s.bag[item])return fail('Nothing of that type to sell.');if(!s.demand[customer])return fail('Customer is done shopping today.');const price=CUSTOMERS[customer].prices[item];n={...s,cash:s.cash+price,revenue:s.revenue+price,sales:s.sales+1,bag:{...s.bag,[item]:s.bag[item]-1},demand:{...s.demand,[customer]:s.demand[customer]-1}};return validMarket(n)?{ok:true,state:n,message:'Sold '+p.name+' for $'+price}:fail('Ledger limit reached.');}
return fail('Unknown transaction.');}
export function marketGoal(s){return s.cash>=50?'First $50 reached!':count(s)?'Find a customer with demand.':'Visit Mercy Mart for stock.';}
