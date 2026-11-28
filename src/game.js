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
  const b=[x+w,y,z], c=[x+w,y+h,z], d=[x,y+h,z];
  const ah=[x,y,z+height], bh=[x+w,y,z+height], ch=[x+w,y+h,z+height], dh=[x,y+h,z+height];
  poly([b,c,ch,bh],sideA,'#252723',Math.max(1,scale*.025));
  poly([d,c,ch,dh],sideB,'#252723',Math.max(1,scale*.025));
  poly([ah,bh,ch,dh],top,'#252723',Math.max(1,scale*.025));
}
function floorTile(x,y,w,h,color) { poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],color); }
function textAt(text,x,y,z,color='#e5dfc8',size=10) {
  const [sx,sy]=project(x,y,z);ctx.save();ctx.translate(Math.round(sx),Math.round(sy));ctx.scale(1,.82);ctx.textAlign='center';ctx.font=`900 ${size}px ui-monospace,Consolas,monospace`;ctx.lineJoin='round';ctx.lineWidth=Math.max(2,size*.24);ctx.strokeStyle='#171b17';ctx.strokeText(text,0,0);ctx.fillStyle=color;ctx.fillText(text,0,0);ctx.restore();
}
function groundShadow(x,y,rx,ry,opacity=.22){
  const [sx,sy]=project(x,y);ctx.save();ctx.fillStyle=`rgba(10,12,10,${opacity})`;ctx.beginPath();ctx.ellipse(sx,sy+scale*.04,Math.max(1,rx*scale*.72),Math.max(1,ry*scale*.4),0,0,Math.PI*2);ctx.fill();ctx.restore();
}
function worldLine(points,color,width=1,alpha=1){
  ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();points.forEach((p,i)=>{const [x,y]=project(p[0],p[1],p[2]||0);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();ctx.restore();
}
function depthPass(items){items.sort((a,b)=>a.depth-b.depth||a.order-b.order);for(const item of items)item.draw();}
function drawWorld() {
  ctx.fillStyle=indoors?'#322f28':'#586052';ctx.fillRect(0,0,canvas.width,canvas.height);
  if(inGarage) drawGarage();else if(indoors) drawInterior(); else drawStreet();
  if(!indoors){ctx.fillStyle='rgba(17,24,58,'+shade(minute)+')';ctx.fillRect(0,0,canvas.width,canvas.height);}
  // Subtle screen-space vignette, no external textures.
  const v=ctx.createRadialGradient(canvas.width*.5,canvas.height*.53,Math.min(canvas.width,canvas.height)*.28,canvas.width*.5,canvas.height*.53,Math.max(canvas.width,canvas.height)*.73);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(19,16,12,.30)');ctx.fillStyle=v;ctx.fillRect(0,0,canvas.width,canvas.height);
}
function drawStreet() {
  floorTile(0,0,WORLD.width,WORLD.height,'#565c50');
  // A clear lane and broad concrete walks separate movement space from frontage.
  floorTile(0,7.45,WORLD.width,3.5,'#343a37');
  floorTile(0,6.25,WORLD.width,.42,'#888879');floorTile(0,10.95,WORLD.width,.42,'#888879');
  floorTile(0,6.69,WORLD.width,.74,'#74766b');floorTile(0,11.37,WORLD.width,.5,'#717267');
  for(let i=0;i<20;i++){
    floorTile(i,6.72,.97,.68,i%3===0?'#888678':i%2?'#77796e':'#818174');
    floorTile(i,11.38,.97,.43,i%4===0?'#817d70':i%2?'#706f64':'#77766a');
    if(i%2===0)worldLine([[i,7.34,.015],[i+.94,7.34,.015]],'#54564d',.75,.55);
  }
  for(let i=0;i<8;i++)floorTile(.5+i*2.55,8.92,1.2,.095,'#d1c28d');
  for(let i=0;i<6;i++)floorTile(10.55+i*.22,7.55,.12,3.2,'#bab39b');
  for(let i=0;i<5;i++)floorTile(13.2+i*.78,16.85,.04,.72,'#a49b81');
  // Asphalt seams, patched potholes, storm drains and curb chips use fixed seeds.
  for(let i=0;i<30;i++){const x=rand(70+i)*20,y=7.55+rand(120+i)*3.1;floorTile(x,y,.12+rand(i)*.26,.045,'#555951');}
  for(let i=0;i<9;i++){const x=.7+rand(i+300)*18.5,y=7.65+rand(i+400)*2.9;worldLine([[x,y,0],[x+.18,y-.09,0],[x+.28,y+.03,0],[x+.52,y+.12,0]],'#222a28',1,.7);}
  floorTile(1.45,7.12,.44,.035,'#262d2a');for(let i=0;i<5;i++)floorTile(1.48+i*.08,7.12,.025,.21,'#899083');
  groundShadow(9.95,9.15,1.6,.62,.28);floorTile(9.5,8.9,.9,.08,'#8c8774');floorTile(9.5,9.65,.9,.08,'#6b6c62');
  // Faded curb arrows and torn handbill scraps, placed deterministically.
  for(let i=0;i<10;i++){const x=rand(480+i)*19,y=i%2?6.91:11.51;poly([[x,y],[x+.19,y+.01],[x+.15,y+.08],[x-.02,y+.06]],i%3?'#c8b99a':'#b35d46');}
  const actors=[];let order=0;const add=(depth,draw)=>actors.push({depth,draw,order:order++});
  add(10.98,drawApartment);add(21.0,drawLaundry);add(30.48,drawMart);add(18.55,drawGarageExterior);
  add(12.7,drawBench);add(19.0,drawPayphone);add(12.9,drawStreetProps);
  for(const p of people.filter(p=>Object.hasOwn(CUSTOMERS,p.id)))add(p.x+p.y+.02,()=>drawCharacter(p,false));
  add(player.x+player.y+.03,()=>drawCharacter(player,true));
  depthPass(actors);
  textAt('BELL ST.',9.8,10.1,.4,'#eee0b8',8);
}
function facade(x,y,w,h,height,n,brick='#92745e'){
  for(let row=0;row<5;row++){
    const z=.2+row*height/5;worldLine([[x,y+h,z],[x+w,y+h,z]],row%2?'#443e38':'#c3a280',Math.max(1,scale*.025),row===0?.34:.18);
  }
  for(let i=0;i<n;i++){
    const xx=x+.34+i*(w-.68)/n,ww=Math.min(.72,(w-.7)/n*.66),zz=.82+(i%2)*.34;
    groundShadow(xx+ww/2,y+h-.1,.44,.17,.12);
    isoBox(xx-.06,y+h-.04,ww+.12,.16,zz-.09,.76,'#433c35','#302f2a','#292c28');
    isoBox(xx,y+h-.12,ww,.12,zz,.57,i%3===0?'#577c7e':'#4d7177','#35565a','#273f43');
    worldLine([[xx+.09,y+h-.135,zz+.42],[xx+ww-.08,y+h-.135,zz+.42]],'#9bb9ad',Math.max(1,scale*.04),.8);
    isoBox(xx-.08,y+h-.17,ww+.16,.22,zz+.58,.08,'#c9b99b','#817560','#635d50');
    if(i%2===0)isoBox(xx-.11,y+h-.19,.07,.2,zz-.03,.63,'#77513e','#533e32','#40372e');
  }
  for(let i=0;i<4;i++){const yy=y+.28+i*(h-.38)/4;isoBox(x+w-.04,yy,.1,.55,.82,.58,'#577b7a','#365251','#263b3b');}
}
function drawApartment(){
  groundShadow(4.75,6.05,3.6,2.2,.3);
  isoBox(2.08,2.02,5.32,4.28,0,.16,'#b1a58c','#847963','#625d4d');
  isoBox(2.2,2.1,5.1,4.1,.12,2.1,'#a17659','#715343','#56483a');
  facade(2.2,2.1,5.1,4.1,2.1,4,'#a17659');
  // A fire escape, window AC, rusted sills and postered entry make this a specific old walk-up.
  for(let row=0;row<2;row++)for(let col=0;col<2;col++)isoBox(2.38+col*2.55,2.25+row*1.76,2.22,1.48,.4+row*.82,.045,'#55473a','#443c33','#34332d');
  for(let i=0;i<8;i++){
    const xx=2.55+i*.58;worldLine([[xx,2.13,1.52],[xx,2.1,1.95],[xx+.28,2.1,1.95]],'#514940',Math.max(1,scale*.04),.8);
  }
  for(let i=0;i<5;i++){const z=.64+i*.36;worldLine([[2.2,6.25,z],[7.29,6.25,z]],'#54473c',1,.42);}
  isoBox(2.42,2.03,.96,.13,.34,.46,'#4b4b43','#343832','#282e2b');
  worldLine([[2.6,2,.82],[3.22,2,.82]],'#d0ad71',2,.65);
  // Stooped entrance with amber security light, cracked stone steps and an original brass key plate.
  isoBox(4.24,6.18,1.34,.38,0,.2,'#a99d85','#766e5f','#55564c');
  isoBox(4.38,6.12,1.02,.18,.18,1.64,'#543b31','#382e29','#282a26');
  isoBox(4.47,6.15,.83,.11,.2,1.45,'#ad7048','#764a37','#42382f');
  isoBox(4.15,6.06,1.46,.12,1.83,.22,'#765d3e','#504332','#38362c');
  textAt('2B',4.89,6.18,1.18,'#edd69e',8);
  textAt('NO CREDIT',4.89,6.18,2.18,'#d5e875',7);
  isoBox(3.03,6.12,.35,.18,1.95,.25,'#dbad59','#b06a43','#513a2f');
  // Fire escape ladder and landing silhouette against the brick.
  for(let i=0;i<5;i++)worldLine([[6.62,6.1,.25+i*.42],[6.62,6.1,.64+i*.42]],'#3b4039',2,.9);
  for(let z=.65;z<2.3;z+=.38)worldLine([[6.62,6.1,z],[7.05,6.1,z]],'#4b4b40',1.5,.9);
  // Tiny original wheatpaste layers: local bands, show flyer text, no borrowed marks.
  isoBox(3.55,6.12,.36,.08,1.0,.52,'#d5bf8b','#9b795c','#55473a');textAt('LIVE',3.73,6.1,1.35,'#5d4339',6);
}
function drawLaundry(){
  groundShadow(14.9,6.0,3.4,1.9,.3);
  isoBox(12.38,2.28,5.04,3.94,0,.16,'#abb09b','#788073','#555f56');
  isoBox(12.5,2.4,4.8,3.7,.12,1.85,'#778b81','#52635b','#3f504b');
  facade(12.5,2.4,4.8,3.7,1.85,3,'#778b81');
  isoBox(13.08,6.05,3.58,.18,1.6,.2,'#253b3b','#293b38','#26332e');
  for(let i=0;i<8;i++)isoBox(13.1+i*.45,6.06,.43,.2,1.81,.09,i%2?'#d8be89':'#b7513c',i%2?'#8f7655':'#814233','#3a3930');
  isoBox(13.45,6.1,2.75,.17,1.91,.3,'#254b49','#233a38','#1c2c2b');
  textAt('SPIN CYCLE',14.83,6.11,2.1,'#d3e9be',10);
  for(let n=0;n<3;n++){
    const x=13.03+n*1.22;groundShadow(x+.37,4.5,.55,.24,.2);
    isoBox(x,4.05,.78,.86,.16,.82,'#b6b19b','#77796d','#555d55');
    isoBox(x+.08,4.03,.62,.64,.98,.045,'#343d3a','#29322f','#242a27');
    // bright enamel ring and dark glass drum
    const [sx,sy]=project(x+.39,4.31,1.14);ctx.save();ctx.fillStyle=n===1?'#8bb4ab':'#7e9b96';ctx.strokeStyle='#273331';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(sx,sy,scale*.18,scale*.1,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
  }
  isoBox(16.25,2.45,.68,.15,.65,.7,'#d8bd82','#89714d','#62553e');
  textAt('OPEN LATE',16.58,2.42,1.42,'#c3e09a',7);
}
function drawMart(){
  groundShadow(15.15,15.34,3.0,1.65,.3);
  isoBox(12.98,11.58,4.34,3.74,0,.16,'#b09b79','#81674d','#5e5140');
  isoBox(13.1,11.7,4.1,3.6,.12,1.65,'#ae704f','#754d39','#544338');
  facade(13.1,11.7,4.1,3.6,1.65,3,'#ae704f');
  isoBox(13.04,15.16,4.18,.42,1.21,.19,'#bc5140','#814032','#5c392d');
  for(let i=0;i<8;i++)isoBox(13.1+i*.52,15.16,.51,.42,1.39,.04,i%2?'#d7c59c':'#b95542',i%2?'#927a5b':'#824334','#4b3e34');
  isoBox(13.44,15.13,3.44,.22,1.48,.35,'#29362e','#242e28','#1d2622');
  textAt('MERCY MART',15.15,15.11,1.78,'#e6dcae',10);
  isoBox(13.36,15.0,.95,.12,.38,.95,'#335c59','#234542','#1e3534');
  isoBox(14.57,15.0,.98,.12,.38,.95,'#335c59','#234542','#1e3534');
  worldLine([[13.4,14.94,.93],[14.25,14.94,.93]],'#e1c18c',1.5,.8);
  worldLine([[14.62,14.94,.93],[15.48,14.94,.93]],'#e1c18c',1.5,.8);
  isoBox(15.82,14.92,.62,.15,.08,1.28,'#4c342d','#382a27','#232a26');
  isoBox(12.93,15.58,4.42,.09,.03,.13,'#d0b880','#897850','#5a5242');
  for(let i=0;i<4;i++)isoBox(14.1+i*.72,11.83,.44,.12,.3,.55,i%2?'#6e8c5f':'#d3b066','#4f6148','#3c493a');
  textAt('OPEN',15.15,15.74,1.28,'#d3ec81',7);
}
function drawGarageExterior(){
  groundShadow(4.5,17.1,3.3,1.9,.3);
  isoBox(2.1,14,4.8,3.2,0,1.7,'#77786b','#696052','#464b43');
  // Ribbed roll-up door, concrete lintel, sodium lamp and the posted lease price.
  isoBox(3.08,17.16,2.85,.16,.06,1.37,'#424640','#373d38','#2d332e');
  for(let i=0;i<9;i++)worldLine([[3.18+i*.31,17.13,.14],[3.18+i*.31,17.13,1.32]],'#73766a',1,.75);
  for(let i=0;i<5;i++)worldLine([[3.12,17.13,.28+i*.22],[5.92,17.13,.28+i*.22]],'#252b28',1,.75);
  isoBox(3.15,13.95,2.7,.14,.05,1.38,'#b8a889','#827963','#5d5a4d');
  isoBox(3.38,13.89,2.25,.1,1.48,.37,'#2c3732','#26302c','#202926');
  textAt('GARAGE 04',4.5,13.88,1.73,'#d4e880',9);
  textAt(ledger.upgrades.garage?'LEASED':'FOR RENT · $100',4.5,13.87,1.15,'#e0bb7d',7);
  isoBox(6.1,16.85,.24,.17,1.47,.09,'#dfae50','#b76b3b','#443a2c');
  worldLine([[2.28,14.12,.18],[6.72,14.12,.18]],'#a69f8a',1,.55);
}
function drawBench(){
  groundShadow(9.65,12.0,.9,.32,.22);
  isoBox(9.1,11.5,1.1,.45,0,.4,'#a56845','#694a36','#4b3c31');
  for(let i=0;i<3;i++)worldLine([[9.18+i*.37,11.58,.42],[9.18+i*.37,11.58,.08]],'#302f2a',2,.9);
  worldLine([[9.14,11.55,.31],[10.12,11.55,.31]],'#d0975c',1,.55);
}
function drawPayphone(){
  groundShadow(11.93,7.02,.42,.24,.2);
  isoBox(11.7,6.5,.45,.45,0,1.45,'#557b77','#3e5c59','#293e3c');
  isoBox(11.73,6.48,.42,.14,1.44,.24,'#c7b88f','#89795f','#645d4d');
  isoBox(11.78,6.48,.3,.1,1.39,.68,'#283535','#222c2b','#1c2625');
  textAt('25¢',11.92,6.45,1.91,'#d9ed9a',8);
  worldLine([[12.0,6.45,1.5],[12.12,6.37,1.22],[11.94,6.46,.95]],'#c0b792',1,.8);
  isoBox(11.82,6.36,.08,.09,.76,.26,'#d9cbaa','#8b806d','#615b4e');
}
function drawStreetProps(){
  // Marked crates, trash bins and a patched pole keep the alley side legible.
  groundShadow(9.35,4.1,.8,.35,.2);isoBox(8.9,3.4,.9,.72,0,.7,'#b67643','#815331','#553e30');
  worldLine([[8.96,4.08,.18],[9.73,4.08,.18]],'#d0a36c',1,.7);textAt('FRAGILE',9.35,4.02,.46,'#e1c38a',6);
  for(let i=0;i<3;i++)isoBox(7.55+i*.24,4.42,.2,.2,.12,.62,i===1?'#d8bd84':'#596051','#3d443d','#303630');
  groundShadow(11.91,11.19,.5,.22,.2);isoBox(11.6,10.7,.62,.55,0,.82,'#59695a','#3c4b3f','#29362f');
  isoBox(11.66,10.65,.5,.12,.83,.1,'#c5b58d','#7a705e','#514c42');
  // A lamp and cable posts create vertical scale cues; no collision is added.
  for(const x of [1.1,18.55]){
    groundShadow(x,7.13,.3,.2,.16);isoBox(x-.045,7.0,.09,.09,.08,2.65,'#424941','#323934','#252b28');
    isoBox(x-.18,7.0,.36,.14,2.55,.12,'#d69e4d','#956c40','#5b4934');
    const [sx,sy]=project(x,7.05,2.72);ctx.save();ctx.fillStyle='rgba(241,191,91,.24)';ctx.beginPath();ctx.arc(sx,sy,scale*.42,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  worldLine([[1.1,7.05,2.65],[10,6.45,2.75],[18.55,7.05,2.65]],'#292e29',1,.8);
  worldLine([[1.1,7.05,2.52],[18.55,7.05,2.52]],'#343a34',.7,.8);
  // Fence palings, rusted hinge line and small painted diamond markers.
  for(let i=0;i<9;i++){const x=3.5+i*.48;isoBox(x,12.5,.08,.22,.1,.75,i%2?'#967852':'#756246','#5e503b','#443f34');}
  worldLine([[3.5,12.49,.56],[7.35,12.49,.56]],'#af9569',1,.65);
}
function drawInterior() {
  floorTile(0,0,9,8,'#665c4e');
  for(let i=0;i<6;i++)for(let j=0;j<5;j++)floorTile(.25+i*1.42,.25+j*1.42,1.4,1.4,(i+j)%2?'#746757':'#84735e');
  for(let y=.35;y<7.7;y+=.58)worldLine([[.3,y,.02],[8.7,y,.02]],'#453e35',Math.max(1,scale*.018),.48);
  for(let i=0;i<6;i++)worldLine([[.4+i*1.4,.35,.025],[.4+i*1.4,7.65,.025]],'#baa177',1,.2);
  isoBox(0,0,9,.25,0,1.1,'#978c70','#756951','#625d4e');
  isoBox(0,0,.25,8,0,1.1,'#90846c','#70664f','#5c5849');
  isoBox(8.75,0,.25,8,0,1.1,'#8d826a','#6e634e','#575445');
  isoBox(0,0,9,.25,0,.72,'#706750','#58533f','#4b493b');
  // Exposed plaster, a thrifted mattress and mismatched furniture: the same starter room, now with texture and scale.
  for(let i=0;i<7;i++)worldLine([[.6+i*.31,.25,1.08],[.72+i*.29,.25,.42]],'#544d42',1,.48);
  isoBox(.48,.28,1.1,.12,.62,.23,'#b77749','#79533e','#513e32');textAt('WEST MERCY',1.04,.24,.87,'#e0c28c',6);
  if(ledger.upgrades.bed)isoBox(1.1,1.35,2.2,1.55,0,.28,'#7a553c','#59432e','#493528');
  isoBox(1.1,1.35,2.2,1.55,ledger.upgrades.bed?.28:0,.42,'#756c59','#4f4e43','#44483d');
  isoBox(1.27,1.48,1.9,1.3,ledger.upgrades.bed?.70:.42,.13,'#b8a787','#817a67','#666553');
  isoBox(1.4,1.56,.74,.34,ledger.upgrades.bed?.84:.56,.12,'#c9b99b','#93866e','#756a59');
  for(let i=0;i<4;i++)worldLine([[1.42+i*.43,1.88,.52],[1.54+i*.42,2.63,.52]],'#736a59',1,.55);
  // Furniture and room clutter are drawn once in the depth pass below.
  floorTile(3.0,3.2,2.0,1.4,'#3e3630');floorTile(3.15,3.35,1.7,1.1,'#765d49');
  for(let i=0;i<5;i++)worldLine([[3.22,3.43+i*.17,.02],[4.77,3.43+i*.17,.02]],i===0?'#b2a080':'#9b8060',1,.65);
  // Period furnishings: scattered papers, worn rug, CRT screen and cassette case.
  for(let i=0;i<5;i++){const x=3.2+rand(170+i)*1.2,y=3.4+rand(180+i)*.8;floorTile(x,y,.22,.16,i%2?'#b7aa8e':'#8c826e');}
  isoBox(6.0,4.75,.25,.13,.71,.04,'#ab8b5d','#796449','#594a38');
  // Taped window and stained wall patches
  isoBox(3.45,.2,1.3,.09,.55,.95,'#a99d76','#77735e','#595c4e');
  isoBox(3.56,.16,1.05,.1,.75,.65,'#526970','#3c5052','#334341');
  for(let i=0;i<3;i++)worldLine([[3.65+i*.38,.145,1.02],[3.65+i*.38,.145,1.34]],'#b4c1a0',1,.65);
  textAt('RENT DUE',4.45,1.05,1.15,'#e26b42',7);
  textAt('WKRP 104.7',6.12,4.38,1.55,'#d5c79b',6);
  const items=[
    {depth:2.4,draw:()=>{groundShadow(2.2,2.7,1.2,.52,.25);}},
    {depth:2.4,draw:()=>{isoBox(1,5.1,.7,.7,0,.55,'#ad804a','#7a5735','#574530');textAt('BOOKS',1.36,5.2,.75,'#e0cfaa',5);}},
    {depth:3.7,draw:()=>{isoBox(6.9,1,1.15,.75,0,.45,'#73543b','#51402e','#3b3127');isoBox(7.08,1.12,.72,.57,.45,.55,'#414c46','#303a33','#272e28');isoBox(7.18,1.68,.52,.06,.58,.31,'#a1b598','#526d5e','#445b4e');for(let i=0;i<5;i++)worldLine([[7.16,1.17+i*.08, .63],[7.68,1.17+i*.08,.63]],'#c7d0b5',1,.45);}},
    {depth:5.1,draw:()=>{isoBox(7.6,2.3,.7,1.25,0,.9,'#aaa389','#686b60','#555b51');isoBox(7.62,2.35,.66,.18,.93,.08,'#d1c8a8','#85806e','#5c5c50');}},
    {depth:9.8,draw:()=>{isoBox(5.8,4.25,1.25,.8,0,.7,'#76543e','#563f32','#44362e');isoBox(5.65,4.42,.72,.46,.72,.4,'#383d36','#252d29','#202723');textAt('RADIO',6.02,4.65,1.18,'#c7ec57',6);isoBox(5.86,4.4,.1,.12,1.15,.08,'#d5c69e','#776c56','#50493d');isoBox(6.18,4.4,.1,.12,1.15,.08,'#d5c69e','#776c56','#50493d');}},
    {depth:player.x+player.y+.03,draw:()=>drawCharacter(player,true)}
  ];
  depthPass(items);
}
function drawCharacter(person,isPlayer=false){
  const [sx,sy]=project(person.x,person.y,0),u=scale/38,phase=isPlayer?0:(person.id==='nia'?1.8:person.id==='mo'?3.1:1),walk=isPlayer?walking:false;
  const gait=walk?Math.sin(stride*1.8):Math.sin(performance.now()/680+phase)*.08,bob=walk?Math.abs(Math.sin(stride*1.8))*.035:Math.sin(performance.now()/650+phase)*.012;
  const shirt=isPlayer?'#b86c3e':person.color||'#76839a',dark=isPlayer?'#315144':person.id==='nia'?'#503341':person.id==='mo'?'#344736':'#344050';
  const skin=person.id==='mo'?'#9a694e':'#c58d65',pants=isPlayer?'#293642':person.id==='nia'?'#493544':'#35404a';
  const h=38*1.22,outline='#1d2422',hip=-h*.35,shoulder=-h*.61,headY=-h*.79;
  ctx.save();ctx.translate(Math.round(sx),Math.round(sy));ctx.scale(u,u);
  ctx.fillStyle='rgba(8,11,10,.35)';ctx.beginPath();ctx.ellipse(0,scale*.035/u,scale*.24/u,scale*.105/u,0,0,Math.PI*2);ctx.fill();
  // Offset feet and tapered denim legs give the figure a clear stance at gameplay zoom.
  ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=outline;ctx.lineWidth=3.3;
  ctx.beginPath();ctx.moveTo(-3,hip);ctx.lineTo(-5-gait*4,-h*.12);ctx.moveTo(3,hip);ctx.lineTo(5+gait*4,-h*.12);ctx.stroke();
  ctx.strokeStyle=pants;ctx.lineWidth=2.1;ctx.beginPath();ctx.moveTo(-3,hip);ctx.lineTo(-5-gait*4,-h*.12);ctx.moveTo(3,hip);ctx.lineTo(5+gait*4,-h*.12);ctx.stroke();
  ctx.strokeStyle=outline;ctx.lineWidth=3.4;ctx.beginPath();ctx.moveTo(-5-gait*4,-h*.12);ctx.lineTo(-8-gait*5,-3);ctx.moveTo(5+gait*4,-h*.12);ctx.lineTo(8+gait*5,-3);ctx.stroke();
  ctx.strokeStyle=isPlayer?'#d5c7a3':'#beb69c';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(-5-gait*4,-h*.12);ctx.lineTo(-8-gait*5,-3);ctx.moveTo(5+gait*4,-h*.12);ctx.lineTo(8+gait*5,-3);ctx.stroke();
  // Arms swing opposite the legs. Jacket seams, cuffs and collar use a restrained arcade palette.
  ctx.strokeStyle=outline;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-7,shoulder);ctx.lineTo(-10-gait*4,hip+4);ctx.moveTo(7,shoulder);ctx.lineTo(10+gait*4,hip+4);ctx.stroke();
  ctx.strokeStyle=shirt;ctx.lineWidth=3.8;ctx.beginPath();ctx.moveTo(-7,shoulder);ctx.lineTo(-10-gait*4,hip+4);ctx.moveTo(7,shoulder);ctx.lineTo(10+gait*4,hip+4);ctx.stroke();
  ctx.fillStyle=skin;ctx.beginPath();ctx.arc(-10-gait*4,hip+4,2,0,Math.PI*2);ctx.arc(10+gait*4,hip+4,2,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.moveTo(-7,shoulder+1);ctx.quadraticCurveTo(-8,shoulder-2,-4,shoulder-4);ctx.lineTo(4,shoulder-4);ctx.quadraticCurveTo(8,shoulder-2,7,shoulder+1);ctx.lineTo(6,hip);ctx.lineTo(-6,hip);ctx.closePath();ctx.fillStyle=dark;ctx.fill();ctx.strokeStyle=outline;ctx.lineWidth=1.6;ctx.stroke();
  ctx.beginPath();ctx.moveTo(-2,shoulder-2);ctx.lineTo(0,shoulder+2);ctx.lineTo(2,shoulder-2);ctx.strokeStyle=isPlayer?'#d0b77a':'#d1c49b';ctx.lineWidth=1.2;ctx.stroke();
  ctx.fillStyle=skin;ctx.strokeStyle=outline;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,headY-bob*scale/u,5.1,6.1,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  // Hair and cap silhouettes stay distinct from skin and jacket.
  ctx.fillStyle=person.id==='nia'?'#271f24':person.id==='mo'?'#292c26':'#252b29';ctx.beginPath();ctx.arc(0,headY-2-bob*scale/u,5.2,Math.PI,Math.PI*2);ctx.lineTo(5,headY);ctx.quadraticCurveTo(0,headY-2,-5,headY);ctx.closePath();ctx.fill();
  if(person.id==='nia'){ctx.strokeStyle='#e09c72';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(-4,headY-4);ctx.lineTo(4,headY-4);ctx.stroke();}
  if(person.id==='mo'){ctx.fillStyle='#b65f45';ctx.fillRect(-5,headY-5,10,2);}
  if(isPlayer){ctx.fillStyle='#d2b675';ctx.fillRect(-5,headY-6,10,2);ctx.fillStyle='#c7ec57';ctx.fillRect(3,shoulder+1,2,4);}
  else {ctx.fillStyle='#1b2421';ctx.fillRect(-2,headY,1,1);ctx.fillRect(2,headY,1,1);}
  ctx.restore();
  if(!isPlayer){
    const label=person.name.toUpperCase(),[lx,ly]=project(person.x,person.y,1.38);
    ctx.save();ctx.font=`900 ${Math.max(7,scale*.2)}px ui-monospace,Consolas,monospace`;ctx.textAlign='center';ctx.textBaseline='middle';const width=ctx.measureText(label).width+scale*.16;
    ctx.fillStyle='rgba(18,23,21,.88)';ctx.fillRect(lx-width/2,ly-scale*.13,width,scale*.27);ctx.fillStyle=person.color||'#c7ec57';ctx.fillText(label,lx,ly);ctx.restore();
  }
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

