import { WORLD, OUTSIDE, INSIDE, movePlayer, nearPoint } from './world.js';

import { load } from './economy.js';
import { PRODUCTS,CUSTOMERS,count,readMarket,writeMarket,transact,marketGoal } from './market.js';
let storage;try{storage=window.localStorage;}catch{}
let ledger=readMarket(storage,load(storage));
const product=()=>document.querySelector('#product').value;
const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d', { alpha: false });
const placeLabel = document.querySelector('#place');
const statusLabel = document.querySelector('#status');
const promptLabel = document.querySelector('#prompt');
const perfLabel = document.querySelector('#perf');
const toastLabel = document.querySelector('#toast');
const held = new Set();
const player = { ...OUTSIDE.spawn, radius: 0.22, facing: 1 };
let indoors = false;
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
 document.querySelector('#stock').textContent='BAG '+count(ledger)+'/6 · CD '+ledger.bag.disc+' / PATCH '+ledger.bag.patch+' / ZINE '+ledger.bag.zine;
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
  scale = Math.max(19, Math.min(46, Math.min(w / (w<650?15:23), h / 17)));
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);
resize();

function project(x, y, z = 0) {
  return [canvas.width / 2 + ((x - camera.x) - (y - camera.y)) * scale * 0.72,
    canvas.height * 0.55 + ((x - camera.x) + (y - camera.y)) * scale * 0.39 - z * scale * 0.76];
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
  if(indoors) drawInterior(); else drawStreet();
  drawPlayer();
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
  textAt('ROOMS',4.85,2.15,2.2,'#e1d6b6',9);textAt('NO CREDIT',4.85,2.15,1.75,'#c7ec57',7);
  isoBox(12.5,2.4,4.8,3.7,0,.12,'#44453e','#343834','#30352f');
  isoBox(12.5,2.4,4.8,3.7,.12,1.85,'#8a8976','#62695d','#4b534b');
  facade(12.5,2.4,4.8,3.7,1.85,3,'#8b8874');
  textAt('SPIN CYCLE',14.9,2.53,2,'#c7ec57',8);
  for(let n=0;n<3;n++)isoBox(13.05+n*1.2,4.2,.72,.18,.2,.72,'#c0b9a1','#827f73','#625e53');
  isoBox(13.1,11.7,4.1,3.6,0,.12,'#453f37','#383a33','#32352f');
  isoBox(13.1,11.7,4.1,3.6,.12,1.65,'#986748','#694b3a','#503d32');
  facade(13.1,11.7,4.1,3.6,1.65,3,'#986748');
  isoBox(13.1,15.25,4.1,.46,1.22,.18,'#aa6249','#7b4434','#693a30');
  textAt('MERCY MART',15.15,15.68,1.65,'#e4d4ae',10);
  isoBox(2.1,14,4.8,3.2,0,1.7,'#666960','#686153','#474b43');
  isoBox(3.15,13.94,2.7,.1,.05,1.38,'#979384','#77766a','#6b6d61');
  for(let i=0;i<6;i++)floorTile(3.2+i*.43,13.77,.38,.08,'#8d897b');
  textAt('GARAGE 04 / FOR RENT',4.5,13.65,1.9,'#e4d4ae',8);
  isoBox(9.1,11.5,1.1,.45,0,.4,'#8b7250','#65573e','#514737');
  isoBox(11.7,6.5,.45,.45,0,1.45,'#65807a','#435854','#354642');
  textAt('25¢',11.92,6.96,1.52,'#c7ec57',8);
  // Crates, lamp post, fire escape silhouettes and fence: environmental shape cues only.
  isoBox(8.9,3.4,.9,.72,0,.7,'#93633d','#66442d','#4d392b');
  for(let i=0;i<3;i++)isoBox(7.6+i*.24,4.4,.2,.2,.15,.62,'#424941','#323832','#282d29');
  for(let i=0;i<9;i++){const x=3.5+i*.48;isoBox(x,12.5,.08,.22,.1,.75,'#78674b','#514b3c','#403d34');}
  isoBox(11.6,10.7,.62,.55,0,.82,'#4b554b','#343d36','#29312c');
  for(const p of OUTSIDE.landmarks.filter(p=>Object.hasOwn(CUSTOMERS,p.id))){
    isoBox(p.x-.19,p.y-.14,.38,.28,0,.65,'#7c8294','#4b5269','#353e50');
    isoBox(p.x-.13,p.y-.1,.26,.23,.65,.24,'#b88b66','#926b4f','#75543c');
    textAt(p.name,p.x,p.y,1.2,ledger.demand[p.id]?'#c7ec57':'#a5a18f',9);
  }
  textAt('BELL ST.',9.8,10.1,.4,'#ddd5bc',7);
}
function facade(x,y,w,h,height,n,brick){
  for(let i=0;i<n;i++){const xx=x+.36+i*(w-.65)/n;isoBox(xx,y+h-.035,.55,.07,.9,.62,'#536567','#37484a','#263739');isoBox(xx-.05,y+h,.65,.12,.86,.06,'#b7a58b','#7b6e5e','#655747');}
  for(let i=0;i<4;i++){const yy=y+.3+i*(h-.4)/4;isoBox(x+w-.03,yy,.07,.5,.85,.55,'#536567','#37484a','#263739');}
  for(let k=1;k<4;k++){const z=.25+k*height/5;poly([[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+.018],[x,y+h,z+.018]],'#544b40');}
}
function drawInterior() {
  floorTile(0,0,9,8,'#665c4e');
  for(let i=0;i<6;i++)for(let j=0;j<5;j++)floorTile(.25+i*1.42,.25+j*1.42,1.4,1.4,(i+j)%2?'#695f51':'#716656');
  isoBox(0,0,9,.25,0,1.1,'#978c70','#756951','#625d4e');
  isoBox(0,0,.25,8,0,1.1,'#90846c','#70664f','#5c5849');
  isoBox(8.75,0,.25,8,0,1.1,'#8d826a','#6e634e','#575445');
  isoBox(0,0,9,.25,0,.72,'#706750','#58533f','#4b493b');
  // Unmade mattress, thrift-store table and radio with stacked primitive silhouettes.
  isoBox(1.1,1.35,2.2,1.55,0,.42,'#756c59','#4f4e43','#44483d');
  isoBox(1.27,1.48,1.9,1.3,.42,.13,'#b4a98a','#817a67','#666553');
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

function currentWorld(){return indoors?INSIDE:OUTSIDE;}
function checkPrompt(){
  if(!indoors && nearPoint(player,OUTSIDE.door)){
    promptLabel.innerHTML='<kbd>E</kbd> · GO UP TO YOUR APARTMENT';promptLabel.hidden=false;statusLabel.textContent='The buzzer is held together with tape.';
  }else if(indoors && nearPoint(player,INSIDE.exit)){
    promptLabel.innerHTML='<kbd>E</kbd> · STEP BACK OUTSIDE';promptLabel.hidden=false;statusLabel.textContent='The hallway smells like wet plaster.';
  }else if(indoors && nearPoint(player,{x:3.6,y:2.2,radius:.9})){
    promptLabel.textContent='E · REST / NEXT DAY';promptLabel.hidden=false;statusLabel.textContent='Rest after selling your stock to refresh demand.';
  }else if(indoors && nearPoint(player,INSIDE.object)){
    promptLabel.innerHTML='<kbd>E</kbd> · CHECK THE RADIO';promptLabel.hidden=false;statusLabel.textContent='It still gets one station. Mostly weather.';
  }else if(!indoors && OUTSIDE.landmarks.some(p=>nearPoint(player,p))){
    const p=OUTSIDE.landmarks.find(p=>nearPoint(player,p));const item=product();promptLabel.textContent=p.id==='mart'?'E · BUY '+PRODUCTS[item].name+' ($'+PRODUCTS[item].cost+' each)':Object.hasOwn(CUSTOMERS,p.id)?'E · SELL '+PRODUCTS[item].name+' ($'+CUSTOMERS[p.id].prices[item]+') · '+ledger.demand[p.id]+' left':'E · CHECK '+p.name;promptLabel.hidden=false;statusLabel.textContent=p.message;
  }else{
    promptLabel.hidden=true;statusLabel.textContent=indoors?'A roof, four walls, and a radio that owes you nothing.':'Look around. Your place is the one with the busted light.';
  }
}
function interact(){
  if(!indoors && nearPoint(player,OUTSIDE.door)){
    indoors=true;player.x=INSIDE.spawn.x;player.y=INSIDE.spawn.y;camera={x:player.x,y:player.y};placeLabel.textContent='APARTMENT 2B';statusLabel.textContent='Welcome home. Try the radio.';
  }else if(indoors && nearPoint(player,INSIDE.exit)){
    indoors=false;player.x=OUTSIDE.spawn.x;player.y=OUTSIDE.spawn.y;camera={x:player.x,y:player.y};placeLabel.textContent='BELL STREET';statusLabel.textContent='Back on the block.';
  }else if(indoors && nearPoint(player,{x:3.6,y:2.2,radius:.9})){
    const result=transact(ledger,'rest');ledger=result.state;if(result.ok)updateLedger(true);toastLabel.textContent=result.message;toastLabel.classList.add('on');toastTimer=2.4;
  }else if(indoors && nearPoint(player,INSIDE.object)){
    toastLabel.textContent='Static. Then a forecast for somewhere with a better roof.';toastLabel.classList.add('on');toastTimer=2.4;
  }else if(!indoors){const p=OUTSIDE.landmarks.find(p=>nearPoint(player,p));if(p){let message=p.message;if(p.id==='mart'||Object.hasOwn(CUSTOMERS,p.id)){const result=transact(ledger,p.id==='mart'?'buy':'sell',product(),p.id);ledger=result.state;message=result.message;if(result.ok)updateLedger(true);}toastLabel.textContent=message;toastLabel.classList.add('on');toastTimer=2.4;}}
  checkPrompt();
}
function tick(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;frames++;perfElapsed+=dt;
  if(perfElapsed>=.6){const fps=frames/perfElapsed;perfLabel.textContent=`${Math.round(fps)} FPS · ${(1000/fps).toFixed(1)} ms`;frames=0;perfElapsed=0;}
  const dirs={x:0,y:0};
  if(held.has('w')||held.has('arrowup')||held.has('up'))dirs.y-=1;
  if(held.has('s')||held.has('arrowdown')||held.has('down'))dirs.y+=1;
  if(held.has('a')||held.has('arrowleft')||held.has('left'))dirs.x-=1;
  if(held.has('d')||held.has('arrowright')||held.has('right'))dirs.x+=1;
  const norm=Math.hypot(dirs.x,dirs.y)||1;const speed=3.25*dt;
  if(dirs.x)player.facing=Math.sign(dirs.x);
  const px=player.x,py=player.y;
  movePlayer(player,dirs.x/norm*speed,dirs.y/norm*speed,currentWorld());
  walking=Math.hypot(player.x-px,player.y-py)>.001;if(walking)stride+=dt*11;
  camera.x+=(player.x-camera.x)*Math.min(1,dt*7);camera.y+=(player.y-camera.y)*Math.min(1,dt*7);
  checkPrompt();drawWorld();
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)toastLabel.classList.remove('on');}
  requestAnimationFrame(tick);
}

window.addEventListener('keydown',event=>{
  if(event.target instanceof HTMLSelectElement)return;
  const key=event.key.toLowerCase();if(moveKeys.has(key))event.preventDefault();
  held.add(key);if(key==='e'&&!event.repeat)interact();
});
window.addEventListener('keyup',event=>held.delete(event.key.toLowerCase()));
window.addEventListener('blur',()=>held.clear());
document.querySelectorAll('[data-dir]').forEach(button=>{
  const dir=button.dataset.dir;
  const down=event=>{event.preventDefault();button.setPointerCapture?.(event.pointerId);button.classList.add('held');held.add(dir);};
  const up=event=>{event.preventDefault();button.classList.remove('held');held.delete(dir);};
  button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('lostpointercapture',up);
});
document.querySelector('#touch-action').addEventListener('pointerdown',event=>{event.preventDefault();interact();});
requestAnimationFrame(tick);
+ledger.cash;
  document.querySelector('#stock').textContent='MIX DISCS '+ledger.stock+'/'+RULES.capacity;
  document.querySelector('#goal').textContent=objective(ledger);
  document.querySelector('#save-state').textContent=persist?(save(storage,ledger)?'SAVED':'SESSION ONLY'):'';
}
updateLedger();
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  scale = Math.max(19, Math.min(46, Math.min(w / (w<650?15:23), h / 17)));
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);
resize();

function project(x, y, z = 0) {
  return [canvas.width / 2 + ((x - camera.x) - (y - camera.y)) * scale * 0.72,
    canvas.height * 0.55 + ((x - camera.x) + (y - camera.y)) * scale * 0.39 - z * scale * 0.76];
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
  if(indoors) drawInterior(); else drawStreet();
  drawPlayer();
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
  textAt('ROOMS',4.85,2.15,2.2,'#e1d6b6',9);textAt('NO CREDIT',4.85,2.15,1.75,'#c7ec57',7);
  isoBox(12.5,2.4,4.8,3.7,0,.12,'#44453e','#343834','#30352f');
  isoBox(12.5,2.4,4.8,3.7,.12,1.85,'#8a8976','#62695d','#4b534b');
  facade(12.5,2.4,4.8,3.7,1.85,3,'#8b8874');
  textAt('SPIN CYCLE',14.9,2.53,2,'#c7ec57',8);
  for(let n=0;n<3;n++)isoBox(13.05+n*1.2,4.2,.72,.18,.2,.72,'#c0b9a1','#827f73','#625e53');
  isoBox(13.1,11.7,4.1,3.6,0,.12,'#453f37','#383a33','#32352f');
  isoBox(13.1,11.7,4.1,3.6,.12,1.65,'#986748','#694b3a','#503d32');
  facade(13.1,11.7,4.1,3.6,1.65,3,'#986748');
  isoBox(13.1,15.25,4.1,.46,1.22,.18,'#aa6249','#7b4434','#693a30');
  textAt('MERCY MART',15.15,15.68,1.65,'#e4d4ae',10);
  isoBox(2.1,14,4.8,3.2,0,1.7,'#666960','#686153','#474b43');
  isoBox(3.15,13.94,2.7,.1,.05,1.38,'#979384','#77766a','#6b6d61');
  for(let i=0;i<6;i++)floorTile(3.2+i*.43,13.77,.38,.08,'#8d897b');
  textAt('GARAGE 04 / FOR RENT',4.5,13.65,1.9,'#e4d4ae',8);
  isoBox(9.1,11.5,1.1,.45,0,.4,'#8b7250','#65573e','#514737');
  isoBox(11.7,6.5,.45,.45,0,1.45,'#65807a','#435854','#354642');
  textAt('25¢',11.92,6.96,1.52,'#c7ec57',8);
  // Crates, lamp post, fire escape silhouettes and fence: environmental shape cues only.
  isoBox(8.9,3.4,.9,.72,0,.7,'#93633d','#66442d','#4d392b');
  for(let i=0;i<3;i++)isoBox(7.6+i*.24,4.4,.2,.2,.15,.62,'#424941','#323832','#282d29');
  for(let i=0;i<9;i++){const x=3.5+i*.48;isoBox(x,12.5,.08,.22,.1,.75,'#78674b','#514b3c','#403d34');}
  isoBox(11.6,10.7,.62,.55,0,.82,'#4b554b','#343d36','#29312c');
  textAt('BELL ST.',9.8,10.1,.4,'#ddd5bc',7);
}
function facade(x,y,w,h,height,n,brick){
  for(let i=0;i<n;i++){const xx=x+.36+i*(w-.65)/n;isoBox(xx,y+h-.035,.55,.07,.9,.62,'#536567','#37484a','#263739');isoBox(xx-.05,y+h,.65,.12,.86,.06,'#b7a58b','#7b6e5e','#655747');}
  for(let i=0;i<4;i++){const yy=y+.3+i*(h-.4)/4;isoBox(x+w-.03,yy,.07,.5,.85,.55,'#536567','#37484a','#263739');}
  for(let k=1;k<4;k++){const z=.25+k*height/5;poly([[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+.018],[x,y+h,z+.018]],'#544b40');}
}
function drawInterior() {
  floorTile(0,0,9,8,'#665c4e');
  for(let i=0;i<6;i++)for(let j=0;j<5;j++)floorTile(.25+i*1.42,.25+j*1.42,1.4,1.4,(i+j)%2?'#695f51':'#716656');
  isoBox(0,0,9,.25,0,1.1,'#978c70','#756951','#625d4e');
  isoBox(0,0,.25,8,0,1.1,'#90846c','#70664f','#5c5849');
  isoBox(8.75,0,.25,8,0,1.1,'#8d826a','#6e634e','#575445');
  isoBox(0,0,9,.25,0,.72,'#706750','#58533f','#4b493b');
  // Unmade mattress, thrift-store table and radio with stacked primitive silhouettes.
  isoBox(1.1,1.35,2.2,1.55,0,.42,'#756c59','#4f4e43','#44483d');
  isoBox(1.27,1.48,1.9,1.3,.42,.13,'#b4a98a','#817a67','#666553');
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

function currentWorld(){return indoors?INSIDE:OUTSIDE;}
function checkPrompt(){
  if(!indoors && nearPoint(player,OUTSIDE.door)){
    promptLabel.innerHTML='<kbd>E</kbd> · GO UP TO YOUR APARTMENT';promptLabel.hidden=false;statusLabel.textContent='The buzzer is held together with tape.';
  }else if(indoors && nearPoint(player,INSIDE.exit)){
    promptLabel.innerHTML='<kbd>E</kbd> · STEP BACK OUTSIDE';promptLabel.hidden=false;statusLabel.textContent='The hallway smells like wet plaster.';
  }else if(indoors && nearPoint(player,INSIDE.object)){
    promptLabel.innerHTML='<kbd>E</kbd> · CHECK THE RADIO';promptLabel.hidden=false;statusLabel.textContent='It still gets one station. Mostly weather.';
  }else if(!indoors && OUTSIDE.landmarks.some(p=>nearPoint(player,p))){
    const p=OUTSIDE.landmarks.find(p=>nearPoint(player,p));promptLabel.textContent='E · CHECK '+p.name;promptLabel.hidden=false;statusLabel.textContent=p.message;
  }else{
    promptLabel.hidden=true;statusLabel.textContent=indoors?'A roof, four walls, and a radio that owes you nothing.':'Look around. Your place is the one with the busted light.';
  }
}
function interact(){
  if(!indoors && nearPoint(player,OUTSIDE.door)){
    indoors=true;player.x=INSIDE.spawn.x;player.y=INSIDE.spawn.y;camera={x:player.x,y:player.y};placeLabel.textContent='APARTMENT 2B';statusLabel.textContent='Welcome home. Try the radio.';
  }else if(indoors && nearPoint(player,INSIDE.exit)){
    indoors=false;player.x=OUTSIDE.spawn.x;player.y=OUTSIDE.spawn.y;camera={x:player.x,y:player.y};placeLabel.textContent='BELL STREET';statusLabel.textContent='Back on the block.';
  }else if(indoors && nearPoint(player,INSIDE.object)){
    toastLabel.textContent='Static. Then a forecast for somewhere with a better roof.';toastLabel.classList.add('on');toastTimer=2.4;
  }else if(!indoors){const p=OUTSIDE.landmarks.find(p=>nearPoint(player,p));if(p){toastLabel.textContent=p.message;toastLabel.classList.add('on');toastTimer=2.4;}}
  checkPrompt();
}
function tick(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;frames++;perfElapsed+=dt;
  if(perfElapsed>=.6){const fps=frames/perfElapsed;perfLabel.textContent=`${Math.round(fps)} FPS · ${(1000/fps).toFixed(1)} ms`;frames=0;perfElapsed=0;}
  const dirs={x:0,y:0};
  if(held.has('w')||held.has('arrowup')||held.has('up'))dirs.y-=1;
  if(held.has('s')||held.has('arrowdown')||held.has('down'))dirs.y+=1;
  if(held.has('a')||held.has('arrowleft')||held.has('left'))dirs.x-=1;
  if(held.has('d')||held.has('arrowright')||held.has('right'))dirs.x+=1;
  const norm=Math.hypot(dirs.x,dirs.y)||1;const speed=3.25*dt;
  if(dirs.x)player.facing=Math.sign(dirs.x);
  const px=player.x,py=player.y;
  movePlayer(player,dirs.x/norm*speed,dirs.y/norm*speed,currentWorld());
  walking=Math.hypot(player.x-px,player.y-py)>.001;if(walking)stride+=dt*11;
  camera.x+=(player.x-camera.x)*Math.min(1,dt*7);camera.y+=(player.y-camera.y)*Math.min(1,dt*7);
  checkPrompt();drawWorld();
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)toastLabel.classList.remove('on');}
  requestAnimationFrame(tick);
}

window.addEventListener('keydown',event=>{
  const key=event.key.toLowerCase();if(moveKeys.has(key))event.preventDefault();
  held.add(key);if(key==='e'&&!event.repeat)interact();
});
window.addEventListener('keyup',event=>held.delete(event.key.toLowerCase()));
window.addEventListener('blur',()=>held.clear());
document.querySelectorAll('[data-dir]').forEach(button=>{
  const dir=button.dataset.dir;
  const down=event=>{event.preventDefault();button.setPointerCapture?.(event.pointerId);button.classList.add('held');held.add(dir);};
  const up=event=>{event.preventDefault();button.classList.remove('held');held.delete(dir);};
  button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('lostpointercapture',up);
});
document.querySelector('#touch-action').addEventListener('pointerdown',event=>{event.preventDefault();interact();});
requestAnimationFrame(tick);
+PRODUCTS[product()].cost+' each)':Object.hasOwn(CUSTOMERS,p.id)?'E · SELL '+PRODUCTS[product()].name+' (promptLabel.hidden=false;statusLabel.textContent=p.message;
  }else{
    promptLabel.hidden=true;statusLabel.textContent=indoors?'A roof, four walls, and a radio that owes you nothing.':'Look around. Your place is the one with the busted light.';
  }
}
function interact(){
  if(!indoors && nearPoint(player,OUTSIDE.door)){
    indoors=true;player.x=INSIDE.spawn.x;player.y=INSIDE.spawn.y;camera={x:player.x,y:player.y};placeLabel.textContent='APARTMENT 2B';statusLabel.textContent='Welcome home. Try the radio.';
  }else if(indoors && nearPoint(player,INSIDE.exit)){
    indoors=false;player.x=OUTSIDE.spawn.x;player.y=OUTSIDE.spawn.y;camera={x:player.x,y:player.y};placeLabel.textContent='BELL STREET';statusLabel.textContent='Back on the block.';
  }else if(indoors && nearPoint(player,INSIDE.object)){
    toastLabel.textContent='Static. Then a forecast for somewhere with a better roof.';toastLabel.classList.add('on');toastTimer=2.4;
  }else if(!indoors){const p=OUTSIDE.landmarks.find(p=>nearPoint(player,p));if(p){let message=p.message;if(p.id==='mart'||p.id==='jay'){const result=trade(ledger,p.id==='mart'?'buy':'sell');ledger=result.state;message=result.message;if(result.ok)updateLedger(true);}toastLabel.textContent=message;toastLabel.classList.add('on');toastTimer=2.4;}}
  checkPrompt();
}
function tick(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;frames++;perfElapsed+=dt;
  if(perfElapsed>=.6){const fps=frames/perfElapsed;perfLabel.textContent=`${Math.round(fps)} FPS · ${(1000/fps).toFixed(1)} ms`;frames=0;perfElapsed=0;}
  const dirs={x:0,y:0};
  if(held.has('w')||held.has('arrowup')||held.has('up'))dirs.y-=1;
  if(held.has('s')||held.has('arrowdown')||held.has('down'))dirs.y+=1;
  if(held.has('a')||held.has('arrowleft')||held.has('left'))dirs.x-=1;
  if(held.has('d')||held.has('arrowright')||held.has('right'))dirs.x+=1;
  const norm=Math.hypot(dirs.x,dirs.y)||1;const speed=3.25*dt;
  if(dirs.x)player.facing=Math.sign(dirs.x);
  const px=player.x,py=player.y;
  movePlayer(player,dirs.x/norm*speed,dirs.y/norm*speed,currentWorld());
  walking=Math.hypot(player.x-px,player.y-py)>.001;if(walking)stride+=dt*11;
  camera.x+=(player.x-camera.x)*Math.min(1,dt*7);camera.y+=(player.y-camera.y)*Math.min(1,dt*7);
  checkPrompt();drawWorld();
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)toastLabel.classList.remove('on');}
  requestAnimationFrame(tick);
}

window.addEventListener('keydown',event=>{
  const key=event.key.toLowerCase();if(moveKeys.has(key))event.preventDefault();
  held.add(key);if(key==='e'&&!event.repeat)interact();
});
window.addEventListener('keyup',event=>held.delete(event.key.toLowerCase()));
window.addEventListener('blur',()=>held.clear());
document.querySelectorAll('[data-dir]').forEach(button=>{
  const dir=button.dataset.dir;
  const down=event=>{event.preventDefault();button.setPointerCapture?.(event.pointerId);button.classList.add('held');held.add(dir);};
  const up=event=>{event.preventDefault();button.classList.remove('held');held.delete(dir);};
  button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('lostpointercapture',up);
});
document.querySelector('#touch-action').addEventListener('pointerdown',event=>{event.preventDefault();interact();});
requestAnimationFrame(tick);
+ledger.cash;
  document.querySelector('#stock').textContent='MIX DISCS '+ledger.stock+'/'+RULES.capacity;
  document.querySelector('#goal').textContent=objective(ledger);
  document.querySelector('#save-state').textContent=persist?(save(storage,ledger)?'SAVED':'SESSION ONLY'):'';
}
updateLedger();
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  scale = Math.max(19, Math.min(46, Math.min(w / (w<650?15:23), h / 17)));
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);
resize();

function project(x, y, z = 0) {
  return [canvas.width / 2 + ((x - camera.x) - (y - camera.y)) * scale * 0.72,
    canvas.height * 0.55 + ((x - camera.x) + (y - camera.y)) * scale * 0.39 - z * scale * 0.76];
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
  if(indoors) drawInterior(); else drawStreet();
  drawPlayer();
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
  textAt('ROOMS',4.85,2.15,2.2,'#e1d6b6',9);textAt('NO CREDIT',4.85,2.15,1.75,'#c7ec57',7);
  isoBox(12.5,2.4,4.8,3.7,0,.12,'#44453e','#343834','#30352f');
  isoBox(12.5,2.4,4.8,3.7,.12,1.85,'#8a8976','#62695d','#4b534b');
  facade(12.5,2.4,4.8,3.7,1.85,3,'#8b8874');
  textAt('SPIN CYCLE',14.9,2.53,2,'#c7ec57',8);
  for(let n=0;n<3;n++)isoBox(13.05+n*1.2,4.2,.72,.18,.2,.72,'#c0b9a1','#827f73','#625e53');
  isoBox(13.1,11.7,4.1,3.6,0,.12,'#453f37','#383a33','#32352f');
  isoBox(13.1,11.7,4.1,3.6,.12,1.65,'#986748','#694b3a','#503d32');
  facade(13.1,11.7,4.1,3.6,1.65,3,'#986748');
  isoBox(13.1,15.25,4.1,.46,1.22,.18,'#aa6249','#7b4434','#693a30');
  textAt('MERCY MART',15.15,15.68,1.65,'#e4d4ae',10);
  isoBox(2.1,14,4.8,3.2,0,1.7,'#666960','#686153','#474b43');
  isoBox(3.15,13.94,2.7,.1,.05,1.38,'#979384','#77766a','#6b6d61');
  for(let i=0;i<6;i++)floorTile(3.2+i*.43,13.77,.38,.08,'#8d897b');
  textAt('GARAGE 04 / FOR RENT',4.5,13.65,1.9,'#e4d4ae',8);
  isoBox(9.1,11.5,1.1,.45,0,.4,'#8b7250','#65573e','#514737');
  isoBox(11.7,6.5,.45,.45,0,1.45,'#65807a','#435854','#354642');
  textAt('25¢',11.92,6.96,1.52,'#c7ec57',8);
  // Crates, lamp post, fire escape silhouettes and fence: environmental shape cues only.
  isoBox(8.9,3.4,.9,.72,0,.7,'#93633d','#66442d','#4d392b');
  for(let i=0;i<3;i++)isoBox(7.6+i*.24,4.4,.2,.2,.15,.62,'#424941','#323832','#282d29');
  for(let i=0;i<9;i++){const x=3.5+i*.48;isoBox(x,12.5,.08,.22,.1,.75,'#78674b','#514b3c','#403d34');}
  isoBox(11.6,10.7,.62,.55,0,.82,'#4b554b','#343d36','#29312c');
  textAt('BELL ST.',9.8,10.1,.4,'#ddd5bc',7);
}
function facade(x,y,w,h,height,n,brick){
  for(let i=0;i<n;i++){const xx=x+.36+i*(w-.65)/n;isoBox(xx,y+h-.035,.55,.07,.9,.62,'#536567','#37484a','#263739');isoBox(xx-.05,y+h,.65,.12,.86,.06,'#b7a58b','#7b6e5e','#655747');}
  for(let i=0;i<4;i++){const yy=y+.3+i*(h-.4)/4;isoBox(x+w-.03,yy,.07,.5,.85,.55,'#536567','#37484a','#263739');}
  for(let k=1;k<4;k++){const z=.25+k*height/5;poly([[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+.018],[x,y+h,z+.018]],'#544b40');}
}
function drawInterior() {
  floorTile(0,0,9,8,'#665c4e');
  for(let i=0;i<6;i++)for(let j=0;j<5;j++)floorTile(.25+i*1.42,.25+j*1.42,1.4,1.4,(i+j)%2?'#695f51':'#716656');
  isoBox(0,0,9,.25,0,1.1,'#978c70','#756951','#625d4e');
  isoBox(0,0,.25,8,0,1.1,'#90846c','#70664f','#5c5849');
  isoBox(8.75,0,.25,8,0,1.1,'#8d826a','#6e634e','#575445');
  isoBox(0,0,9,.25,0,.72,'#706750','#58533f','#4b493b');
  // Unmade mattress, thrift-store table and radio with stacked primitive silhouettes.
  isoBox(1.1,1.35,2.2,1.55,0,.42,'#756c59','#4f4e43','#44483d');
  isoBox(1.27,1.48,1.9,1.3,.42,.13,'#b4a98a','#817a67','#666553');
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

function currentWorld(){return indoors?INSIDE:OUTSIDE;}
function checkPrompt(){
  if(!indoors && nearPoint(player,OUTSIDE.door)){
    promptLabel.innerHTML='<kbd>E</kbd> · GO UP TO YOUR APARTMENT';promptLabel.hidden=false;statusLabel.textContent='The buzzer is held together with tape.';
  }else if(indoors && nearPoint(player,INSIDE.exit)){
    promptLabel.innerHTML='<kbd>E</kbd> · STEP BACK OUTSIDE';promptLabel.hidden=false;statusLabel.textContent='The hallway smells like wet plaster.';
  }else if(indoors && nearPoint(player,INSIDE.object)){
    promptLabel.innerHTML='<kbd>E</kbd> · CHECK THE RADIO';promptLabel.hidden=false;statusLabel.textContent='It still gets one station. Mostly weather.';
  }else if(!indoors && OUTSIDE.landmarks.some(p=>nearPoint(player,p))){
    const p=OUTSIDE.landmarks.find(p=>nearPoint(player,p));promptLabel.textContent='E · CHECK '+p.name;promptLabel.hidden=false;statusLabel.textContent=p.message;
  }else{
    promptLabel.hidden=true;statusLabel.textContent=indoors?'A roof, four walls, and a radio that owes you nothing.':'Look around. Your place is the one with the busted light.';
  }
}
function interact(){
  if(!indoors && nearPoint(player,OUTSIDE.door)){
    indoors=true;player.x=INSIDE.spawn.x;player.y=INSIDE.spawn.y;camera={x:player.x,y:player.y};placeLabel.textContent='APARTMENT 2B';statusLabel.textContent='Welcome home. Try the radio.';
  }else if(indoors && nearPoint(player,INSIDE.exit)){
    indoors=false;player.x=OUTSIDE.spawn.x;player.y=OUTSIDE.spawn.y;camera={x:player.x,y:player.y};placeLabel.textContent='BELL STREET';statusLabel.textContent='Back on the block.';
  }else if(indoors && nearPoint(player,INSIDE.object)){
    toastLabel.textContent='Static. Then a forecast for somewhere with a better roof.';toastLabel.classList.add('on');toastTimer=2.4;
  }else if(!indoors){const p=OUTSIDE.landmarks.find(p=>nearPoint(player,p));if(p){toastLabel.textContent=p.message;toastLabel.classList.add('on');toastTimer=2.4;}}
  checkPrompt();
}
function tick(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;frames++;perfElapsed+=dt;
  if(perfElapsed>=.6){const fps=frames/perfElapsed;perfLabel.textContent=`${Math.round(fps)} FPS · ${(1000/fps).toFixed(1)} ms`;frames=0;perfElapsed=0;}
  const dirs={x:0,y:0};
  if(held.has('w')||held.has('arrowup')||held.has('up'))dirs.y-=1;
  if(held.has('s')||held.has('arrowdown')||held.has('down'))dirs.y+=1;
  if(held.has('a')||held.has('arrowleft')||held.has('left'))dirs.x-=1;
  if(held.has('d')||held.has('arrowright')||held.has('right'))dirs.x+=1;
  const norm=Math.hypot(dirs.x,dirs.y)||1;const speed=3.25*dt;
  if(dirs.x)player.facing=Math.sign(dirs.x);
  const px=player.x,py=player.y;
  movePlayer(player,dirs.x/norm*speed,dirs.y/norm*speed,currentWorld());
  walking=Math.hypot(player.x-px,player.y-py)>.001;if(walking)stride+=dt*11;
  camera.x+=(player.x-camera.x)*Math.min(1,dt*7);camera.y+=(player.y-camera.y)*Math.min(1,dt*7);
  checkPrompt();drawWorld();
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)toastLabel.classList.remove('on');}
  requestAnimationFrame(tick);
}

window.addEventListener('keydown',event=>{
  const key=event.key.toLowerCase();if(moveKeys.has(key))event.preventDefault();
  held.add(key);if(key==='e'&&!event.repeat)interact();
});
window.addEventListener('keyup',event=>held.delete(event.key.toLowerCase()));
window.addEventListener('blur',()=>held.clear());
document.querySelectorAll('[data-dir]').forEach(button=>{
  const dir=button.dataset.dir;
  const down=event=>{event.preventDefault();button.setPointerCapture?.(event.pointerId);button.classList.add('held');held.add(dir);};
  const up=event=>{event.preventDefault();button.classList.remove('held');held.delete(dir);};
  button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('lostpointercapture',up);
});
document.querySelector('#touch-action').addEventListener('pointerdown',event=>{event.preventDefault();interact();});
requestAnimationFrame(tick);
+CUSTOMERS[p.id].prices[product()]+') · '+ledger.demand[p.id]+' left':'E · CHECK '+p.name;promptLabel.hidden=false;statusLabel.textContent=p.message;
  }else{
    promptLabel.hidden=true;statusLabel.textContent=indoors?'A roof, four walls, and a radio that owes you nothing.':'Look around. Your place is the one with the busted light.';
  }
}
function interact(){
  if(!indoors && nearPoint(player,OUTSIDE.door)){
    indoors=true;player.x=INSIDE.spawn.x;player.y=INSIDE.spawn.y;camera={x:player.x,y:player.y};placeLabel.textContent='APARTMENT 2B';statusLabel.textContent='Welcome home. Try the radio.';
  }else if(indoors && nearPoint(player,INSIDE.exit)){
    indoors=false;player.x=OUTSIDE.spawn.x;player.y=OUTSIDE.spawn.y;camera={x:player.x,y:player.y};placeLabel.textContent='BELL STREET';statusLabel.textContent='Back on the block.';
  }else if(indoors && nearPoint(player,INSIDE.object)){
    toastLabel.textContent='Static. Then a forecast for somewhere with a better roof.';toastLabel.classList.add('on');toastTimer=2.4;
  }else if(!indoors){const p=OUTSIDE.landmarks.find(p=>nearPoint(player,p));if(p){let message=p.message;if(p.id==='mart'||p.id==='jay'){const result=trade(ledger,p.id==='mart'?'buy':'sell');ledger=result.state;message=result.message;if(result.ok)updateLedger(true);}toastLabel.textContent=message;toastLabel.classList.add('on');toastTimer=2.4;}}
  checkPrompt();
}
function tick(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;frames++;perfElapsed+=dt;
  if(perfElapsed>=.6){const fps=frames/perfElapsed;perfLabel.textContent=`${Math.round(fps)} FPS · ${(1000/fps).toFixed(1)} ms`;frames=0;perfElapsed=0;}
  const dirs={x:0,y:0};
  if(held.has('w')||held.has('arrowup')||held.has('up'))dirs.y-=1;
  if(held.has('s')||held.has('arrowdown')||held.has('down'))dirs.y+=1;
  if(held.has('a')||held.has('arrowleft')||held.has('left'))dirs.x-=1;
  if(held.has('d')||held.has('arrowright')||held.has('right'))dirs.x+=1;
  const norm=Math.hypot(dirs.x,dirs.y)||1;const speed=3.25*dt;
  if(dirs.x)player.facing=Math.sign(dirs.x);
  const px=player.x,py=player.y;
  movePlayer(player,dirs.x/norm*speed,dirs.y/norm*speed,currentWorld());
  walking=Math.hypot(player.x-px,player.y-py)>.001;if(walking)stride+=dt*11;
  camera.x+=(player.x-camera.x)*Math.min(1,dt*7);camera.y+=(player.y-camera.y)*Math.min(1,dt*7);
  checkPrompt();drawWorld();
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)toastLabel.classList.remove('on');}
  requestAnimationFrame(tick);
}

window.addEventListener('keydown',event=>{
  const key=event.key.toLowerCase();if(moveKeys.has(key))event.preventDefault();
  held.add(key);if(key==='e'&&!event.repeat)interact();
});
window.addEventListener('keyup',event=>held.delete(event.key.toLowerCase()));
window.addEventListener('blur',()=>held.clear());
document.querySelectorAll('[data-dir]').forEach(button=>{
  const dir=button.dataset.dir;
  const down=event=>{event.preventDefault();button.setPointerCapture?.(event.pointerId);button.classList.add('held');held.add(dir);};
  const up=event=>{event.preventDefault();button.classList.remove('held');held.delete(dir);};
  button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('lostpointercapture',up);
});
document.querySelector('#touch-action').addEventListener('pointerdown',event=>{event.preventDefault();interact();});
requestAnimationFrame(tick);
+ledger.cash;
  document.querySelector('#stock').textContent='MIX DISCS '+ledger.stock+'/'+RULES.capacity;
  document.querySelector('#goal').textContent=objective(ledger);
  document.querySelector('#save-state').textContent=persist?(save(storage,ledger)?'SAVED':'SESSION ONLY'):'';
}
updateLedger();
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  scale = Math.max(19, Math.min(46, Math.min(w / (w<650?15:23), h / 17)));
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);
resize();

function project(x, y, z = 0) {
  return [canvas.width / 2 + ((x - camera.x) - (y - camera.y)) * scale * 0.72,
    canvas.height * 0.55 + ((x - camera.x) + (y - camera.y)) * scale * 0.39 - z * scale * 0.76];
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
  if(indoors) drawInterior(); else drawStreet();
  drawPlayer();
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
  textAt('ROOMS',4.85,2.15,2.2,'#e1d6b6',9);textAt('NO CREDIT',4.85,2.15,1.75,'#c7ec57',7);
  isoBox(12.5,2.4,4.8,3.7,0,.12,'#44453e','#343834','#30352f');
  isoBox(12.5,2.4,4.8,3.7,.12,1.85,'#8a8976','#62695d','#4b534b');
  facade(12.5,2.4,4.8,3.7,1.85,3,'#8b8874');
  textAt('SPIN CYCLE',14.9,2.53,2,'#c7ec57',8);
  for(let n=0;n<3;n++)isoBox(13.05+n*1.2,4.2,.72,.18,.2,.72,'#c0b9a1','#827f73','#625e53');
  isoBox(13.1,11.7,4.1,3.6,0,.12,'#453f37','#383a33','#32352f');
  isoBox(13.1,11.7,4.1,3.6,.12,1.65,'#986748','#694b3a','#503d32');
  facade(13.1,11.7,4.1,3.6,1.65,3,'#986748');
  isoBox(13.1,15.25,4.1,.46,1.22,.18,'#aa6249','#7b4434','#693a30');
  textAt('MERCY MART',15.15,15.68,1.65,'#e4d4ae',10);
  isoBox(2.1,14,4.8,3.2,0,1.7,'#666960','#686153','#474b43');
  isoBox(3.15,13.94,2.7,.1,.05,1.38,'#979384','#77766a','#6b6d61');
  for(let i=0;i<6;i++)floorTile(3.2+i*.43,13.77,.38,.08,'#8d897b');
  textAt('GARAGE 04 / FOR RENT',4.5,13.65,1.9,'#e4d4ae',8);
  isoBox(9.1,11.5,1.1,.45,0,.4,'#8b7250','#65573e','#514737');
  isoBox(11.7,6.5,.45,.45,0,1.45,'#65807a','#435854','#354642');
  textAt('25¢',11.92,6.96,1.52,'#c7ec57',8);
  // Crates, lamp post, fire escape silhouettes and fence: environmental shape cues only.
  isoBox(8.9,3.4,.9,.72,0,.7,'#93633d','#66442d','#4d392b');
  for(let i=0;i<3;i++)isoBox(7.6+i*.24,4.4,.2,.2,.15,.62,'#424941','#323832','#282d29');
  for(let i=0;i<9;i++){const x=3.5+i*.48;isoBox(x,12.5,.08,.22,.1,.75,'#78674b','#514b3c','#403d34');}
  isoBox(11.6,10.7,.62,.55,0,.82,'#4b554b','#343d36','#29312c');
  textAt('BELL ST.',9.8,10.1,.4,'#ddd5bc',7);
}
function facade(x,y,w,h,height,n,brick){
  for(let i=0;i<n;i++){const xx=x+.36+i*(w-.65)/n;isoBox(xx,y+h-.035,.55,.07,.9,.62,'#536567','#37484a','#263739');isoBox(xx-.05,y+h,.65,.12,.86,.06,'#b7a58b','#7b6e5e','#655747');}
  for(let i=0;i<4;i++){const yy=y+.3+i*(h-.4)/4;isoBox(x+w-.03,yy,.07,.5,.85,.55,'#536567','#37484a','#263739');}
  for(let k=1;k<4;k++){const z=.25+k*height/5;poly([[x,y+h,z],[x+w,y+h,z],[x+w,y+h,z+.018],[x,y+h,z+.018]],'#544b40');}
}
function drawInterior() {
  floorTile(0,0,9,8,'#665c4e');
  for(let i=0;i<6;i++)for(let j=0;j<5;j++)floorTile(.25+i*1.42,.25+j*1.42,1.4,1.4,(i+j)%2?'#695f51':'#716656');
  isoBox(0,0,9,.25,0,1.1,'#978c70','#756951','#625d4e');
  isoBox(0,0,.25,8,0,1.1,'#90846c','#70664f','#5c5849');
  isoBox(8.75,0,.25,8,0,1.1,'#8d826a','#6e634e','#575445');
  isoBox(0,0,9,.25,0,.72,'#706750','#58533f','#4b493b');
  // Unmade mattress, thrift-store table and radio with stacked primitive silhouettes.
  isoBox(1.1,1.35,2.2,1.55,0,.42,'#756c59','#4f4e43','#44483d');
  isoBox(1.27,1.48,1.9,1.3,.42,.13,'#b4a98a','#817a67','#666553');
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

function currentWorld(){return indoors?INSIDE:OUTSIDE;}
function checkPrompt(){
  if(!indoors && nearPoint(player,OUTSIDE.door)){
    promptLabel.innerHTML='<kbd>E</kbd> · GO UP TO YOUR APARTMENT';promptLabel.hidden=false;statusLabel.textContent='The buzzer is held together with tape.';
  }else if(indoors && nearPoint(player,INSIDE.exit)){
    promptLabel.innerHTML='<kbd>E</kbd> · STEP BACK OUTSIDE';promptLabel.hidden=false;statusLabel.textContent='The hallway smells like wet plaster.';
  }else if(indoors && nearPoint(player,INSIDE.object)){
    promptLabel.innerHTML='<kbd>E</kbd> · CHECK THE RADIO';promptLabel.hidden=false;statusLabel.textContent='It still gets one station. Mostly weather.';
  }else if(!indoors && OUTSIDE.landmarks.some(p=>nearPoint(player,p))){
    const p=OUTSIDE.landmarks.find(p=>nearPoint(player,p));promptLabel.textContent='E · CHECK '+p.name;promptLabel.hidden=false;statusLabel.textContent=p.message;
  }else{
    promptLabel.hidden=true;statusLabel.textContent=indoors?'A roof, four walls, and a radio that owes you nothing.':'Look around. Your place is the one with the busted light.';
  }
}
function interact(){
  if(!indoors && nearPoint(player,OUTSIDE.door)){
    indoors=true;player.x=INSIDE.spawn.x;player.y=INSIDE.spawn.y;camera={x:player.x,y:player.y};placeLabel.textContent='APARTMENT 2B';statusLabel.textContent='Welcome home. Try the radio.';
  }else if(indoors && nearPoint(player,INSIDE.exit)){
    indoors=false;player.x=OUTSIDE.spawn.x;player.y=OUTSIDE.spawn.y;camera={x:player.x,y:player.y};placeLabel.textContent='BELL STREET';statusLabel.textContent='Back on the block.';
  }else if(indoors && nearPoint(player,INSIDE.object)){
    toastLabel.textContent='Static. Then a forecast for somewhere with a better roof.';toastLabel.classList.add('on');toastTimer=2.4;
  }else if(!indoors){const p=OUTSIDE.landmarks.find(p=>nearPoint(player,p));if(p){toastLabel.textContent=p.message;toastLabel.classList.add('on');toastTimer=2.4;}}
  checkPrompt();
}
function tick(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;frames++;perfElapsed+=dt;
  if(perfElapsed>=.6){const fps=frames/perfElapsed;perfLabel.textContent=`${Math.round(fps)} FPS · ${(1000/fps).toFixed(1)} ms`;frames=0;perfElapsed=0;}
  const dirs={x:0,y:0};
  if(held.has('w')||held.has('arrowup')||held.has('up'))dirs.y-=1;
  if(held.has('s')||held.has('arrowdown')||held.has('down'))dirs.y+=1;
  if(held.has('a')||held.has('arrowleft')||held.has('left'))dirs.x-=1;
  if(held.has('d')||held.has('arrowright')||held.has('right'))dirs.x+=1;
  const norm=Math.hypot(dirs.x,dirs.y)||1;const speed=3.25*dt;
  if(dirs.x)player.facing=Math.sign(dirs.x);
  const px=player.x,py=player.y;
  movePlayer(player,dirs.x/norm*speed,dirs.y/norm*speed,currentWorld());
  walking=Math.hypot(player.x-px,player.y-py)>.001;if(walking)stride+=dt*11;
  camera.x+=(player.x-camera.x)*Math.min(1,dt*7);camera.y+=(player.y-camera.y)*Math.min(1,dt*7);
  checkPrompt();drawWorld();
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)toastLabel.classList.remove('on');}
  requestAnimationFrame(tick);
}

window.addEventListener('keydown',event=>{
  const key=event.key.toLowerCase();if(moveKeys.has(key))event.preventDefault();
  held.add(key);if(key==='e'&&!event.repeat)interact();
});
window.addEventListener('keyup',event=>held.delete(event.key.toLowerCase()));
window.addEventListener('blur',()=>held.clear());
document.querySelectorAll('[data-dir]').forEach(button=>{
  const dir=button.dataset.dir;
  const down=event=>{event.preventDefault();button.setPointerCapture?.(event.pointerId);button.classList.add('held');held.add(dir);};
  const up=event=>{event.preventDefault();button.classList.remove('held');held.delete(dir);};
  button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('lostpointercapture',up);
});
document.querySelector('#touch-action').addEventListener('pointerdown',event=>{event.preventDefault();interact();});
requestAnimationFrame(tick);
