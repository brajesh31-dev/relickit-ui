/* RelicKit UI · Field Seal. Independent Blender passes by the RelicKit project. */
(() => {
const TAG='fellowship-field-seal';
if(customElements.get(TAG))return;
const A=/* FIELD_SEAL_MEDIA */null;
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const cl=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const root=document.createElement('template');
root.innerHTML=`
<style>
:host{display:block;color:#e7cda2;width:100%;max-width:660px;margin:auto;font:inherit}
:host([hidden]){display:none}
.frame{position:relative;isolation:isolate;aspect-ratio:900/760;user-select:none;-webkit-user-select:none}
img{position:absolute;width:100%;height:100%;inset:0;pointer-events:none;object-fit:contain;-webkit-user-drag:none}
.press{filter:drop-shadow(0 13px 13px #000b)}
.ram,.lever{will-change:transform}
.lever{transform-origin:var(--origin-x) var(--origin-y)}
.act{position:absolute;left:17%;top:18%;width:69%;height:65%;z-index:2;border:0;padding:0;background:transparent;cursor:grab;touch-action:none}
.act:active{cursor:grabbing}
.act::after{content:'Pull here';position:absolute;left:var(--grip-x);top:var(--grip-y);transform:translate(15%,-34%);color:#ffe7b5;background:#291d14eb;border:1px solid #c6a365;padding:.26em .50em;font:italic clamp(.76rem,1.8vw,.98rem)/1.13 Georgia,serif;white-space:nowrap;box-shadow:1px 2px 5px #0009;border-radius:2px;pointer-events:none}
.act:hover::after,.act:focus-visible::after{color:#fff1cf;background:#624327}
.act[aria-pressed=true]::after{display:none}
@media(max-width:430px){.act::after{transform:translate(-7%,-92%)}}
.act:focus-visible,.lift:focus-visible{outline:1px solid #ecd392;outline-offset:3px;border-radius:12px}
.lift{position:absolute;z-index:3;right:13%;bottom:14%;padding:.4em .7em;color:#edd4a7;background:#201911ef;border:1px solid #917148;border-radius:2px;font:italic clamp(.78rem,2vw,.91rem) Georgia,serif;cursor:pointer}
.lift[hidden]{display:none}
.rim{position:absolute;pointer-events:none;inset:0;mix-blend-mode:screen}
.read{display:block;margin:-.9rem 0 0;text-align:center;text-transform:uppercase;font:clamp(1.04rem,3vw,1.48rem) Georgia,serif;letter-spacing:.11em}
.hint{display:block;text-align:center;color:#bba88a;font:italic clamp(.78rem,2.5vw,.99rem) Georgia,serif;margin:.42rem 0 0}
:host([disabled]) .frame{opacity:.70;filter:grayscale(.85)}
</style>
<div class="frame" part="frame">
 <img class="press" alt="" draggable="false">
 <img class="wax" alt="" draggable="false">
 <img class="mark" alt="" draggable="false">
 <div class="rim"></div>
 <img class="ram" alt="" draggable="false">
 <img class="lever" alt="" draggable="false">
 <button class="act" type="button" aria-label="Pull press lever"></button>
 <button class="lift" type="button" hidden>Lift paper to remove seal</button>
</div>
<output class="read" aria-live="polite"></output>
<i class="hint">Click the press, or drag its handle down.</i>`;
class FieldSeal extends HTMLElement{
 static formAssociated=true;
 static get observedAttributes(){return ['value','disabled'];}
 #sealed=false; #travel=0; #goal=0; #velocity=0; #flash=0; #mode='rest'; #pointer=null; #frame=0; #last=0; #audio; #fd;
 constructor(){
  super();this.attachShadow({mode:'open'}).append(root.content.cloneNode(true));
  this.#fd=this.attachInternals?.();
  const q=s=>this.shadowRoot.querySelector(s);
  this.ui={frame:q('.frame'),press:q('.press'),wax:q('.wax'),mark:q('.mark'),ram:q('.ram'),lever:q('.lever'),act:q('.act'),lift:q('.lift'),read:q('.read'),rim:q('.rim')};
  if(!A)throw Error('Build Field Seal before using it.');
  for(const key of ['press','wax','mark','ram','lever'])this.ui[key].src=A[key];
  const g=A.positions.grip,p=A.positions.leverPivot;
  this.ui.act.style.setProperty('--grip-x',(g[0]*100-17)/.69+'%');
  this.ui.act.style.setProperty('--grip-y',(g[1]*100-18)/.65+'%');
  this.ui.frame.style.setProperty('--origin-x',p[0]*100+'%');this.ui.frame.style.setProperty('--origin-y',p[1]*100+'%');
  this.ready=Promise.all(['press','wax','mark','ram','lever'].map(key=>this.ui[key].decode()));
  const act=this.ui.act;
  act.addEventListener('pointerdown',e=>this.#down(e));act.addEventListener('pointermove',e=>this.#move(e));
  act.addEventListener('pointerup',e=>this.#up(e));
  for(const type of ['pointercancel','lostpointercapture'])act.addEventListener(type,()=>{if(this.#pointer)this.#abort();});
  act.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();this.#abort();}});
  act.addEventListener('click',e=>{if(e.detail===0)this.#press();});
  this.ui.lift.addEventListener('click',()=>this.#revoke());
 }
 connectedCallback(){this.#restore(this.hasAttribute('value')?this.getAttribute('value'):this.#sealed);this.#state();}
 disconnectedCallback(){cancelAnimationFrame(this.#frame);this.#frame=0;this.#pointer=null;this.#last=0;this.#audio?.close().catch(()=>{});this.#audio=null;}
 attributeChangedCallback(k,old,v){if(k==='value'&&old!==v)this.#restore(v);else this.#state();}
 formResetCallback(){this.#restore(this.getAttribute('value'));}
 formDisabledCallback(disabled){this.ui.act.disabled=this.ui.lift.disabled=disabled||this.hasAttribute('disabled');}
 get value(){return Number(this.#sealed);}
 set value(v){this.#restore(v);}
 get status(){return this.#sealed?'Sealed on the ledger':'Awaiting review';}
 #restore(v){
  this.#mode='rest';this.#goal=this.#travel=this.#velocity=this.#flash=0;
  this.#sealed=v===1||v==='1'||v===true;this.#state();this.#paint();
 }
 #state(){
  this.ui.act.disabled=this.ui.lift.disabled=this.hasAttribute('disabled');
  this.ui.act.setAttribute('aria-label',this.#sealed?'Review seal is already pressed':'Pull press lever');
  this.ui.act.setAttribute('aria-pressed',String(this.#sealed));
  this.ui.lift.hidden=!this.#sealed;this.ui.read.textContent=this.status;
  this.#fd?.setFormValue(String(this.value));
 }
 #commit(kind){
  this.#sealed=kind==='seal';this.#state();this.#sound(this.#sealed);this.#flash=reduce()?0:1;
  const detail={kind:'field-seal',value:this.value,status:this.status};
  for(const type of [kind,'input','change'])this.dispatchEvent(new CustomEvent(type,{bubbles:true,composed:true,detail}));
 }
 #down(e){
  if(this.ui.act.disabled||this.#sealed||this.#mode!=='rest'||this.#pointer||e.button!==0)return;
  e.preventDefault();this.ui.act.focus({preventScroll:true});
  this.#pointer={id:e.pointerId,y:e.clientY,drag:false,progress:0};
  try{this.ui.act.setPointerCapture(e.pointerId);}catch{}
 }
 #move(e){
  const p=this.#pointer;if(!p||p.id!==e.pointerId)return;
  const delta=e.clientY-p.y,travel=Math.max(38,this.ui.frame.clientHeight*.22);
  if(Math.abs(delta)>9)p.drag=true; if(!p.drag)return;
  p.progress=cl(delta/travel);
  if(!reduce()){this.#travel=p.progress*.91;this.#paint();}
 }
 #up(e){
  const p=this.#pointer;if(!p||p.id!==e.pointerId)return;
  this.#pointer=null;
  if(!p.drag||p.progress>=.80)this.#press();
  else this.#abort();
 }
 #abort(){
  this.#pointer=null;
  if(this.#sealed)return;
  this.#mode='rest';this.#goal=0;
  if(reduce()){this.#travel=0;this.#paint();}else this.#wake();
 }
 #press(){
  if(this.ui.act.disabled||this.#sealed||this.#mode!=='rest')return;
  if(reduce()){this.#commit('seal');this.#paint();return;}
  this.#mode='press';this.#goal=1;this.#wake();
 }
 #revoke(){
  if(this.ui.lift.disabled||!this.#sealed||this.#mode!=='rest')return;
  this.#commit('revoke');this.#goal=0;
  this.#paint();if(!reduce())this.#wake();
  this.ui.act.focus({preventScroll:true});
 }
 #wake(){if(!this.#frame&&this.isConnected)this.#frame=requestAnimationFrame(t=>this.#tick(t));}
 #tick(t){
  this.#frame=0;
  const dt=cl((t-(this.#last||t-16))/1000,.001,.030);this.#last=t;if(this.#pointer)return;
  this.#velocity+=((this.#goal-this.#travel)*330-this.#velocity*28)*dt;
  this.#travel+=this.#velocity*dt;this.#flash=Math.max(0,this.#flash-dt*2.8);
  if(this.#mode==='press'&&this.#travel>=.925){
   this.#mode='contact';this.#commit('seal');this.#lastContact=t;
  }
  if(this.#mode==='contact'&&t-this.#lastContact>=90){this.#mode='lift';this.#goal=0;}
  const still=Math.abs(this.#goal-this.#travel)<.003&&Math.abs(this.#velocity)<.025;
  if(still&&this.#mode==='lift'){this.#mode='rest';this.#travel=0;}
  this.#paint();
  if(!still||this.#mode==='contact'||this.#flash)this.#wake();
  else this.#last=0;
 }
 #lastContact=0;
 #paint(){
  const x=cl(this.#travel,0,1.04), y=cl((x-.13)/.87,0,1.04), p=A.positions;
  this.ui.lever.style.transform='rotate('+(x*17.5).toFixed(2)+'deg)';
  this.ui.ram.style.transform='translate('+((p.ramDown[0]-p.ramUp[0])*y*100).toFixed(3)+'%, '+((p.ramDown[1]-p.ramUp[1])*y*100).toFixed(3)+'%)';
  this.ui.wax.style.opacity=this.#sealed?'0':'1';
  this.ui.mark.style.opacity=this.#sealed?'1':'0';
  this.ui.rim.style.background='radial-gradient(ellipse 8% 5% at '+p.wax[0]*100+'% '+p.wax[1]*100+'%, #f9a15c, transparent)';
  this.ui.rim.style.opacity=String(this.#flash*.21);
 }
 #sound(sealed){
  if(!this.hasAttribute('sound')||document.hidden||window.RelicKit?.muted||window.Fellowship?.muted)return;
  try{
   const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
   this.#audio??=new C();this.#audio.resume().catch(()=>{});
   const a=this.#audio,t=a.currentTime,m=a.createGain(),f=a.createBiquadFilter();
   m.gain.value=.17;f.type='lowpass';f.frequency.value=sealed?1100:3400;m.connect(a.destination);f.connect(m);
   const b=a.createBuffer(1,Math.ceil(a.sampleRate*.098),a.sampleRate),v=b.getChannelData(0);
   for(let i=0;i<v.length;i++){const e=Math.exp(-i/(a.sampleRate*(sealed?.010:.024)));v[i]=(Math.random()*2-1)*e;}
   const s=a.createBufferSource();s.buffer=b;s.connect(f);s.start(t);
   const o=a.createOscillator(),q=a.createGain();o.frequency.setValueAtTime(sealed?149:420,t);o.frequency.exponentialRampToValueAtTime(sealed?89:196,t+.043);
   q.gain.setValueAtTime(.34,t);q.gain.exponentialRampToValueAtTime(.001,t+.090);
   o.connect(q).connect(m);o.start(t);o.stop(t+.11);o.onended=()=>m.disconnect();
  }catch{}
 }
}
customElements.define(TAG,FieldSeal);
})();
