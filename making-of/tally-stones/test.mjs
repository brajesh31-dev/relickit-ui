import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.RELIC_PLAYWRIGHT||'playwright-core');
const root=new URL('../../',import.meta.url);
const html=`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<style>
*{box-sizing:border-box}body{background:#101214;color:#e1c899;margin:0;font:15px Georgia,serif}
main{width:min(100%,686px);margin:auto;padding:20px 10px}
article{padding:12px;border:1px solid #5e4d33;background:#17171a}
form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem}
.prop,h2{grid-column:1/-1;margin:0}.prop{display:grid;justify-items:center;min-width:0}.prop>fieldset{width:100%}
</style><main><article><form><h2>Gallery · River Exchange</h2>
<div class=prop><fieldset style="border:0;padding:0;margin:0;min-width:0"><fellowship-tally-stones name="tally"></fellowship-tally-stones></fieldset></div>
<label>Parcel <input value="A" style="max-width:4em"></label>
<button type=reset>Reset count</button></form></article></main>
<script src="/tally-stones/tally-stones.js"></script>`;
const server=createServer(async(req,res)=>{
  const path=req.url.split('?')[0];
  if(path==='/fixture'){res.setHeader('content-type','text/html; charset=utf-8');res.end(html);return;}
  if(!['/tally-stones/','/tally-stones/tally-stones.js'].includes(path)){res.statusCode=404;res.end();return;}
  res.setHeader('content-type',path.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8');
  try{res.end(await readFile(new URL('.'+path+(path.endsWith('/')?'index.html':''),root)));}
  catch{res.statusCode=500;res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port;
let browser;
async function init(page,path='/fixture'){
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    window.changes=[];window.hits=0;
    window.addEventListener('change',e=>{if(e.target.localName==='fellowship-tally-stones')window.changes.push(e.detail);});
    if(globalThis.AudioBufferSourceNode){
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){window.hits++;return start.apply(this,args);};
    }
  });
  await page.goto(url+path);
  const host=page.locator('fellowship-tally-stones'), tray=host.locator('.tray'), body=host.locator('.bed');
  const button=id=>host.getByRole('button',{name:id==='plus'?'Add one stone':'Remove one stone'});
  const stone=i=>host.locator(`[data-stone="${i}"]`);
  const point=async id=>{const b=await button(id).boundingBox();return {x:Math.round(b.x+b.width*.5),y:Math.round(b.y+b.height*.5)};};
  const hit=async id=>{const p=await point(id);return page.evaluate(({x,y})=>document.querySelector('fellowship-tally-stones').shadowRoot.elementFromPoint(x,y)?.className,p);};
  const value=()=>host.evaluate(el=>el.value);
  const changes=()=>page.evaluate(()=>window.changes);
  const row=()=>host.locator('.stone[data-seated]').count();
  const waitRest=()=>page.waitForFunction(()=>!document.querySelector('fellowship-tally-stones').shadowRoot.querySelector('.stone[data-lift]'));
  const shots=async key=>{
    if(!process.env.RELIC_SHOTS)return;
    await mkdir(process.env.RELIC_SHOTS,{recursive:true});
    await page.screenshot({path:`${process.env.RELIC_SHOTS}/tally-${page.viewportSize().width}-${key}.png`});
  };
  const click=async id=>{const p=await point(id);await page.mouse.click(p.x,p.y);};
  await host.evaluate(el=>Promise.all([...el.shadowRoot.querySelectorAll('img')].map(i=>i.decode())));
  return {host,tray,body,button,stone,point,hit,value,changes,row,waitRest,shots,click,errors};
}
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:900,height:650}});
  const t=await init(page);await t.shots('empty');
  const base=await t.body.boundingBox(), feed=await t.stone(1).boundingBox();
  assert.equal(Math.round(base.width),640);
  assert.equal(await t.value(),0);
  assert.equal(await t.button('minus').getAttribute('aria-disabled'),'true');
  assert.equal(await t.hit('plus'),'plus');assert.equal(await t.hit('minus'),'minus');
  await t.click('minus');assert.equal((await t.changes()).length,0);
  await t.click('plus');
  assert.equal(await t.value(),1);
  assert.equal(await t.row(),1);
  assert.deepEqual(await t.changes(),[{value:1,previous:0,delta:1}]);
  assert.equal(await page.locator('form').evaluate(form=>new FormData(form).get('tally')),'1');
  assert.equal(await t.stone(1).evaluate(el=>el.getAnimations().length),1);
  await t.waitRest();
  assert.ok((await t.stone(1).boundingBox()).y < feed.y-70,'The actual stone moves between calibrated rows');
  assert.deepEqual(await t.body.boundingBox(),base,'Only the stone and pawl should move');
  await t.shots('one');
  await t.click('minus');await t.waitRest();
  assert.equal(await t.value(),0);
  assert.deepEqual(await t.stone(1).boundingBox(),feed);
  await t.button('plus').focus();
  await page.keyboard.press('Space');await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowUp');await page.keyboard.press('+');
  await page.keyboard.press('Space');await t.waitRest();
  assert.equal(await t.value(),5);assert.equal(await t.row(),5);
  assert.equal((await t.changes()).length,7);
  assert.equal(await t.button('plus').getAttribute('aria-disabled'),'true');
  await t.shots('full');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await t.value(),4);
  assert.deepEqual((await t.changes()).at(-1),{value:4,previous:5,delta:-1});
  await page.getByRole('button',{name:'Reset count'}).click();
  assert.equal(await t.value(),0);
  assert.equal((await t.changes()).length,8);
  await t.host.evaluate(el=>{el.value=2;el.closest('fieldset').disabled=true;});
  assert.equal(await t.value(),2);
  assert.equal(await t.button('plus').isDisabled(),true);
  assert.equal(await page.locator('form').evaluate(form=>new FormData(form).get('tally')),null);
  assert.deepEqual(t.errors,[]);
  await page.close();
  const standalone=await browser.newPage({viewport:{width:820,height:650}});
  const demo=await init(standalone,'/tally-stones/');
  await standalone.getByRole('button',{name:'Sound off'}).click();
  await demo.click('plus');
  await standalone.waitForFunction(()=>window.hits===1);
  assert.equal(await demo.value(),1);
  await demo.waitRest();
  await demo.shots('standalone');
  assert.deepEqual(demo.errors,[]);
  await standalone.close();
  for(const width of [320,390]){
    const phone=await browser.newPage({viewport:{width,height:680},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const t=await init(phone);
    for(const id of ['minus','plus']){
      const b=await t.button(id).boundingBox();
      assert.ok(b.width>=44&&b.height>=44,'Both knobs meet a 44px touch target');
      assert.equal(await t.hit(id),id);
    }
    const plus=await t.point('plus'),minus=await t.point('minus');
    await phone.touchscreen.tap(plus.x,plus.y);
    await phone.touchscreen.tap(plus.x,plus.y);
    assert.equal(await t.value(),2);
    assert.equal(await t.row(),2);
    assert.equal(await t.stone(1).evaluate(el=>el.getAnimations().length),0);
    await t.shots('mobile-snap');
    await phone.touchscreen.tap(minus.x,minus.y);
    assert.equal(await t.value(),1);
    assert.equal((await t.changes()).length,3);
    assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
    assert.deepEqual(t.errors,[]);
    await phone.close();
  }
  console.log('Tally Stones: visible 640px gallery knobs, physical insert/retrieve and pawl, native keys and bounds, 320/390 touch, reduced motion, form and audio passed.');
}finally{await browser?.close();server.close();}
