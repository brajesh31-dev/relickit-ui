import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
const folder=resolve(process.argv[2]);
const registry='https://npm.pkg.github.com';
const entries=JSON.parse(readFileSync(join(folder,'pack-manifest.json'),'utf8'));
assert.equal(process.env.GITHUB_REPOSITORY,'brajesh31-dev/relickit-ui');
assert.equal(process.env.GITHUB_REF,'refs/heads/main');
assert.ok(process.env.NODE_AUTH_TOKEN,'GitHub Actions package authorization required');
assert.equal(entries.length,43);
assert.equal(new Set(entries.map(p=>p.name)).size,43);
assert.equal(entries.filter(p=>p.name==='@brajesh31-dev/relickit-ui').length,1);
for(const p of entries){
 assert.ok(/^@brajesh31-dev\/relickit-[a-z0-9-]+$/.test(p.name));
 assert.equal(p.version,'1.0.0');
 assert.equal(p.filename,p.name.slice(1).replace('/','-')+'-'+p.version+'.tgz');
 assert.equal('sha512-'+createHash('sha512').update(readFileSync(join(folder,p.filename))).digest('base64'),p.integrity);
}
function npm(args){
 const r=spawnSync('npm',[...args,'--registry='+registry,'--ignore-scripts','--fetch-retries=2'],{encoding:'utf8',stdio:['ignore','pipe','pipe']});
 if(r.error)throw r.error;
 return r;
}
function get(p){
 const r=npm(['view',p.name+'@'+p.version,'dist.integrity','--json']);
 if(r.status===0){
  assert.equal(JSON.parse(r.stdout),p.integrity,'The registry already has different bytes for '+p.name);
  return true;
 }
 let code;try{code=JSON.parse(r.stdout).error?.code}catch{}
 if(code==='E404'||r.stderr.includes('npm error code E404'))return false;
 throw Error('Registry availability could not be verified for '+p.name+' (exit '+r.status+')');
}
const plan=entries.map(p=>[p,get(p)]);
for(const [p,exists] of plan){
 if(!exists){
  const result=npm(['publish',join(folder,p.filename)]);
  assert.equal(result.status,0,'GitHub Packages rejected '+p.name+': '+result.stderr.split('\n').filter(l=>/npm error code /.test(l)).join(' '));
 }
 let verified=false;
 for(let i=0;i<5&&!verified;i++){
  verified=get(p);
  if(!verified)await new Promise(r=>setTimeout(r,1500));
 }
 assert.ok(verified,'Cannot verify exact published bytes for '+p.name);
 console.log('verified '+p.name+'@'+p.version+' '+p.integrity);
}
