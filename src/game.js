import { WORLD, OUTSIDE, INSIDE, GARAGE, movePlayer, nearPoint } from './world.js';

import { load } from './economy.js';
import { PRODUCTS,CUSTOMERS,UPGRADES,WORKSHOP,stored,capacity,count,readMarket,writeMarket,transact,marketGoal } from './market.js';
let storage;try{storage=window.localStorage;}catch{}
let ledger=readMarket(storage,load(storage));
const product=()=>document.querySelector('#product').value;
import { START,advance,shopOpen,clockText,shade,scheduledPeople } from './routines.js';
let minute=START;
let people=scheduledPeople(OUTSIDE.landmarks,minute);
import {contacts,messages} from './phone.js';
let phoneTab='messages';
const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d', { alpha: false });
const placeLabel = document.querySelector('#place');
const statusLabel = document.querySelector('#status');
const promptLabel = document.querySelector('#prompt');
const perfLabel = document.querySelector('#perf');
const toastLabel = document.querySelector('#toast');
const held = new Set();
let analog={x:0,y:0};
const mobileView=matchMedia('(max-width:700px),(pointer:coarse)');
const player = { ...OUTSIDE.spawn, radius: 0.22, facing: 1 };
let indoors = false;
let inGarage=false;
let walking=false; let stride=0;
let camera = { x: player.x, y: player.y };
let scale = 38;
let last = performance.now();
let frames = 0;
let perfElapsed = 0;
let toastTimer = 0;
const moveKeys = new Set(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright']);
const rand = n => { const x = Math.sin(n * 127.1 + 41.7) * 43758.5453; return x - Math.floor(x); };

function updateLedger(persist=false){
 document.querySelector('#cash').textContent='$'+ledger.cash;
 document.querySelector('#stock').textContent='BAG '+count(ledger)+'/'+capacity(ledger)+' · CD '+ledger.bag.disc+' / PATCH '+ledger.bag.patch+' / ZINE '+ledger.bag.zine;
 document.querySelector('#property').textContent=ledger.upgrades.garage?'APT 2B + GARAGE 04':'APARTMENT 2B';
 document.querySelector('#day').textContent='DAY '+ledger.day;
 document.querySelector('#goal').textContent=marketGoal(ledger);
 document.querySelector('#save-state').textContent=persist?(writeMarket(storage,ledger)?'SAVED':'SESSION ONLY'):'';
}
updateLedger();
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  scale = mobileView.matches?Math.max(23,Math.min(54,Math.min(w/12,h/16))):Math.max(19, Math.min(46, Math.min(w / 23, h / 17)));
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);
resize();

function project(x, y, z = 0) {
  return [canvas.width / 2 + ((x - camera.x) - (y - camera.y)) * scale * 0.72,
    canvas.height * (mobileView.matches?.49:.55) + ((x - camera.x) + (y - camera.y)) * scale * 0.39 - z * scale * 0.76];
}
function poly(points, fill, stroke = null, lineWidth = 1) {
  ctx.beginPath();
  points.forEach((p, i) => { const [x,y] = project(p[0],p[1],p[2] || 0); i ? ctx.lineTo(x,y) : ctx.moveTo(x,y); });
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}
function isoBox(x,y,w,h,z,height,top,sideA,sideB) {
  // Each object is drawn as a short stack of offset faces: original placeholder art, no image assets.
  const a=[x,y,z], b=[x+w,y,z], c=[x+w,y+h,z], d=[x,y+h,z];
  const ah=[x,y,z+height], bh=[x+w,y,z+height], ch=[x+w,y+h,z+height], dh=[x,y+h,z+height];
  poly([b,c,ch,bh],sideA); poly([d,c,ch,dh],sideB); poly([ah,bh,ch,dh],top);
  // Stacked bands add a chunky, low-resolution edge without heavy geometry.
  if(height>0.6){const bands=Math.min(5,Math.floor(height*2));for(let i=1;i<bands;i++){const zz=z+height*i/bands;poly([[x+w,y,zz],[x+w,y+h,zz],[x+w,y+h,zz+0.035],[x+w,y,zz+0.035]],'#242925');}}
}
function floorTile(x,y,w,h,color) { poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],color); }
function textAt(text,x,y,z,color='#e5dfc8',size=10) {
  const [sx,sy]=project(x,y,z);ctx.save();ctx.translate(sx,sy);ctx.scale(1,.82);ctx.fillStyle=color;ctx.font=`700 ${size}px 'DM Mono', monospace`;ctx.textAlign='center';ctx.fillText(text,0,0);ctx.restore();
}

function drawWorld() {
  ctx.fillStyle=indoors?'#322f28':'#586052';ctx.fillRect(0,0,canvas.width,canvas.height);
  if(inGarage) drawGarage();else if(indoors) drawInterior(); else drawStreet();
  drawPlayer();
  if(!indoors){ctx.fillStyle='rgba(17,24,58,'+shade(minute)+')';ctx.fillRect(0,0,canvas.width,canvas.height);}
  // Subtle screen-space vignette, no external textures.
  const v=ctx.createRadialGradient(canvas.width*.5,canvas.height*.53,Math.min(canvas.width,canvas.height)*.28,canvas.width*.5,canvas.height*.53,Math.max(canvas.width,canvas.height)*.73);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(19,16,12,.30)');ctx.fillStyle=v;ctx.fillRect(0,0,canvas.width,canvas.height);
}
function drawStreet() {
  const roads=[['#50554b',0,0,WORLD.width,WORLD.height],['#363a35',0,7.45,WORLD.width,3.5]];
  roads.forEach(([color,x,y,w,h])=>floorTile(x,y,w,h,color));
  // One recognizable block: cracked lane, curb paint, crosswalk and a modest strip of shops.
  for(let i=0;i<8;i++){
    const x=0.5+i*2.55;floorTile(x,8.93,1.2,.08,'#d4c79d');
    if(i%2===0){floorTile(x+0.5,7.18,.08,.18,'#d6c99e');floorTile(x+1.9,7.18,.08,.18,'#d6c99e');}
  }
  floorTile(0,6.25,20,.42,'#77786d');floorTile(0,10.95,20,.42,'#77786d');
  for(let i=0;i<12;i++){const x=rand(i+2)*20,y=rand(i+27)*18;poly([[x,y],[x+.08,y-.05],[x+.5,y+.12],[x+.44,y+.18]],'#292d29');}
  for(let i=0;i<20;i++){floorTile(i,6.75,.97,.65,i%2?'#77776b':'#818074');floorTile(i,11.1,.97,.34,'#76766b');}
  for(let i=0;i<6;i++)floorTile(10.6+i*.22,7.55,.12,3.2,'#a4a191');
  // Original worn asphalt, drain grates and faded parking lines.
  for(let i=0;i<30;i++){const x=rand(70+i)*20,y=7.55+rand(120+i)*3.1;floorTile(x,y,.10+rand(i)*.23,.04,'#53534c');}
  for(const x of [1.4,18.5])for(let i=0;i<5;i++)floorTile(x,7.1+i*.045,.42,.02,'#292d29');
  for(let i=0;i<5;i++)floorTile(13.2+i*.78,16.85,.035,.72,'#898371');
  // Soft building shadows
  isoBox(2.2,2.1,5.1,4.1,0,.12,'#454139','#393b35','#30332e');
  isoBox(2.2,2.1,5.1,4.1,.12,2.1,'#9a775d','#715743','#564839');
  floorTile(4.55,2.04,1.2,.08,'#252723');
  isoBox(3.05,1.99,.35,.12,.4,.7,'#464943','#353a36','#303530');
  isoBox(5.8,1.99,.7,.12,.5,.48,'#39463e','#28332d','#202a25');
  facade(2.2,2.1,5.1,4.1,2.1,4,'#8f6e57');
  isoBox(2.45,2.35,1.1,1.1,2.22,.35,'#525850','#40463e','#343b34');
  // A broad amber entry panel on the south-facing wall guides the player toward the apartment.
  isoBox(4.35,6.13,1.05,.13,.06,1.75,'#b47a4f','#754d38','#3c342b');
  isoBox(4.15,6.24,1.5,.22,1.86,.16,'#78633d','#514631','#443b2b');
  textAt('ROOMS',4.85,6.38,2.04,'#e1d6b6',10);textAt('NO CREDIT',4.85,6.40,1.85,'#c7ec57',7);
  isoBox(12.5,2.4,4.8,3.7,0,.12,'#44453e','#343834','#30352f');
  isoBox(12.5,2.4,4.8,3.7,.12,1.85,'#8a8976','#62695d','#4b534b');
  facade(12.5,2.4,4.8,3.7,1.85,3,'#8b8874');
  isoBox(13.2,6.12,3.5,.13,1.63,.23,'#4f7671','#345650','#2b4744');
  textAt('SPIN CYCLE',14.9,6.3,1.84,'#e3e1b8',9);
  for(let n=0;n<3;n++)isoBox(13.05+n*1.2,4.2,.72,.18,.2,.72,'#c0b9a1','#827f73','#625e53');
  isoBox(13.1,11.7,4.1,3.6,0,.12,'#453f37','#383a33','#32352f');
  isoBox(13.1,11.7,4.1,3.6,.12,1.65,'#986748','#694b3a','#503d32');
  facade(13.1,11.7,4.1,3.6,1.65,3,'#986748');
  isoBox(13.1,15.25,4.1,.46,1.22,.18,'#aa6249','#7b4434','#693a30');
  textAt('MERCY MART',15.15,15.68,1.65,'#e4d4ae',10);
  isoBox(2.1,14,4.8,3.2,0,1.7,'#666960','#686153','#474b43');
  isoBox(3.15,13.94,2.7,.1,.05,1.38,'#979384','#77766a','#6b6d61');
  for(let i=0;i<6;i++)floorTile(3.2+i*.43,13.77,.38,.08,'#8d897b');
  textAt(ledger.upgrades.garage?'GARAGE 04 / LEASED':'GARAGE 04 / FOR RENT',4.5,13.65,1.9,'#e4d4ae',8);
  isoBox(9.1,11.5,1.1,.45,0,.4,'#8b7250','#65573e','#514737');
  isoBox(11.7,6.5,.45,.45,0,1.45,'#65807a','#435854','#354642');
  textAt('25¢',11.92,6.96,1.52,'#c7ec57',8);
  // Crates, lamp post, fire escape silhouettes and fence: environmental shape cues only.
  isoBox(8.9,3.4,.9,.72,0,.7,'#93633d','#66442d','#4d392b');
  for(let i=0;i<3;i++)isoBox(7.6+i*.24,4.4,.2,.2,.15,.62,'#424941','#323832','#282d29');
  for(let i=0;i<9;i++){const x=3.5+i*.48;isoBox(x,12.5,.08,.22,.1,.75,'#78674b','#514b3c','#403d34');}
  isoBox(11.6,10.7,.62,.55,0,.82,'#4b554b','#343d36','#29312c');
  for(const p of people.filter(p=>Object.hasOwn(CUSTOMERS,p.id))){
    isoBox(p.x-.19,p.y-.14,.38,.28,0,.65,p.color||'#7c8294','#4b5269','#353e50');
    isoBox(p.x-.13,p.y-.1,.26,.23,.65,.24,'#b88b66','#926b4f','#75543c');
    textAt(p.name,p.x,p.y,1.2,'#c7ec57',9);
  }
  textAt('BELL ST.',9.8,10.1,.4,'#ddd5bc',7);
}
function facade(x,y,w,h,height,n,brick){
  for(let i=0;i<n;i++){const xx=x+.36+i*(w-.65)/n;isoBox(xx,y+h-.035,.55,.07,.9,.62,'#536567','#37484a','#263739');isoBox(xx-.05,y+h,.65,.12,.86,.06,'#b7a58b','#7b6e5e','#655747');}
  for(let i=0;i<4;i++){const yy=y+.3+i*(h-.4)/4;isoBox(x+w-.03,yy,.07,.5,.85,.55,'#536567','#37484a','#263739');}
  for(let k=1;k<7;k++){const z=.18+k*height/8;poly([[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+.018],[x,y+h,z+.018]],'#544b40');}
}
function drawInterior() {
  floorTile(0,0,9,8,'#665c4e');
  for(let i=0;i<6;i++)for(let j=0;j<5;j++)floorTile(.25+i*1.42,.25+j*1.42,1.4,1.4,(i+j)%2?'#695f51':'#716656');
  isoBox(0,0,9,.25,0,1.1,'#978c70','#756951','#625d4e');
  isoBox(0,0,.25,8,0,1.1,'#90846c','#70664f','#5c5849');
  isoBox(8.75,0,.25,8,0,1.1,'#8d826a','#6e634e','#575445');
  isoBox(0,0,9,.25,0,.72,'#706750','#58533f','#4b493b');
  // Unmade mattress, thrift-store table and radio with stacked primitive silhouettes.
  if(ledger.upgrades.bed)isoBox(1.1,1.35,2.2,1.55,0,.28,'#7a553c','#59432e','#493528');
  isoBox(1.1,1.35,2.2,1.55,ledger.upgrades.bed?.28:0,.42,'#756c59','#4f4e43','#44483d');
  isoBox(1.27,1.48,1.9,1.3,ledger.upgrades.bed?.70:.42,.13,'#b4a98a','#817a67','#666553');
  isoBox(5.8,4.25,1.25,.8,0,.7,'#76543e','#563f32','#44362e');
  isoBox(5.65,4.42,.72,.46,.72,.4,'#383d36','#252d29','#202723');
  textAt('RADIO',6.02,4.65,1.18,'#c7ec57',6);
  isoBox(6.9,1,1.15,.75,0,.45,'#70543d','#51402e','#3b3127');
  isoBox(7.08,1.12,.72,.57,.45,.55,'#464a42','#303a33','#272e28');
  isoBox(7.18,1.68,.52,.06,.58,.31,'#7b9881','#526d5e','#445b4e');
  isoBox(7.6,2.3,.7,1.25,0,.9,'#a5a08a','#686b60','#555b51');
  isoBox(1,5.1,.7,.7,0,.55,'#9c784c','#715331','#55432e');
  floorTile(3.0,3.2,2.0,1.4,'#60574b');floorTile(3.15,3.35,1.7,1.1,'#76604d');
  isoBox(1.35,1.55,.65,.8,.55,.12,'#c9bea0','#a1977e','#8c826d');
  // Period furnishings: scattered papers, worn rug, CRT screen and cassette case.
  for(let i=0;i<5;i++){const x=3.2+rand(170+i)*1.2,y=3.4+rand(180+i)*.8;floorTile(x,y,.22,.16,i%2?'#b7aa8e':'#8c826e');}
  isoBox(6.0,4.75,.25,.13,.71,.04,'#ab8b5d','#796449','#594a38');
  // Taped window and stained wall patches
  isoBox(3.45,.2,1.3,.09,.55,.95,'#a99d76','#77735e','#595c4e');
  isoBox(3.56,.16,1.05,.1,.75,.65,'#526970','#3c5052','#334341');
  textAt('RENT DUE',4.45,1.05,1.15,'#e26b42',7);
}
function drawPlayer() {
  const bob=walking?Math.sin(stride*2)*.045:0,step=walking?Math.sin(stride)*.12:0;
  const x=player.x,y=player.y;
  floorTile(x-.28,y-.24,.56,.48,'#343831');
  isoBox(x-.19,y-.12+step,.16,.19,0,.25,'#4b5360','#303944','#292f38');
  isoBox(x+.03,y-.12-step,.16,.19,0,.25,'#4b5360','#303944','#292f38');
  isoBox(x-.22,y-.15,.44,.31,.24,.42+bob,'#ad794d','#805634','#66452d');
  isoBox(x-.14,y-.12,.28,.26,.67+bob,.25,'#cda884','#a67c58','#8b6448');
  isoBox(x-.18,y-.15,.36,.29,.89+bob,.09,'#313932','#252c26','#1b241e');
}

function currentWorld(){return inGarage?GARAGE:indoors?INSIDE:OUTSIDE;}
function availableUpgrade(){
 if(inGarage)return null;
 if(indoors)return !ledger.upgrades.bed&&nearPoint(player,{x:3.6,y:2.2,radius:.9})?'bed':null;
 const p=people.find(p=>nearPoint(player,p));
 return p?.id==='mart'&&shopOpen(minute)&&!ledger.upgrades.bag?'bag':p?.id==='garage'&&!ledger.upgrades.garage?'garage':null;
}
function drawGarage(){
 floorTile(0,0,9,8,'#66645c');
 for(let i=0;i<9;i++)floorTile(i,0,.035,8,'#514f49');
 isoBox(0,0,9,.25,0,1.4,'#858477','#66665d','#50544e');
 isoBox(0,0,.25,8,0,1.4,'#858477','#66665d','#50544e');
 isoBox(8.75,0,.25,8,0,1.4,'#858477','#66665d','#50544e');
 isoBox(1,1,2,.7,0,.8,'#877558','#61523d','#4d4437');
 isoBox(6.5,1,1.4,1.2,0,.8,'#756e59','#554f43','#494537');
 textAt('WORKSTATION',2,1.7,1.1,'#c7ec57',9);
 textAt('STORAGE '+stored(ledger)+'/24',7.2,2.2,1.1,'#c7ec57',9);
 if(ledger.crew.hired){isoBox(3.3,1.4,.4,.3,0,.65,'#9d865f','#6e654b','#504a39');isoBox(3.36,1.43,.26,.23,.65,.24,'#b88b66','#926b4f','#75543c');textAt('LEN',3.5,1.55,1.2,'#c7ec57',9);}
}
const upgradeButton=document.querySelector('#upgrade');
upgradeButton.addEventListener('click',()=>{const id=availableUpgrade();if(!id)return;const result=transact(ledger,'upgrade',id);ledger=result.state;if(result.ok)updateLedger(true);toastLabel.textContent=result.message;toastLabel.classList.add('on');toastTimer=2.4;upgradeButton.blur();checkPrompt();});
const workshop=document.querySelector('#workshop');
for(const button of workshop.querySelectorAll('button')){
 button.addEventListener('click',()=>{
 if(!inGarage)return;
 const action=button.dataset.work;
 const result=transact(ledger,action,action==='craft'?'zine':product());
 ledger=result.state;if(result.ok)updateLedger(true);
 toastLabel.textContent=result.message;toastLabel.classList.add('on');toastTimer=2.4;button.blur();checkPrompt();
 });
}
function refreshWorkshop(){
 workshop.hidden=!inGarage;if(!inGarage)return;
 document.querySelector('#shelf').textContent='SHELF '+stored(ledger)+'/'+WORKSHOP.storage+' · CD '+ledger.crew.stock.disc+' / PATCH '+ledger.crew.stock.patch+' / ZINE '+ledger.crew.stock.zine;
 document.querySelector('#crew-status').textContent=ledger.crew.hired?(ledger.crew.active?'LEN ACTIVE · $6 per productive day':'LEN PAUSED'):'NO EMPLOYEE';
 workshop.querySelector('[data-work="hire"]').hidden=ledger.crew.hired;
 workshop.querySelector('[data-work="shift"]').hidden=!ledger.crew.hired;
}
function checkPrompt(){
 refreshWorkshop();
 const id=availableUpgrade();
 upgradeButton.hidden=!id;
 if(id){const u=UPGRADES[id];upgradeButton.textContent=u.name+' $'+u.cost;upgradeButton.disabled=ledger.cash<u.cost;}
 if(inGarage){promptLabel.hidden=!nearPoint(player,GARAGE.exit);promptLabel.textContent='E · LEAVE GARAGE';statusLabel.textContent='Store or retrieve selected goods, make zines, or manage Len.';return;}

  if(!indoors && nearPoint(player,OUTSIDE.door)){
    promptLabel.innerHTML='<kbd>E</kbd> · GO UP TO YOUR APARTMENT';promptLabel.hidden=false;statusLabel.textContent='The buzzer is held together with tape.';
  }else if(indoors && nearPoint(player,INSIDE.exit)){
    promptLabel.innerHTML='<kbd>E</kbd> · STEP BACK OUTSIDE';promptLabel.hidden=false;statusLabel.textContent='The hallway smells like wet plaster.';
  }else if(indoors && nearPoint(player,{x:3.6,y:2.2,radius:.9})){
    promptLabel.textContent='E · REST / NEXT DAY';promptLabel.hidden=false;statusLabel.textContent='Rest to refresh demand. Unsold stock stays in your bag.';
  }else if(indoors && nearPoint(player,INSIDE.object)){
    promptLabel.innerHTML='<kbd>E</kbd> · CHECK THE RADIO';promptLabel.hidden=false;statusLabel.textContent='It still gets one station. Mostly weather.';
  }else if(!indoors && people.some(p=>nearPoint(player,p))){
    const p=people.find(p=>nearPoint(player,p));const item=product();promptLabel.textContent=p.id==='garage'&&ledger.upgrades.garage?'E · ENTER GARAGE':p.id==='mart'&&!shopOpen(minute)?'MERCY MART CLOSED · 08:00–20:00':p.id==='mart'?'E · BUY '+PRODUCTS[item].name+' ($'+PRODUCTS[item].cost+' each)':Object.hasOwn(CUSTOMERS,p.id)?'E · SELL '+PRODUCTS[item].name+' ($'+CUSTOMERS[p.id].prices[item]+') · '+ledger.demand[p.id]+' left':'E · CHECK '+p.name;promptLabel.hidden=false;statusLabel.textContent=p.message;
  }else{
    promptLabel.hidden=true;statusLabel.textContent=indoors?'A roof, four walls, and a radio that owes you nothing.':'Look around. Your place is the one with the busted light.';
  }
}
function interact(){
  if(!phone.hidden)return;
  if(inGarage){if(nearPoint(player,GARAGE.exit)){inGarage=false;indoors=false;player.x=4.5;player.y=13.65;camera={x:player.x,y:player.y};placeLabel.textContent='BELL STREET';}checkPrompt();return;}
  if(!indoors && nearPoint(player,OUTSIDE.door)){
    indoors=true;player.x=INSIDE.spawn.x;player.y=INSIDE.spawn.y;camera={x:player.x,y:player.y};placeLabel.textContent='APARTMENT 2B';statusLabel.textContent='Welcome home. Try the radio.';
  }else if(indoors && nearPoint(player,INSIDE.exit)){
    indoors=false;player.x=OUTSIDE.spawn.x;player.y=OUTSIDE.spawn.y;camera={x:player.x,y:player.y};placeLabel.textContent='BELL STREET';statusLabel.textContent='Back on the block.';
  }else if(indoors && nearPoint(player,{x:3.6,y:2.2,radius:.9})){
    const result=transact(ledger,'rest');ledger=result.state;if(result.ok){minute=START;people=scheduledPeople(OUTSIDE.landmarks,minute);updateLedger(true);}toastLabel.textContent=result.message;toastLabel.classList.add('on');toastTimer=2.4;
  }else if(indoors && nearPoint(player,INSIDE.object)){
    toastLabel.textContent='Static. Then a forecast for somewhere with a better roof.';toastLabel.classList.add('on');toastTimer=2.4;
  }else if(!indoors){const p=people.find(p=>nearPoint(player,p));if(p){if(p.id==='garage'&&ledger.upgrades.garage){inGarage=true;indoors=true;player.x=GARAGE.spawn.x;player.y=GARAGE.spawn.y;camera={x:player.x,y:player.y};placeLabel.textContent='GARAGE 04';checkPrompt();return;}let message=p.message;if(p.id==='mart'&&!shopOpen(minute)){message='Come back tomorrow. Open 08:00–20:00.';}else if(p.id==='mart'||Object.hasOwn(CUSTOMERS,p.id)){const result=transact(ledger,p.id==='mart'?'buy':'sell',product(),p.id);ledger=result.state;message=result.message;if(result.ok)updateLedger(true);}toastLabel.textContent=message;toastLabel.classList.add('on');toastTimer=2.4;}}
  checkPrompt();
}
const phone=document.querySelector('#phone'),phoneToggle=document.querySelector('#phone-toggle');
function renderPhone(){
 document.querySelector('#phone-time').textContent='DAY '+ledger.day+' / '+clockText(minute);
 const content=document.querySelector('#phone-content');
 const rows=phoneTab==='contacts'?contacts(ledger,people).map(p=>[p.name,p.area+' · '+p.demand+' purchases left',p.prices]):messages(ledger,shopOpen(minute)).map(p=>[p.from,p.body]);
 content.replaceChildren(...rows.map(row=>{const a=document.createElement('article');row.forEach((line,i)=>{const el=document.createElement(i?'p':'strong');el.textContent=line;a.append(el);});return a;}));
}
function togglePhone(force){const open=force??phone.hidden;phone.hidden=!open;phoneToggle.setAttribute('aria-expanded',String(open));clearInput();if(open)renderPhone();else phoneToggle.blur();}
phoneToggle.addEventListener('click',()=>togglePhone());
document.querySelector('#phone-close').addEventListener('click',()=>togglePhone(false));
for(const b of phone.querySelectorAll('[data-phone]'))b.addEventListener('click',()=>{phoneTab=b.dataset.phone;renderPhone();});
function tick(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;frames++;perfElapsed+=dt;
  if(phone.hidden)minute=advance(minute,dt);people=scheduledPeople(OUTSIDE.landmarks,minute);document.querySelector('#clock').textContent=clockText(minute);
  if(perfElapsed>=.6){const fps=frames/perfElapsed;perfLabel.textContent=`${Math.round(fps)} FPS · ${(1000/fps).toFixed(1)} ms`;frames=0;perfElapsed=0;}
  const dirs={x:0,y:0};
  if(held.has('w')||held.has('arrowup')||held.has('up'))dirs.y-=1;
  if(held.has('s')||held.has('arrowdown')||held.has('down'))dirs.y+=1;
  if(held.has('a')||held.has('arrowleft')||held.has('left'))dirs.x-=1;
  if(held.has('d')||held.has('arrowright')||held.has('right'))dirs.x+=1;
  if(phone.hidden){dirs.x+=analog.x;dirs.y+=analog.y;}else{dirs.x=0;dirs.y=0;}
  const norm=Math.max(1,Math.hypot(dirs.x,dirs.y));const speed=3.25*dt;
  if(dirs.x)player.facing=Math.sign(dirs.x);
  const px=player.x,py=player.y;
  movePlayer(player,dirs.x/norm*speed,dirs.y/norm*speed,currentWorld());
  walking=Math.hypot(player.x-px,player.y-py)>.001;if(walking)stride+=dt*11;
  camera.x+=(player.x-camera.x)*Math.min(1,dt*7);camera.y+=(player.y-camera.y)*Math.min(1,dt*7);
  canvas.dataset.x=player.x.toFixed(3);canvas.dataset.y=player.y.toFixed(3);
  checkPrompt();drawWorld();
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)toastLabel.classList.remove('on');}
  requestAnimationFrame(tick);
}

window.addEventListener('keydown',event=>{
  if(event.key.toLowerCase()==='p'&&!event.repeat){togglePhone();return;}if(!phone.hidden){if(event.key==='Escape')togglePhone(false);return;}
  if(event.target instanceof HTMLSelectElement)return;
  const key=event.key.toLowerCase();if(moveKeys.has(key))event.preventDefault();
  held.add(key);if(key==='e'&&!event.repeat)interact();
});
window.addEventListener('keyup',event=>held.delete(event.key.toLowerCase()));
const joystick=document.querySelector('#joystick'),stick=document.querySelector('#stick'),pad=document.querySelector('.pad'),mode=document.querySelector('#move-mode');
let pointer=null;
function clearInput(){held.clear();analog={x:0,y:0};pointer=null;stick.style.transform='';pad.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));}
function steer(event){const rect=joystick.getBoundingClientRect(),r=rect.width*.35;let x=(event.clientX-rect.left-rect.width/2)/r,y=(event.clientY-rect.top-rect.height/2)/r;const len=Math.max(1,Math.hypot(x,y));x/=len;y/=len;stick.style.transform='translate('+x*r+'px,'+y*r+'px)';if(Math.hypot(x,y)<.12){analog={x:0,y:0};return;}const k=Math.SQRT1_2;analog={x:(x+y)*k,y:(y-x)*k};}
joystick.addEventListener('pointerdown',e=>{if(pointer!==null||!phone.hidden)return;e.preventDefault();pointer=e.pointerId;joystick.setPointerCapture(e.pointerId);steer(e);});
joystick.addEventListener('pointermove',e=>{if(e.pointerId===pointer)steer(e);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(type,e=>{if(e.pointerId===pointer)clearInput();});
mode.addEventListener('click',()=>{clearInput();joystick.hidden=!joystick.hidden;pad.hidden=!joystick.hidden;mode.textContent=joystick.hidden?'JOYSTICK':'D-PAD';mode.blur();});
window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
document.querySelectorAll('[data-dir]').forEach(button=>{
  const dir=button.dataset.dir;
  const down=event=>{event.preventDefault();if(!phone.hidden)return;button.setPointerCapture?.(event.pointerId);button.classList.add('held');held.add(dir);};
  const up=event=>{event.preventDefault();button.classList.remove('held');held.delete(dir);};
  button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('lostpointercapture',up);
});
document.querySelector('#touch-action').addEventListener('pointerdown',event=>{event.preventDefault();interact();});
requestAnimationFrame(tick);
