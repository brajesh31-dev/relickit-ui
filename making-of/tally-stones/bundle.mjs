import { readFile, writeFile } from 'node:fs/promises';
const at = name => new URL(name, import.meta.url);
const image = async name => `data:image/webp;base64,${(await readFile(at('assets/'+name+'.webp'))).toString('base64')}`;
const art = {tray:await image('tray'),pawl:await image('pawl'),buttons:await Promise.all([0,1].map(n=>image('button-'+n))),stones:await Promise.all([0,1,2,3,4].map(n=>image('stone-'+n)))};
const runtime=await readFile(at('runtime.js'),'utf8');
const marker='/* @ASSETS@ */ null';
if (runtime.split(marker).length!==2) throw Error('Expected one asset marker');
const generated=runtime.replace(marker,()=>JSON.stringify(art));
const target=at('../../tally-stones/tally-stones.js');
if (process.argv.includes('--check')) {
  if (await readFile(target,'utf8')!==generated) throw Error('Bundle is stale');
} else await writeFile(target,generated);
