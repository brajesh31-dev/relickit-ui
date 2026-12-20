(() => {
  'use strict';
  const tag='fellowship-glasswright-mosaic';
  if(customElements.get(tag))return;
  const art=/* ARTWORK */ null;
  const palettes=[
    ['amber','Amber','#C88A3C'],
    ['fern','Fern','#5E995F'],
    ['cobalt','Cobalt','#4979BF'],
    ['plum','Plum','#A45D8E'],
  ];
  const lookup=key=>palettes.find(c=>c[0]===key)||palettes[0];
  const decoded=Object.values(art).map(src=>{const image=new Image();image.src=src;return image;});
  class GlasswrightMosaic extends HTMLElement {
    static observedAttributes=['value','disabled'];
    #r;
    #animations=[];
    constructor(){
      super();
      const root=this.attachShadow({mode:'open'});
      root.innerHTML=`
        <style>
          :host{display:block;width:100%;container-type:inline-size;font:1rem Georgia,serif;color:#f1d8ad}
          *{box-sizing:border-box}
          .stage{position:relative;isolation:isolate;aspect-ratio:840/500;background:#221b18;overflow:hidden}
          .art,.ghost,.seat{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none;user-select:none}
          .ghost{clip-path:ellipse(26% 22% at 50% 79%)}
          .seat{clip-path:polygon(44.3% 75.5%,46.8% 71.7%,53.2% 71.7%,55.7% 75.5%,55.7% 83.9%,53.2% 88%,46.8% 88%,44.3% 83.9%);transform-origin:50% 79%}
          fieldset{position:absolute;inset:0;min-inline-size:0;margin:0;padding:0;border:0}
          legend{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
          label{position:absolute;left:var(--x);top:var(--y);width:15.7%;height:max(23%,44px);transform:translate(-50%,-50%);display:grid;place-items:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
          label:nth-of-type(1){--x:23.27%;--y:47.5%}
          label:nth-of-type(2){--x:41.05%;--y:41.7%}
          label:nth-of-type(3){--x:58.95%;--y:41.7%}
          label:nth-of-type(4){--x:76.73%;--y:47.5%}
          input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:inherit;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
          label span{background:#20170dd9;padding:.25em .48em;color:#fff0d0;border:1px solid #d3b88766;border-radius:2px;white-space:nowrap;pointer-events:none;font-size:clamp(.66rem,2.35cqw,1.02rem);line-height:1.2}
          label:hover span,input:checked+span{text-decoration:underline;text-underline-offset:.24em}
          input:checked+span{border-color:#ffe0a0}
          input:focus-visible+span::before{content:'';position:absolute;inset:2px;border:2px solid #ffe3a8;border-radius:4px}
          fieldset:disabled label{cursor:default;opacity:.8}
          .caption{min-height:2.1rem;padding:.48em .6em;background:#171514;color:#efdbb4;font-size:.85rem;text-align:center}
          .token{display:inline-flex;align-items:center;gap:.46em}
          .chip{width:.83em;height:.83em;background:var(--token);border:1px solid #f0dba68c;rotate:45deg}
          .token code{font-size:1em}
          @container (max-width:399px){.stage{aspect-ratio:1.40}}
          @media (forced-colors:active){input:focus-visible+span::before{border-color:Highlight}.chip{forced-color-adjust:none}}
        </style>
        <div class="stage">
          <img class="art" alt="" draggable="false">
          <img class="ghost" alt="" draggable="false" hidden>
          <img class="seat" alt="" draggable="false" hidden>
          <fieldset><legend>Choose a glass color</legend>
            ${palettes.map(([id,label])=>`<label><input type="radio" name="glasswright-color" value="${id}"><span>${label}</span></label>`).join('')}
          </fieldset>
        </div>
        <div class="caption"><span class="token"><i class="chip" aria-hidden="true"></i><code></code></span></div>`;
      const q=s=>root.querySelector(s);
      this.#r={art:q('.art'),ghost:q('.ghost'),seat:q('.seat'),group:q('fieldset'),options:[...root.querySelectorAll('input')],caption:q('.token'),code:q('code')};
      this.#r.group.addEventListener('input',e=>e.stopPropagation());
      this.#r.group.addEventListener('change',e=>{
        e.stopPropagation();
        if(!e.isTrusted||!e.target.checked||this.disabled)return;
        const previous=this.value;
        if(e.target.value===previous)return;
        this.value=e.target.value;
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)this.#seat(previous);
        this.dispatchEvent(new CustomEvent('change',{
          bubbles:true,composed:true,detail:Object.freeze({value:this.value,previous,token:this.token})
        }));
      });
      this.#paint();
    }
    get value(){return lookup(this.getAttribute('value'))[0];}
    set value(val){this.setAttribute('value',lookup(val)[0]);}
    get token(){return lookup(this.value)[2];}
    get disabled(){return this.hasAttribute('disabled');}
    set disabled(val){this.toggleAttribute('disabled',Boolean(val));}
    attributeChangedCallback(){if(this.#r){this.#cancel();this.#paint();}}
    disconnectedCallback(){this.#cancel();}
    #paint(){
      const r=this.#r,[value,label,token]=lookup(this.value);
      r.art.src=art[value];
      r.group.disabled=this.disabled;
      r.options.forEach(input=>{input.checked=input.value===value;});
      r.caption.style.setProperty('--token',token);
      r.code.textContent=token;
      r.code.setAttribute('aria-label',label+' color token '+token);
    }
    #cancel(){
      for(const a of this.#animations)a.cancel();
      this.#animations=[];
      this.#r.ghost.hidden=this.#r.seat.hidden=true;
    }
    #seat(previous){
      const r=this.#r;
      r.ghost.src=art[previous];
      r.seat.src=art[this.value];
      r.ghost.hidden=r.seat.hidden=false;
      const a=r.ghost.animate([{opacity:1},{opacity:.8,offset:.2},{opacity:0}],{duration:365,easing:'ease-out'});
      const b=r.seat.animate([
        {opacity:0,transform:'translateY(-6px) scale(.83)'},
        {opacity:.95,transform:'translateY(2px) scale(1.05)',offset:.63},
        {opacity:0,transform:'translateY(0) scale(1)'}
      ],{duration:390,easing:'cubic-bezier(.24,.71,.32,1)'});
      a.onfinish=()=>{r.ghost.hidden=true;};
      b.onfinish=()=>{r.seat.hidden=true;};
      this.#animations=[a,b];
    }
  }
  customElements.define(tag,GlasswrightMosaic);
})();
