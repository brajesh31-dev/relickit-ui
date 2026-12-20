import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const names=['signal-pennant','sundial-register','kiln-watch'];
const base=process.env.BASE_URL?.replace(/\/$/,'')||'http://127.0.0.1:8069';
const server=process.env.BASE_URL?null:spawn('python3',['-m','http.server','8069','--bind','127.0.0.1','--directory',fileURLToPath(new URL('../',import.meta.url))],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<40;i++){try{if((await fetch(base+'/')).ok)break}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 const data=await (await fetch(base+'/registry.json')).json();
 assert.equal(new Set(data.items.map(x=>x.name)).size,data.items.length);
 assert.ok(data.items.length>=39);
 const desktop=await browser.newPage({viewport:{width:1100,height:900},reducedMotion:'reduce'});
 assert.equal((await desktop.goto(base+'/gallery/')).status(),200);
 assert.equal(await desktop.locator('.piece').count(),data.items.length);
 const open=async(page,id)=>{
  const card=page.locator('#'+id);await card.scrollIntoViewIfNeeded();
  const el=card.locator('fellowship-'+id);
  await el.evaluate(async e=>{await customElements.whenDefined(e.localName);if(e.ready)await e.ready;});
  assert.equal(await card.evaluate(x=>getComputedStyle(x).gridColumn),'1 / -1');
  return el;
 };
 const p=await open(desktop,names[0]);assert.ok(await p.evaluate(e=>e.getBoundingClientRect().width)>=600);
 const pull=await p.locator('.hint-marker').boundingBox();
 await desktop.mouse.click(pull.x+pull.width*.45,pull.y+pull.height*.45);
 assert.equal(await p.evaluate(e=>e.value),1);
 const s=await open(desktop,names[1]);assert.ok(await s.evaluate(e=>e.getBoundingClientRect().width)>=600);
 const stone=await s.getByRole('radio',{name:/Dusk/i}).boundingBox();
 await desktop.mouse.click(stone.x+stone.width*.50,stone.y+stone.height*.50);
 assert.equal(await s.evaluate(e=>e.value),'dusk');
 const kiln=await open(desktop,names[2]);assert.ok(await kiln.evaluate(e=>e.getBoundingClientRect().width)>=600);
 const rail=await kiln.getByRole('slider').boundingBox();
 await desktop.mouse.click(rail.x+rail.width*.82,rail.y+rail.height*.49);
 assert.ok(await kiln.evaluate(e=>e.value)>65);
 const phone=await browser.newPage({viewport:{width:390,height:860},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 await phone.goto(base+'/gallery/');
 const m=await open(phone,names[0]);
 const target=await m.locator('.hint-marker').boundingBox();
 await phone.touchscreen.tap(target.x+target.width*.4,target.y+target.height*.5);
 assert.equal(await m.evaluate(e=>e.value),1,'A touch activates the visible cord once');
 assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth),390);
 console.log('Actual gallery: 39 controls, full-width props, desktop flag/stone/kiln hits and single mobile flag activation verified.');
}finally{await browser?.close();server?.kill();}
