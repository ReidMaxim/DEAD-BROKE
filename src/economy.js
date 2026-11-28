// Fictional merchandise economy; no real-world production or illicit trade simulation.
export const KEY='dead-broke-pocket-change-v1';
export const RULES=Object.freeze({startCash:20,capacity:6,buy:5,sell:8,batch:3,target:50,item:'Mix discs'});
export function fresh(){return {version:1,cash:RULES.startCash,stock:0,sold:0,earned:0};}
export function valid(s){return !!s&&s.version===1&&['cash','stock','sold','earned'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)&&s.stock<=RULES.capacity&&s.earned===s.sold*RULES.sell&&s.cash===RULES.startCash+s.earned-(s.sold+s.stock)*RULES.buy;}
export function load(storage){try{const s=JSON.parse(storage?.getItem(KEY));return valid(s)?{...fresh(),cash:s.cash,stock:s.stock,sold:s.sold,earned:s.earned}:fresh();}catch{return fresh();}}
export function save(storage,s){try{if(!valid(s)||!storage)return false;storage.setItem(KEY,JSON.stringify(s));return true;}catch{return false;}}
export function trade(s,action){
  if(!valid(s))return {state:s,ok:false,message:'Invalid save state.'};
  if(action==='buy'){
    const count=Math.min(RULES.batch,RULES.capacity-s.stock,Math.floor(s.cash/RULES.buy));
    if(count<=0)return {state:s,ok:false,message:s.stock===RULES.capacity?'Bag full. Sell some discs first.':'Not enough cash.'};
    return {state:{...s,cash:s.cash-count*RULES.buy,stock:s.stock+count},ok:true,message:'Bought '+count+' mix disc(s) for $'+count*RULES.buy+'.'};
  }
  if(action==='sell'){
    if(!s.stock)return {state:s,ok:false,message:'Nothing to sell. Visit Mercy Mart.'};
    const next={...s,cash:s.cash+RULES.sell,stock:s.stock-1,sold:s.sold+1,earned:s.earned+RULES.sell};
    if(!valid(next))return {state:s,ok:false,message:'Ledger limit reached.'};
    return {state:next,ok:true,message:'Sold a mix disc for $'+RULES.sell+'. Profit: $'+(RULES.sell-RULES.buy)+'.'};
  }
  return {state:s,ok:false,message:'Unknown transaction.'};
}
export function objective(s){if(s.cash>=RULES.target)return 'First $50 earned! Keep trading or explore.';return s.stock?'Visit Jay outside Spin Cycle · $8 per disc':'Visit Mercy Mart · stock up on mix discs';}
