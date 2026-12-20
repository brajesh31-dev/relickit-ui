import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const read=p=>readFile(new URL(p,import.meta.url));
const [runtime,positions]=await Promise.all(['runtime.js','positions.json'].map(read));
const media=Object.fromEntries(await Promise.all(['housing','lens','handle'].map(async n=>{
 const b=await read(n+'.webp');assert.equal(b.toString('ascii',8,12),'WEBP');
 return [n,'data:image/webp;base64,'+b.toString('base64')];
})));
const original=runtime.toString('utf8');
const compiled=original.replace('/* LAMPLIGHTER_MEDIA */null',JSON.stringify({...media,positions:JSON.parse(positions)}));
assert.notEqual(compiled,original);
const dest=new URL('../../lamplighter-collar/lamplighter-collar.js',import.meta.url);
if(process.argv.includes('--check'))assert.equal(await readFile(dest,'utf8'),compiled);
else await writeFile(dest,compiled);
