import assert from 'node:assert/strict';
import {cpSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {extname,join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const [argRoot,argSound,argOut,version='1.0.0']=process.argv.slice(2);
assert.ok(argRoot&&argSound&&argOut&&/^\d+\.\d+\.\d+$/.test(version));
const root=resolve(argRoot),replacements=resolve(argSound),out=resolve(argOut);
const tag='v'+version, name='relickit-ui', owner='brajesh31-dev', registryUrl='https://github.com/'+owner+'/'+name;
const base='https://cdn.jsdelivr.net/gh/'+owner+'/'+name+'@'+tag+'/';
const manifest=JSON.parse(readFileSync(join(root,'registry.json')));
const ids=manifest.items.map(x=>x.name), safe=/^[a-z][a-z0-9-]+$/;
assert.equal(new Set(ids).size,42);assert.ok(ids.every(x=>safe.test(x)));
const source=join(out,name+'-'+tag), work=join(out,'package-work'), arr=[];
for(const x of [source,work])mkdirSync(x,{recursive:true});
const put=(f,s)=>writeFileSync(f,s);
const json=(f,v)=>put(f,JSON.stringify(v,null,2)+'\n');
const allowed=new Set(['.bin','.md','.mjs','.js','.html','.css','.jpg','.webp','.png','.woff2','.txt','.json','.py','.sh','.mp3']);
function copy(from,to){
 const ext=extname(from);
 if(ext&&!allowed.has(ext))throw Error('unexpected release source extension: '+from);
 mkdirSync(resolve(to,'..'),{recursive:true});cpSync(from,to,{verbatimSymlinks:true});
}
function walk(from,to){
 for(const f of readdirSync(from,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
  assert.ok(!f.isSymbolicLink()&&!f.name.startsWith('.'),'unexpected source path '+f.name);
  if(f.isDirectory())walk(join(from,f.name),join(to,f.name));else if(f.isFile())copy(join(from,f.name),join(to,f.name));
 }
}
for(const f of ['LICENSE','README.md','core.js','index.html','llms.txt','tools/build.mjs','tools/docs.mjs','tools/spec.mjs','docs/CHOREOGRAPHY.md'])copy(join(root,f),join(source,f));
for(const d of ['gallery','art','fonts','src','making-of'])walk(join(root,d),join(source,d));
for(const id of ids)for(const f of [id+'.js','index.html','README.md'])copy(join(root,id,f),join(source,id,f));
walk(join(replacements,'sound'),join(source,'sound'));
copy(join(replacements,'KENNEY-CC0.txt'),join(source,'KENNEY-CC0.txt'));
copy(join(replacements,'FLITE-LICENSE.txt'),join(source,'FLITE-LICENSE.txt'));
const attribution='Replacement cues: Kenney UI Audio (CC0), original synthesis, and stock CMU Flite speech. See SOUND-CREDITS.md.';
const patch=(f,fn)=>put(f,fn(readFileSync(f,'utf8')));
const legacyHeader='SFX and voices by elevenlabs.io. Embedded audio is excluded from MIT. See SOUND-CREDITS.md.';
patch(join(source,'tools/build.mjs'),s=>{assert.ok(s.includes(legacyHeader));return s.replace(legacyHeader,attribution);});
const creditText='The downloadable edition uses replacement sound; its artwork, controls and timing remain the same.';
for(const f of ['tools/spec.mjs','README.md'])patch(join(source,f),s=>s.split('\n').map(l=>/elevenlabs/i.test(l)?l.replace(/\[SFX by elevenlabs\.io\]\(https:\/\/elevenlabs\.io\/\)/ig,'Replacement cues').replace(/\b[Ss]ee \[ElevenLabs[^\]]*\]\([^)]*\)/g,'See replacement-audio credits').replace(/elevenlabs\.io/ig,'the replacement-audio team').replace(/ElevenLabs/ig,'the original live demo'):l).join('\n'));
patch(join(source,'README.md'),s=>s.replace(/^.*Replacement cues.*$/m,'[MIT](LICENSE) for the code. '+creditText+' See [sound credits](SOUND-CREDITS.md) and [font licenses](fonts/).'));
patch(join(source,'gallery/index.html'),s=>s.replace('Original gallery sound effects from the <a href="https://elevenlabs.io/">ElevenLabs</a> library.','The downloadable edition uses new effects and voices; see <a href="../SOUND-CREDITS.md">the sound credits</a>.'));
put(join(source,'SOUND-CREDITS.md'),`# RelicKit download edition: sound and type\n\n${creditText} This archive contains no audio recordings from the live edition.\n\n- Selected contacts use transformed Kenney UI Audio clips, CC0 1.0. See KENNEY-CC0.txt.\n- Remaining effects are newly synthesized; the nine Council lines are newly generated locally with unmodified stock CMU Flite voices. No voice was cloned and no film audio is included. See FLITE-LICENSE.txt.\n- Embedded fonts use the SIL Open Font License; see the three notices in fonts.\n\nThe unchanged live site has its own sound credits.\n`);
execFileSync('node',[join(source,'tools/build.mjs')],{stdio:'inherit'});
execFileSync('node',[join(source,'tools/docs.mjs')],{stdio:'inherit'});
execFileSync('node',[join(source,'tools/build.mjs'),'--check'],{stdio:'inherit'});
execFileSync('node',[join(source,'tools/docs.mjs'),'--check'],{stdio:'inherit'});

const aud=/data:audio\/[a-z0-9.+-]+;base64,([A-Za-z0-9+/]+=*)/ig;
const hashed=b=>createHash('sha256').update(b).digest('hex');
const raw=new Set(), allowedAudio=new Set();
for(const sub of ['cuts','voices']){
 for(const f of readdirSync(join(root,'sound',sub)).filter(x=>x.endsWith('.mp3'))){
  raw.add(hashed(readFileSync(join(root,'sound',sub,f))));
  allowedAudio.add(hashed(readFileSync(join(replacements,'sound',sub,f))));
 }
}
assert.equal(raw.size,54);assert.equal(allowedAudio.size,54);assert.ok([...allowedAudio].every(x=>!raw.has(x)));
const credits=join(source,'SOUND-CREDITS.md');
mkdirSync(join(source,'r'),{recursive:true});
const safeManifest=JSON.parse(readFileSync(join(source,'registry.json')));
const live='https://brajesh31-dev.github.io/relickit-ui/';
safeManifest.homepage=live;
const items=new Map(safeManifest.items.map(i=>[i.name,i]));
let priorAudio=0,ported=0;
const scope='@'+owner, pkg=id=>scope+'/relickit-'+id;
const metadata={version,license:'MIT',author:'Brajesh Kumar',repository:{type:'git',url:'git+'+registryUrl+'.git'},publishConfig:{access:'public'}};
const pack=(dir,obj)=>{
 for(const f of ['LICENSE','KENNEY-CC0.txt','FLITE-LICENSE.txt','SOUND-CREDITS.md'])copy(join(source,f),join(dir,f));
 for(const f of readdirSync(join(source,'fonts')).filter(n=>n.endsWith('-OFL.txt')))copy(join(source,'fonts',f),join(dir,'notices',f));
 json(join(dir,'package.json'),{...metadata,...obj});
 const [r]=JSON.parse(execFileSync('npm',['pack','--ignore-scripts','--json','--pack-destination',out],{cwd:dir,encoding:'utf8'}));
 assert.ok(r.name===obj.name&&r.version===version&&r.integrity&&r.size<16*1024*1024);
 return {name:r.name,version:r.version,filename:r.filename,integrity:r.integrity,size:r.size};
};
for(const id of ids){
 const f=id+'/'+id+'.js';
 const orig=readFileSync(join(root,f),'utf8'),content=readFileSync(join(source,f),'utf8');
 const oldSlots=[...orig.matchAll(aud)],newSlots=[...content.matchAll(aud)];
 assert.equal(oldSlots.length,newSlots.length,id+' changed audio slot count');
 if(oldSlots.length){
  const normalized=s=>s.replace(aud,'[MP3]').replace(legacyHeader,'[NOTICE]').replace(attribution,'[NOTICE]');
  assert.equal(normalized(orig),normalized(content),id+' changed code or artwork');
  const hashes=newSlots.map(m=>hashed(Buffer.from(m[1],'base64')));
  assert.ok(hashes.every(h=>allowedAudio.has(h)&&!raw.has(h)),id+' includes unknown audio');
  priorAudio+=hashes.length;ported++;
 }else assert.equal(orig,content,id+' should be identical');
 const item=items.get(id);assert.equal(item.files.length,1);
 assert.equal(item.files[0].path,f);
 item.docs=item.docs.replaceAll('https://brajesh31-dev.github.io/relickit-ui/',base);
 json(join(source,'r',id+'.json'),{...item,$schema:'https://ui.shadcn.com/schema/registry-item.json',files:[{...item.files[0],content}]});
 const dir=join(work,id);mkdirSync(dir,{recursive:true});
 for(const x of [id+'.js','README.md'])copy(join(source,id,x),join(dir,x));
 patch(join(dir,'README.md'),s=>'Live standalone preview (original soundtrack): '+live+id+'/\n\nFor the replacement-audio preview, use the component page inside the release source ZIP.\n\n'+s.replaceAll(live,base));
 arr.push(pack(dir,{name:pkg(id),description:item.title,main:'./'+id+'.js',files:[id+'.js','notices','KENNEY-CC0.txt','FLITE-LICENSE.txt','SOUND-CREDITS.md'],exports:{'.':'./'+id+'.js',['./'+id+'.js']:'./'+id+'.js'}}));
}
assert.equal(ported,27);assert.ok(priorAudio>50);
json(join(source,'registry.json'),safeManifest);
const bundle=join(work,name);mkdirSync(bundle,{recursive:true});
const umbrella=scope+'/'+name, imports=ids.map(id=>`import "${pkg(id)}";`).join('\n')+'\n';
put(join(bundle,'index.mjs'),imports);
put(join(bundle,'README.md'),`# RelicKit UI ${version}\n\nInstall all 42 controls: \`npm i ${umbrella}\`. Your bundler loads them with \`import "${umbrella}"\`.\n\nUse a single standalone component with \`npm i ${pkg('wayfinder')}\`, then import the same name. [Live gallery](${live}gallery/) uses the original soundtrack. Open the source ZIP from the [release](${registryUrl}/releases/tag/${tag}) for an offline preview of the replacement audio. [Pinned registry](${base}registry.json).\n\nSee SOUND-CREDITS.md for the downloadable edition.\n`);
arr.push(pack(bundle,{name:umbrella,description:'All 42 interactive RelicKit UI controls',type:'module',main:'./index.mjs',exports:'./index.mjs',files:['index.mjs','notices','KENNEY-CC0.txt','FLITE-LICENSE.txt','SOUND-CREDITS.md'],dependencies:Object.fromEntries(ids.map(id=>[pkg(id),version]))}));
assert.equal(arr.length,43);
assert.ok(arr.reduce((s,p)=>s+p.size,0)<48*1024*1024,'stage exceeds existing verified batch cap');
json(join(out,'pack-manifest.json'),arr);
console.log(JSON.stringify({packages:arr.length,ported,verifiedSlots:priorAudio,size:arr.reduce((s,p)=>s+p.size,0)}));
