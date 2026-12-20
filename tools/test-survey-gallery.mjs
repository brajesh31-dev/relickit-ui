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
 console.log('Gallery and registry agree; all three new self-contained controls load in full-width, independent cards.');
}finally{await browser?.close();server?.kill();}
