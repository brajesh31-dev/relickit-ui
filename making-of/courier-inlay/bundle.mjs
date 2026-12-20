import {readFile,writeFile} from 'node:fs/promises';
const root=new URL('./',import.meta.url), images={};
for(const n of ['front','reverse','bed']) images[n]='data:image/webp;base64,'+(await readFile(new URL('assets/'+n+'.webp',root))).toString('base64');
const src=await readFile(new URL('component.js',root),'utf8');
await writeFile(new URL('../../courier-inlay/courier-inlay.js',root),src.replace('/* ARTWORK */ null',JSON.stringify(images)));
