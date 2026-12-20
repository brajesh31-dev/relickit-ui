/* Tally Stones · RelicKit UI. MIT. Generated data inline; see bundle.mjs. */
(() => {
  const art=/* @ASSETS@ */ null;
  const defaultValue=0;
  const clamp=value=>Math.min(5,Math.max(0,value));
  const parse=value=>value!==null && String(value).trim()!=='' && Number.isFinite(Number(value)) ? clamp(Math.round(Number(value))) : defaultValue;
  const row={feed:'70.757%',tally:'40.297%'};
  const lane=i=>(50+(i-2)*1.26*100/8.9).toFixed(4)+'%';
  const markup=`
  <style>
    :host{display:block;width:100%;min-width:0;color:#ecd0a0;font-family:Georgia,serif}
    :host([hidden]){display:none}
    *{box-sizing:border-box}
    section{width:100%;container-type:inline-size}
    .tray{position:relative;width:100%;aspect-ratio:979/407;isolation:isolate}
    .tray>img{user-select:none;pointer-events:none;position:absolute}
    .bed{inset:0;width:100%;height:100%}
    .stone{width:12.921%;aspect-ratio:239/171;top:var(--y);left:var(--x);transform:translate(-50%,-50%);filter:drop-shadow(0 2px 2px #090703ad);z-index:1}
    .stone[data-lift]{z-index:4}
    .pawl{width:7.753%;aspect-ratio:200/176;top:20.43%;left:var(--pawl,11.8%);transform:translate(-50%,-50%);filter:drop-shadow(0 2px 2px #090703c2);z-index:2}
    button{appearance:none;position:absolute;top:54.32%;left:var(--x);width:max(44px,12.02%);aspect-ratio:1;transform:translate(-50%,-50%);padding:0;background:transparent;border:0;border-radius:50%;cursor:pointer;touch-action:manipulation;z-index:5}
    button img{display:block;width:100%;height:100%;pointer-events:none;user-select:none;transition:transform .14s ease, filter .14s ease;filter:drop-shadow(0 2px 2px #090603c4)}
    button:not([aria-disabled=true]):not(:disabled):hover img{filter:brightness(1.19) drop-shadow(0 2px 2px #090603c4)}
    button:not([aria-disabled=true]):not(:disabled):active img{transform:translateY(2px) scale(.97);filter:brightness(.84)}
    button:focus-visible{outline:2px solid #fff0be;outline-offset:1px}
    button[aria-disabled=true],button:disabled{cursor:default}
    button[aria-disabled=true] img,button:disabled img{filter:brightness(.75) saturate(.78)}
    .minus{--x:8.8764%}.plus{--x:91.1236%}
    .caption{margin:.25em 0 0;padding:0 8%;display:flex;align-items:baseline;justify-content:space-between;gap:.66em;font-size:clamp(12px,3.06cqi,18px)}
    .caption span{color:#d2b484;letter-spacing:.16em;text-transform:uppercase;font-size:.71em}
    output{font-variant-numeric:tabular-nums;color:#ffe4b2}
    @media(prefers-reduced-motion:reduce){button img{transition:none}button:not([aria-disabled=true]):active img{transform:none}}
    @media(forced-colors:active){button{background:ButtonFace;border:1px solid ButtonText;color:ButtonText}button:after{position:absolute;inset:0;display:grid;place-content:center;font:bold 16px system-ui;content:attr(data-sign)}.caption span,output{color:CanvasText}}
  </style>
  <section role="group" aria-label="Tally Stones">
    <div class="tray">
      <img class="bed" draggable="false" alt="">
      <img class="pawl" draggable="false" alt="">
      <button type="button" class="minus" data-sign="−" aria-label="Remove one stone" aria-controls="count"><img alt="" draggable="false"></button>
      <button type="button" class="plus" data-sign="+" aria-label="Add one stone" aria-controls="count"><img alt="" draggable="false"></button>
    </div>
    <p class="caption"><span aria-hidden="true">Counted stones</span><output id="count" aria-live="polite" aria-atomic="true">0 of 5</output></p>
  </section>`;
  let audio;
  function knock(el,put){
    if(!el.hasAttribute('sound'))return;
    try{
      const AC=globalThis.AudioContext || globalThis.webkitAudioContext;
      if(!AC)return;
      audio??=new AC();if(audio.state==='suspended')audio.resume().catch(()=>{});
      const t=audio.currentTime, rate=audio.sampleRate;
      const sample=audio.createBuffer(1,Math.floor(rate*.078),rate), channel=sample.getChannelData(0);
      let seed=162758;
      for(let i=0;i<channel.length;i++){
        const x=i/rate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const rm=(seed/4294967296)*2-1;
        channel[i]=(put ? .25 : .19)*Math.exp(-58*x)*(Math.sin(x*Math.PI*2*(put?154:217))*Math.exp(-21*x)+.35*Math.sin(x*6219)+.18*rm);
      }
      const source=audio.createBufferSource(), gain=audio.createGain(),filter=audio.createBiquadFilter();
      source.buffer=sample;filter.type='lowpass';filter.frequency.value=put?1720:2330;gain.gain.value=.46;
      source.connect(filter).connect(gain).connect(audio.destination);source.start(t);
    }catch{/* Sound is optional. */}
  }
  class TallyStones extends HTMLElement {
    static formAssociated=true;
    static observedAttributes=['value','disabled'];
    #internals;#tray;#pawl;#buttons;#stones;#count;
    #value=defaultValue;#ready=false;#inactive=false;#running=new Map();#pawlAnimation;
    #motion=matchMedia('(prefers-reduced-motion: reduce)');
    constructor(){
      super();this.#internals=this.attachInternals();
      this.attachShadow({mode:'open'}).innerHTML=markup;
      this.#tray=this.shadowRoot.querySelector('.tray');
      this.#pawl=this.#tray.querySelector('.pawl');this.#pawl.src=art.pawl;
      this.#tray.querySelector('.bed').src=art.tray;
      this.#count=this.shadowRoot.querySelector('output');
      this.#buttons=[...this.#tray.querySelectorAll('button')];
      this.#buttons.forEach((button,i)=>{
        button.querySelector('img').src=art.buttons[i];
        button.addEventListener('click',()=>this.#step(i?1:-1));
        button.addEventListener('keydown',event=>{
          if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','-','+'].includes(event.key))return;
          event.preventDefault();this.#step(['ArrowLeft','ArrowDown','-'].includes(event.key)?-1:1);
        });
      });
      this.#stones=art.stones.map((uri,i)=>{
        const img=document.createElement('img');img.className='stone';img.alt='';img.draggable=false;img.src=uri;
        img.style.setProperty('--x',lane(i));img.dataset.stone=i+1;this.#tray.append(img);return img;
      });
    }
    connectedCallback(){
      if(!this.#ready){this.#value=parse(this.getAttribute('value'));this.#ready=true;}
      this.#motion.addEventListener('change',this.#motionChange);
      this.#sync();
    }
    disconnectedCallback(){this.#motion.removeEventListener('change',this.#motionChange);this.#stop();}
    attributeChangedCallback(name){if(name==='value')this.#restore(parse(this.getAttribute('value')));else this.#controls();}
    get value(){return this.#value;}
    set value(value){this.setAttribute('value',parse(value));}
    get disabled(){return this.hasAttribute('disabled');}
    set disabled(value){this.toggleAttribute('disabled',value);}
    formDisabledCallback(value){this.#inactive=value;this.#controls();}
    formResetCallback(){this.#restore(parse(this.getAttribute('value')));}
    formStateRestoreCallback(value){this.#restore(parse(value));}
    #motionChange=()=>this.#stop();
    #restore(value){this.#stop();this.#value=value;this.#sync();}
    #stop(){
      for(const [stone,item] of this.#running){item.animation.cancel();clearTimeout(item.timer);stone.removeAttribute('data-lift');}
      this.#running.clear();
      this.#pawlAnimation?.cancel();this.#pawlAnimation=undefined;
    }
    #controls(){
      this.#buttons.forEach((button,i)=>{
        button.disabled=this.#inactive||this.disabled;
        button.setAttribute('aria-disabled',String(i ? this.#value===5 : this.#value===0));
      });
    }
    #sync(){
      this.#stones.forEach((stone,i)=>{
        const seated=i<this.#value;
        stone.style.setProperty('--y',seated?row.tally:row.feed);
        stone.toggleAttribute('data-seated',seated);
      });
      this.#pawl.style.setProperty('--pawl',this.#value ? lane(this.#value-1) : '13.6%');
      this.#count.textContent=`${this.#value} of 5`;
      this.#count.setAttribute('aria-label',`${this.#value} of 5 stones counted`);
      this.#controls();this.#internals.setFormValue(String(this.#value));
    }
    #step(delta){
      if(this.#inactive||this.disabled)return;
      const previous=this.#value,value=clamp(previous+delta);
      if(previous===value)return;
      const put=delta>0, stone=this.#stones[Math.max(previous,value)-1];
      const from=stone.getBoundingClientRect(), latchFrom=this.#pawl.getBoundingClientRect();
      const running=this.#running.get(stone);
      if(running){running.animation.cancel();clearTimeout(running.timer);this.#running.delete(stone);}
      this.#pawlAnimation?.cancel();this.#pawlAnimation=undefined;
      this.#value=value;this.#sync();
      if(this.#motion.matches || !stone.animate){knock(this,put);}
      else this.#move(stone,from,latchFrom,put);
      this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,detail:{value,previous,delta}}));
    }
    #move(stone,from,latchFrom,put){
      const destination=stone.getBoundingClientRect(), prev=from.y+from.height/2-destination.y-destination.height/2;
      const scale=Math.min(12,this.#tray.getBoundingClientRect().width*.021);
      const left=Math.min(9,this.#tray.getBoundingClientRect().width*.013);
      const tr=(x,y,r,s)=>`translate(calc(-50% + ${x}px),calc(-50% + ${y}px)) rotate(${r}deg) scale(${s})`;
      const lift=put?-1:1;
      stone.setAttribute('data-lift','');
      const animation=stone.animate([
        {offset:0,transform:tr(0,prev,0,1),filter:'drop-shadow(0 2px 2px #090703ab)'},
        {offset:.26,transform:tr(-left,prev*.76-scale,lift*12,1.085),filter:'drop-shadow(1px 9px 5px #0907038f)'},
        {offset:.64,transform:tr(left*.25,-scale*.8,-lift*7,1.02),filter:'drop-shadow(1px 6px 4px #09070397)'},
        {offset:.82,transform:tr(0,1,0,.976),filter:'drop-shadow(0 2px 2px #090703be)'},
        {offset:.93,transform:tr(0,-1,0,1.013),filter:'drop-shadow(0 2px 2px #090703be)'},
        {offset:1,transform:tr(0,0,0,1),filter:'drop-shadow(0 2px 2px #090703ad)'}
      ],{duration:390,fill:'none',easing:'ease-out'});
      const latchTo=this.#pawl.getBoundingClientRect(), dx=latchFrom.x+latchFrom.width/2-latchTo.x-latchTo.width/2;
      const pawl=this.#pawl.animate([
        {offset:0,transform:tr(dx,0,0,1)},
        {offset:.30,transform:tr(dx,-5,-16,1)},
        {offset:.63,transform:tr(dx*.18,-5,-13,1)},
        {offset:.84,transform:tr(0,1,2,1)},
        {offset:1,transform:tr(0,0,0,1)}
      ],{duration:365,fill:'none',easing:'ease-out'});
      this.#pawlAnimation=pawl;
      // Create/resume the audio context while a gesture is active on strict browsers.
      if(this.hasAttribute('sound')){
        try{const AC=globalThis.AudioContext || globalThis.webkitAudioContext;if(AC){audio??=new AC();if(audio.state==='suspended')audio.resume().catch(()=>{});}}catch{}
      }
      const item={animation,timer:setTimeout(()=>knock(this,put),255)};
      this.#running.set(stone,item);
      animation.onfinish=()=>{
        if(this.#running.get(stone)!==item)return;
        this.#running.delete(stone);stone.removeAttribute('data-lift');
      };
    }
  }
  if(!customElements.get('fellowship-tally-stones'))customElements.define('fellowship-tally-stones',TallyStones);
})();
