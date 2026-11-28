// Abstract game-only market for ordinary fictional merchandise.
export const PRODUCTS=Object.freeze({disc:{name:'Mix discs',cost:5},patch:{name:'Band patches',cost:4},zine:{name:'Street zines',cost:3}});
export const CUSTOMERS=Object.freeze({jay:{name:'Jay',prices:{disc:8,patch:5,zine:4}},nia:{name:'Nia',prices:{disc:6,patch:7,zine:4}},mo:{name:'Mo',prices:{disc:6,patch:5,zine:6}}});
export const UPGRADES=Object.freeze({bag:{name:'Duffel bag',cost:35},bed:{name:'Proper bed',cost:45},garage:{name:'Garage 04 lease',cost:100}});
export const capacity=s=>s.upgrades?.bag?12:6;
export const WORKSHOP=Object.freeze({storage:24,hire:30,wage:6,unitCost:3,dailyUnits:3});
export const freshCrew=()=>({stock:{disc:0,patch:0,zine:0},hired:false,active:false});
export const stored=s=>Object.values(s.crew.stock).reduce((a,b)=>a+b,0);
export const MARKET_KEY='dead-broke-market-v2';
export function freshMarket(){return {version:2,cash:20,bag:{disc:0,patch:0,zine:0},sales:0,spent:0,revenue:0,day:1,crew:freshCrew(),upgrades:{bag:false,bed:false,garage:false},demand:{jay:3,nia:3,mo:3}};}
export const count=s=>Object.values(s.bag).reduce((a,b)=>a+b,0);
export function validMarket(s){const nn=x=>Number.isSafeInteger(x)&&x>=0;return !!s&&s.version===2&&['cash','sales','spent','revenue','day'].every(k=>nn(s[k]))&&s.day>=1&&s.bag&&Object.keys(s.bag).length===3&&Object.keys(PRODUCTS).every(k=>nn(s.bag[k]))&&s.upgrades&&Object.keys(s.upgrades).length===3&&Object.keys(UPGRADES).every(k=>typeof s.upgrades[k]==='boolean')&&count(s)<=capacity(s)&&s.crew&&typeof s.crew.hired==='boolean'&&typeof s.crew.active==='boolean'&&(!s.crew.active||s.crew.hired)&&s.crew.stock&&Object.keys(s.crew.stock).length===3&&Object.keys(PRODUCTS).every(k=>nn(s.crew.stock[k]))&&stored(s)<=WORKSHOP.storage&&(s.upgrades.garage||(!s.crew.hired&&!stored(s)))&&s.demand&&Object.keys(s.demand).length===3&&Object.keys(CUSTOMERS).every(k=>nn(s.demand[k])&&s.demand[k]<=3)&&s.cash===20+s.revenue-s.spent;}
export function readMarket(storage,old){try{const raw=storage?.getItem(MARKET_KEY);if(raw!==null&&raw!==undefined){const s=JSON.parse(raw);if(s&&s.version===2&&!Object.hasOwn(s,'upgrades'))s.upgrades={bag:false,bed:false,garage:false};if(s&&s.version===2&&!Object.hasOwn(s,'crew'))s.crew=freshCrew();return validMarket(s)?s:freshMarket();}}catch{return freshMarket();}
const s=freshMarket();if(old&&old.version===1){s.cash=old.cash;s.bag.disc=old.stock;s.sales=old.sold;s.revenue=old.earned;s.spent=(old.sold+old.stock)*5;}return validMarket(s)?s:freshMarket();}
export function writeMarket(storage,s){try{if(!storage||!validMarket(s))return false;storage.setItem(MARKET_KEY,JSON.stringify(s));return true;}catch{return false;}}
export function transact(s,action,item,customer){const fail=message=>({ok:false,state:s,message});if(!validMarket(s))return fail('Invalid ledger.');const p=PRODUCTS[item];let n;
if(action==='rest'){
 n={...s,day:s.day+1,demand:{jay:3,nia:3,mo:3}};let message='New day. Customers refreshed.';
 if(s.crew.active){const qty=Math.min(WORKSHOP.dailyUnits,WORKSHOP.storage-stored(s),Math.floor((s.cash-WORKSHOP.wage)/WORKSHOP.unitCost));
 if(qty>0){const cost=WORKSHOP.wage+qty*WORKSHOP.unitCost;n={...n,cash:s.cash-cost,spent:s.spent+cost,crew:{...s.crew,stock:{...s.crew.stock,zine:s.crew.stock.zine+qty}}};message+=' Employee made '+qty+' zines for $'+cost+'.';}
 else message+=' Employee idle: insufficient funds or storage.';}
 return validMarket(n)?{ok:true,state:n,message}:fail('Day limit reached.');}
if(['deposit','withdraw','craft','hire','shift'].includes(action)){
 if(!s.upgrades.garage)return fail('Lease Garage 04 first.');
 if(action==='hire'){if(s.crew.hired)return fail('Already hired.');if(s.cash<WORKSHOP.hire)return fail('Need $'+WORKSHOP.hire+' to hire.');n={...s,cash:s.cash-WORKSHOP.hire,spent:s.spent+WORKSHOP.hire,crew:{...s.crew,hired:true,active:true}};}
 else if(action==='shift'){if(!s.crew.hired)return fail('Hire an employee first.');n={...s,crew:{...s.crew,active:!s.crew.active}};}
 else {if(!Object.hasOwn(PRODUCTS,item))return fail('Unknown merchandise.');
 if(action==='deposit'){if(!s.bag[item]||stored(s)>=WORKSHOP.storage)return fail('No stock or shelf full.');n={...s,bag:{...s.bag,[item]:s.bag[item]-1},crew:{...s.crew,stock:{...s.crew.stock,[item]:s.crew.stock[item]+1}}};}
 if(action==='withdraw'){if(!s.crew.stock[item]||count(s)>=capacity(s))return fail('No stored stock or bag full.');n={...s,bag:{...s.bag,[item]:s.bag[item]+1},crew:{...s.crew,stock:{...s.crew.stock,[item]:s.crew.stock[item]-1}}};}
 if(action==='craft'){if(item!=='zine')return fail('Workstation makes original zines only.');if(s.cash<WORKSHOP.unitCost||stored(s)>=WORKSHOP.storage)return fail('Need funds or shelf space.');n={...s,cash:s.cash-WORKSHOP.unitCost,spent:s.spent+WORKSHOP.unitCost,crew:{...s.crew,stock:{...s.crew.stock,zine:s.crew.stock.zine+1}}};}}
 return validMarket(n)?{ok:true,state:n,message:{deposit:'Stored one item.',withdraw:'Retrieved one item.',craft:'Made one original zine.',hire:'Employee hired.',shift:n.crew.active?'Employee active.':'Employee paused.'}[action]}:fail('Invalid transaction.');
}
if(action==='upgrade'){if(!Object.hasOwn(UPGRADES,item))return fail('Unknown upgrade.');if(s.upgrades[item])return fail('Already purchased.');const u=UPGRADES[item];if(s.cash<u.cost)return fail('Need $'+u.cost+' for '+u.name+'.');n={...s,cash:s.cash-u.cost,spent:s.spent+u.cost,upgrades:{...s.upgrades,[item]:true}};return validMarket(n)?{ok:true,state:n,message:'Purchased '+u.name+'!'}:fail('Ledger limit reached.');}
if(!Object.hasOwn(PRODUCTS,item))return fail('Unknown merchandise.');
if(action==='buy'){const qty=Math.min(3,capacity(s)-count(s),Math.floor(s.cash/p.cost));if(!qty)return fail('Bag full or insufficient cash.');n={...s,cash:s.cash-qty*p.cost,spent:s.spent+qty*p.cost,bag:{...s.bag,[item]:s.bag[item]+qty}};return validMarket(n)?{ok:true,state:n,message:'Bought '+qty+' '+p.name+' for $'+qty*p.cost}:fail('Ledger limit reached.');}
if(action==='sell'&&Object.hasOwn(CUSTOMERS,customer)){if(!s.bag[item])return fail('Nothing of that type to sell.');if(!s.demand[customer])return fail('Customer is done shopping today.');const price=CUSTOMERS[customer].prices[item];n={...s,cash:s.cash+price,revenue:s.revenue+price,sales:s.sales+1,bag:{...s.bag,[item]:s.bag[item]-1},demand:{...s.demand,[customer]:s.demand[customer]-1}};return validMarket(n)?{ok:true,state:n,message:'Sold '+p.name+' for $'+price}:fail('Ledger limit reached.');}
return fail('Unknown transaction.');}
export function marketGoal(s){return s.upgrades.garage?'Garage unlocked! Build your savings.':s.cash>=100?'Visit Garage 04 to lease it.':s.cash>=35&&!s.upgrades.bag?'Buy a duffel at Mercy Mart.':count(s)?'Find a customer with demand.':'Visit Mercy Mart for stock.';}
