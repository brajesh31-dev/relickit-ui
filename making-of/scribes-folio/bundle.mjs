import {readFile,writeFile} from 'node:fs/promises';
const root = new URL('./', import.meta.url);
const names = ['closed','contour','tide','margin'], images = {};
for(const n of names) images[n] = 'data:image/webp;base64,'+(await readFile(new URL('assets/'+n+'.webp',root))).toString('base64');
const source = await readFile(new URL('component.js',root),'utf8');
await writeFile(new URL('../../scribes-folio/scribes-folio.js',root),source.replace('/* ARTWORK */ null',JSON.stringify(images)));
