import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {spawn,execFileSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const out=resolve(process.argv[2]), source=join(out,'relickit-ui-v1.0.0');
const tool=process.env.PLAYWRIGHT_CORE ? await import(pathToFileURL(process.env.PLAYWRIGHT_CORE).href) : await import('playwright-core');
const {chromium}=tool;
const records=JSON.parse(readFileSync(join(out,'pack-manifest.json'))),ids=JSON.parse(readFileSync(join(source,'registry.json'))).items.map(i=>i.name);
const sandbox=join(out,'release-smoke');mkdirSync(sandbox,{recursive:true});
for(const p of records)assert.equal(p.integrity,'sha512-'+createHash('sha512').update(readFileSync(join(out,p.filename))).digest('base64'));
execFileSync('npm',['i','--offline','--ignore-scripts','--no-audit','--no-fund','--prefix',sandbox,...records.map(p=>join(out,p.filename))],{stdio:'inherit'});
const imported=Object.fromEntries(ids.map(n=>['@brajesh31-dev/relickit-'+n,'./node_modules/@brajesh31-dev/relickit-'+n+'/'+n+'.js']));
writeFileSync(join(sandbox,'index.html'),`<!doctype html><script type="importmap">${JSON.stringify({imports:imported})}</script><script type="module">import './node_modules/@brajesh31-dev/relickit-ui/index.mjs';window.modules=true;</script>`);
const port=8769, url='http://127.0.0.1:'+port;
const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1','--directory',out],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,80));}
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({reducedMotion:'reduce',viewport:{width:860,height:880}});
 const errors=[],net=[];
 ctx.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url+'/'))net.push(r.url());});
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.toString()));
 for(const id of ids){
  const r=await page.goto(url+'/relickit-ui-v1.0.0/'+id+'/');
  assert.equal(r?.status(),200,id);
  await page.waitForFunction(n=>!!customElements.get('fellowship-'+n)&&!!document.querySelector('fellowship-'+n),id,{timeout:6000});
 }
 await page.goto(url+'/release-smoke/');
 await page.waitForFunction(()=>window.modules===true);
 assert.ok(await page.evaluate(xs=>xs.every(id=>!!customElements.get('fellowship-'+id)),ids));
 await page.goto(url+'/relickit-ui-v1.0.0/council/');
 await page.evaluate(()=>{
  window.started=0;
  const original=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...a){window.started++;return original.apply(this,a);};
 });
 await page.getByRole('button',{name:'Play all nine'}).click();
 await page.waitForFunction(()=>window.started>0,undefined,{timeout:7000});
 await page.waitForFunction(()=>document.querySelector('fellowship-council').value>0,undefined,{timeout:7000});
 assert.equal(await page.locator('fellowship-council').evaluate(e=>e.lines.length),9);
 await page.getByRole('button',{name:'Sound on'}).click();
 await page.waitForFunction(()=>window.RelicKit.muted===true);
 const audioPaths=[];
 const {readdirSync}=await import('node:fs');
 for(const folder of ['cuts','voices'])for(const f of readdirSync(join(source,'sound',folder)).filter(s=>s.endsWith('.mp3'))) audioPaths.push('/relickit-ui-v1.0.0/sound/'+folder+'/'+f);
 assert.equal(audioPaths.length,54);
 const durations=await page.evaluate(async xs=>{
  const c=new AudioContext(),a=[];
  try{for(const s of xs){const f=await fetch(s);if(!f.ok)throw Error(s);a.push([s,(await c.decodeAudioData(await f.arrayBuffer())).duration]);}}
  finally{await c.close();}
  return a;
 },audioPaths);
 assert.ok(durations.every(([s,d])=>d>=.045&&d<=6.55&&(!s.includes('ring_kindle')&&!s.includes('ring_hollow')||d>=6)));
 assert.deepEqual(net,[]);assert.deepEqual(errors,[]);
 console.log('42 standalone controls, installed umbrella, nine-line Council and mute switch, all 54 decoded replacement samples; no external browser requests.');
}finally{
 await browser?.close();
 server.kill();
}
