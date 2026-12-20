import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.RELIC_PLAYWRIGHT || 'playwright-core');
const root=new URL('../../',import.meta.url);
const fixture=`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<style>
*{box-sizing:border-box}body{background:#101214;color:#e1c899;margin:0;font:15px Georgia,serif}
main{width:min(100%,686px);margin:auto;padding:20px 10px}
article{padding:12px;border:1px solid #5e4d33;background:#17171a}
form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem}
.prop,h2{grid-column:1/-1;margin:0}.prop{display:grid;justify-items:center;min-width:0}
</style><main><article><form><h2>Gallery · Provisioners’ Guild</h2>
<div class=prop><fellowship-market-balance name="left-pan"></fellowship-market-balance></div>
<label>Crates <input type=number value=2 style="max-width:4em"></label>
<button type=reset>Reset allocation</button></form></article></main>
<script src="/market-balance/market-balance.js"></script>`;
const server=createServer(async (req,res)=>{
  const p=req.url.split('?')[0];
  if(p==='/fixture'){res.setHeader('content-type','text/html; charset=utf-8');res.end(fixture);return;}
  const paths=['/market-balance/','/market-balance/market-balance.js'];
  if(!paths.includes(p)){res.statusCode=404;res.end();return;}
  try {
    res.setHeader('content-type',p.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8');
    res.end(await readFile(new URL('.'+p+(p.endsWith('/')?'index.html':''),root)));
  } catch {res.statusCode=500;res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
const url='http://127.0.0.1:'+server.address().port;
const pinit=async(page,path='/fixture')=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    window.changes=[];window.oscillators=0;
    window.addEventListener('change',event=>{if(event.target.localName==='fellowship-market-balance')window.changes.push(event.detail);});
    if(globalThis.OscillatorNode){
      const start=OscillatorNode.prototype.start;
      OscillatorNode.prototype.start=function(...args){window.oscillators++;return start.apply(this,args);};
    }
  });
  await page.goto(url+path);
  const host=page.locator('fellowship-market-balance'), slider=host.getByRole('slider');
  await host.evaluate(el=>Promise.all([...el.shadowRoot.querySelectorAll('img')].map(img=>img.decode())));
  const value=()=>host.evaluate(el=>el.value), changes=()=>page.evaluate(()=>window.changes);
  const artwork=host.locator('.scene');
  const point=async(value)=>{
    const b=await artwork.boundingBox();
    return {x:Math.round(b.x+b.width*(.12925+value*.007415)),y:Math.round(b.y+b.height*.85715)};
  };
  const pan=id=>host.locator(`.pan[data-end=${id}]`);
  const shots=async key=>{
    if(!process.env.RELIC_SHOTS)return;
    await mkdir(process.env.RELIC_SHOTS,{recursive:true});
    await page.screenshot({path:`${process.env.RELIC_SHOTS}/balance-${page.viewportSize().width}-${key}.png`});
  };
  return {host,slider,artwork,point,pan,value,changes,shots,errors};
};
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:920,height:690}});
  const t=await pinit(page);await t.shots('grid-neutral');
  assert.equal(Math.round((await t.host.boundingBox()).width),640);
  assert.equal((await t.slider.boundingBox()).height,44);
  const left=await t.pan('left').boundingBox(), right=await t.pan('right').boundingBox();
  assert.equal(Math.round(left.y),Math.round(right.y));
  const b0=await t.host.locator('.body').boundingBox();
  const from=await t.point(50), to=await t.point(82);
  const hit=await page.evaluate(({x,y})=>{
    const el=document.querySelector('fellowship-market-balance').shadowRoot.elementFromPoint(x,y);
    return el?.type;
  },from);
  assert.equal(hit,'range','Visible brass knob centre must hit the actual range');
  await page.mouse.move(from.x,from.y);await page.mouse.down();
  await page.mouse.move(to.x,to.y,{steps:16});
  assert.equal(await t.value(),50,'Preview must not alter form value');
  assert.equal(await page.locator('form').evaluate(f=>new FormData(f).get('left-pan')),'50');
  assert.equal((await t.changes()).length,0);
  assert.equal(await t.slider.getAttribute('aria-valuetext'),'Left 82 percent, right 18 percent');
  await page.mouse.up();
  assert.equal(await t.value(),82);
  assert.deepEqual(await t.changes(),[{value:82,previous:50,left:82,right:18}]);
  await page.waitForFunction(()=>document.querySelector('fellowship-market-balance').shadowRoot.querySelector('.scene').style.getPropertyValue('--angle')==='-8.000deg');
  assert.ok((await t.pan('left').boundingBox()).y>left.y+18);
  assert.ok((await t.pan('right').boundingBox()).y<right.y-18);
  assert.deepEqual(await t.host.locator('.body').boundingBox(),b0,'The body should not move with its loads');
  await t.shots('grid-load');
  const high=await t.point(65), low=await t.point(16);
  await page.mouse.move(high.x,high.y);await page.mouse.down();await page.mouse.move(low.x,low.y,{steps:5});
  await page.keyboard.press('Escape');await page.mouse.up();
  assert.equal(await t.value(),82);assert.equal((await t.changes()).length,1);
  await t.slider.focus();
  await page.keyboard.press('Home');assert.equal(await t.value(),0);
  await page.keyboard.press('ArrowRight');assert.equal(await t.value(),1);
  await page.keyboard.press('End');assert.equal(await t.value(),100);
  assert.equal((await t.changes()).length,4);
  await page.getByRole('button',{name:'Reset allocation'}).click();
  assert.equal(await t.value(),50);
  assert.equal((await t.changes()).length,4);
  await t.host.evaluate(el=>{el.value=23;el.disabled=true;});
  assert.equal(await t.slider.isDisabled(),true);
  assert.equal(await t.value(),23);
  assert.equal((await t.changes()).length,4);
  assert.deepEqual(t.errors,[]);
  await page.close();
  const standalone=await browser.newPage({viewport:{width:820,height:650}});
  const demo=await pinit(standalone,'/market-balance/');
  await standalone.getByRole('button',{name:'Sound off'}).click();
  const twenty=await demo.point(20);
  await standalone.mouse.click(twenty.x,twenty.y);
  assert.equal(await demo.value(),20);
  await standalone.waitForFunction(()=>window.oscillators===3);
  await demo.shots('standalone');
  assert.deepEqual(demo.errors,[]);
  await standalone.close();
  for(const width of [320,390]){
    const phone=await browser.newPage({viewport:{width,height:690},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const t=await pinit(phone);await t.shots('grid-touch');
    const from=await t.point(50), to=await t.point(72);
    const client=await phone.context().newCDPSession(phone);
    const touch=(type,point)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
    assert.ok((await t.slider.boundingBox()).height>=44);
    await touch('touchStart',from);
    for(let i=1;i<=8;i++)await touch('touchMove',{x:Math.round(from.x+(to.x-from.x)*i/8),y:from.y});
    assert.equal(await t.value(),50);
    await touch('touchEnd',null);
    assert.equal(await t.value(),72);
    assert.equal(await t.artwork.evaluate(el=>el.style.getPropertyValue('--angle')),'-5.500deg');
    await touch('touchStart',to);await touch('touchMove',from);await touch('touchCancel',null);
    assert.equal(await t.value(),72);
    const zero=await t.point(0);
    await phone.touchscreen.tap(zero.x,zero.y);
    assert.equal(await t.value(),0);
    assert.equal((await t.changes()).length,2);
    assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
    assert.deepEqual(t.errors,[]);
    await phone.close();
  }
  console.log('Market Balance: 640px gallery grid, live physical linkage, actual pin/rail, native keyboard, touch 320/390, reduced motion, form, cancellation and audio passed.');
} finally {await browser?.close();server.close();}
