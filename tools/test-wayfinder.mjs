import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=process.env.SHOTS || join(tmpdir(),'relickit-wayfinder-test');await mkdir(dir,{recursive:true});
const server=spawn('python3',['-m','http.server','8041','--bind','127.0.0.1','--directory',fileURLToPath(new URL('../',import.meta.url))],{stdio:'ignore'});
let browser;
try{
 const base='http://127.0.0.1:8041';
 for(let i=0;i<40;i++){try{if((await fetch(base+'/')).ok)break}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 const page=await browser.newPage({viewport:{width:1000,height:960}});
 // Optional local visual references are not uploaded as CI artifacts.
 if(process.env.COMPARE_ORIGINALS)for(const id of ['gate','pool','lock']){
  await page.goto(base+'/'+id+'/');
  const prop=page.locator('fellowship-'+id);
  await prop.evaluate(async el=>{if(el.ready)await el.ready;});
  await prop.screenshot({path:dir+'/reference-'+id+'.png'});
 }
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+': '+r.url());});
 await page.addInitScript(()=>{
  window.relicChanges=[];window.audioPhases=[];
  window.addEventListener('change',e=>{if(e.target.localName==='fellowship-wayfinder')window.relicChanges.push(e.detail)});
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...a){window.audioPhases.push(this.buffer?.length);return start.apply(this,a);};
 });
 await page.goto(base+'/wayfinder/');
 const prop=page.locator('fellowship-wayfinder');
 await prop.evaluate(async e=>{await e.ready;await Promise.all([...e.shadowRoot.querySelectorAll('img')].map(i=>i.decode()));});
 const input=prop.getByRole('slider');
 const read=()=>prop.evaluate(el=>el.value);
 const wait=value=>page.waitForFunction(v=>document.querySelector('fellowship-wayfinder').value===v,value);
 assert.equal(await read(),1);
 await page.getByRole('button',{name:'Sound off'}).click();
 await input.press('Home');
 assert.equal(await read(),1,'Value must not move until contact');
 await wait(0);
 assert.equal(await input.getAttribute('aria-valuetext'),'Reed Bridge');
 await page.waitForFunction(()=>window.audioPhases.some(n=>n>60));
 await page.waitForFunction(()=>window.relicChanges.length===1);
 assert.deepEqual(await page.evaluate(()=>window.relicChanges.at(-1)),{kind:'wayfinder',value:0,status:'Reed Bridge'});
 await input.press('End');await input.press('Escape');
 await page.waitForFunction(()=>document.querySelector('fellowship-wayfinder').shadowRoot.querySelector('.needle').style.transform==='rotate(-62deg)');
 assert.deepEqual(await page.evaluate(()=>window.relicChanges.map(e=>e.value)),[0]);
 const box=await input.boundingBox();
 let point=(x,y)=>[box.x+box.width*x,box.y+box.height*y];
 await page.mouse.move(...point(.50,.47));await page.mouse.down();
 await page.mouse.move(...point(.71,.31),{steps:8});await page.mouse.up();await wait(2);
 assert.deepEqual(await page.evaluate(()=>window.relicChanges.map(e=>e.value)),[0,2]);
 // Test the complete transition and final art, including the narrow mobile variant.
 await page.waitForFunction(()=>document.querySelector('fellowship-wayfinder').shadowRoot.querySelector('.needle').style.transform==='rotate(62deg)');
 await page.screenshot({path:dir+'/wayfinder-ford.png'});
 await prop.screenshot({path:dir+'/wayfinder-ford-prop.png'});
 await page.emulateMedia({reducedMotion:'reduce'});
 await input.press('ArrowLeft');assert.equal(await read(),1);
 await prop.evaluate(el=>{const f=document.createElement('form');el.before(f);el.setAttribute('name','route');f.append(el);el.value=2;});
 assert.equal(await page.locator('form').evaluate(f=>new FormData(f).get('route')),'2');
 await page.locator('form').evaluate(f=>f.reset());assert.equal(await read(),1);
 const mobile=await browser.newPage({viewport:{width:390,height:850},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 await mobile.goto(base+'/wayfinder/');
 const m=mobile.locator('fellowship-wayfinder');await m.evaluate(el=>el.ready);
 const slider=m.getByRole('slider');const b=await slider.boundingBox();
 await mobile.touchscreen.tap(b.x+b.width*.70,b.y+b.height*.31);
 assert.equal(await m.evaluate(el=>el.value),2);
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),390);
 await mobile.screenshot({path:dir+'/wayfinder-mobile.png'});
 await mobile.setViewportSize({width:320,height:650});
 await mobile.goto(base+'/wayfinder/?embed=1');
 await m.evaluate(el=>el.ready);
 assert.equal(await mobile.locator('header').isVisible(),false);
 assert.equal(await mobile.locator('footer').isVisible(),false);
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),320);
 assert.deepEqual(errors,[]);
 console.log('Keyboard detent, contact audio, pointer drag, cancel, reduced-motion, form, mobile tap, 390px no overflow passed.');
} finally{await browser?.close();server.kill();}
