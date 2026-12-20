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
main{width:min(100%,740px);margin:auto;padding:20px 10px}
article{padding:12px;border:1px solid #5e4d33;background:#17171a}
form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem}
prop,h2{grid-column:1/-1;margin:0}prop{display:grid;justify-items:center;min-width:0}
</style><main><article><form><h2>Gallery · Cartographer’s table</h2>
<prop><fellowship-portage-pins name=route></fellowship-portage-pins></prop>
<label>Party size <input type=number value=2 style="max-width:4em"></label>
<button type=reset>Reset route</button></form></article></main>
<script src="/portage-pins/portage-pins.js"></script>`;
const server=createServer(async (req,res)=>{
  const p=req.url.split('?')[0];
  if(p==='/fixture'){res.setHeader('content-type','text/html');res.end(fixture);return;}
  const paths=['/portage-pins/','/portage-pins/portage-pins.js'];
  if(!paths.includes(p)){res.statusCode=404;res.end();return;}
  try {
    res.setHeader('content-type',p.endsWith('.js')?'text/javascript':'text/html');
    res.end(await readFile(new URL('.'+p+(p.endsWith('/')?'index.html':''),root)));
  } catch {res.statusCode=500;res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
const url='http://127.0.0.1:'+server.address().port;
const pinit=async(page, path='/fixture')=>{
 const errors=[]; page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>{
  window.changes=[];window.oscillators=0;
  window.addEventListener('change',event=>{if(event.target.localName==='fellowship-portage-pins')window.changes.push(event.detail);});
  if (globalThis.OscillatorNode) {
   const start=OscillatorNode.prototype.start;
   OscillatorNode.prototype.start=function(...args){window.oscillators++;return start.apply(this,args);};
  }
 });
 await page.goto(url+path);
 const pins=page.locator('fellowship-portage-pins');
 await pins.evaluate(el=>Promise.all([...el.shadowRoot.querySelectorAll('img')].map(img=>img.decode())));
 const cards=()=>pins.getByRole('button');
 const card=id=>pins.locator('button[data-tile="'+id+'"]');
 const center=async(id, y=.204)=>{const b=await card(id).boundingBox();return {x:Math.round(b.x+b.width*.5),y:Math.round(b.y+b.height*y)};};
 const drag=async(from,to)=>{const a=await center(from), b=typeof to==='string'?await center(to,.5):to;await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:14});await page.mouse.up();};
 const value=()=>pins.evaluate(el=>el.value), changes=()=>page.evaluate(()=>window.changes);
 if(process.env.RELIC_SHOTS) {
  await mkdir(process.env.RELIC_SHOTS,{recursive:true});
  await page.screenshot({path:process.env.RELIC_SHOTS+'/portage-'+(await page.viewportSize()).width+(path==='/portage-pins/'?'-standalone':'-grid')+'.png'});
 }
 return {pins, cards, card, center, drag, value, changes, errors};
};
try {
 browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:['--no-sandbox']});
 const page=await browser.newPage({ viewport:{width:1000,height:800} });
 const t=await pinit(page);
 const box=await t.pins.boundingBox();
 assert.ok(box.width>680);
 assert.equal(Math.floor(box.width),await page.locator('prop').evaluate(e=>Math.floor(e.getBoundingClientRect().width)));
 // Physically grab the brass pin; no synthetic mouse event dispatch.
 await t.drag('alder','ridge');
 assert.equal(await t.value(),'ford,ridge,alder');
 assert.deepEqual(await t.changes(),[{value:'ford,ridge,alder',previous:'alder,ford,ridge',order:['ford','ridge','alder']}]);
 assert.equal(await page.locator('form').evaluate(f=>new FormData(f).get('route')),'ford,ridge,alder');
 assert.deepEqual(await t.cards().evaluateAll(els=>els.map(el=>el.dataset.tile)),['ford','ridge','alder']);
 await t.drag('ford',{x:20,y:740});
 assert.equal(await t.value(),'ford,ridge,alder');
 assert.equal((await t.changes()).length,1);
 await t.card('ford').focus();
 await page.keyboard.press('Space');await page.keyboard.press('End');
 assert.equal(await t.value(),'ford,ridge,alder','Preview cannot write value');
 await page.keyboard.press('Escape');
 assert.equal((await t.changes()).length,1);
 await page.keyboard.press('Enter');await page.keyboard.press('End');await page.keyboard.press('Enter');
 assert.equal(await t.value(),'ridge,alder,ford');
 assert.equal(await t.pins.evaluate(e=>e.shadowRoot.activeElement.dataset.tile),'ford');
 assert.equal((await t.changes()).length,2);
 await page.getByRole('button',{name:'Reset route'}).click();
 assert.equal(await t.value(),'alder,ford,ridge');
 assert.equal((await t.changes()).length,2);
 await t.pins.evaluate(el=>{el.value='ridge,ford,alder';el.disabled=true;});
 assert.equal(await t.value(),'ridge,ford,alder');
 assert.equal(await t.cards().evaluateAll(els=>els.every(e=>e.disabled)),true);
 await t.pins.evaluate(el=>{el.disabled=false;el.value='alder,alder,ridge';});
 assert.equal(await t.value(),'alder,ford,ridge');
 assert.deepEqual(t.errors,[]);
 await page.close();
 const standalone=await browser.newPage({viewport:{width:800,height:650}});
 const demo=await pinit(standalone,'/portage-pins/');
 await standalone.getByRole('button',{name:'Sound off'}).click();
 const c=await demo.center('ridge'), d=await demo.center('alder');
 await standalone.mouse.click(c.x,c.y);await standalone.mouse.click(d.x,d.y);
 assert.equal(await demo.value(),'ridge,alder,ford');
 await standalone.waitForFunction(()=>window.oscillators===5);
 assert.deepEqual(demo.errors,[]);
 await standalone.close();
 for(const width of [320,390]) {
  const phone=await browser.newPage({viewport:{width,height:720},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const t=await pinit(phone);
  const pin=await t.center('alder'), drop=await t.center('ridge',.54);
  const size=await t.card('alder').boundingBox();
  assert.ok(size.width>=44 && size.height>=44);
  const client=await phone.context().newCDPSession(phone);
  const touch=(type,point)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
  await touch('touchStart',pin);
  for(let i=1;i<=8;i++)await touch('touchMove',{x:Math.round(pin.x+(drop.x-pin.x)*i/8),y:Math.round(pin.y+(drop.y-pin.y)*i/8)});
  assert.equal(await t.value(),'alder,ford,ridge');
  await touch('touchEnd',null);
  assert.equal(await t.value(),'ford,ridge,alder');
  const cancel=await t.center('ford');
  await touch('touchStart',cancel);await touch('touchMove',{x:cancel.x+40,y:cancel.y});await touch('touchCancel',null);
  assert.equal(await t.value(),'ford,ridge,alder');
  await phone.touchscreen.tap(cancel.x,cancel.y);
  const last=await t.center('alder');
  await phone.touchscreen.tap(last.x,last.y);
  assert.equal(await t.value(),'ridge,alder,ford');
  assert.equal((await t.changes()).length,2);
  assert.equal(await t.card('ford').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
  assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
  assert.deepEqual(t.errors,[]);
  await phone.close();
 }
 console.log('Portage Pins: gallery-grid mouse, keyboard, touch, audio, form value/reset, cancellation, and reduced motion passed.');
} finally { await browser?.close();server.close(); }
