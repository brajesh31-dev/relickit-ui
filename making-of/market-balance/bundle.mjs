import { readFile, writeFile } from 'node:fs/promises';
const at = name => new URL(name, import.meta.url);
const image = async name => `data:image/webp;base64,${(await readFile(at('assets/'+name+'.webp'))).toString('base64')}`;
const art = {body: await image('body'), beam: await image('beam'), thumb: await image('thumb'), pans: await Promise.all([0, 1].map(n=>image('pan-'+n)))};
const runtime=await readFile(at('runtime.js'),'utf8');
const marker='/* @ASSETS@ */ null';
if (runtime.split(marker).length!==2) throw Error('Expected one asset marker');
const generated=runtime.replace(marker,()=>JSON.stringify(art));
const target=at('../../market-balance/market-balance.js');
if (process.argv.includes('--check')) {
  if (await readFile(target,'utf8')!==generated) throw Error('Bundle is stale');
} else await writeFile(target,generated);
