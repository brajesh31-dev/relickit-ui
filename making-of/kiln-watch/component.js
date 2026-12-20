(() => {
  'use strict';
  const tag='fellowship-kiln-watch';
  if(customElements.get(tag))return;
  const frames=/* ARTWORK */ null;
  const normalize=v=> {
    const n=Number(v);
    return Number.isFinite(n)?Math.round(Math.max(0,Math.min(100,n))):0;
  };
  class KilnWatch extends HTMLElement {
    static observedAttributes=['value','demo'];
    #r;
    constructor(){
      super();
      const root=this.attachShadow({mode:'open'});
      root.innerHTML=`
      <style>
        :host{display:block;width:100%;container-type:inline-size;color:#e9d2a5;font:1rem Georgia,serif}
        *{box-sizing:border-box}
        .stage{position:relative;isolation:isolate;aspect-ratio:840/540;overflow:hidden;background:#231b16}
        .frame{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none;user-select:none}
        .frame:not(:first-child){opacity:0;transition:opacity 160ms ease-out}
        .readout{position:absolute;top:18%;left:6%;color:#ead0a5;text-shadow:0 1px 3px #18110a;display:grid;gap:.22em}
        .readout span:first-child{font-size:clamp(.53rem,1.58cqw,.80rem);letter-spacing:.17em;text-transform:uppercase}
        .readout span:last-child{font-size:clamp(1rem,4.85cqw,2.05rem);font-variant-numeric:tabular-nums}
        .meter,.scrub{position:absolute;margin:0;left:30%;top:88.3%;width:35%;transform:translateY(-50%) rotate(2.95deg);border-radius:2px}
        .meter{height:5px;border:0;appearance:none;background:#261b12;color:#e8a760;box-shadow:0 0 0 1px #51361f}
        .meter::-webkit-progress-bar{background:#261b12}
        .meter::-webkit-progress-value{background:#e8a760}
        .meter::-moz-progress-bar{background:#e8a760}
        .meter.demo{width:1px;height:1px;overflow:hidden;clip-path:inset(50%);pointer-events:none}
        .scrub{min-height:44px;aspect-ratio:8/1;appearance:none;background:transparent;cursor:ew-resize;touch-action:pan-y;accent-color:#dfa76d;-webkit-tap-highlight-color:transparent}
        .scrub:focus-visible{outline:2px solid #ffe3a8;outline-offset:-1px}
        .scrub::-webkit-slider-runnable-track{height:4px;background:linear-gradient(90deg,#c8894e var(--fill),#33261a var(--fill));box-shadow:0 0 0 1px #865932;border-radius:2px}
        .scrub::-webkit-slider-thumb{aspect-ratio:1;width:15px;margin-top:-5.5px;border:1px solid #614122;border-radius:50%;appearance:none;background:#f6c885}
        .scrub::-moz-range-track{height:4px;background:linear-gradient(90deg,#c8894e var(--fill),#33261a var(--fill));box-shadow:0 0 0 1px #865932;border-radius:2px}
        .scrub::-moz-range-thumb{width:13px;height:13px;border:1px solid #614122;border-radius:50%;background:#f6c885}
        .scrub-label{position:absolute;left:30%;top:94.4%;width:35%;pointer-events:none;text-align:center;font-size:clamp(.68rem,1.98cqw,.92rem);color:#f5dab1;text-shadow:0 1px 4px #1c0e05}
        .note{margin:0;padding:.6em .75em;background:#171411;color:#e1c9a5;text-align:center;font-size:.84rem;line-height:1.35}
        @container (max-width:399px){.stage{aspect-ratio:1.37}}
        @media(prefers-reduced-motion:reduce){.frame:not(:first-child){transition:none}}
      </style>
      <div class="stage">
        ${frames.map((_src,i)=>`<img class="frame heat-${i}" alt="" draggable="false">`).join('')}
        <div class="readout" aria-hidden="true"><span>Kiln progress</span><span class="number"></span></div>
        <progress class="meter" aria-label="Kiln progress" max="100" value="0"></progress>
        <label class="scrub-label" for="scrub" hidden>Demo scrub</label>
        <input class="scrub" id="scrub" type="range" min="0" max="100" step="1" value="0" hidden>
      </div>
      <p class="note"></p>`;
      const q=s=>root.querySelector(s);
      this.#r={passes:[...root.querySelectorAll('.frame')],number:q('.number'),meter:q('.meter'),scrub:q('.scrub'),label:q('.scrub-label'),note:q('.note')};
      this.#r.passes.forEach((image,i)=>{image.src=frames[i];});
      for(const type of ['input','change']) this.#r.scrub.addEventListener(type,e=>{
        e.stopPropagation();
        if(!this.demo||!e.isTrusted)return;
        this.value=e.currentTarget.value;
        this.dispatchEvent(new CustomEvent(type,{detail:Object.freeze({value:this.value}),bubbles:true,composed:true}));
      });
      this.#paint();
    }
    get value(){return normalize(this.getAttribute('value'));}
    set value(v){this.setAttribute('value',String(normalize(v)));}
    get demo(){return this.hasAttribute('demo');}
    set demo(v){this.toggleAttribute('demo',Boolean(v));}
    attributeChangedCallback(){if(this.#r)this.#paint();}
    #paint(){
      const r=this.#r,value=this.value,demo=this.demo;
      r.number.textContent=value+'%';
      r.meter.value=value;
      r.meter.classList.toggle('demo',demo);
      r.scrub.value=String(value);
      r.scrub.style.setProperty('--fill',value+'%');
      r.scrub.hidden=r.label.hidden=!demo;
      r.note.textContent=demo?'Move the sill slider to preview progress. No kiln is connected.':'Displays progress supplied by the host.';
      const blend=value/100*(frames.length-1);
      for(let i=1;i<frames.length;i++)r.passes[i].style.opacity=String(Math.max(0,Math.min(1,blend-(i-1))));
    }
  }
  customElements.define(tag,KilnWatch);
})();
