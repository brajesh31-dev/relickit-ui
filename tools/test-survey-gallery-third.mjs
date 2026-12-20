import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const names=['archivists-index','market-balance','courier-inlay'];
const base=process.env.BASE_URL?.replace(/\/$/,'')||'http://127.0.0.1:8064';
const server=process.env.BASE_URL?null:spawn('python3',['-m','http.server','8064','--bind','127.0.0.1','--directory',fileURLToPath(new URL('../',import.meta.url))],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<40;i++){try{if((await fetch(base+'/')).ok)break}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 const ctx=await browser.newContext({viewport:{width:1100,height:900},reducedMotion:'reduce',permissions:['clipboard-read','clipboard-write']});
 const desktop=await ctx.newPage();
 const data=await (await fetch(base+'/registry.json')).json();
 assert.equal(new Set(data.items.map(x=>x.name)).size,data.items.length);
 assert.ok(data.items.length>=36);
 assert.equal((await desktop.goto(base+'/gallery/')).status(),200);
 assert.equal(await desktop.locator('.piece').count(),data.items.length);
 const open=async(page,id)=>{
  const card=page.locator('#'+id);await card.scrollIntoViewIfNeeded();
  const el=card.locator('fellowship-'+id);
  await el.evaluate(async e=>{await customElements.whenDefined(e.localName);if(e.ready)await e.ready;});
  assert.equal(await card.evaluate(x=>getComputedStyle(x).gridColumn),'1 / -1');
  return el;
 };
 const a=await open(desktop,names[0]);assert.ok(await a.evaluate(e=>e.getBoundingClientRect().width)>=610);
 const s=await a.getByRole('searchbox').boundingBox();
 await desktop.mouse.click(s.x+s.width*.36,s.y+s.height*.5);await desktop.keyboard.type('glass reeds');await desktop.keyboard.press('Enter');
 assert.equal(await a.evaluate(e=>e.value),'ford');
 const m=await open(desktop,names[1]);assert.ok(await m.evaluate(e=>e.getBoundingClientRect().width)>=610);
 const rail=await m.getByRole('slider').boundingBox();
 await desktop.mouse.click(rail.x+rail.width*.82,rail.y+rail.height*.5);
 assert.ok(await m.evaluate(e=>e.value)>60,'The real calibration rail sets the allocation');
 const courier=await open(desktop,names[2]);assert.ok(await courier.evaluate(e=>e.getBoundingClientRect().width)>=610);
 const stamp=await courier.getByRole('button',{name:'Copy route'}).boundingBox();
 await desktop.mouse.click(stamp.x+stamp.width*.5,stamp.y+stamp.height*.5);
 await desktop.waitForFunction(()=>document.querySelector('fellowship-courier-inlay').dataset.state==='copied');
 assert.equal(await desktop.evaluate(()=>navigator.clipboard.readText()),'FEN-7K');
 const mobile=await browser.newPage({viewport:{width:390,height:860},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 await mobile.goto(base+'/gallery/');
 const mobileA=await open(mobile,names[0]),row=await mobileA.getByRole('button',{name:/Wind Cairn/}).boundingBox();
 await mobile.touchscreen.tap(row.x+row.width*.55,row.y+row.height*.5);
 assert.equal(await mobileA.evaluate(e=>e.value),'cairn');
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),390);
 console.log('Actual gallery: 36 unique entries, full-width search selection, brass rail click, successful native clipboard write and mobile paper-slip tap.');
}finally{await browser?.close();server?.kill();}
