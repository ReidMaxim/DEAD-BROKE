import { WORLD, OUTSIDE, INSIDE, movePlayer, nearPoint } from './world.js';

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
let camera = { x: player.x, y: player.y };
let scale = 38;
let last = performance.now();
let frames = 0;
let perfElapsed = 0;
let toastTimer = 0;
const moveKeys = new Set(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright']);
const rand = n => { const x = Math.sin(n * 127.1 + 41.7) * 43758.5453; return x - Math.floor(x); };

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  scale = Math.max(24, Math.min(46, Math.min(w / 26, h / 17)));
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
  const roads=[['#4d5148',0,0,WORLD.width,WORLD.height],['#363a35',0,7.45,WORLD.width,3.5],['#42463d',0,0,20,18]];
  roads.forEach(([color,x,y,w,h])=>floorTile(x,y,w,h,color));
  // One recognizable block: cracked lane, curb paint, crosswalk and a modest strip of shops.
  for(let i=0;i<8;i++){
    const x=0.5+i*2.55;floorTile(x,8.93,1.2,.08,'#d4c79d');
    if(i%2===0){floorTile(x+0.5,7.18,.08,.18,'#d6c99e');floorTile(x+1.9,7.18,.08,.18,'#d6c99e');}
  }
  floorTile(0,6.25,20,.42,'#77786d');floorTile(0,10.95,20,.42,'#77786d');
  for(let i=0;i<12;i++){const x=rand(i+2)*20,y=rand(i+27)*18;poly([[x,y],[x+.08,y-.05],[x+.5,y+.12],[x+.44,y+.18]],'#292d29');}
  // Soft building shadows
  isoBox(2.2,2.1,5.1,4.1,0,.12,'#454139','#393b35','#30332e');
  isoBox(2.2,2.1,5.1,4.1,.12,2.1,'#9a775d','#715743','#564839');
  floorTile(4.55,2.04,1.2,.08,'#252723');
  isoBox(3.05,1.99,.35,.12,.4,.7,'#464943','#353a36','#303530');
  isoBox(5.8,1.99,.7,.12,.5,.48,'#39463e','#28332d','#202a25');
  // A broad amber entry panel on the south-facing wall guides the player toward the apartment.
  isoBox(4.35,6.13,1.05,.13,.06,1.75,'#b47a4f','#754d38','#3c342b');
  textAt('ROOMS',4.85,2.15,2.2,'#e1d6b6',9);textAt('NO CREDIT',4.85,2.15,1.75,'#c7ec57',7);
  isoBox(12.5,2.4,4.8,3.7,0,.12,'#44453e','#343834','#30352f');
  isoBox(12.5,2.4,4.8,3.7,.12,1.85,'#8a8976','#62695d','#4b534b');
  textAt('SPIN CYCLE',14.9,2.53,2,'#c7ec57',8);
  for(let n=0;n<3;n++)isoBox(13.05+n*1.2,4.2,.72,.18,.2,.72,'#c0b9a1','#827f73','#625e53');
  isoBox(13.1,11.7,4.1,3.6,0,.12,'#453f37','#383a33','#32352f');
  isoBox(13.1,11.7,4.1,3.6,.12,1.65,'#986748','#694b3a','#503d32');
  textAt('MART',15.15,11.83,1.78,'#e4d4ae',9);
  // Crates, lamp post, fire escape silhouettes and fence: environmental shape cues only.
  isoBox(8.9,3.4,.9,.72,0,.7,'#93633d','#66442d','#4d392b');
  for(let i=0;i<3;i++)isoBox(7.6+i*.24,4.4,.2,.2,.15,.62,'#424941','#323832','#282d29');
  for(let i=0;i<9;i++){const x=3.5+i*.48;isoBox(x,12.5,.08,.22,.1,.75,'#78674b','#514b3c','#403d34');}
  isoBox(11.6,10.7,.62,.55,0,.82,'#4b554b','#343d36','#29312c');
  textAt('BELL ST.',9.8,10.1,.4,'#ddd5bc',7);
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
  // Taped window and stained wall patches
  isoBox(3.45,.2,1.3,.09,.55,.95,'#a99d76','#77735e','#595c4e');
  isoBox(3.56,.16,1.05,.1,.75,.65,'#526970','#3c5052','#334341');
  textAt('RENT DUE',4.45,1.05,1.15,'#e26b42',7);
}
function drawPlayer() {
  const bob=Math.sin(performance.now()/115)*.035;
  isoBox(player.x-.23,player.y-.2,player.radius*2,player.radius*2,0,.44+bob,'#d9c7a2','#996248','#694638');
  isoBox(player.x-.14,player.y-.18,.28,.12,.46+bob,.14,'#282b25','#1e221e','#191d1a');
}

function currentWorld(){return indoors?INSIDE:OUTSIDE;}
function checkPrompt(){
  if(!indoors && nearPoint(player,OUTSIDE.door)){
    promptLabel.innerHTML='<kbd>E</kbd> · GO UP TO YOUR APARTMENT';promptLabel.hidden=false;statusLabel.textContent='The buzzer is held together with tape.';
  }else if(indoors && nearPoint(player,INSIDE.exit)){
    promptLabel.innerHTML='<kbd>E</kbd> · STEP BACK OUTSIDE';promptLabel.hidden=false;statusLabel.textContent='The hallway smells like wet plaster.';
  }else if(indoors && nearPoint(player,INSIDE.object)){
    promptLabel.innerHTML='<kbd>E</kbd> · CHECK THE RADIO';promptLabel.hidden=false;statusLabel.textContent='It still gets one station. Mostly weather.';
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
  }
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
  movePlayer(player,dirs.x/norm*speed,dirs.y/norm*speed,currentWorld());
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
