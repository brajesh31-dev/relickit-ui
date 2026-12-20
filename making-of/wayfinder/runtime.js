/* RelicKit · Wayfinder · MIT code. Authored model: making-of/wayfinder/model.py.
 * The downloadable build inlines these independent, aligned Blender passes.
 */
(() => {
const TAG='fellowship-wayfinder';
if(customElements.get(TAG)) return;
const media=/* WAYFINDER_MEDIA */{body:new URL('./body.webp',document.currentScript.src).href,needle:new URL('./needle.webp',document.currentScript.src).href,positions:new URL('./positions.json',document.currentScript.src).href};
const routes=[
 {name:'Reed Bridge',note:'The bridge seal catches green.',stop:-62,tint:'#aee0a4',tone:315},
 {name:'The Cairn',note:'The high road seal catches blue.',stop:0,tint:'#a8d7e6',tone:423},
 {name:'Lantern Ford',note:'The ford seal catches amber.',stop:62,tint:'#f6bb72',tone:532}
];
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const index=n=>clamp(Math.round(Number.isFinite(+n)?+n:1),0,2);
const event=(type,detail)=>new CustomEvent(type,{detail,bubbles:true,composed:true});
const prefersMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const template=document.createElement('template');
template.innerHTML=`
<style>
 :host{display:block;color:var(--relic-ink,#e8d2a6);font-family:Georgia,serif;max-width:720px;margin:auto}
 :host([hidden]){display:none}
 .stage{position:relative;isolation:isolate;aspect-ratio:950/692;touch-action:pan-y;user-select:none;-webkit-user-select:none}
 img,svg,.spill,.range{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
 img{object-fit:contain;-webkit-user-drag:none}
 .body{filter:drop-shadow(0 15px 18px #000a)}
 .needle{will-change:transform;transform-origin:var(--pivot-x,50%) var(--pivot-y,50%);filter:drop-shadow(1px 2px 1.7px #000a)}
 svg{overflow:visible;mix-blend-mode:screen}
 .spill{mix-blend-mode:screen;opacity:.34}
 .range{opacity:0;pointer-events:auto;z-index:5;touch-action:pan-y;cursor:grab;margin:0}
 .range:active{cursor:grabbing;touch-action:none}
 .stage:has(.range:focus-visible)::after{content:'';position:absolute;inset:8% 9%;border:1px solid #ba9c6590;border-radius:35px;pointer-events:none}
 .foot{margin:-.9rem auto 1.2rem;text-align:center;max-width:32rem;padding:0 1rem}
 .choice{display:block;font-size:clamp(1.18rem,3.65vw,1.65rem);letter-spacing:.07em;text-transform:uppercase;font-variant:small-caps;color:#f0d8a6}
 .note{display:block;margin-top:.35rem;font-size:clamp(.86rem,2.55vw,1.01rem);line-height:1.5;color:#c3b392;font-style:italic}
 :host([disabled]) .range{pointer-events:none}
 :host([disabled]) .stage{filter:grayscale(.74);opacity:.64}
 @media(prefers-reduced-motion:reduce){.needle{will-change:auto}}
</style>
<div class="stage" part="stage">
 <img class="body" alt="" draggable="false">
 <div class="spill"></div>
 <svg viewBox="0 0 950 692" aria-hidden="true">
   <defs><filter id="b" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5"/></filter></defs>
   <g class="trace" fill="none" stroke-linecap="round" stroke-linejoin="round"></g>
 </svg>
 <img class="needle" alt="" draggable="false">
 <input type="range" class="range" aria-label="Choose a route" min="0" max="2" step="1">
</div>
<p class="foot"><output class="choice" aria-live="polite"></output><span class="note">Turn the bronze needle, or use the arrow keys.</span></p>`;
const svg='http://www.w3.org/2000/svg';
class Wayfinder extends HTMLElement{
 static formAssociated=true;
 static get observedAttributes(){return ['value','disabled','aria-label'];}
 #v=1; #angle=0; #speed=0; #seek=1; #light=1; #stamp=0; #phase=1;
 #pointer=null; #frame=0; #pending=false; #last=0; #meta; #loops=[]; #audio; #internals;
 constructor(){
  super(); this.attachShadow({mode:'open'}).append(template.content.cloneNode(true));
  if(this.attachInternals)this.#internals=this.attachInternals();
  const q=x=>this.shadowRoot.querySelector(x);
  this.ui={stage:q('.stage'),lever:q('.needle'),base:q('.body'),trace:q('.trace'),ring:q('.spill'),slider:q('.range'),choice:q('.choice'),note:q('.note')};
  this.ready=Promise.resolve(typeof media.positions==='string'?fetch(media.positions).then(r=>{if(!r.ok)throw Error('Missing Wayfinder positions');return r.json();}):media.positions)
   .then(m=>{this.#meta=m;this.ui.stage.style.setProperty('--pivot-x',m.pivot[0]*100+'%');this.ui.stage.style.setProperty('--pivot-y',m.pivot[1]*100+'%');this.#engrave();this.#paint()});
  this.ui.base.src=media.body;this.ui.lever.src=media.needle;
  const input=this.ui.slider;
  input.addEventListener('input',e=>{e.stopPropagation();this.#choose(index(input.value));});
  input.addEventListener('change',e=>e.stopPropagation());
  input.addEventListener('keydown',e=>this.#key(e));
  input.addEventListener('pointerdown',e=>this.#down(e));
  input.addEventListener('pointermove',e=>this.#move(e));
  input.addEventListener('pointerup',e=>this.#up(e));
  for(const type of ['pointercancel','lostpointercapture'])input.addEventListener(type,e=>{if(this.#pointer?.id===e.pointerId)this.#cancel();});
 }
 connectedCallback(){this.#restore(this.getAttribute('value')??this.#v);this.#label();}
 disconnectedCallback(){cancelAnimationFrame(this.#frame);this.#frame=0;this.#last=0;this.#pointer=null;const a=this.#audio;this.#audio=null;a?.close().catch(()=>{});}
 attributeChangedCallback(name,old,value){if(old===value)return;if(name==='value')this.#restore(value??1);else this.#label();}
 formResetCallback(){this.#restore(this.getAttribute('value')??1);}
 formDisabledCallback(disabled){this.ui.slider.disabled=disabled||this.hasAttribute('disabled');}
 get value(){return this.#v;}
 set value(v){this.#restore(v);}
 get status(){return routes[this.#v].name;}
 #label(){
  this.ui.slider.disabled=this.hasAttribute('disabled');
  this.ui.slider.setAttribute('aria-label',this.getAttribute('aria-label')||'Choose a route');
 }
 #setUI(){
  const r=routes[this.#v];this.ui.slider.value=String(this.#v);this.ui.slider.setAttribute('aria-valuetext',r.name);
  this.ui.choice.textContent=r.name;this.#internals?.setFormValue(String(this.#v));
 }
 #restore(v){
  this.#pending=false;this.#v=this.#seek=this.#light=index(v);this.#angle=routes[this.#v].stop;this.#speed=0;this.#phase=1;this.#stamp=0;
  this.#setUI();this.#paint();
 }
 #key(e){
  if(this.ui.slider.disabled||e.altKey||e.metaKey||e.ctrlKey)return;
  let v=this.#seek;
  if(e.key==='Home')v=0;else if(e.key==='End')v=2;
  else if(e.key==='ArrowRight'||e.key==='ArrowUp')v+=1;
  else if(e.key==='ArrowLeft'||e.key==='ArrowDown')v-=1;
  else if(e.key==='Escape'){e.preventDefault();this.#cancel();return;}else return;
  e.preventDefault();this.#choose(index(v));
 }
 #point(e){const b=this.ui.stage.getBoundingClientRect();return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height];}
 #down(e){
  if(this.ui.slider.disabled||!this.#meta||e.button!==0||this.#pointer)return;
  const [x,y]=this.#point(e);
  if(x<.10||x>.90||y<.10||y>.90)return;
  this.ui.slider.focus({preventScroll:true});e.preventDefault();
  this.#pointer={id:e.pointerId,x,y,drag:false,start:this.#v,preview:this.#v};
  try{this.ui.slider.setPointerCapture(e.pointerId);}catch{}
  this.#wake();
 }
 #move(e){
  const p=this.#pointer;if(!p||p.id!==e.pointerId)return;
  const [x,y]=this.#point(e);if(Math.hypot(x-p.x,y-p.y)>.027)p.drag=true;
  if(!p.drag)return;
  const [px,py]=this.#meta.pivot;
  const raw=clamp(Math.atan2((x-px)*950,(py-y)*692)*180/Math.PI,-76,76);
  if(y>py+.055||e.pointerType==='touch'&&Math.abs(x-p.x)>Math.abs(y-p.y)) this.#angle=clamp(routes[p.start].stop+(x-p.x)*325,-76,76);
  else this.#angle=raw;
  p.preview=this.#angle< -31?0:this.#angle>31?2:1;
  this.#light=p.preview;this.#phase=prefersMotion()?1:.32;this.#speed=0;this.#paint();
 }
 #up(e){
  const p=this.#pointer;if(!p||p.id!==e.pointerId)return;
  this.#pointer=null;
  const [x,y]=this.#point(e);
  const near=this.#meta.seals.map(([a,b])=>Math.hypot((a-x)*950,(b-y)*692));
  const value=p.drag?p.preview:Math.min(...near)<112?near.indexOf(Math.min(...near)):(x<.42?0:x>.58?2:1);
  this.#choose(value);
 }
 #cancel(){
  this.#pointer=null;this.#pending=false;this.#seek=this.#light=this.#v;this.#phase=1;
  if(prefersMotion()){this.#angle=routes[this.#v].stop;this.#paint();return;}
  this.#wake();
 }
 #choose(v){
  if(this.ui.slider.disabled)return;
  const n=index(v);this.#seek=n;this.#pending=n!==this.#v;
  this.#stamp=performance.now();this.#light=this.#v;this.#phase=1;
  if(prefersMotion()){
   this.#angle=routes[n].stop;this.#pending?this.#commit():this.#paint();this.#phase=1;this.#paint();return;
  }
  this.#wake();
 }
 #commit(){
  this.#pending=false;this.#v=this.#light=this.#seek;this.#phase=0;this.#setUI();this.#knock();
  const detail={kind:'wayfinder',value:this.#v,status:this.status};
  this.dispatchEvent(event('input',detail));this.dispatchEvent(event('change',detail));
 }
 #wake(){
  if(!this.isConnected||this.#frame)return;
  this.#frame=requestAnimationFrame(t=>this.#animate(t));
 }
 #animate(t){
  this.#frame=0;
  const dt=clamp((t-(this.#last||t-16))/1000,.001,.032);this.#last=t;
  if(this.#pointer)return;
  const goal=routes[this.#seek].stop;
  this.#speed+=((goal-this.#angle)*230-this.#speed*20)*dt;
  this.#angle+=this.#speed*dt;
  if(this.#pending&&((Math.abs(goal-this.#angle)<4&&t-this.#stamp>82)||t-this.#stamp>420))this.#commit();
  const steady=Math.abs(goal-this.#angle)<.07&&Math.abs(this.#speed)<.35;
  if(steady)this.#angle=goal;
  this.#phase=Math.min(1,this.#phase+dt/.39);
  this.#paint();
  if(!steady||this.#pending||this.#phase<1)this.#wake();else this.#last=0;
 }
 #engrave(){
  const paths=this.#meta.routes;this.#loops=[];
  this.ui.trace.replaceChildren();
  for(let i=0;i<3;i++){
   const d=paths[i].map(([x,y],j)=>(j?'L':'M')+(x*950)+' '+(y*692)).join('');
   const halo=document.createElementNS(svg,'path'),line=document.createElementNS(svg,'path'),ring=document.createElementNS(svg,'circle');
   const [x,y]=this.#meta.seals[i];
   for(const [el,width] of [[halo,9],[line,1.8]]){el.setAttribute('d',d);el.setAttribute('pathLength','1');el.setAttribute('stroke',routes[i].tint);el.setAttribute('stroke-width',width);}
   halo.setAttribute('filter','url(#b)');
   ring.setAttribute('cx',x*950);ring.setAttribute('cy',y*692);ring.setAttribute('r','17');ring.setAttribute('stroke',routes[i].tint);ring.setAttribute('stroke-width','1.3');
   this.ui.trace.append(halo,line,ring);
   this.#loops.push([halo,line,ring]);
  }
 }
 #paint(){
  if(!this.#meta)return;
  this.ui.lever.style.transform='rotate('+this.#angle.toFixed(3)+'deg)';
  this.#loops.forEach(([halo,line,ring],i)=>{
   const live=i===this.#light;
   const phase=this.#phase*this.#phase*(3-2*this.#phase);
   halo.style.strokeDasharray=line.style.strokeDasharray=phase+' 1';
   halo.style.opacity=live?.47:0;line.style.opacity=live?.68:0;ring.style.opacity=live?phase*.46:0;
  });
  const [x,y]=this.#meta.seals[this.#light],m=routes[this.#light];
  this.ui.ring.style.background='radial-gradient(ellipse 8% 11% at '+(x*100)+'% '+(y*100)+'%,'+m.tint+' 0%,transparent 94%)';
  this.ui.ring.style.opacity=String(this.#phase*.46);
 }
 #knock(){
  if(!this.hasAttribute('sound')||document.hidden||window.RelicKit?.muted||window.Fellowship?.muted)return;
  try{
   const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;
   this.#audio??=new Context({latencyHint:'interactive'});
   const a=this.#audio;a.resume().catch(()=>{});
   const t=a.currentTime, freq=routes[this.#v].tone, volume=a.createGain(), f=a.createBiquadFilter();
   const n=a.createBuffer(1,Math.ceil(a.sampleRate*.065),a.sampleRate), channel=n.getChannelData(0);
   for(let i=0;i<channel.length;i++)channel[i]=(Math.random()*2-1)*Math.exp(-i/(a.sampleRate*.007));
   const tap=a.createBufferSource();tap.buffer=n;
   f.type='bandpass';f.frequency.value=1250;f.Q.value=1.1;tap.connect(f).connect(volume);
   const r=a.createOscillator(), g=a.createGain();r.frequency.value=freq;r.type='sine';r.connect(g).connect(volume);
   volume.gain.value=.16;volume.connect(a.destination);g.gain.setValueAtTime(.33,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);
   tap.start(t);r.start(t+.008);r.stop(t+.15);r.onended=()=>volume.disconnect();
  }catch{}
 }
}
customElements.define(TAG,Wayfinder);
})();
