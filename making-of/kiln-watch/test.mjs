import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_CORE||'playwright-core');
const fixture=(demo)=>`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#151411}form{width:min(640px,100%);margin:auto}</style><form><fellowship-kiln-watch value="24" ${demo?'demo':''}></fellowship-kiln-watch></form><script src="/kiln-watch/kiln-watch.js"></script>`;
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/gallery-test'||path==='/meter'){
    res.setHeader('content-type','text/html; charset=utf-8');
    return res.end(fixture(path==='/gallery-test'));
  }
  const map={'/kiln-watch/index.html':'text/html','/kiln-watch/kiln-watch.js':'application/javascript'};
  if(!map[path]){res.statusCode=404;return res.end();}
  res.setHeader('content-type',map[path]+'; charset=utf-8');
  return res.end(await readFile(new URL('../..'+path,import.meta.url)));
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const record=page=>page.evaluate(()=>{
  window.demoEvents=[];
  for(const type of ['input','change']) document.addEventListener(type,e=>{
    if(e.target.matches('fellowship-kiln-watch')) window.demoEvents.push([type,e.detail.value]);
  });
  window.submitted=0;
  document.addEventListener('submit',e=>{window.submitted++;e.preventDefault();});
});
const count=page=>page.evaluate(()=>window.demoEvents);
const host=page=>page.locator('fellowship-kiln-watch');
const progress=page=>page.getByRole('progressbar',{name:'Kiln progress'});
const slider=page=>page.getByRole('slider',{name:'Demo scrub'});
const opacities=page=>host(page).evaluate(e=>[...e.shadowRoot.querySelectorAll('.frame')].slice(1).map(i=>Number(i.style.opacity)));
const ensureValue=async(page,n)=>{
  assert.equal(await host(page).evaluate(e=>e.value),n);
  assert.equal(await progress(page).evaluate(p=>p.value),n);
  assert.equal(await host(page).locator('.number').textContent(),n+'%');
};
const onArt=async(page,width,far,touch=false)=>{
  const stage=await host(page).locator('.stage').boundingBox();
  const range=await slider(page).boundingBox();
  assert.equal(stage.width,width);
  assert.equal((await host(page).boundingBox()).width,width);
  assert.ok(range.width>=44&&range.height>=44);
  const x=stage.x+(far ? .61 : .345)*stage.width,y=stage.y+.882*stage.height;
  assert.ok(x>=range.x&&x<=range.x+range.width&&y>=range.y&&y<=range.y+range.height);
  if(touch)await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
  const n=await host(page).evaluate(e=>e.value);
  if(far)assert.ok(n>78&&n<99);
  else assert.ok(n>3&&n<20);
  await ensureValue(page,n);
  return n;
};
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox'],headless:true});
  const page=await browser.newPage({viewport:{width:880,height:640}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/meter');await record(page);
  assert.equal(await slider(page).count(),0);
  await ensureValue(page,24);
  await host(page).evaluate(e=>{e.value=150;});
  await ensureValue(page,100);
  assert.deepEqual(await opacities(page),[1,1,1]);
  assert.doesNotMatch(await host(page).locator('.note').textContent(),/complete|finished/i);
  await host(page).evaluate(e=>{e.setAttribute('value','not-a-number');});
  await ensureValue(page,0);
  assert.deepEqual(await opacities(page),[0,0,0]);
  await host(page).evaluate(e=>{e.value=65.4;});
  await ensureValue(page,65);
  const blend=await opacities(page);
  assert.deepEqual([blend[0],blend[2]],[1,0]);assert.ok(blend[1]>.94&&blend[1]<.96);
  const ventColors=await host(page).evaluate(async e=>{
    const frames=[...e.shadowRoot.querySelectorAll('.frame')];
    const canvas=document.createElement('canvas');canvas.width=840;canvas.height=540;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const results=[];
    for(const frame of frames){
      await frame.decode();ctx.drawImage(frame,0,0);
      results.push([326,355,385].map(y=>{
        const {data}=ctx.getImageData(157,y-2,14,4);
        return data.reduce((sum,n,i)=>i%4===0?sum+n:sum,0)/(data.length/4);
      }));
    }
    return results;
  });
  assert.ok(ventColors[1][2]>ventColors[0][2]+25);
  assert.ok(Math.abs(ventColors[1][0]-ventColors[0][0])<12);
  assert.ok(ventColors[2][1]>ventColors[0][1]+25);
  assert.ok(ventColors[3][0]>ventColors[0][0]+25);
  assert.deepEqual(await count(page),[]);
  if(process.env.METER_SHOT)await page.screenshot({path:process.env.METER_SHOT});

  await page.goto(origin+'/gallery-test');await record(page);
  let n=await onArt(page,640,true);
  assert.deepEqual(await count(page),[['input',n],['change',n]]);
  if(process.env.DESKTOP_SHOT)await page.screenshot({path:process.env.DESKTOP_SHOT,animations:'disabled'});
  n=await onArt(page,640,false);
  assert.deepEqual((await count(page)).slice(-2),[['input',n],['change',n]]);
  await slider(page).focus();await page.keyboard.press('ArrowRight');
  await ensureValue(page,n+1);
  await page.keyboard.press('End');await ensureValue(page,100);
  assert.deepEqual((await count(page)).slice(-4),[['input',n+1],['change',n+1],['input',100],['change',100]]);
  assert.equal(await page.evaluate(()=>window.submitted),0);
  assert.deepEqual(errors,[]);

  for(const width of [320,390]){
    const context=await browser.newContext({viewport:{width,height:670},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const mobile=await context.newPage();
    await mobile.goto(origin+'/kiln-watch/index.html?embed=1');await record(mobile);
    const actual=await onArt(mobile,width,true,true);
    assert.deepEqual(await count(mobile),[['input',actual],['change',actual]]);
    assert.equal(await host(mobile).locator('.heat-3').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
    if(process.env.MOBILE_SHOT&&width===320)await mobile.screenshot({path:process.env.MOBILE_SHOT});
    await onArt(mobile,width,false,true);
    await context.close();
  }
  console.log('PASS: programmatic meter and normalization, native accessible progress, silent property/attribute writes, noninteractive production mode, direct 640/320/390px sill clicks/taps, native keyboard, event pairs, heat interpolation, reduced motion, no auto-completion or form submission.');
} finally {if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
