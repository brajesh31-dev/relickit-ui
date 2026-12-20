import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const {chromium} = await import(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const wrap = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;background:#191613}.gallery-frame{width:min(640px,100%);margin:auto}</style>
<form class="gallery-frame"><fellowship-scribes-folio></fellowship-scribes-folio></form>
<script src="/scribes-folio/scribes-folio.js"></script>`;
const server = createServer(async (req,res) => {
  const route = new URL(req.url,'http://localhost').pathname;
  if(route === '/gallery-test') { res.setHeader('Content-Type','text/html'); return res.end(wrap); }
  const types = {'/scribes-folio/index.html':'text/html','/scribes-folio/scribes-folio.js':'application/javascript'};
  if(!types[route]) {res.statusCode=404;return res.end();}
  res.setHeader('Content-Type',types[route]);
  res.end(await readFile(new URL('../..'+route,import.meta.url)));
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:880,height:720}});
  const failures=[];
  page.on('pageerror',e=>failures.push(e.message));
  await page.goto(origin+'/gallery-test');
  const host=page.locator('fellowship-scribes-folio');
  const stage=host.locator('.stage');
  const art=host.locator('.art');
  const events=()=>page.evaluate(()=>window.recorded);
  await page.evaluate(()=>{
    window.recorded=[];
    const el=document.querySelector('fellowship-scribes-folio');
    for(const t of ['open','close','input','change']) document.addEventListener(t,e=>{
      if(e.target===el) window.recorded.push([e.type,e.detail.value,e.detail.previous]);
    });
  });
  const rect=await stage.boundingBox();
  assert.equal(rect.width,640); assert.equal((await host.boundingBox()).width,640);
  for (let i=0;i<3;i++) {
    const c=['contour','tide','margin'][i];
    const prev=['','contour','tide'][i];
    const target=host.locator('.tab').nth(i);
    const bound=await target.boundingBox();
    assert.ok(bound.width>=44&&bound.height>=44);
    assert.ok(bound.y>=rect.y&&bound.y+bound.height<=rect.y+rect.height);
    // Deliberately use stage coordinates, not Playwright's button click helper.
    await page.mouse.click(rect.x+.865*rect.width,rect.y+[.29,.50,.71][i]*rect.height);
    assert.equal(await host.getAttribute('value'),c);
    assert.equal(await target.getAttribute('aria-expanded'),'true');
    const showing=await host.locator('.note').isVisible();
    assert.equal(showing,true);
    assert.equal(await host.locator('.note strong').textContent(), ['I · Contour','II · Tide','III · Margin'][i]);
    assert.deepEqual((await events()).slice(-3),[['open',c,prev],['input',c,prev],['change',c,prev]]);
  }
  await host.locator('.ghost').waitFor({state:'hidden'});
  assert.ok(await art.evaluate(e=>e.complete&&e.naturalWidth===900));
  if(process.env.SHOT) await page.screenshot({path:process.env.SHOT});
  await host.locator('.return').click();
  assert.equal(await host.getAttribute('value'),null);
  assert.equal(await host.locator('.note').isVisible(),false);
  assert.equal(await host.evaluate(e=>e.lastChapter),'margin');
  assert.deepEqual((await events()).slice(-3),[['close','','margin'],['input','','margin'],['change','','margin']]);
  assert.equal(await host.locator('.tab').nth(2).evaluate(e=>e.getRootNode().activeElement===e),true);
  await page.keyboard.press('Enter');
  assert.equal(await host.getAttribute('value'),'margin');
  await page.keyboard.press('Escape');
  assert.equal(await host.getAttribute('value'),null);
  const count=(await events()).length;
  await host.evaluate(e=>{e.value='tide';e.disabled=true;});
  assert.equal(await host.locator('.tab').nth(1).isDisabled(),true);
  assert.equal(await host.locator('.note').isVisible(),true);
  await page.mouse.click(rect.x+.86*rect.width,rect.y+.29*rect.height);
  assert.equal(await host.getAttribute('value'),'tide');
  assert.equal((await events()).length,count);
  assert.deepEqual(failures,[]);
  const mobile=await browser.newContext({viewport:{width:320,height:720},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const phone=await mobile.newPage();
  await phone.goto(origin+'/scribes-folio/index.html?embed=1');
  const component=phone.locator('fellowship-scribes-folio');
  const mobileStage=await component.locator('.stage').boundingBox();
  assert.equal(mobileStage.width,320);
  for(const [i,c] of ['contour','tide','margin'].entries()){
    const target=await component.locator('.tab').nth(i).boundingBox();
    assert.ok(target.width>=44&&target.height>=44);
    await phone.touchscreen.tap(mobileStage.x+.865*mobileStage.width,mobileStage.y+[.29,.5,.71][i]*mobileStage.height);
    assert.equal(await component.getAttribute('value'),c);
    assert.equal(await component.locator('.leaf').isVisible(),false);
    assert.equal(await component.locator('.note').isVisible(),true);
  }
  if(process.env.PHONE_SHOT) await phone.screenshot({path:process.env.PHONE_SHOT});
  const btn=await component.locator('.return').boundingBox();
  await phone.touchscreen.tap(btn.x+btn.width/2,btn.y+btn.height/2);
  assert.equal(await component.getAttribute('value'),null);
  await mobile.close();
  console.log('PASS: 640px gallery object coordinates, native keyboard activation, event order, rapid chapter switching, close focus, silent property writes, disabled state, and reduced-motion mobile touch at 320px.');
} finally {if(browser)await browser.close(); await new Promise(ok=>server.close(ok));}
