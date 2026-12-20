import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const file=name=>readFile(new URL(name,import.meta.url));
const [runtime,positions,...assets]=await Promise.all(['runtime.js','positions.json','index.webp','lens.webp'].map(file));
function uri(b){assert.equal(b.toString('ascii',8,12),'WEBP');return 'data:image/webp;base64,'+b.toString('base64');}
const original=runtime.toString('utf8');
const compiled=original.replace('/* ARCHIVIST_MEDIA */null',JSON.stringify({positions:JSON.parse(positions),index:uri(assets[0]),lens:uri(assets[1])}));
assert.notEqual(compiled,original);
const output=new URL('../../archivists-index/archivists-index.js',import.meta.url);
if(process.argv.includes('--check'))assert.equal(await readFile(output,'utf8'),compiled);
else await writeFile(output,compiled);
