/* RelicKit · Lamplighter’s Collar. The glass and handle are calibrated Blender passes. */
(() => {
 const name='fellowship-lamplighter-collar', A=/* LAMPLIGHTER_MEDIA */null;
 if(customElements.get(name))return;
 const clip=(x,a=0,b=100)=>Math.min(b,Math.max(a,x));
 const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const svg='http://www.w3.org/2000/svg';
 function E(type,v){return new CustomEvent(type,{bubbles:true,composed:true,detail:{kind:'lamplighter-collar',value:v,status:v+'% light'}});}
 const T=document.createElement('template');
 T.innerHTML=`
<style>
 :host{display:block;width:100%;max-width:670px;margin:auto;color:#e9d3aa;font-family:Georgia,serif}
 :host([hidden]){display:none}
 .stage{position:relative;aspect-ratio:900/710;isolation:isolate;overflow:clip;user-select:none;-webkit-user-select:none}
 img,svg,.spill{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none}
 .housing{filter:drop-shadow(0 12px 14px #000a)}
 .lens{mix-blend-mode:screen;filter:saturate(1.34)}
 .handle{will-change:transform;filter:drop-shadow(1px 2px 2px #000d)}
 .spill{mix-blend-mode:screen}
 .input{position:absolute;inset:3% 5%;touch-action:none;cursor:grab;}
 .input:active{cursor:grabbing}
 .input input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:inherit}
 .input:has(:focus-visible){outline:1px solid #ead09b;border-radius:40%;outline-offset:4px}
 .mark{position:absolute;left:0;top:0;pointer-events:none;transform:translate(7%,6%);color:#ffdfaa;background:#211910ee;border:1px solid #a9884f;border-radius:2px;padding:.28em .47em;white-space:nowrap;font:italic clamp(.74rem,1.8vw,.98rem) Georgia,serif}
 .read{text-align:center;display:block;margin:-.2rem auto 0;font-size:clamp(1.16rem,3.2vw,1.6rem);font-variant:small-caps;letter-spacing:.09em}
 .hint{text-align:center;display:block;color:#c3ad87;font-style:italic;margin:.35rem auto 0;font-size:clamp(.86rem,2vw,1.03rem)}
 :host([disabled]) .stage{filter:grayscale(.68);opacity:.65}
 @media(max-width:420px){.mark{transform:translate(-30%,-52%)}}
</style>
<div class="stage" part="stage">
 <img class="housing" alt="" draggable="false"><div class="spill"></div>
 <img class="lens" alt="" draggable="false">
 <svg viewBox="0 0 900 710" aria-hidden="true">
 <defs>
  <mask id="iris"><rect width="900" height="710" fill="white"/><path class="hole" fill="black"/></mask>
  <radialGradient id="steel"><stop stop-color="#334140"/><stop offset=".57" stop-color="#23322d"/><stop offset="1" stop-color="#101515"/></radialGradient>
  <linearGradient id="patina" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8c7756"/><stop offset=".6" stop-color="#242c2a"/><stop offset="1" stop-color="#141819"/></linearGradient>
 </defs>
 <g mask="url(#iris)" class="leaves">
   <circle fill="url(#steel)" class="baffle"/>
   <g class="lines" fill="none" stroke="url(#patina)" stroke-width="3.2" stroke-opacity=".76"></g>
 </g>
 </svg>
 <img class="handle" alt="" draggable="false"><div class="mark">Turn collar</div>
 <label class="input"><input type="range" min="0" max="100" step="1" aria-label="Lantern light level"></label>
</div>
<output class="read" aria-live="polite"></output>
<span class="hint">Drag the bronze handle, or tap around the collar.</span>`;
 class Collar extends HTMLElement{
  static formAssociated=true;
  static get observedAttributes(){return ['value','disabled'];}
  #value=38;#disp=38;#velocity=0;#frame=0;#last=0;#contact=false;#held=null;#audio;#fd;#disabled=false;
  constructor(){
   super();if(!A)throw Error('Bundle the Lamplighter first.');
   this.attachShadow({mode:'open'}).append(T.content.cloneNode(true));this.#fd=this.attachInternals?.();
   const q=s=>this.shadowRoot.querySelector(s);
   this.ui={stage:q('.stage'),housing:q('.housing'),lens:q('.lens'),handle:q('.handle'),mark:q('.mark'),input:q('input'),read:q('.read'),hole:q('.hole'),leaves:q('.leaves'),lines:q('.lines'),steel:q('.baffle'),spill:q('.spill')};
   const imgs=['housing','lens','handle'];
   this.ready=Promise.all(imgs.map(k=>{this.ui[k].src=A[k];return this.ui[k].decode();}));
   const [x,y]=A.positions.center,[rx]=A.positions.irisRim;
   this.x=x*900;this.y=y*710;this.r=(rx-x)*900;
   for(const [k,v] of Object.entries({cx:this.x,cy:this.y,r:this.r+1}))this.ui.steel.setAttribute(k,v);
   this.ui.handle.style.transformOrigin=(x*100)+'% '+(y*100)+'%';
   for(let i=0;i<6;i++){
    const facet=document.createElementNS(svg,'path');
    facet.setAttribute('d',`M${this.x} ${this.y} Q${this.x+this.r*.42} ${this.y-this.r*.15} ${this.x+this.r*.88} ${this.y-this.r*.47} l-${this.r*.18} -${this.r*.17} Q${this.x+this.r*.20} ${this.y-this.r*.28} ${this.x} ${this.y} Z`);
    facet.setAttribute('fill','url(#patina)');facet.setAttribute('stroke','none');facet.setAttribute('opacity','.43');
    facet.setAttribute('transform',`rotate(${i*60} ${this.x} ${this.y})`);this.ui.lines.append(facet);
    const p=document.createElementNS(svg,'path');p.setAttribute('d',`M${this.x} ${this.y} Q${this.x+this.r*.51} ${this.y-this.r*.20} ${this.x+this.r*.88} ${this.y-this.r*.47}`);
    p.setAttribute('transform',`rotate(${i*60} ${this.x} ${this.y})`);this.ui.lines.append(p);
   }
   const el=this.ui.input;
   el.addEventListener('input',e=>{e.stopPropagation();this.#adjust(+el.value);});
   el.addEventListener('change',e=>{e.stopPropagation();this.dispatchEvent(E('change',this.#value));});
   el.addEventListener('pointerdown',e=>this.#down(e));
   el.addEventListener('pointermove',e=>this.#move(e));
   el.addEventListener('pointerup',e=>this.#up(e));
   for(const t of ['pointercancel','lostpointercapture'])el.addEventListener(t,()=>this.#cancel());
   el.addEventListener('keydown',e=>{if(e.key==='Escape'&&this.#held){e.preventDefault();this.#cancel();}});
  }
  connectedCallback(){this.#restore(this.getAttribute('value')??this.#value);this.#enable();}
  disconnectedCallback(){cancelAnimationFrame(this.#frame);this.#frame=0;this.#last=0;this.#held=null;const a=this.#audio;this.#audio=null;a?.close().catch(()=>{});}
  attributeChangedCallback(k,old,v){if(k==='value'&&old!==v)this.#restore(v??38);else this.#enable();}
  get value(){return this.#value;}
  set value(v){this.#restore(v);}
  get status(){return this.#value+'% light';}
  formResetCallback(){this.#restore(this.getAttribute('value')??38);}
  formDisabledCallback(v){this.#disabled=v;this.#enable();}
  #enable(){this.ui.input.disabled=this.#disabled||this.hasAttribute('disabled');}
  #label(){
   this.ui.read.textContent=this.status;this.ui.input.value=String(this.#value);
   this.ui.input.setAttribute('aria-valuetext',this.status);this.#fd?.setFormValue(String(this.#value));
  }
  #restore(v){
   this.#value=this.#disp=clip(Math.round(Number(v)||0));this.#velocity=0;this.#label();this.#paint();
  }
  #adjust(n){
   const v=clip(Math.round(n));if(v===this.#value)return;
   const stop=v===0||v===100;this.#value=v;this.#label();
   if(stop&&!this.#contact)this.#sound();this.#contact=stop;
   if(still()){this.#disp=v;this.#paint();}else this.#wake();
   this.dispatchEvent(E('input',v));
  }
  #get(e){
   const b=this.ui.stage.getBoundingClientRect(),[cx,cy]=A.positions.center;
   const x=(e.clientX-b.x)/b.width-cx,y=(e.clientY-b.y)/b.height-cy;
   return {radius:Math.hypot(x,y*710/900),a:Math.atan2(y*710,x*900)*180/Math.PI};
  }
  #point({a}){return clip((a+68)/1.90);}
  #down(e){
   if(e.button!==0||this.ui.input.disabled)return;
   e.preventDefault();this.ui.input.focus({preventScroll:true});
   const p=this.#get(e);
   this.#held={id:e.pointerId,start:this.#value,inner:p.radius<.092};
   try{this.ui.input.setPointerCapture(e.pointerId);}catch{}
   if(!this.#held.inner)this.#adjust(this.#point(p));
  }
  #move(e){if(this.#held?.id!==e.pointerId)return;const p=this.#get(e);if(p.radius>.12){this.#held.inner=false;this.#adjust(this.#point(p));}}
  #up(e){
   if(this.#held?.id!==e.pointerId)return;
   const h=this.#held;this.#held=null;
   if(h.inner)this.#adjust(this.#value<95?this.#value+12:0);
   if(this.#value!==h.start)this.dispatchEvent(E('change',this.#value));
  }
  #cancel(){if(!this.#held)return;const v=this.#held.start;this.#held=null;this.#restore(v);}
  #wake(){if(this.isConnected&&!this.#frame)this.#frame=requestAnimationFrame(t=>this.#tick(t));}
  #tick(t){
   this.#frame=0;const dt=clip((t-(this.#last||t-16))/1000,.001,.032);this.#last=t;
   this.#velocity+=((this.#value-this.#disp)*184-this.#velocity*20)*dt;
   this.#disp+=this.#velocity*dt;const done=Math.abs(this.#value-this.#disp)<.10&&Math.abs(this.#velocity)<.35;
   if(done){this.#disp=this.#value;this.#last=0;}this.#paint();if(!done)this.#wake();
  }
  #paint(){
   const p=clip(this.#disp)/100, r=this.r*(.027+.942*p), phase=(p*.36-.17);
   const poly=Array.from({length:12},(_,i)=>{const a=i*Math.PI/6+phase,k=i%2?.95:1;return [this.x+Math.cos(a)*r*k,this.y+Math.sin(a)*r*k].map(v=>v.toFixed(2)).join(' ');});
   this.ui.hole.setAttribute('d','M'+poly.join(' L')+' Z');
   this.ui.lines.setAttribute('transform',`rotate(${-52*p} ${this.x} ${this.y})`);
   this.ui.lens.style.opacity=String(.5+.5*p);
   const [hx,hy]=A.positions.handle, [cx,cy]=A.positions.center;
   const raw=Math.atan2((hy-cy)*710,(hx-cx)*900);
   const spin=(-68+190*p)-raw*180/Math.PI;
   const rad=Math.hypot((hy-cy)*710,(hx-cx)*900), a=(spin*Math.PI/180+raw);
   this.ui.handle.style.transform=`rotate(${spin}deg)`;
   this.ui.mark.style.left=(cx+Math.cos(a)*rad/900)*100+'%';
   this.ui.mark.style.top=(cy+Math.sin(a)*rad/710)*100+'%';
   this.ui.spill.style.opacity=String(p*.40);
   this.ui.spill.style.background='radial-gradient(ellipse 44% 49% at 49% 55%, #ff9a45, transparent 90%)';
  }
  #sound(){
   if(!this.hasAttribute('sound')||document.hidden||window.RelicKit?.muted||window.Fellowship?.muted)return;
   try{
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    this.#audio??=new C();this.#audio.resume().catch(()=>{});
    const a=this.#audio,t=a.currentTime,g=a.createGain(),o=a.createOscillator();
    o.type='triangle';o.frequency.setValueAtTime(346,t);o.frequency.exponentialRampToValueAtTime(143,t+.036);
    g.gain.setValueAtTime(.073,t);g.gain.exponentialRampToValueAtTime(.001,t+.081);o.connect(g).connect(a.destination);o.start(t);o.stop(t+.090);o.onended=()=>g.disconnect();
   }catch{}
  }
 }
 customElements.define(name,Collar);
})();
