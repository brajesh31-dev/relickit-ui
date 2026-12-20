import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const names=['wayfinder','field-seal','travel-loom'];
const base=process.env.BASE_URL?.replace(/\/$/,'')||'http://127.0.0.1:8048';
const server=process.env.BASE_URL?null:spawn('python3',['-m','http.server','8048','--bind','127.0.0.1','--directory',fileURLToPath(new URL('../',import.meta.url))],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<40;i++){try{if((await fetch(base+'/')).ok)break}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 const desktop=await browser.newPage({viewport:{width:1100,height:880},reducedMotion:'reduce'});
 const source=await (await fetch(base+'/registry.json')).json();
 assert.equal(new Set(source.items.map(x=>x.name)).size,source.items.length);
 assert.ok(source.items.length>=30);
 assert.deepEqual(names.map(x=>source.items.find(i=>i.name===x)?.files[0]?.path),names.map(n=>n+'/'+n+'.js'));
 assert.equal((await desktop.goto(base+'/gallery/')).status(),200);
 assert.equal(await desktop.locator('.piece').count(),source.items.length);
 let previous=-Infinity;
 for(const n of names){
  const card=desktop.locator('#'+n);
  assert.equal(await card.evaluate(e=>getComputedStyle(e).gridColumn),'1 / -1');
  await card.scrollIntoViewIfNeeded();
  const prop=card.locator('fellowship-'+n);
  await prop.evaluate(async e=>{await customElements.whenDefined(e.localName);await e.ready;});
  const b=await card.boundingBox();assert.ok(b.width>800);
  const top=await card.evaluate(e=>e.offsetTop);assert.ok(top>previous);previous=top;
  assert.ok(await card.getByRole('button',{name:'Copy install'}).count());
  assert.equal(await card.getByRole('link',{name:'Docs'}).getAttribute('href'),'../'+n+'/');
 }
 const seal=desktop.locator('#field-seal fellowship-field-seal');
 await seal.scrollIntoViewIfNeeded();
 assert.ok(await seal.evaluate(x=>x.getBoundingClientRect().width)>=610,'Field Seal should fill its gallery form');
 const press=await seal.locator('.frame').boundingBox();
 await desktop.mouse.click(press.x+press.width*.48,press.y+press.height*.52);
 assert.equal(await seal.evaluate(x=>x.value),1,'The press itself is clickable, not a picture');
 await seal.getByRole('button',{name:'Lift paper to remove seal'}).click();
 assert.equal(await seal.evaluate(x=>x.value),0);
 const loom=desktop.locator('#travel-loom fellowship-travel-loom');
 await loom.scrollIntoViewIfNeeded();
 assert.ok(await loom.evaluate(x=>x.getBoundingClientRect().width)>=610,'Travel Loom should fill its gallery form');
 const [first,second]=await loom.locator('label.sw').all();
 for(const [i,row] of [first,second].entries()){
  const hit=await row.boundingBox();
  await desktop.mouse.click(hit.x+hit.width*.46,hit.y+hit.height*.50);
  assert.equal(await loom.evaluate(x=>x.value),i===0?1:3,'A loom row, not just a small shuttle, responds');
 }
 const mobile=await browser.newPage({viewport:{width:390,height:840},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 await mobile.goto(base+'/gallery/');
 const l=mobile.locator('#travel-loom fellowship-travel-loom');
 await l.scrollIntoViewIfNeeded();
 await l.evaluate(async e=>{await customElements.whenDefined(e.localName);await e.ready;});
 const b=await l.locator('label.sw').nth(2).boundingBox();
 await mobile.touchscreen.tap(b.x+b.width*.48,b.y+b.height*.50);
 assert.equal(await l.evaluate(x=>x.value),4,'A mobile row tap weaves Madder');
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),390);
 console.log('Gallery cards are full-width; direct clicks on the press and fabric rows, undo, and mobile row taps all work.');
}finally{await browser?.close();server?.kill();}
