(() => {
  'use strict';
  const tag = 'fellowship-scribes-folio';
  if (customElements.get(tag)) return;
  const images = /* ARTWORK */ null;
  const chapters = [
    { id: 'contour', numeral: 'I', title: 'Contour', note: 'The ridge bends west where the stone pales.' },
    { id: 'tide', numeral: 'II', title: 'Tide', note: 'The ford is shallow an hour before dusk.' },
    { id: 'margin', numeral: 'III', title: 'Margin', note: 'Leave the last line free for the next hand.' }
  ];
  const style = `
    :host{display:block;width:100%;color:#ead7a8;font-family:Georgia,serif;container-type:inline-size}
    *{box-sizing:border-box}
    .stage{position:relative;isolation:isolate;aspect-ratio:900/558;background:#241b11;overflow:hidden}
    .art,.leaf,.ghost{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none;user-select:none}
    .leaf{clip-path:polygon(6.3% 19%,9.1% 15.5%,39% 15.6%,42.7% 16.9%,42.7% 82.7%,38.5% 83.4%,9% 84.8%,6.8% 82%);transform-origin:42.7% 50%}
    .ghost{clip-path:inset(0 2% 0 77%)}
    .actions{position:absolute;inset:0}
    .tab,.return{position:absolute;margin:0;cursor:pointer;font-family:inherit;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    .tab{left:78%;width:17%;height:max(15.5%,44px);transform:translateY(-50%);font-size:clamp(.59rem,2.5cqw,.95rem);padding:0;text-align:center;color:#fff1ce;text-shadow:0 1px 3px #100700;background:linear-gradient(90deg,transparent,#180c0673 26%,#21120855 68%,transparent);border:1px solid transparent}
    .tab:nth-of-type(1){top:29%}
    .tab:nth-of-type(2){top:50%}
    .tab:nth-of-type(3){top:71%}
    .tab:hover,.tab[aria-expanded=true]{text-decoration:underline;text-underline-offset:.26em;background:linear-gradient(90deg,transparent,#1609069c 20%,#20130777 77%,transparent)}
    .tab:active{translate:0 2px}
    button:focus-visible{outline:2px solid #ffe6a8;outline-offset:-2px}
    button:disabled{cursor:default;opacity:.72}
    .note{position:absolute;left:10%;top:24%;width:25%;color:#211208;font-size:clamp(.69rem,2.48cqw,1.1rem);line-height:1.2;pointer-events:none}
    .note p{margin:.5em 0 0;font-size:.95em}
    .note strong{font-weight:600;font-size:1.05em}
    .return{left:9%;top:64%;min-width:24%;min-height:44px;padding:.33em .44em;color:#281408;background:#ffdfa38f;border:1px solid #60351a;text-decoration:none;font-size:clamp(.69rem,2.25cqw,.9rem)}
    .return:hover{text-decoration:underline}
    .return:focus-visible{outline-color:#4c1c09}
    .hint{margin:0;background:#171411;color:#e2cba1;padding:.62em .8em;font-size:.85rem;line-height:1.3;text-align:center}
    .status{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    @container (max-width:399px){.stage{aspect-ratio:1.24}.tab{width:19%;left:77%}}
    @media (prefers-reduced-motion:reduce){.tab:active{translate:none}}
  `;
  const preload = Object.values(images).map(src => { const img = new Image(); img.src = src; return img; });
  class ScribesFolio extends HTMLElement {
    static get observedAttributes() { return ['value','disabled']; }
    #value = '';
    #lastChapter = '';
    #animate = [];
    #refs;
    constructor() {
      super();
      const shadow = this.attachShadow({mode:'open'});
      shadow.innerHTML = `<style>${style}</style>
      <div class="stage">
        <img class="art" alt="" draggable="false">
        <img class="leaf" alt="" draggable="false" hidden>
        <img class="ghost" alt="" draggable="false" hidden>
        <div class="actions" role="group" aria-label="Chapter tabs">
          ${chapters.map(ch => `<button class="tab" type="button" aria-label="${ch.numeral}. ${ch.title}" aria-expanded="false" aria-controls="note" data-id="${ch.id}">${ch.title}</button>`).join('')}
          <div class="note" id="note" hidden><strong></strong><p></p></div>
          <button type="button" class="return" hidden>Fold back</button>
        </div>
      </div><p class="hint">Lift a chapter tab on the folio. Lift it again to close.</p><span class="status" role="status"></span>`;
      const q = sel => shadow.querySelector(sel);
      this.#refs = {art:q('.art'),leaf:q('.leaf'),ghost:q('.ghost'),note:q('.note'),heading:q('strong'),copy:q('.note p'),status:q('.status'),return:q('.return'),tabs:[...shadow.querySelectorAll('.tab')]};
      this.#refs.tabs.forEach(btn => btn.addEventListener('click', () => this.#commit(this.#value === btn.dataset.id ? '' : btn.dataset.id)));
      this.#refs.return.addEventListener('click', () => this.#commit('', true));
      shadow.addEventListener('keydown', e => {
        if (e.key === 'Escape' && this.#value && !this.disabled) {
          e.preventDefault();
          this.#commit('', true);
        }
      });
      this.#paint('');
    }
    get value() { return this.#value; }
    set value(v) {
      const next = String(v ?? '');
      if (chapters.some(ch => ch.id === next)) this.setAttribute('value',next);
      else this.removeAttribute('value');
    }
    get lastChapter() { return this.#lastChapter; }
    get disabled() { return this.hasAttribute('disabled'); }
    set disabled(v) { this.toggleAttribute('disabled', Boolean(v)); }
    get status() {
      const ch = chapters.find(row => row.id === this.#value);
      return ch ? `${ch.title} open. ${ch.note}` : 'Folio closed.';
    }
    attributeChangedCallback(name, _previous, next) {
      if (!this.#refs) return;
      if (name === 'value') {
        this.#value = chapters.some(ch => ch.id === next) ? next : '';
        if (this.#value) this.#lastChapter = this.#value;
      }
      this.#cancel();
      this.#paint(this.#value);
    }
    disconnectedCallback() { this.#cancel(); this.#paint(this.#value); }
    #cancel() {
      for (const a of this.#animate) a.cancel();
      this.#animate=[];
      this.#refs.ghost.hidden=true;
    }
    #paint(id) {
      const r=this.#refs, ch=chapters.find(row=>row.id===id);
      r.art.src=images[id||'closed'];
      r.leaf.hidden=true;
      r.note.hidden=r.return.hidden=!ch;
      if (ch) { r.heading.textContent=ch.numeral+' \u00b7 '+ch.title; r.copy.textContent=ch.note; }
      r.return.disabled=this.disabled;
      r.tabs.forEach(b=>{b.disabled=this.disabled;b.setAttribute('aria-expanded',String(b.dataset.id===id));});
    }
    #commit(next, restoreFocus=false) {
      if (this.disabled || next===this.#value) return;
      const previous=this.#value;
      this.value=next;
      if (restoreFocus) this.#refs.tabs.find(b=>b.dataset.id===previous)?.focus();
      const detail=Object.freeze({value:next,previous,status:this.status});
      this.#refs.status.textContent=detail.status;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.#motion(previous,next);
      for (const type of [next?'open':'close','input','change']) this.dispatchEvent(new CustomEvent(type,{detail,bubbles:true,composed:true}));
    }
    #motion(previous,next) {
      const r=this.#refs;
      const timing={duration:540,easing:'cubic-bezier(.22,.65,.27,1)'};
      const idle=()=>{r.leaf.hidden=r.ghost.hidden=true;};
      const row = chapters.findIndex(ch => ch.id === (next || previous));
      const y=[29,50,71][row];
      r.ghost.src=images[next||previous];
      r.ghost.style.clipPath=`inset(${y-8.2}% 5% ${100-y-8.2}% 79.5%)`;
      r.ghost.hidden=false;
      r.leaf.src=images[next||previous];
      r.leaf.hidden=false;
      // Keep the spine still; a curved return follows the initial thumb lift.
      const leftArc=next?[
        {transform:'perspective(550px) rotateY(-86deg)',opacity:.45,offset:0},
        {transform:'perspective(550px) rotateY(-83deg)',opacity:.88,offset:.17},
        {transform:'perspective(550px) rotateY(8deg)',opacity:1,offset:.79},
        {transform:'perspective(550px) rotateY(0)',opacity:1}
      ]:[
        {transform:'perspective(550px) rotateY(0)',opacity:1},
        {transform:'perspective(550px) rotateY(4deg)',opacity:1,offset:.20},
        {transform:'perspective(550px) rotateY(-79deg)',opacity:.6,offset:.74},
        {transform:'perspective(550px) rotateY(-90deg)',opacity:0}
      ];
      // During opening, leave blank table under the animation until it settles.
      if(next) r.art.src=images.closed;
      const a=r.leaf.animate(leftArc,timing);
      const thumb=next ? [
        {opacity:0,transform:'translateY(1px)',offset:0},
        {opacity:.72,transform:'translateY(2px)',offset:.13},
        {opacity:1,transform:'translateY(-2px)',offset:.37},
        {opacity:1,transform:'translateY(0)',offset:.66},
        {opacity:1,transform:'translateY(0)'}
      ] : [
        {opacity:1,transform:'translateY(0)'},
        {opacity:.7,transform:'translateY(-1px)',offset:.26},
        {opacity:0,transform:'translateY(2px)',offset:.68},
        {opacity:0}
      ];
      const b=r.ghost.animate(thumb,timing);
      this.#animate=[a,b];
      if(next) this.#animate.push(r.note.animate([{opacity:0},{opacity:0,offset:.65},{opacity:1}],timing),r.return.animate([{opacity:0},{opacity:0,offset:.65},{opacity:1}],timing));
      a.onfinish=()=>{r.art.src=images[next||'closed'];idle();};
    }
  }
  customElements.define(tag,ScribesFolio);
})();
