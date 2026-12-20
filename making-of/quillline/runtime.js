/* RelicKit UI · Quillline · original walnut desk with separately modeled quill. */
(() => {
 const TAG='fellowship-quillline', A=/* QUILL_MEDIA */null;
 if(customElements.get(TAG))return;
 const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const evt=(type,detail)=>new CustomEvent(type,{detail,bubbles:true,composed:true});
 const T=document.createElement('template');
 T.innerHTML=`
<style>
 :host{display:block;width:100%;max-width:730px;margin:auto;font-family:Georgia,serif;color:#e5c99b}
 :host([hidden]){display:none}
 .stage{position:relative;aspect-ratio:900/686;isolation:isolate;overflow:clip}
 img,.ink{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;-webkit-user-drag:none}
 img.desk{filter:drop-shadow(0 11px 15px #000a)}
 .quill{z-index:2;will-change:transform;transform-origin:var(--nx) var(--ny);filter:drop-shadow(1px 3px 3px #130e0ab5)}
 label{position:absolute;z-index:1;display:grid;grid-template-rows:auto minmax(0,1fr);gap:.16em;color:#2b1d11}
 label span{display:block;color:#4e3016;font-size:clamp(.73rem,2vw,1rem);font-variant:small-caps;font-weight:bold;text-align:left}
 textarea{box-sizing:border-box;width:100%;height:100%;min-height:0;resize:none;border:1px solid #92683bc0;border-radius:3px;background:#fff2cc63;color:#282015;padding:.32em .38em;font:clamp(.9rem,2.15vw,1.23rem)/1.39 Georgia,serif;scrollbar-width:thin}
 textarea::placeholder{color:#694a2b;opacity:1}
 textarea:focus-visible{outline:2px solid #c89e55;outline-offset:1px}
 textarea:disabled{opacity:.64}
 .usage{display:block;font-size:clamp(.85rem,2.2vw,1.02rem);text-align:center;color:#ded0aa;margin:-.65rem auto .25rem}
 .usage.full{color:#f3a985}
 .note{text-align:center;display:block;color:#b8a782;font-size:clamp(.83rem,2vw,.96rem);font-style:italic}
 @media(max-width:440px){textarea{font-size:16px;margin:.03em 0;padding:.19em .27em}label span{font-size:.76rem}}
</style>
<div class="stage" part="stage">
 <img class="desk" alt="" draggable="false"><div class="ink"></div>
 <label><span>Write a short note</span><textarea rows="3" spellcheck="false" placeholder="Write on the paper…"></textarea></label>
 <img class="quill" alt="" draggable="false">
</div>
<output class="usage" aria-live="polite"></output>
<span class="note">Your note stays here until you choose to submit the form.</span>`;
 class Quillline extends HTMLElement{
  static formAssociated=true;
  static get observedAttributes(){return ['value','maxlength','disabled','required','aria-label'];}
  #fd;#disabled=false;#last='';#revision=0;#anim=null;
  constructor(){
   super();if(!A)throw Error('Bundle Quillline before using it.');
   this.attachShadow({mode:'open'}).append(T.content.cloneNode(true));this.#fd=this.attachInternals?.();
   const q=s=>this.shadowRoot.querySelector(s);
   this.ui={stage:q('.stage'),desk:q('.desk'),quill:q('.quill'),ink:q('.ink'),page:q('label'),area:q('textarea'),usage:q('.usage')};
   this.ui.desk.src=A.desk;this.ui.quill.src=A.quill;
   this.ready=Promise.all([this.ui.desk.decode(),this.ui.quill.decode()]);
   const [x,y]=A.positions.nib,[x1,y1]=A.positions.areaTopLeft,[x2,y2]=A.positions.areaBottomRight;
   this.ui.stage.style.setProperty('--nx',x*100+'%');this.ui.stage.style.setProperty('--ny',y*100+'%');
   Object.assign(this.ui.page.style,{left:x1*100+'%',top:y1*100+'%',width:(x2-x1)*100+'%',height:(y2-y1)*100+'%'});
   this.ui.area.addEventListener('input',e=>{
    e.stopPropagation();
    this.#sync();this.#dip();
    this.dispatchEvent(evt('input',{kind:'quillline',value:this.value,remaining:this.remaining}));
   });
   this.ui.area.addEventListener('change',e=>{
    e.stopPropagation();
    if(this.#last===this.value)return;
    this.#last=this.value;
    this.dispatchEvent(evt('change',{kind:'quillline',value:this.value,remaining:this.remaining}));
   });
   this.ui.area.addEventListener('focus',()=>this.#dip());
  }
  connectedCallback(){this.#refresh();this.#restore(this.getAttribute('value')??this.value);}
  disconnectedCallback(){this.#anim?.cancel();this.#anim=null;}
  attributeChangedCallback(k,old,v){
   if(k==='value'&&old!==v)this.#restore(v??'');
   else{this.#refresh();this.#sync();}
  }
  formResetCallback(){this.#restore(this.getAttribute('value')??'');}
  formDisabledCallback(v){this.#disabled=v;this.#refresh();}
  get limit(){const x=this.getAttribute('maxlength');const n=Number(x);return x!==null&&Number.isFinite(n)?clamp(Math.floor(n),1,2000):140;}
  get value(){return this.ui.area.value;}
  set value(v){this.#restore(v??'');}
  get remaining(){return this.limit-this.value.length;}
  get status(){return this.remaining+' characters left';}
  #refresh(){
   this.ui.area.disabled=this.#disabled||this.hasAttribute('disabled');
   this.ui.area.maxLength=this.limit;
   if(this.value.length>this.limit)this.#restore(this.value);
   this.ui.area.required=this.hasAttribute('required');
   this.ui.area.setAttribute('aria-label',this.getAttribute('aria-label')||'Write a short note');
  }
  #restore(v){this.ui.area.value=String(v).slice(0,this.limit);this.#last=this.value;this.#sync();}
  #sync(){
   this.ui.usage.textContent=this.status;this.ui.usage.classList.toggle('full',this.remaining===0);
   this.#fd?.setFormValue(this.value);
   if(this.hasAttribute('required')&&!this.value.trim())this.#fd?.setValidity({valueMissing:true},'Write a note before submitting.',this.ui.area);
   else this.#fd?.setValidity({});
   const [x,y]=A.positions.ink;this.ui.ink.style.background='radial-gradient(ellipse 8% 9% at '+x*100+'% '+y*100+'%,#9c643c55 0%,transparent 100%)';
   this.ui.ink.style.opacity=String(.12+(this.value.length/this.limit)*.29);
  }
  #dip(){
   if(still())return;this.#anim?.cancel();
   const travel=(this.#revision++%3-1)*1.2;
   this.#anim=this.ui.quill.animate([
    {transform:'translate(0,0) rotate(0deg)'},
    {transform:'translate('+travel+'px,3px) rotate(-3.8deg)',offset:.39},
    {transform:'translate(0,0) rotate(1.2deg)',offset:.77},
    {transform:'translate(0,0) rotate(0deg)'}
   ],{duration:173,easing:'cubic-bezier(.16,.7,.29,1)'});
  }
 }
 customElements.define(TAG,Quillline);
})();
