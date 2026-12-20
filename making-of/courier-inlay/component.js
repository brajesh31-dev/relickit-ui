(() => {
  'use strict';
  const tag = 'fellowship-courier-inlay';
  if (customElements.get(tag)) return;
  const images = /* ARTWORK */ null;
  const defaultValue = 'FEN-7K';
  // Decode the three registered plates before any clipboard interaction.
  const preloads=Object.values(images).map(src=>{const image=new Image();image.src=src;return image;});
  class CourierInlay extends HTMLElement {
    static observedAttributes=['copy-text'];
    #r;
    #busy=false;
    #sequence=0;
    #animation=null;
    constructor() {
      super();
      const root=this.attachShadow({mode:'open'});
      root.innerHTML=`
        <style>
          :host{display:block;width:100%;container-type:inline-size;color:#ebd4a9;font:1rem Georgia,serif}
          *{box-sizing:border-box}
          .stage{position:relative;isolation:isolate;aspect-ratio:820/450;background:#171612;overflow:hidden}
          .art,.plate{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;user-select:none;pointer-events:none}
          .plate{clip-path:polygon(62.1% 32.1%,65% 28%,85.3% 28%,88.9% 32.2%,88.9% 44%,85.5% 48.8%,65% 48.8%,62.1% 44%);transform-origin:75.3% 38.35%;backface-visibility:hidden}
          .engraving{position:absolute;top:50%;left:13%;width:31%;transform:translateY(-50%);text-align:center;color:#28160c;white-space:nowrap}
          .engraving span{display:block;letter-spacing:.18em;text-transform:uppercase;font-size:clamp(.48rem,1.48cqw,.86rem);font-weight:700}
          .engraving code{display:block;font:700 clamp(.9rem,4.28cqw,2.05rem)/1.1 Georgia,serif;letter-spacing:.13em;margin:.15em 0;text-shadow:0 1px #ffe1a487;user-select:all;white-space:pre;overflow:hidden;text-overflow:ellipsis;max-height:1.1em}
          button{font:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
          .stamp{position:absolute;left:68%;top:62.2%;transform:translateY(-50%);width:21%;height:max(20.4%,44px);border:1px solid transparent;border-radius:14% 14% 13% 13%;padding:0 1%;font-size:clamp(.66rem,2.46cqw,1.02rem);text-align:center;color:#fff1d1;background:radial-gradient(ellipse at center,#241205ac 4%,#23110462 52%,transparent 76%);text-shadow:0 1px 3px #160a05}
          .stamp[aria-disabled=true]{cursor:progress}
          .stamp:hover{text-decoration:underline;text-underline-offset:.22em}
          .stamp:active{translate:0 2px}
          button:focus-visible{outline:2px solid #ffe6a8;outline-offset:-2px}
          .caption{background:#171513;text-align:center;padding:.52em .75em;font-size:.84rem;line-height:1.33}
          .caption p{margin:0}
          .fallback{display:block;max-width:100%;overflow:hidden;white-space:pre;text-overflow:ellipsis;user-select:all;max-height:1.33em}
          .fallback[hidden]{display:none}
          .select{margin:.35em auto 0;min-height:44px;padding:.36em .6em;color:#f1dcad;background:#2a2018;border:1px solid #8c7150}
          @container (max-width:399px){.stage{aspect-ratio:1.45}.stamp{width:23%;left:67%}}
          @media(prefers-reduced-motion:reduce){.stamp:active{translate:none}}
        </style>
        <div class="stage">
          <img class="art" alt="" draggable="false">
          <img class="plate" alt="" draggable="false" hidden>
          <div class="engraving"><span>Dispatch code</span><code id="route"></code></div>
          <button class="stamp" type="button" aria-describedby="route">Copy route</button>
        </div>
        <div class="caption"><p role="status">Press the copper pad to copy the route code.</p>
          <code class="fallback" aria-label="Previously displayed code" hidden></code>
          <button class="select" type="button" hidden>Select code</button>
        </div>`;
      const q=s=>root.querySelector(s);
      this.#r={art:q('.art'),plate:q('.plate'),stamp:q('.stamp'),route:q('#route'),fallback:q('.fallback'),status:q('[role=status]'),select:q('.select')};
      this.#r.art.src=images.front;
      this.#r.route.textContent=defaultValue;
      this.#r.stamp.addEventListener('click',e=>{if(e.isTrusted) this.#copy();});
      this.#r.select.addEventListener('click',()=>{
        const selection=this.ownerDocument.getSelection();
        if(!selection) return;
        const range=this.ownerDocument.createRange();
        range.selectNodeContents(this.#r.fallback.hidden ? this.#r.route : this.#r.fallback);
        selection.removeAllRanges();
        selection.addRange(range);
      });
    }
    get value() { return this.getAttribute('copy-text') ?? defaultValue; }
    set value(text) {
      if(text==null) this.removeAttribute('copy-text');
      else this.setAttribute('copy-text',String(text));
    }
    attributeChangedCallback(_name, previous, next) {
      if(previous===next || !this.#r) return;
      const r=this.#r;
      r.route.textContent=this.value;
      if(this.#busy) return;
      this.#sequence++;
      this.#animation?.cancel();
      r.art.src=images.front;
      r.plate.hidden=true;
      r.select.hidden=true;
      r.fallback.hidden=true;
      r.fallback.textContent='';
      delete this.dataset.state;
      r.status.textContent='Press the copper pad to copy the route code.';
    }
    get status() { return this.#r.status.textContent; }
    disconnectedCallback() {
      this.#sequence++;
      this.#animation?.cancel();
      this.#r.plate.hidden=true;
      this.#r.art.src=this.dataset.state==='copied'?images.reverse:images.front;
    }
    async #copy() {
      if(this.#busy) return;
      const r=this.#r;
      this.#busy=true;
      const attempt=this.value;
      const k=++this.#sequence;
      this.#animation?.cancel();
      r.art.src=images.front;
      r.plate.hidden=true;
      r.select.hidden=true;
      r.fallback.hidden=true;
      r.fallback.textContent='';
      this.dataset.state='pending';
      r.stamp.setAttribute('aria-disabled','true');
      r.status.textContent='Copying route code…';
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(attempt);
      } catch {
        this.dataset.state='unavailable';
        const superseded=this.value!==attempt;
        r.status.textContent=superseded
          ? 'Clipboard unavailable. Select the previously displayed code to copy it manually.'
          : 'Clipboard unavailable. Select the code and copy it manually.';
        if(superseded) { r.fallback.textContent=attempt; r.fallback.hidden=false; }
        r.select.hidden=false;
        return;
      } finally {
        this.#busy=false;
        r.stamp.removeAttribute('aria-disabled');
      }
      this.dataset.state='copied';
      r.status.textContent=this.value===attempt ? 'Route code copied to the clipboard.' : 'Copied the previously displayed code. The current code has changed.';
      if(this.isConnected && k===this.#sequence && !matchMedia('(prefers-reduced-motion: reduce)').matches) this.#transfer(k);
      else r.art.src=images.reverse;
      this.dispatchEvent(new CustomEvent('copy-success',{bubbles:true,composed:true,detail:Object.freeze({value:attempt})}));
    }
    async #transfer(k) {
      const r=this.#r, plate=r.plate;
      r.art.src=images.bed;
      plate.src=images.front;
      plate.hidden=false;
      try {
        this.#animation=plate.animate([
          {transform:'perspective(500px) translateY(0) rotateX(0)'},
          {transform:'perspective(500px) translateY(1px) rotateX(-6deg)',offset:.26},
          {transform:'perspective(500px) translateY(-5px) rotateX(90deg)'}
        ],{duration:225,easing:'cubic-bezier(.42,.17,.65,1)',fill:'forwards'});
        await this.#animation.finished;
        if(k!==this.#sequence) return;
        this.#animation.cancel();
        plate.src=images.reverse;
        this.#animation=plate.animate([
          {transform:'perspective(500px) translateY(-5px) rotateX(-90deg)'},
          {transform:'perspective(500px) translateY(1px) rotateX(9deg)',offset:.68},
          {transform:'perspective(500px) translateY(0) rotateX(0)'}
        ],{duration:260,easing:'cubic-bezier(.18,.63,.24,1)',fill:'forwards'});
        await this.#animation.finished;
        if(k!==this.#sequence) return;
        r.art.src=images.reverse;
        plate.hidden=true;
        this.#animation.cancel();
      } catch {
        // A new deliberate press can interrupt the prior spring without changing its outcome.
      }
    }
  }
  customElements.define(tag,CourierInlay);
})();
