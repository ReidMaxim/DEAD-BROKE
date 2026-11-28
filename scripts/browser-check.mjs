import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
await mkdir('screenshots',{recursive:true});
const browser=await chromium.launch();
try {
  for(const [name,width,height,touch] of [['desktop',1280,800,false],['mobile',390,844,true]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:4173/');
    await page.waitForFunction(()=>document.querySelector('#perf').textContent.includes('FPS')&&!document.querySelector('#perf').textContent.includes('--'));
    await page.screenshot({path:'screenshots/'+name+'-street.png'});
    assert.equal(await page.locator('#cash').textContent(),'$20');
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
    }
    assert.deepEqual(errors,[]);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    console.log(name+' apartment round trip PASS');
    await page.close();
  }
}finally{await browser.close();}
