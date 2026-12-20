import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const read=p=>readFile(new URL(p,import.meta.url));
const [runtime,positions]=await Promise.all(['runtime.js','positions.json'].map(read));
const map=Object.fromEntries(await Promise.all(Object.entries({press:'press',wax:'wax-soft',mark:'wax-pressed',ram:'ram',lever:'lever'}).map(async ([key,name])=>{
 const p=await read(name+'.webp');
 assert.equal(p.toString('ascii',8,12),'WEBP');
 return [key,'data:image/webp;base64,'+p.toString('base64')];
})));
const source=runtime.toString('utf8').replace('/* FIELD_SEAL_MEDIA */null',JSON.stringify({...map,positions:JSON.parse(positions)})); 
assert.notEqual(source,runtime.toString('utf8'));
const p=new URL('../../field-seal/field-seal.js',import.meta.url);
if(process.argv.includes('--check'))assert.equal(await readFile(p,'utf8'),source);
else await writeFile(p,source);
