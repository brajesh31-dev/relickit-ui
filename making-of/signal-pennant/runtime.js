/* RelicKit UI · Signal Pennant · original mast, halyard and linen Blender layers. */
(() => {
 const TAG='fellowship-signal-pennant',A=/* PENNANT_MEDIA */null;
 if(customElements.get(TAG))return;
 const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
 const rm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const T=document.createElement('template');
 T.innerHTML=`
<style>
 :host{display:block;width:100%;max-width:680px;margin:auto;color:#e6cfa3;font-family:Georgia,serif}
 :host([hidden]){display:none}
 .stage{position:relative;isolation:isolate;aspect-ratio:900/765;overflow:clip;user-select:none;-webkit-user-select:none}
 img,svg{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}
 .stand{filter:drop-shadow(0 13px 12px #0009)}
 .flag,.bead{will-change:transform}
 .flag{filter:drop-shadow(1px 2px 2px #0007)}
 .zone{position:absolute;inset:12% 8% 9%;border:0;margin:0;background:transparent;padding:0;cursor:grab;touch-action:none;}
 .zone:active{cursor:grabbing}
 .zone:focus-visible{outline:1px solid #dbba75;outline-offset:1px;border-radius:24px}
 .hint-marker{position:absolute;pointer-events:none;border:1px solid #ab8650;border-radius:2px;padding:.22em .52em;
  background:#2a1b14ee;color:#f9dfaa;font:italic clamp(.74rem,2vw,.96rem) Georgia,serif;white-space:nowrap}
 .zone:hover~.hint-marker,.zone:focus-visible~.hint-marker{background:#624327}
 output{display:block;text-align:center;font:clamp(1rem,3.1vw,1.5rem) Georgia,serif;letter-spacing:.1em;text-transform:uppercase;margin:-.4rem 0 .45rem}
 .sub{display:block;text-align:center;font:italic clamp(.83rem,2.4vw,1rem) Georgia,serif;color:#bcaa8d}
 :host([disabled]) .stage{opacity:.65;filter:grayscale(.60)}
</style>
<div class="stage" part="stage">
 <img class="stand" alt="" draggable="false">
 <img class="flag" alt="" draggable="false">
 <svg aria-hidden="true" viewBox="0 0 900 765"><path class="slack" fill="none" stroke="#b7a07a" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1.5 1"/></svg>
 <img class="bead" alt="" draggable="false">
 <button class="zone" type="button" role="switch" aria-label="Raise the signal pennant" aria-checked="false"></button>
 <span class="hint-marker" aria-hidden="true">Pull cord</span>
</div>
<output aria-live="polite"></output><span class="sub">Pull the cord down or click the stand to change the signal.</span>`;
 class Pennant extends HTMLElement{
  static formAssociated=true;
  static get observedAttributes(){return ['value','disabled'];}
  #value=0;#travel=0;#velocity=0;#goal=0;#pending=false;#frame=0;#pointer=null;#last=0;#stamp=0;#disabled=false;#lastPointer=-Infinity;#internals;#audio;
  constructor(){
   super();if(!A)throw Error('Bundle Signal Pennant before loading it.');
   this.attachShadow({mode:'open'}).append(T.content.cloneNode(true));this.#internals=this.attachInternals?.();
   const q=s=>this.shadowRoot.querySelector(s);
   this.ui={stage:q('.stage'),stand:q('.stand'),flag:q('.flag'),bead:q('.bead'),zone:q('button'),label:q('.hint-marker'),read:q('output'),line:q('.slack')};
   for(const k of ['stand','flag','bead'])this.ui[k].src=A[k];
   this.ready=Promise.all(['stand','flag','bead'].map(k=>this.ui[k].decode()));
   this.ui.flag.style.transformOrigin=(A.positions.pivot[0]*100)+'% '+(A.positions.pivot[1]*100)+'%';
   const z=this.ui.zone;
   z.addEventListener('pointerdown',e=>this.#down(e));
   z.addEventListener('pointermove',e=>this.#move(e));
   z.addEventListener('pointerup',e=>this.#up(e));
   for(const t of ['pointercancel','lostpointercapture'])z.addEventListener(t,()=>{if(this.#pointer)this.#cancel();});
   z.addEventListener('click',e=>{if(performance.now()-this.#lastPointer>450)this.#toggle();});
   z.addEventListener('keydown',e=>{if(e.key==='Escape'&&(this.#pointer||this.#pending)){e.preventDefault();this.#cancel();}
   else if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)this.#toggle();}});
  }
  connectedCallback(){this.#restore(this.getAttribute('value')??this.#value);this.#enable();}
  disconnectedCallback(){cancelAnimationFrame(this.#frame);this.#frame=0;this.#last=0;this.#pointer=null;let a=this.#audio;this.#audio=null;a?.close().catch(()=>{});}
  attributeChangedCallback(k,old,v){if(k==='value'&&old!==v)this.#restore(v);else this.#enable();}
  get value(){return this.#value;}
  set value(v){this.#restore(v);}
  get status(){return this.#value?'Signal displayed':'Pennant lowered';}
  formResetCallback(){this.#restore(this.getAttribute('value'));}
  formDisabledCallback(v){this.#disabled=v;this.#enable();}
  #enable(){this.ui.zone.disabled=this.#disabled||this.hasAttribute('disabled');}
  #update(){
   this.ui.read.textContent=this.status;this.ui.zone.setAttribute('aria-checked',String(Boolean(this.#value)));
   this.ui.zone.setAttribute('aria-label',this.#value?'Lower the signal pennant':'Raise the signal pennant');
   this.ui.label.textContent=this.#value?'Lower signal':'Pull cord';
   this.#internals?.setFormValue(String(this.#value));
  }
  #restore(v){this.#value=this.#goal=this.#travel=Number(v===1||v==='1'||v===true);this.#pending=false;this.#velocity=0;this.#stamp=0;this.#update();this.#paint();}
  #down(e){
   if(this.ui.zone.disabled||e.button!==0||this.#pointer)return;
   if(this.#pending)this.#cancel();
   e.preventDefault();this.ui.zone.focus({preventScroll:true});
   this.#pointer={id:e.pointerId,y:e.clientY,drag:false,strength:0};
   try{this.ui.zone.setPointerCapture(e.pointerId);}catch{}
  }
  #move(e){
   const h=this.#pointer;if(!h||h.id!==e.pointerId)return;
   const d=e.clientY-h.y;
   if(Math.abs(d)>8)h.drag=true;if(!h.drag)return;
   h.strength=clamp(d/Math.max(38,this.ui.stage.clientHeight*.26));
   if(!rm()){this.#travel=this.#value+(this.#value?-1:1)*h.strength*.81;this.#paint();}
  }
  #up(e){
   const h=this.#pointer;if(!h||h.id!==e.pointerId)return;
   this.#pointer=null;this.#lastPointer=performance.now();
   if(!h.drag||h.strength>=.71)this.#toggle();else this.#cancel();
  }
  #cancel(){this.#pointer=null;this.#goal=this.#value;this.#pending=false;if(rm()){this.#travel=this.#value;this.#paint();}else this.#wake();}
  #toggle(){
   if(this.ui.zone.disabled||this.#pending)return;
   this.#goal=1-this.#value;this.#pending=true;this.#stamp=performance.now();
   if(rm()){this.#travel=this.#goal;this.#commit();this.#paint();}else this.#wake();
  }
  #commit(){
   const previous=this.#value;this.#value=this.#goal;this.#pending=false;this.#update();this.#sound();
   const detail={kind:'signal-pennant',value:this.#value,previous,status:this.status};
   this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,detail}));
  }
  #wake(){if(!this.#frame&&this.isConnected)this.#frame=requestAnimationFrame(t=>this.#animate(t));}
  #animate(t){
   this.#frame=0;
   const dt=clamp((t-(this.#last||t-16))/1000,.001,.031);this.#last=t;if(this.#pointer)return;
   this.#velocity+=((this.#goal-this.#travel)*152-this.#velocity*19)*dt;
   this.#travel+=this.#velocity*dt;
   if(this.#pending&&((t-this.#stamp>120&&Math.abs(this.#travel-this.#goal)<.08)||t-this.#stamp>530))this.#commit();
   if(Math.abs(this.#travel-this.#goal)>.004||Math.abs(this.#velocity)>.03||this.#pending)this.#wake();
   else{this.#travel=this.#goal;this.#last=0;}
   this.#paint();
  }
  #paint(){
   const p=clamp(this.#travel),dx=(A.positions.lower[0]-A.positions.pivot[0])*100*(1-p),dy=(A.positions.lower[1]-A.positions.pivot[1])*100*(1-p);
   const unfurl=clamp((p-.11)/.84), ease=unfurl*unfurl*(3-2*unfurl);
   const flagX=.18+.82*ease,flagY=.24+.76*clamp(p*1.19);
   this.ui.flag.style.transform='translate('+dx.toFixed(3)+'%, '+dy.toFixed(3)+'%) scale('+flagX.toFixed(4)+','+flagY.toFixed(4)+')';
   const flex=this.#pointer?this.#pointer.strength:(this.#pending?Math.sin(p*Math.PI)*.64:0);
   const offset=flex*6;
   this.ui.bead.style.transform='translateY('+offset+'%)';
   const [x,y]=A.positions.bead;
   this.ui.label.style.left=clamp(x*100+4,3,70)+'%';this.ui.label.style.top=clamp(y*100+offset-1,5,87)+'%';
   this.ui.line.setAttribute('d',`M${x*900} ${(y-.17)*765} Q${(x+.016*flex)*900} ${(y-.076)*765} ${x*900} ${(y+offset/100)*765}`);
  }
  #sound(){
   if(!this.hasAttribute('sound')||document.hidden||window.RelicKit?.muted||window.Fellowship?.muted)return;
   try{
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    this.#audio??=new C();this.#audio.resume().catch(()=>{});
    const c=this.#audio,t=c.currentTime,filter=c.createBiquadFilter(),gain=c.createGain();
    filter.type='bandpass';filter.frequency.value=this.#value?1120:720;filter.Q.value=.75;
    gain.gain.value=.11;filter.connect(gain).connect(c.destination);
    const b=c.createBuffer(1,Math.floor(c.sampleRate*.13),c.sampleRate),y=b.getChannelData(0);
    for(let i=0;i<y.length;i++)y[i]=(Math.random()*2-1)*Math.exp(-i/(c.sampleRate*.020))*Math.sin(i*.02)**2;
    const s=c.createBufferSource();s.buffer=b;s.connect(filter);s.start(t);s.onended=()=>gain.disconnect();
   }catch{}
  }
 }
 customElements.define(TAG,Pennant);
})();
