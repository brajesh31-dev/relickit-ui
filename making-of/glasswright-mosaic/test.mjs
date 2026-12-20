import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_CORE||'playwright-core');
const fixture=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#151411}form{width:min(640px,100%);margin:auto}</style><form><fellowship-glasswright-mosaic></fellowship-glasswright-mosaic></form><script src="/glasswright-mosaic/glasswright-mosaic.js"></script>`;
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/gallery-test'){
    res.setHeader('content-type','text/html; charset=utf-8');
    return res.end(fixture);
  }
  const map={'/glasswright-mosaic/index.html':'text/html','/glasswright-mosaic/glasswright-mosaic.js':'application/javascript'};
  if(!map[path]){res.statusCode=404;return res.end();}
  res.setHeader('content-type',map[path]+'; charset=utf-8');
  return res.end(await readFile(new URL('../..'+path,import.meta.url)));
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const colors=['amber','fern','cobalt','plum'];
const tokens=['#C88A3C','#5E995F','#4979BF','#A45D8E'];
const names=['Amber','Fern','Cobalt','Plum'];
const host=page=>page.locator('fellowship-glasswright-mosaic');
const radio=(page,i)=>page.getByRole('radio',{name:names[i],exact:true});
const displayed=page=>host(page).evaluate(e=>[e.value,e.token]);
const record=page=>page.evaluate(()=>{
  window.changes=[];window.movements=[];window.submitted=0;window.inputs=0;
  document.addEventListener('change',e=>{
    if(e.target.matches('fellowship-glasswright-mosaic')) {
      window.changes.push(e.detail);
      window.movements.push(!e.target.shadowRoot.querySelector('.seat').hidden);
    }
  });
  document.addEventListener('input',()=>window.inputs++);
  document.addEventListener('submit',e=>{window.submitted++;e.preventDefault();});
});
const events=page=>page.evaluate(()=>window.changes);
const confirm=async(page,i)=>{
  assert.deepEqual(await displayed(page),[colors[i],tokens[i]]);
  assert.equal(await radio(page,i).isChecked(),true);
  assert.equal(await host(page).locator('.token code').textContent(),tokens[i]);
};
const touchArt=async(page,width,i,isTouch=false)=>{
  const box=await host(page).locator('.stage').boundingBox();
  const target=await radio(page,i).boundingBox();
  assert.equal(box.width,width);assert.equal((await host(page).boundingBox()).width,width);
  assert.ok(target.width>=44&&target.height>=44);
  const x=box.x+[.2327,.4105,.5895,.7673][i]*box.width
  const y=box.y+[.475,.417,.417,.475][i]*box.height;
  assert.ok(x>=target.x&&x<=target.x+target.width&&y>=target.y&&y<=target.y+target.height);
  if(isTouch)await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
};
const sample=async page=>host(page).locator('.art').evaluate(async el=>{
  await el.decode();
  const c=document.createElement('canvas');c.width=840;c.height=500;
  const ctx=c.getContext('2d');ctx.drawImage(el,0,0);
  const {data}=ctx.getImageData(414,392,12,12);
  const avg=[0,0,0];
  for(let i=0;i<data.length;i+=4)for(let s=0;s<3;s++)avg[s]+=data[i+s]/144;
  return avg;
});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox'],headless:true});
  const page=await browser.newPage({viewport:{width:880,height:630}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/gallery-test');await record(page);
  await confirm(page,0);
  const amber=await sample(page);assert.ok(amber[0]>amber[2]+20);
  // Walk the individual on-art panes in physical order and verify real render changes.
  for(let i=1;i<4;i++){
    await touchArt(page,640,i);
    await confirm(page,i);
    assert.equal((await events(page)).length,i);
    assert.deepEqual((await events(page)).at(-1),{value:colors[i],previous:colors[i-1],token:tokens[i]});
    const rgb=await sample(page);
    if(i===1)assert.ok(rgb[1]>rgb[0]+12);
    if(i===2)assert.ok(rgb[2]>rgb[0]+12);
    if(i===3)assert.ok(rgb[0]>rgb[1]+12&&rgb[2]>rgb[1]+5);
  }
  const seat=host(page).locator('.seat');
  assert.deepEqual(await page.evaluate(()=>window.movements),[true,true,true]);
  await seat.waitFor({state:'hidden'});
  if(process.env.DESKTOP_SHOT)await page.screenshot({path:process.env.DESKTOP_SHOT});
  await touchArt(page,640,3);
  assert.equal((await events(page)).length,3);
  await radio(page,3).focus();await page.keyboard.press('ArrowLeft');
  await confirm(page,2);
  assert.deepEqual((await events(page)).at(-1),{value:'cobalt',previous:'plum',token:'#4979BF'});
  assert.equal((await events(page)).length,4);
  const errorsBefore=await page.evaluate(()=>[window.inputs,window.submitted]);
  assert.deepEqual(errorsBefore,[0,0]);

  await host(page).evaluate(e=>{e.value='fern';e.disabled=true;});
  await confirm(page,1);
  assert.equal(await radio(page,0).isDisabled(),true);
  await touchArt(page,640,0);
  await confirm(page,1);
  await host(page).evaluate(e=>{e.disabled=false;e.value='unknown';});
  await confirm(page,0);
  assert.equal((await events(page)).length,4);
  assert.deepEqual(errors,[]);
  for(const width of [320,390]){
    const mobile=await browser.newContext({viewport:{width,height:670},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const phone=await mobile.newPage();
    await phone.goto(origin+'/glasswright-mosaic/index.html?embed=1');await record(phone);
    const order=[2,3,1,0];
    let old=0;
    for(const i of order){
      await touchArt(phone,width,i,true);
      await confirm(phone,i);
      assert.deepEqual((await events(phone)).at(-1),{value:colors[i],previous:colors[old],token:tokens[i]});
      assert.equal(await host(phone).locator('.seat').isVisible(),false);
      if(process.env.MOBILE_SHOT&&width===320&&i===2)await phone.screenshot({path:process.env.MOBILE_SHOT});
      old=i;
    }
    assert.equal((await events(phone)).length,4);
    assert.deepEqual(await phone.evaluate(()=>window.movements),[false,false,false,false]);
    await mobile.close();
  }
  console.log('PASS: default and programmatic color tokens, native radios/keyboard, exact single change events, no synthetic duplicate or form submit, full-width 640px coordinate clicks, 320/390px glass taps, restrained pixel-verified witness colors and reduced-motion behavior.');
} finally {if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
