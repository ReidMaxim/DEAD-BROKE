import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { freshMarket, MARKET_KEY } from '../src/market.js';
import { mkdir } from 'node:fs/promises';
await mkdir('screenshots',{recursive:true});
const browser=await chromium.launch();
try {
  for(const [name,width,height,touch] of [['desktop',1280,800,false],['mobile',390,844,true]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:4173/');
    await page.waitForFunction(()=>document.querySelector('#perf').textContent.includes('FPS')&&!document.querySelector('#perf').textContent.includes('--'));
    const performanceReadout=await page.locator('#perf').textContent();
    assert.match(performanceReadout,/\d+ FPS · \d+\.\d ms/);
    await page.screenshot({path:'screenshots/'+name+'-street.png'});
    console.log(name+' render readout '+performanceReadout);
    assert.equal(await page.locator('#cash').textContent(),'$20');
    await page.locator('#phone-toggle').click();
    assert.ok(await page.locator('#phone').isVisible());
    await page.locator('[data-phone="contacts"]').click();
    assert.equal(await page.locator('#phone-content article').count(),3);
    const time=await page.locator('#clock').textContent();
    await page.waitForTimeout(700);
    assert.equal(await page.locator('#clock').textContent(),time);
    await page.screenshot({path:'screenshots/'+name+'-phone.png'});
    await page.locator('#phone-close').click();
    assert.equal(await page.locator('#phone').isVisible(),false);
    if(touch){
      const joystick=page.locator('#joystick'),rect=await joystick.boundingBox();
      assert.ok(await joystick.isVisible());
      const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
      const before=await page.locator('#game').getAttribute('data-x');
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+rect.width*.35,y);
      await page.waitForFunction(v=>Number(document.querySelector('#game').dataset.x)>Number(v)+.3,before);
      await page.mouse.up();
      const pos=await page.locator('#game').getAttribute('data-x');
      await page.waitForTimeout(250);
      assert.ok(Math.abs(Number(await page.locator('#game').getAttribute('data-x'))-Number(pos))<.15);
      await page.reload();
      await page.waitForFunction(()=>document.querySelector('#game').dataset.x!==undefined);
      await page.locator('#move-mode').click();
      assert.ok(await page.locator('.pad').isVisible());
      const up=await page.locator('[data-dir="up"]').boundingBox(),down=await page.locator('[data-dir="down"]').boundingBox();
      assert.ok(Math.abs(up.x+up.width/2-down.x-down.width/2)<2);
      await page.screenshot({path:'screenshots/mobile-dpad.png'});
    }
    const move=async(dir,until)=>{
      if(touch){const b=page.locator('[data-dir="'+dir+'"]');const p=await b.boundingBox();await page.mouse.move(p.x+p.width/2,p.y+p.height/2);await page.mouse.down();}
      else await page.keyboard.down({up:'w',down:'s',left:'a',right:'d'}[dir]);
      try{await page.waitForFunction(until,{},{timeout:8000});}finally{if(touch)await page.mouse.up();else await page.keyboard.up({up:'w',down:'s',left:'a',right:'d'}[dir]);}
    };
    const interact=async()=>{if(touch){await page.locator('#touch-action').tap();}else await page.keyboard.press('e');};
    await move('up',()=>!document.querySelector('#prompt').hidden&&document.querySelector('#prompt').textContent.includes('GO UP'));
    await interact();
    await page.waitForFunction(()=>document.querySelector('#place').textContent==='APARTMENT 2B');
    await page.screenshot({path:'screenshots/'+name+'-apartment.png'});
    await interact();
    await page.waitForFunction(()=>document.querySelector('#place').textContent==='BELL STREET');
    if(!touch){
      // Navigate by world coordinates instead of timing alone.
      const go=async(key,axis,target,sign)=>{
        await page.keyboard.down(key);
        try{await page.waitForFunction(({axis,target,sign})=>sign*(Number(document.querySelector('#game').dataset[axis])-target)>=0,{axis,target,sign},{timeout:10000});}
        finally{await page.keyboard.up(key);}
      };
      await go('d','x',10.4,1);
      await go('s','y',16,1);
      await go('d','x',14.9,1);
      await page.waitForFunction(()=>!document.querySelector('#prompt').hidden&&document.querySelector('#prompt').textContent.includes('BUY'));
      await interact();assert.equal(await page.locator('#cash').textContent(),'$5');
      assert.match(await page.locator('#stock').textContent(),/BAG 3\/6/);
      await page.reload();await page.waitForFunction(()=>document.querySelector('#cash').textContent==='$5');
      assert.match(await page.locator('#stock').textContent(),/BAG 3\/6/);
      // Seed a valid late-game save to exercise the garage UI separately from the full economy loop.
      const fixture=freshMarket();fixture.revenue=200;fixture.cash=120;fixture.spent=100;fixture.upgrades.garage=true;
      await page.evaluate(({key,state})=>localStorage.setItem(key,JSON.stringify(state)),{key:MARKET_KEY,state:fixture});
      await page.reload();await page.waitForFunction(()=>document.querySelector('#cash').textContent==='$120');
      await go('d','x',8.5,1);await go('s','y',13.65,1);await go('a','x',4.8,-1);
      await page.waitForFunction(()=>!document.querySelector('#prompt').hidden&&document.querySelector('#prompt').textContent.includes('ENTER GARAGE'));
      await interact();await page.waitForFunction(()=>document.querySelector('#place').textContent==='GARAGE 04');
      await page.locator('[data-work="craft"]').click();assert.equal(await page.locator('#cash').textContent(),'$117');
      assert.match(await page.locator('#shelf').textContent(),/SHELF 1\/24/);
      await page.locator('#product').selectOption('zine');
      await page.locator('[data-work="withdraw"]').click();assert.match(await page.locator('#stock').textContent(),/BAG 1\/6/);
      await page.locator('[data-work="deposit"]').click();assert.match(await page.locator('#shelf').textContent(),/SHELF 1\/24/);
      await page.locator('[data-work="hire"]').click();assert.equal(await page.locator('#cash').textContent(),'$87');
      await page.locator('[data-work="shift"]').click();assert.match(await page.locator('#crew-status').textContent(),/PAUSED/);
      await page.screenshot({path:'screenshots/'+name+'-garage.png'});
      await interact();await page.waitForFunction(()=>document.querySelector('#place').textContent==='BELL STREET');
      await page.reload();await page.waitForFunction(()=>document.querySelector('#cash').textContent==='$87');
      const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),MARKET_KEY);
      assert.equal(saved.crew.stock.zine,1);assert.equal(saved.crew.hired,true);assert.equal(saved.crew.active,false);
    }
    assert.deepEqual(errors,[]);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    console.log(name+' apartment round trip PASS');
    await page.close();
  }
}finally{await browser.close();}

