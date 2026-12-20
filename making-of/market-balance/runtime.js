/* Market Balance, RelicKit UI. MIT. Browser runtime; render assets inlined by bundle.mjs. */
(() => {
  const art = /* @ASSETS@ */ null;
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const percentage=value=>value!=null && String(value).trim()!=='' && Number.isFinite(Number(value)) ? clamp(Math.round(Number(value)),0,100) : 50;
  const markup=`
  <style>
    :host{display:block;width:100%;min-width:0;color:#f0d4a3;font-family:Georgia,serif}
    :host([hidden]){display:none}
    *{box-sizing:border-box}
    section{width:100%;container-type:inline-size;isolation:isolate}
    .scene{position:relative;width:100%;aspect-ratio:984/504;isolation:isolate}
    .scene img{position:absolute;pointer-events:none;user-select:none}
    .body{width:100%;height:100%;inset:0}
    .beam{left:50%;top:27.857%;width:71.2195%;transform:translate(-50%,-50%) rotate(var(--angle,0deg));z-index:3}
    .pan{width:32.0732%;left:var(--px);top:var(--py);transform:translate(-50%,-6.88%);z-index:2}
    .house{position:absolute;inset:3% 12% auto;text-align:center;margin:0;pointer-events:none;color:#eac686;text-transform:uppercase;letter-spacing:.26em;font-size:clamp(9px,2.12cqi,14px);font-weight:700}
    .rail{position:absolute;left:50%;top:85.715%;width:calc(74.15% + var(--thumb));height:44px;transform:translate(-50%,-50%);z-index:5;--thumb:clamp(24px,5.8cqi,45px)}
    .rail input{width:100%;height:100%;appearance:none;-webkit-appearance:none;background:transparent;padding:0;margin:0;display:block;touch-action:none;cursor:ew-resize;border-radius:5px}
    .rail input:focus-visible{outline:2px solid #ffe8a7;outline-offset:3px}
    .rail input:disabled{cursor:default;opacity:.55}
    input::-webkit-slider-runnable-track{height:var(--thumb);background:transparent}
    input::-moz-range-track{height:var(--thumb);background:transparent}
    input::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:var(--thumb);height:var(--thumb);border:0;border-radius:50%;background:center/contain no-repeat var(--knob);filter:drop-shadow(0 1px 2px #0d1009)}
    input::-moz-range-thumb{width:var(--thumb);height:var(--thumb);border:0;border-radius:50%;background:center/contain no-repeat var(--knob);filter:drop-shadow(0 1px 2px #0d1009)}
    input:active::-webkit-slider-thumb{filter:brightness(1.22) drop-shadow(0 2px 3px #0b0805)}
    input:active::-moz-range-thumb{filter:brightness(1.22) drop-shadow(0 2px 3px #0b0805)}
    .totals{margin:.2em auto 0;padding:0 7%;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:.58em;font-size:clamp(12px,3.25cqi,17px);color:#e9cfa4;font-variant-numeric:tabular-nums}
    .totals span:last-child{text-align:right}.totals b{font-weight:normal;color:#fff0cf}
    .hint{color:#bfa477;font-size:.76em;font-variant:small-caps;letter-spacing:.09em}
    .at{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    @media(forced-colors:active){
      .rail input{appearance:auto;-webkit-appearance:auto}
      input:focus-visible{outline-color:Highlight}
      .house,.totals,.totals b,.hint{color:CanvasText}
    }
  </style>
  <section aria-label="Market Balance">
    <div class="scene">
      <p class="house" aria-hidden="true">Provisions · Measures</p>
      <img class="body" draggable="false" alt="">
      <img class="beam" draggable="false" alt="">
      <img class="pan" data-end="left" draggable="false" alt="">
      <img class="pan" data-end="right" draggable="false" alt="">
      <div class="rail"><input type="range" min="0" max="100" step="1" aria-label="Left pan allocation" aria-describedby="guide"></div>
    </div>
    <p class="totals" aria-hidden="true"><span>Left <b>50%</b></span><span class="hint">Slide brass knob</span><span>Right <b>50%</b></span></p>
    <p class="at" id="guide">Drag the brass knob or use the arrow keys. The right pan always receives the remaining allocation.</p>
    <span role="status" aria-live="polite" class="at"></span>
  </section>`;
  let audio;
  function clickAudio(element,value) {
    if (!element.hasAttribute('sound')) return;
    try {
      const AC=globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      audio??=new AC(); if(audio.state==='suspended')audio.resume().catch(()=>{});
      const t=audio.currentTime;
      for(const [f,amp,len] of [[164,.022,.093],[932+value*1.6,.026,.083],[1495,.012,.066]]) {
        const o=audio.createOscillator(), g=audio.createGain();
        o.type='sine';o.frequency.setValueAtTime(f,t);
        o.frequency.exponentialRampToValueAtTime(f*.82,t+len);
        g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(amp,t+.008);g.gain.exponentialRampToValueAtTime(.00001,t+len);
        o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len);
      }
    } catch { /* Sound is an optional local motion layer. */ }
  }
  class MarketBalance extends HTMLElement {
    static formAssociated=true;
    static observedAttributes=['value','disabled'];
    #state=50;#aim=0;#angle=0;#vel=0;#frame=0;#stamp=0;#pointer=null;#ready=false;#inactive=false;
    #internals;#scene;#range;#pans;#status;#out;
    #motion=matchMedia('(prefers-reduced-motion: reduce)');
    constructor() {
      super();
      this.#internals=this.attachInternals();
      this.attachShadow({mode:'open'}).innerHTML=markup;
      this.#scene=this.shadowRoot.querySelector('.scene');
      this.#range=this.#scene.querySelector('input');
      this.#pans=[...this.#scene.querySelectorAll('.pan')];this.#out=[...this.shadowRoot.querySelectorAll('.totals b')];
      this.#status=this.shadowRoot.querySelector('[role=status]');
      this.#scene.querySelector('.body').src=art.body;
      this.#scene.querySelector('.beam').src=art.beam;
      this.#pans.forEach((pan,i)=>pan.src=art.pans[i]);
      this.#range.style.setProperty('--knob',`url(${art.thumb})`);
      for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','keydown','input','change']) {
        this.#range.addEventListener(type,event=>this.#handle(event));
      }
    }
    connectedCallback() {
      if(!this.#ready){this.#state=percentage(this.getAttribute('value'));this.#ready=true;}
      this.#motion.addEventListener('change',this.#motionChange);
      this.#draw(this.#state,true);this.#write();this.#disable();
    }
    disconnectedCallback(){
      this.#motion.removeEventListener('change',this.#motionChange);this.#stop();this.#end();
    }
    attributeChangedCallback(name) {
      if (name==='value') this.#restore(percentage(this.getAttribute('value')));
      else this.#disable();
    }
    get value(){return this.#state;}
    set value(value){this.setAttribute('value',percentage(value));}
    get disabled(){return this.hasAttribute('disabled');}
    set disabled(value){this.toggleAttribute('disabled',value);}
    formDisabledCallback(disabled){this.#inactive=disabled;this.#disable();}
    formResetCallback(){this.#restore(percentage(this.getAttribute('value')));}
    formStateRestoreCallback(value){this.#restore(percentage(value));}
    #write(){this.#internals.setFormValue(String(this.#state));}
    #restore(value){this.#end();this.#state=value;this.#draw(this.#state,true);this.#write();}
    #disable(){
      if(this.#inactive || this.disabled){this.#cancel();this.#range.disabled=true;}
      else this.#range.disabled=false;
    }
    #motionChange=()=>{this.#draw(Number(this.#range.value),true);};
    #stop(){if(this.#frame) cancelAnimationFrame(this.#frame);this.#frame=0;this.#stamp=0;this.#vel=0;}
    #pose(){
      this.#scene.style.setProperty('--angle',this.#angle.toFixed(3)+'deg');
      const theta=this.#angle*Math.PI/180;
      this.#pans.forEach((pan,i)=>{
        const unit=i ? 1 : -1;
        pan.style.setProperty('--px',(50+unit*Math.cos(theta)*2.54*100/8.2).toFixed(4)+'%');
        pan.style.setProperty('--py',((2.1-.93+unit*Math.sin(theta)*2.54)*100/4.2).toFixed(4)+'%');
      });
    }
    #animate=(time)=>{
      if(!this.isConnected){this.#stop();return;}
      const dt=this.#stamp?Math.min((time-this.#stamp)/1000,.025):.016;this.#stamp=time;
      const spring=this.#pointer ? 315 : 196;
      this.#vel+=(spring*(this.#aim-this.#angle)- (this.#pointer?26:15.8)*this.#vel)*dt;
      this.#angle+=this.#vel*dt;
      if(Math.abs(this.#aim-this.#angle)<.018 && Math.abs(this.#vel)<.16){
        this.#angle=this.#aim;this.#pose();this.#stop();
      } else {this.#pose();this.#frame=requestAnimationFrame(this.#animate);}
    };
    #draw(value,immediate=false){
      this.#range.value=value;
      this.#range.setAttribute('aria-valuetext',`Left ${value} percent, right ${100-value} percent`);
      this.#out[0].textContent=value+'%';this.#out[1].textContent=(100-value)+'%';
      this.#aim=(50-value)*.25;
      if(immediate || this.#motion.matches || !this.isConnected){this.#stop();this.#angle=this.#aim;this.#pose();}
      else if(!this.#frame)this.#frame=requestAnimationFrame(this.#animate);
    }
    #valueAt(x){
      const b=this.#range.getBoundingClientRect();
      const thumb=clamp(this.#scene.getBoundingClientRect().width*.058,24,45);
      return Math.round((x-b.left-thumb/2)*100/(b.width-thumb));
    }
    #end(){
      const pointer=this.#pointer;this.#pointer=null;
      if(pointer && this.#range.hasPointerCapture(pointer.id)) this.#range.releasePointerCapture(pointer.id);
    }
    #cancel(announce=false){
      if(!this.#pointer)return;
      this.#end();this.#draw(this.#state);
      if(announce)this.#status.textContent='Allocation change cancelled.';
    }
    #commit(value){
      const previous=this.#state;
      this.#state=value;this.#draw(value);this.#write();
      if(previous===value)return;
      const right=100-value;
      this.#status.textContent=`Allocation set: left ${value} percent, right ${right} percent.`;
      clickAudio(this,value);
      this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,detail:{value,previous,left:value,right}}));
    }
    #handle(event){
      const p=this.#pointer;
      switch(event.type){
        case 'pointerdown':{
          if(this.#range.disabled || p || !event.isPrimary || event.button!==0)return;
          event.preventDefault();this.#range.focus({preventScroll:true});
          this.#range.setPointerCapture(event.pointerId);
          const value=this.#valueAt(event.clientX), scene=this.#scene.getBoundingClientRect();
          // Grabbing the rendered knob without moving shouldn't shift the allocation.
          const nearThumb=Math.abs(value-this.#state)<=100*clamp(scene.width*.058,24,45)/2/(scene.width*.7415);
          this.#pointer={id:event.pointerId,offset:nearThumb ? value-this.#state : 0};
          this.#draw(nearThumb?this.#state:clamp(value,0,100));
          break;
        }
        case 'pointermove':
          if(p?.id===event.pointerId)this.#draw(clamp(this.#valueAt(event.clientX)-p.offset,0,100));
          break;
        case 'pointerup':{
          if(p?.id!==event.pointerId)return;
          const scene=this.#scene.getBoundingClientRect();
          if(event.clientY<scene.top-25 || event.clientY>scene.bottom+48){this.#cancel(true);return;}
          const value=clamp(this.#valueAt(event.clientX)-p.offset,0,100);this.#end();this.#commit(value);
          break;
        }
        case 'pointercancel':case 'lostpointercapture':
          if(p?.id===event.pointerId)this.#cancel(true);
          break;
        case 'keydown':
          if(!p)return;
          event.preventDefault();if(event.key==='Escape')this.#cancel(true);
          break;
        case 'input':
          event.stopPropagation();
          if(!p)this.#draw(Number(this.#range.value));
          break;
        case 'change':
          event.stopPropagation();
          if(!p)this.#commit(Number(this.#range.value));
          break;
      }
    }
  }
  if(!customElements.get('fellowship-market-balance')) customElements.define('fellowship-market-balance',MarketBalance);
})();
