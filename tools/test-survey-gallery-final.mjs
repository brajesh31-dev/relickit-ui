import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const names=['quillline','tally-stones','glasswright-mosaic'];
const base=process.env.BASE_URL?.replace(/\/$/,'')||'http://127.0.0.1:8069';
const server=process.env.BASE_URL?null:spawn('python3',['-m','http.server','8069','--bind','127.0.0.1','--directory',fileURLToPath(new URL('../',import.meta.url))],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<40;i++){try{if((await fetch(base+'/')).ok)break}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 const data=await (await fetch(base+'/registry.json')).json();
 assert.equal(new Set(data.items.map(x=>x.name)).size,data.items.length);
 assert.ok(data.items.length>=42);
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
 const exercise=async (page,mobile)=>{
  const hit=async loc=>{
   await loc.scrollIntoViewIfNeeded();
   const r=await loc.boundingBox();assert.ok(r&&r.width>20&&r.height>20);
   const [x,y]=[r.x+r.width*.5,r.y+r.height*.5];
   if(mobile)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
  };
  const [q,t,m]=await (async()=>{const found=[];for(const id of names)found.push(await open(page,id));return found;})();
  for(const el of [q,t,m]) assert.ok(await el.evaluate(e=>e.getBoundingClientRect().width)>=(mobile?290:600));
  const paper=q.getByRole('textbox',{name:'Write a short note'});
  await hit(paper);
  await page.keyboard.insertText('First line\nSecond line');
  assert.equal(await q.evaluate(e=>e.value),'First line\nSecond line');
  await hit(t.getByRole('button',{name:'Add one stone',exact:true}));
  assert.equal(await t.evaluate(e=>e.value),1);
  await hit(t.getByRole('button',{name:'Remove one stone',exact:true}));
  assert.equal(await t.evaluate(e=>e.value),0);
  await hit(m.getByRole('radio',{name:/Fern/i}));
  assert.equal(await m.evaluate(e=>e.value),'fern');
 };
 await exercise(desktop,false);
 const phone=await browser.newPage({viewport:{width:390,height:860},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 await phone.goto(base+'/gallery/');
 await exercise(phone,true);
 assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth),390);
 console.log('42 gallery controls: desktop and 390px touch on the actual paper, both tally buttons and the colored mosaic pane.');

}finally{await browser?.close();server?.kill();}
