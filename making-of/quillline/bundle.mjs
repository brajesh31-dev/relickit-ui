import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const read=p=>readFile(new URL(p,import.meta.url));
const [text,positions,...layers]=await Promise.all(['runtime.js','positions.json','desk.webp','quill.webp'].map(read));
const uri=b=>{assert.equal(b.toString('ascii',8,12),'WEBP');return 'data:image/webp;base64,'+b.toString('base64');};
const src=text.toString('utf8'), compiled=src.replace('/* QUILL_MEDIA */null',JSON.stringify({positions:JSON.parse(positions),desk:uri(layers[0]),quill:uri(layers[1])}));
assert.notEqual(compiled,src);
const dest=new URL('../../quillline/quillline.js',import.meta.url);
if(process.argv.includes('--check'))assert.equal(await readFile(dest,'utf8'),compiled);else await writeFile(dest,compiled);
