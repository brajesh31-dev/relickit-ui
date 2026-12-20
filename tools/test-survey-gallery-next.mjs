import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const names=['lamplighter-collar','portage-pins','scribes-folio'];
const base=process.env.BASE_URL?.replace(/\/$/,'')||'http://127.0.0.1:8057';
const server=process.env.BASE_URL?null:spawn('python3',['-m','http.server','8057','--bind','127.0.0.1','--directory',fileURLToPath(new URL('../',import.meta.url))],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<40;i++){try{if((await fetch(base+'/')).ok)break}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 const desktop=await browser.newPage({viewport:{width:1100,height:900},reducedMotion:'reduce'});
 const data=await (await fetch(base+'/registry.json')).json();
 assert.equal(new Set(data.items.map(i=>i.name)).size,data.items.length);
 assert.ok(data.items.length>=33);
 await desktop.goto(base+'/gallery/');
 assert.equal(await desktop.locator('.piece').count(),data.items.length);
 const open=async(page,id)=>{
  const card=page.locator('#'+id);await card.scrollIntoViewIfNeeded();
  const el=card.locator('fellowship-'+id);
  await el.evaluate(async e=>{await customElements.whenDefined(e.localName);if(e.ready)await e.ready;});
  assert.equal(await card.evaluate(c=>getComputedStyle(c).gridColumn),'1 / -1');
  return el;
 };
 const p=await open(desktop,names[0]);
 assert.ok(await p.evaluate(e=>e.getBoundingClientRect().width)>=610);
 const l=await p.locator('.stage').boundingBox();
 await desktop.mouse.click(l.x+l.width*.69,l.y+l.height*.62);
 assert.ok(await p.evaluate(e=>e.value)>38,'The visible lantern collar responds in the real gallery');
 const pins=await open(desktop,names[1]);assert.ok(await pins.evaluate(e=>e.getBoundingClientRect().width)>=610);
 const pin=async id=>{const b=await pins.locator(`button[data-tile="${id}"]`).boundingBox();return [b.x+b.width*.5,b.y+b.height*.23];};
 await desktop.mouse.click(...await pin('alder'));await desktop.mouse.click(...await pin('ford'));
 assert.equal(await pins.evaluate(e=>e.value),'ford,alder,ridge','Two taps on the metal pins reorder the map');
 const folio=await open(desktop,names[2]);assert.ok(await folio.evaluate(e=>e.getBoundingClientRect().width)>=610);
 const stage=await folio.locator('.stage').boundingBox();
 await desktop.mouse.click(stage.x+.865*stage.width,stage.y+.50*stage.height);
 assert.equal(await folio.evaluate(e=>e.value),'tide');
 const phone=await browser.newPage({viewport:{width:390,height:860},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 await phone.goto(base+'/gallery/');
 const mobileFolio=await open(phone,names[2]),b=await mobileFolio.locator('.stage').boundingBox();
 await phone.touchscreen.tap(b.x+b.width*.865,b.y+b.height*.71);
 assert.equal(await mobileFolio.evaluate(e=>e.value),'margin','Tap the visible mobile thumb tab to open a chapter');
 assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth),390);
 console.log('Actual gallery: 33 unique items, full-width props, real collar click, brass pin reorder and mobile chapter tap verified.');
}finally{await browser?.close();server?.kill();}
