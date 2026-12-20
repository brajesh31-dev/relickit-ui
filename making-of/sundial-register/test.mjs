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
</style><main><article><form><h2>Gallery · Equinoctial Garden</h2>
<div class=prop><fieldset style="border:0;padding:0;margin:0;min-width:0"><fellowship-sundial-register name="daypart"></fellowship-sundial-register></fieldset></div>
<label>Time zone <input value="Local" style="max-width:4em"></label>
<button type=reset>Reset daypart</button></form></article></main>
<script src="/sundial-register/sundial-register.js"></script>`;
const server=createServer(async(req,res)=>{
  const path=req.url.split('?')[0];
  if(path==='/fixture'){res.setHeader('content-type','text/html; charset=utf-8');res.end(html);return;}
  if(!['/sundial-register/','/sundial-register/sundial-register.js'].includes(path)){res.statusCode=404;res.end();return;}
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
    window.changes=[];window.oscillators=0;
    window.addEventListener('change',e=>{if(e.target.localName==='fellowship-sundial-register')window.changes.push(e.detail);});
    if(globalThis.OscillatorNode){
      const start=OscillatorNode.prototype.start;
      OscillatorNode.prototype.start=function(...args){window.oscillators++;return start.apply(this,args);};
    }
  });
  await page.goto(url+path);
  const host=page.locator('fellowship-sundial-register'), scene=host.locator('.face'), body=host.locator('.dial');
  await host.evaluate(el=>Promise.all([...el.shadowRoot.querySelectorAll('img')].map(i=>i.decode())));
  const radio=id=>host.locator(`input[value=${id}]`);
  const point=async id=>{const b=await radio(id).boundingBox();return {x:Math.round(b.x+b.width*.5),y:Math.round(b.y+b.height*.55)};};
  const hit=async id=>{const p=await point(id);return page.evaluate(({x,y})=>document.querySelector('fellowship-sundial-register').shadowRoot.elementFromPoint(x,y)?.value,p);};
  const value=()=>host.evaluate(el=>el.value);
  const changes=()=>page.evaluate(()=>window.changes);
  const pose=()=>host.locator('polygon').getAttribute('points');
  const waitStation=async i=>{
    const a=(154-i*32)*Math.PI/180;
    const p=[444+1.19*1.78*Math.cos(a)*120,254-1.19*Math.sin(a)*120];
    await page.waitForFunction(([x,y])=>{
      const points=document.querySelector('fellowship-sundial-register').shadowRoot.querySelector('polygon').getAttribute('points').split(' ');
      return points.some(v=>{const [px,py]=v.split(',').map(Number);return Math.abs(py-y)<.03&&Math.abs(Math.abs(px-x)-3.36)<.03;});
    },p);
  };
  const shots=async key=>{
    if(!process.env.RELIC_SHOTS)return;
    await mkdir(process.env.RELIC_SHOTS,{recursive:true});
    await page.screenshot({path:`${process.env.RELIC_SHOTS}/dial-${page.viewportSize().width}-${key}.png`});
  };
  return {host,scene,body,radio,point,hit,value,changes,pose,waitStation,shots,errors};
}
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:900,height:720}});
  const t=await init(page);await t.shots('grid-noon');
  const base=await t.body.boundingBox(), primary=await t.pose();
  assert.equal(Math.round(base.width),640);
  assert.equal(await t.value(),'noon');
  assert.equal(await t.radio('noon').isChecked(),true);
  await t.waitStation(2);
  assert.equal(await t.hit('dawn'),'dawn');
  const dawn=await t.point('dawn');
  await page.mouse.click(dawn.x,dawn.y);
  assert.equal(await t.value(),'dawn');
  assert.equal(await page.locator('form').evaluate(form=>new FormData(form).get('daypart')),'dawn');
  assert.deepEqual(await t.changes(),[{value:'dawn',previous:'noon',daypart:'Dawn',index:0}]);
  await t.waitStation(0);
  assert.notEqual(await t.pose(),primary);
  assert.match(await t.scene.evaluate(el=>getComputedStyle(el.querySelector('.wash')).backgroundImage),/radial-gradient/);
  assert.match(await t.scene.evaluate(el=>el.style.getPropertyValue('--warm')),/hsl\(215/);
  assert.deepEqual(await t.body.boundingBox(),base,'daylight must not move the dial');
  await t.shots('grid-dawn');
  await page.mouse.click(dawn.x,dawn.y);
  assert.equal((await t.changes()).length,1,'Re-selecting a stone is a no-op');
  await t.radio('dawn').focus();await page.keyboard.press('ArrowRight');
  assert.equal(await t.value(),'morning');
  assert.equal(await t.radio('morning').isChecked(),true);
  await t.waitStation(1);
  await t.shots('grid-morning');
  await page.getByRole('button',{name:'Reset daypart'}).click();
  assert.equal(await t.value(),'noon');
  assert.equal((await t.changes()).length,2);
  await t.host.evaluate(el=>{el.value='afternoon';el.closest('fieldset').disabled=true;});
  assert.equal(await t.value(),'afternoon');
  assert.equal(await t.radio('afternoon').isDisabled(),true);
  assert.equal(await page.locator('form').evaluate(form=>new FormData(form).get('daypart')),null);
  assert.deepEqual(t.errors,[]);
  await page.close();
  const standalone=await browser.newPage({viewport:{width:820,height:840}});
  const demo=await init(standalone,'/sundial-register/');
  await standalone.getByRole('button',{name:'Sound off'}).click();
  const dusk=await demo.point('dusk');
  await standalone.mouse.click(dusk.x,dusk.y);
  assert.equal(await demo.value(),'dusk');
  await standalone.waitForFunction(()=>window.oscillators===3);
  await demo.waitStation(4);
  await demo.shots('standalone-dusk');
  assert.deepEqual(demo.errors,[]);
  await standalone.close();
  for(const width of [320,390]){
    const phone=await browser.newPage({viewport:{width,height:690},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const t=await init(phone);
    for(const id of ['dawn','morning','noon','afternoon','dusk']){
      const b=await t.radio(id).boundingBox();
      assert.ok(b.width>=44&&b.height>=44,'All five touch targets are at least 44 CSS pixels in each direction');
      assert.equal(await t.hit(id),id);
    }
    const a=await t.point('afternoon');
    await phone.touchscreen.tap(a.x,a.y);
    assert.equal(await t.value(),'afternoon');
    const phase=(154-3*32)*Math.PI/180;
    const y=(254-1.19*Math.sin(phase)*120).toFixed(2);
    assert.ok((await t.pose()).includes(','+y),'Reduced motion snaps straight to the engraved station');
    assert.equal((await t.changes()).length,1);
    assert.equal(await t.radio('afternoon').isChecked(),true);
    assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
    await t.shots('grid-mobile');
    assert.deepEqual(t.errors,[]);
    await phone.close();
  }
  console.log('Sundial Register: 640px art hits & native keys, calibrated shadow and light change, 320/390px native touch, reduced motion, form and audio passed.');
} finally {await browser?.close();server.close();}
