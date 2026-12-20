import {readFile,writeFile} from 'node:fs/promises';
const root=new URL('./',import.meta.url), frames=[];
for(let i=0;i<=3;i++)frames.push('data:image/webp;base64,'+(await readFile(new URL('assets/heat-'+i+'.webp',root))).toString('base64'));
const source=await readFile(new URL('component.js',root),'utf8');
await writeFile(new URL('../../kiln-watch/kiln-watch.js',root),source.replace('/* ARTWORK */ null',JSON.stringify(frames)));
