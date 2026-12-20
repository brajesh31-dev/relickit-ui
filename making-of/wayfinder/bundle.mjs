/* Rebuild this standalone browser component from the exact reviewed image passes. */
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const read=name=>readFile(new URL(name,import.meta.url));
const [runtime,body,needle,positions]=await Promise.all(['runtime.js','body.webp','needle.webp','positions.json'].map(read));
const image=bytes=>{
 assert.equal(bytes.toString('ascii',0,4),'RIFF');
 assert.equal(bytes.toString('ascii',8,12),'WEBP');
 return 'data:image/webp;base64,'+bytes.toString('base64');
};
const source=runtime.toString('utf8').replace(/\/\* WAYFINDER_MEDIA \*\/\{[^\n]+\};/,'/* Inlined Blender views */'+JSON.stringify({body:image(body),needle:image(needle),positions:JSON.parse(positions)})+';');
assert.notEqual(source,runtime.toString('utf8'));
const file=new URL('../../wayfinder/wayfinder.js',import.meta.url);
if(process.argv.includes('--check'))assert.equal(await readFile(file,'utf8'),source);
else await writeFile(file,source);
