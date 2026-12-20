import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mkdir} from 'node:fs/promises';
const shots=process.env.SHOTS||join(tmpdir(),'relickit-loom-test');await mkdir(shots,{recursive:true});
const base='http://127.0.0.1:8047';
const server=spawn('python3',['-m','http.server','8047','--bind','127.0.0.1','--directory',fileURLToPath(new URL('../',import.meta.url))],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<40;i++){try{if((await fetch(base+'/')).ok)break}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 const page=await browser.newPage({viewport:{width:940,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  window.loomChanges=[];window.loomInputs=[];
  addEventListener('input',e=>{if(e.target.localName==='fellowship-travel-loom')window.loomInputs.push(e.detail?.value??'uncommitted');});
  addEventListener('change',e=>{if(e.target.localName==='fellowship-travel-loom')window.loomChanges.push(e.detail.value);});
 });
 assert.equal((await page.goto(base+'/travel-loom/')).status(),200);
 const el=page.locator('fellowship-travel-loom');await el.evaluate(e=>e.ready);
 const check=i=>el.getByRole('checkbox',{name:['Juniper thread','Woad thread','Madder thread'][i]});
 const value=()=>el.evaluate(e=>e.value);
 const wait=v=>page.waitForFunction(n=>document.querySelector('fellowship-travel-loom').value===n,v);
 assert.equal(await value(),0);
 await check(1).focus();await page.keyboard.press('Space');await page.keyboard.press('Space');
 await page.waitForTimeout(650);assert.equal(await value(),0);assert.deepEqual(await page.evaluate(()=>window.loomChanges),[]);
 await check(0).check();assert.equal(await value(),0);
 await wait(1);await check(1).check();await wait(3);await check(2).check();await wait(7);
 await page.waitForTimeout(420);await page.screenshot({path:join(shots,'travel-loom-desktop.png')});
 await check(0).uncheck();await wait(6);
 assert.deepEqual(await page.evaluate(()=>window.loomChanges),[1,3,7,6]);
 assert.deepEqual(await page.evaluate(()=>window.loomInputs),[1,3,7,6]);
 await el.evaluate(e=>{const f=document.createElement('form');e.before(f);e.setAttribute('name','threads');f.append(e);});
 assert.equal(await page.locator('form').evaluate(f=>new FormData(f).get('threads')),'6');
 await page.locator('form').evaluate(f=>f.reset());assert.equal(await value(),0);
 const phone=await browser.newPage({viewport:{width:320,height:650},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 await phone.goto(base+'/travel-loom/?embed=1');
 const p=phone.locator('fellowship-travel-loom');await p.evaluate(e=>e.ready);
 await p.getByRole('checkbox',{name:'Madder thread'}).tap();assert.equal(await p.evaluate(e=>e.value),4);
 assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth),320);
 assert.equal(await phone.locator('header').isVisible(),false);
 await phone.screenshot({path:join(shots,'travel-loom-mobile.png')});
 assert.deepEqual(errors,[]);
 console.log('Travel Loom: delayed contact, quick reversal, independent weaving, form reset, touch and 320px reduced motion passed.');
}finally{await browser?.close();server.kill();}
