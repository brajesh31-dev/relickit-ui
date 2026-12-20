import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_CORE||'playwright-core');
const fixture=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#151411}form{width:min(640px,100%);margin:auto}</style><form><fellowship-courier-inlay></fellowship-courier-inlay></form><script src="/courier-inlay/courier-inlay.js"></script>`;
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/gallery-test'||path==='/denied') {
    if(path==='/denied') res.setHeader('permissions-policy','clipboard-write=()');
    res.setHeader('content-type','text/html; charset=utf-8');return res.end(fixture);
  }
  const known={'/courier-inlay/index.html':'text/html','/courier-inlay/courier-inlay.js':'application/javascript'};
  if(!known[path]){res.statusCode=404;return res.end();}
  res.setHeader('content-type',known[path]+'; charset=utf-8');
  return res.end(await readFile(new URL('../..'+path,import.meta.url)));
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const record=page=>page.evaluate(()=>{
  window.copies=[];
  document.addEventListener('copy-success',e=>window.copies.push([e.detail.value,e.target.localName]));
  window.submitted=0;
  document.addEventListener('submit',e=>{window.submitted++;e.preventDefault();});
});
const status=(page,state)=>page.waitForFunction(state=>document.querySelector('fellowship-courier-inlay')?.dataset.state===state,state);
const ghost=page=>page.locator('fellowship-courier-inlay .plate');
const count=page=>page.evaluate(()=>window.copies);
const clickArt=async(page,width,touch=false)=>{
  const host=page.locator('fellowship-courier-inlay');
  const stage=await host.locator('.stage').boundingBox();
  const hit=await host.locator('.stamp').boundingBox();
  assert.equal(stage.width,width);
  assert.equal((await host.boundingBox()).width,width);
  assert.ok(hit.width>=44&&hit.height>=44);
  const x=stage.x+.783*stage.width,y=stage.y+.622*stage.height;
  assert.ok(x>=hit.x&&x<=hit.x+hit.width&&y>=hit.y&&y<=hit.y+hit.height);
  if(touch) await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
};
const copied=['FEN-7K','fellowship-courier-inlay'];
const custom='  <relay data-check="unsafe">&  '+'W'.repeat(180)+'  ';
const customEvent=[custom,'fellowship-courier-inlay'];
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox'],headless:true});
  const context=await browser.newContext({viewport:{width:880,height:600}});
  await context.grantPermissions(['clipboard-read','clipboard-write'],{origin});
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/gallery-test');await record(page);
  const button=page.getByRole('button',{name:'Copy route'});
  await button.evaluate(e=>e.click());
  assert.deepEqual(await count(page),[]);
  assert.equal(await page.locator('fellowship-courier-inlay').getAttribute('data-state'),null);
  await clickArt(page,640);
  await status(page,'copied');
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'FEN-7K');
  assert.deepEqual(await count(page),[copied]);
  await ghost(page).waitFor({state:'visible'});
  await ghost(page).waitFor({state:'hidden'});
  if(process.env.DESKTOP_SHOT) await page.screenshot({path:process.env.DESKTOP_SHOT});
  await button.focus();
  await page.keyboard.press('Space');
  await status(page,'copied');
  assert.deepEqual(await count(page),[copied,copied]);
  assert.equal(await page.evaluate(()=>window.submitted),0);
  const desktop=page.locator('fellowship-courier-inlay');
  await desktop.evaluate((e,text)=>{e.setAttribute('copy-text',text);},custom);
  assert.equal(await desktop.locator('#route').textContent(),custom);
  assert.equal(await desktop.locator('#route relay').count(),0);
  assert.ok(await desktop.locator('#route').evaluate(e=>e.scrollWidth>e.clientWidth&&getComputedStyle(e).textOverflow==='ellipsis'));
  // Delay only the resolution while still calling the real browser API immediately.
  await page.evaluate(()=>{
    const original=navigator.clipboard.writeText.bind(navigator.clipboard);
    navigator.clipboard.writeText=text=>{
      const result=original(text);
      return new Promise((resolve,reject)=>{window.finishCopy=()=>result.then(resolve,reject);});
    };
  });
  await clickArt(page,640);
  await status(page,'pending');
  await desktop.evaluate(e=>{e.value='SECOND & <SAFE>';});
  assert.equal(await desktop.getAttribute('copy-text'),'SECOND & <SAFE>');
  assert.equal(await desktop.locator('#route').textContent(),'SECOND & <SAFE>');
  await page.evaluate(()=>window.finishCopy());
  await status(page,'copied');
  assert.deepEqual(await count(page),[copied,copied,customEvent]);
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),custom);
  await desktop.evaluate(e=>{ e.value=null; });
  assert.equal(await desktop.getAttribute('copy-text'),null);
  assert.equal(await desktop.locator('#route').textContent(),'FEN-7K');
  assert.deepEqual(errors,[]);

  const denied=await browser.newContext({viewport:{width:880,height:600}});
  // Actual browser permission denial, not a replacement implementation.
  await denied.grantPermissions(['clipboard-read','clipboard-write'],{origin});
  const refused=await denied.newPage();
  await refused.goto(origin+'/denied');await record(refused);
  await clickArt(refused,640);
  const outcome=await refused.locator('fellowship-courier-inlay').getAttribute('data-state');
  if(outcome==='copied') throw new Error('Chromium deny setup did not deny the clipboard');
  await status(refused,'unavailable');
  assert.deepEqual(await count(refused),[]);
  assert.match(await refused.getByRole('status').textContent(),/Clipboard unavailable/);
  assert.equal(await ghost(refused).isVisible(),false);
  await refused.getByRole('button',{name:'Select code'}).click();
  assert.equal(await refused.evaluate(()=>getSelection().toString()),'FEN-7K');
  if(process.env.DENIED_SHOT) await refused.screenshot({path:process.env.DENIED_SHOT});
  await refused.locator('fellowship-courier-inlay').evaluate((e,text)=>{e.value=text;},custom);
  await clickArt(refused,640);
  await status(refused,'unavailable');
  await refused.getByRole('button',{name:'Select code'}).click();
  assert.equal(await refused.evaluate(()=>getSelection().toString()),custom);
  assert.deepEqual(await count(refused),[]);
  await denied.close();
  for (const width of [320,390]){
    const mobile=await browser.newContext({viewport:{width,height:680},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    await mobile.grantPermissions(['clipboard-read','clipboard-write'],{origin});
    const phone=await mobile.newPage();
    await phone.goto(origin+'/courier-inlay/index.html?embed=1');await record(phone);
    await clickArt(phone,width,true);
    await status(phone,'copied');
    assert.equal(await phone.evaluate(()=>navigator.clipboard.readText()),'FEN-7K');
    assert.deepEqual(await count(phone),[copied]);
    assert.equal(await ghost(phone).isVisible(),false);
    if(process.env.PHONE_SHOT && width===320) await phone.screenshot({path:process.env.PHONE_SHOT});
    await mobile.close();
  }
  console.log('PASS: real clipboard transfer, real denied permission without false copy, text-selection fallback, one event, trusted gesture, desktop tab/Space, direct 640/320/390px art hits, reduced motion, literal custom text, full selection despite ellipsis, and in-flight snapshot.');
} finally {if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
