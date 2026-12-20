/* RelicKit UI · Archivist’s Index · original calibrated Blender artwork. */
(() => {
 const TAG='fellowship-archivists-index', A=/* ARCHIVIST_MEDIA */null;
 if(customElements.get(TAG))return;
 const shelf=[
  {id:'ford',label:'Glass Ford',type:'Crossing',keywords:'water glass ferry reeds'},
  {id:'cairn',label:'Wind Cairn',type:'Landmark',keywords:'high road stones wind'},
  {id:'orchard',label:'Hollow Orchard',type:'Shelter',keywords:'grove apples camp rain'},
  {id:'mill',label:'Selkie Mill',type:'Supply',keywords:'river wood food trade'},
  {id:'watch',label:'Eastern Watch',type:'Landmark',keywords:'tower light ridge east'}
 ];
 const matches=(r,q)=>q.trim().toLowerCase().split(/\s+/).every(k=>(r.id+' '+r.label+' '+r.type+' '+r.keywords).toLowerCase().includes(k));
 const event=(type,detail)=>new CustomEvent(type,{bubbles:true,composed:true,detail});
 const lessMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const template=document.createElement('template');
 template.innerHTML=`
<style>
 :host{display:block;width:100%;max-width:730px;margin:auto;color:#e8cf9f;font-family:Georgia,serif}
 :host([hidden]){display:none}
 .stage{position:relative;aspect-ratio:900/648;isolation:isolate;user-select:none;-webkit-user-select:none}
 img{position:absolute;width:100%;height:100%;inset:0;object-fit:contain;pointer-events:none;-webkit-user-drag:none}
 .frame{filter:drop-shadow(0 12px 16px #000a)}
 .lens{transform:translateY(0);z-index:2;opacity:0}
 .slot{position:absolute;left:21%;width:58%;height:9.2%;min-height:26px;transform:translateY(-50%);margin:0;z-index:3}
 .slot input{width:100%;height:100%;box-sizing:border-box;padding:.2em .7em;color:#fff0cf;background:#20251f;border:1px solid #a68b5b;border-radius:2px;font:clamp(.8rem,2vw,1.14rem) Georgia,serif}
 .slot input::placeholder{color:#cfba92;opacity:1}
 .slot input:focus-visible,.row:focus-visible{outline:2px solid #fff1ac;outline-offset:2px}
 .row{position:absolute;left:22.5%;width:55%;height:9%;min-height:24px;transform:translateY(-50%);border:0;border-radius:3px;margin:0;padding:0 .62em;display:flex;align-items:center;justify-content:space-between;gap:.27em;z-index:1;background:#fff4ce12;color:#22180b;font:clamp(.75rem,2.12vw,1.08rem)/1 Georgia,serif;text-align:left;cursor:pointer}
 .row[hidden]{display:none}
 .row:hover,.row[aria-pressed=true]{background:#ffdf9170}
 .row span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 .row em{color:#574127;font-size:.80em;white-space:nowrap}
 .foot{text-align:center;margin:-.65rem 0 0;min-height:1.6em;font-size:clamp(.96rem,2.9vw,1.22rem)}
 @media(max-width:430px){.row em{display:none}.row{left:22%;width:56%}.slot{left:21%;width:58%}.foot{font-size:1rem}}
</style>
<div class="stage" part="stage">
 <img class="frame" alt="" draggable="false">
 <img class="lens" alt="" draggable="false">
 <label class="slot"><input type="search" placeholder="Search five field notes" aria-label="Search field notes" autocomplete="off"></label>
 <div class="rows" role="group" aria-label="Matching field notes"></div>
</div>
<p class="foot" aria-live="polite"></p>`;
 class ArchivistsIndex extends HTMLElement{
  static formAssociated=true;
  static get observedAttributes(){return ['value','disabled'];}
  #value='';#view=[...shelf];#lensY=0;#fd;#disabled=false;
  constructor(){
   super();if(!A)throw Error('Bundle the Archivist’s Index first.');
   this.attachShadow({mode:'open'}).append(template.content.cloneNode(true));this.#fd=this.attachInternals?.();
   const q=s=>this.shadowRoot.querySelector(s);
   this.ui={frame:q('.frame'),lens:q('.lens'),slot:q('.slot'),input:q('input'),rows:q('.rows'),status:q('.foot')};
   this.ui.frame.src=A.index;this.ui.lens.src=A.lens;this.ui.slot.style.top=A.positions.slot[1]*100+'%';
   this.ready=Promise.all([this.ui.frame.decode(),this.ui.lens.decode()]);
   for(let i=0;i<shelf.length;i++){
    const b=document.createElement('button');b.type='button';b.className='row';b.style.top=A.positions.rows[i][1]*100+'%';
    b.append(document.createElement('span'),document.createElement('em'));
    b.addEventListener('click',()=>{const r=this.#view[i];if(r)this.#choose(r);});
    b.addEventListener('focus',()=>this.#travel(i,true));
    b.addEventListener('keydown',e=>{
     if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();const j=(i+(e.key==='ArrowDown'?1:-1)+this.#view.length)%this.#view.length;
      this.ui.rows.children[j]?.focus();
     }else if(e.key==='Escape'){this.ui.input.focus();}
    });
    this.ui.rows.append(b);
   }
   this.ui.input.addEventListener('input',e=>{e.stopPropagation();this.#filter();});
   this.ui.input.addEventListener('change',e=>e.stopPropagation());
   this.ui.input.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'&&this.#view.length){e.preventDefault();this.ui.rows.children[0].focus();}
    if(e.key==='Enter'){e.preventDefault();if(this.#view.length===1)this.#choose(this.#view[0]);}
    if(e.key==='Escape'&&this.ui.input.value){e.preventDefault();this.ui.input.value='';this.#filter();}
   });
   this.ui.stage=this.shadowRoot.querySelector('.stage');
   this.ui.stage.addEventListener('pointerleave',()=>this.#selected(false));
  }
  connectedCallback(){this.#restore(this.getAttribute('value')??this.#value);this.#filter(false);}
  attributeChangedCallback(k,old,v){if(k==='value'&&old!==v)this.#restore(v);else this.#paint();}
  formDisabledCallback(v){this.#disabled=v;this.#paint();}
  formResetCallback(){this.ui.input.value='';this.#restore(this.getAttribute('value'));this.#filter(false);}
  get value(){return this.#value;}
  set value(v){this.#restore(v);}
  get status(){return shelf.find(r=>r.id===this.#value)?.label||'No note selected';}
  #restore(v){this.#value=shelf.some(r=>r.id===v)?v:'';this.#fd?.setFormValue(this.#value||null);this.#paint();}
  #filter(emit=true){
   const q=this.ui.input.value;this.#view=shelf.filter(r=>matches(r,q));this.#paint();
   if(emit)this.dispatchEvent(event('filter',{kind:'archivists-index',query:q,count:this.#view.length}));
  }
  #choose(r){
   if(this.#value===r.id){this.#travel(this.#view.indexOf(r),true);return;}
   this.#value=r.id;this.#fd?.setFormValue(r.id);this.#paint(false);this.#travel(this.#view.indexOf(r),true);
   const detail={kind:'archivists-index',value:r.id,status:r.label};
   this.dispatchEvent(event('input',detail));this.dispatchEvent(event('change',detail));
  }
  #travel(i,animated){
   if(i<0){this.ui.lens.style.opacity='0';return;}
   const y=(A.positions.rows[i][1]-A.positions.lens[1])*100;
   const old=this.#lensY;this.#lensY=y;this.ui.lens.style.opacity='1';
   this.ui.lens.getAnimations().forEach(x=>x.cancel());
   this.ui.lens.style.transform='translateY('+y+'%)';
   if(animated&&!lessMotion()&&Math.abs(y-old)>1) this.ui.lens.animate([
    {transform:'translateY('+old+'%)'},
    {transform:'translateY('+(y+Math.sign(y-old)*.65)+'%)',offset:.82},
    {transform:'translateY('+y+'%)'}
   ],{duration:230,easing:'cubic-bezier(.18,.68,.3,1)'});
  }
  #selected(animated){this.#travel(this.#view.findIndex(r=>r.id===this.#value),animated);}
  #paint(updateLens=true){
   const disabled=this.#disabled||this.hasAttribute('disabled');
   this.ui.input.disabled=disabled;
   [...this.ui.rows.children].forEach((b,i)=>{
    const row=this.#view[i]; b.hidden=!row;b.disabled=disabled;
    if(row){b.firstElementChild.textContent=row.label;b.lastElementChild.textContent=row.type;b.setAttribute('aria-pressed',String(row.id===this.#value));}
   });
   this.ui.status.textContent=this.#view.length
    ?(this.#value?this.status+' selected · ':'')+this.#view.length+(this.#view.length===1?' match':' matches')
    :'No matching field notes';
   if(updateLens)this.#selected(false);
  }
 }
 customElements.define(TAG,ArchivistsIndex);
})();
