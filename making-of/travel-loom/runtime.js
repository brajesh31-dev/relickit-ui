/* RelicKit UI · Travel Loom. Original walnut frame and silk shuttle renders. */
(() => {
const name='fellowship-travel-loom', A=/* TRAVEL_LOOM_MEDIA */null;
if(customElements.get(name))return;
const svg='http://www.w3.org/2000/svg', colors=['#8eae73','#78a0c2','#ba745c'];
const labels=['Juniper','Woad','Madder'];
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const set=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const E=(type,d)=>new CustomEvent(type,{bubbles:true,composed:true,detail:d});
const node=(tag,attrs)=>{const e=document.createElementNS(svg,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
const template=document.createElement('template');
template.innerHTML=`
<style>
 :host{display:block;margin:auto;width:100%;max-width:740px;color:#e1c894;font-family:Georgia,serif}
 :host([hidden]){display:none}
 .stage{aspect-ratio:900/663;position:relative;isolation:isolate}
 img,svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;object-fit:contain;-webkit-user-drag:none}
 img.frame{filter:drop-shadow(0 12px 17px #000c)}
 .shuttle{will-change:transform;filter:drop-shadow(1px 3px 1.6px #0009)}
 .sw{position:absolute;height:13%;min-height:27px;display:grid;place-items:center;cursor:pointer;border-radius:10px;transform-origin:left center}
 .sw::before{content:'';position:absolute;inset:3px 1px;opacity:0;border:1px solid var(--thread);background:#ffebbd16;border-radius:7px;pointer-events:none;transition:opacity .12s}
 .sw:hover::before,.sw:has(input:focus-visible)::before{opacity:.86}
 .sw::after{content:attr(data-thread);position:absolute;right:.32em;top:100%;transform:translateY(-24%);color:#ffe7b5;background:#211b14ed;border:1px solid var(--thread);padding:.17em .44em;font:italic clamp(.72rem,1.8vw,.93rem)/1.1 Georgia,serif;white-space:nowrap;border-radius:2px;pointer-events:none}
 .sw:has(input:checked)::after{background:var(--thread);color:#191613}
 @media(prefers-reduced-motion:reduce){.sw::before{transition:none}}
 input{position:absolute;inset:0;margin:0;opacity:0;width:100%;height:100%;cursor:inherit}
 .sw:has(input:focus-visible){outline:1px solid #eed59b;outline-offset:2px}
 .stage[aria-disabled=true]{filter:grayscale(.7);opacity:.68}
 .state{text-align:center;text-transform:uppercase;letter-spacing:.10em;font-size:clamp(1rem,2.7vw,1.45rem);margin:-1.4rem auto .46rem;display:block}
 .note{display:block;text-align:center;font-size:clamp(.83rem,2.3vw,1rem);color:#bca98a;font-style:italic}
</style>
<div class="stage" role="group" aria-label="Choose threads">
 <img class="frame" alt="" draggable="false">
 <svg aria-hidden="true" viewBox="0 0 900 663"></svg>
</div>
<output class="state" aria-live="polite"></output>
<span class="note">Tap anywhere on a labeled thread row.</span>`;
class TravelLoom extends HTMLElement{
 static formAssociated=true;
 static get observedAttributes(){return ['value','disabled'];}
 #state=0; #rows=[]; #audio; #form; #disabled=false;
 constructor(){
  super();if(!A)throw Error('Build Travel Loom before loading it.');
  this.attachShadow({mode:'open'}).append(template.content.cloneNode(true));
  this.#form=this.attachInternals?.();
  this.stage=this.shadowRoot.querySelector('.stage');
  this.read=this.shadowRoot.querySelector('.state');
  const art=this.stage.querySelector('.frame');art.src=A.loom;
  const paths=this.stage.querySelector('svg'), decodes=[art.decode()];
  for(let i=0;i<3;i++){
   const [x,y]=A.positions.shuttles[i], pts=A.positions.rows[i];
   const [start,midA,midB,end]=pts.map(([u,v])=>[u*900,v*663]);
   const forward='M'+end.join(' ')+' C'+midB.join(' ')+','+midA.join(' ')+','+start.join(' ');
   const group=node('g',{});
   const band=node('path',{d:forward,fill:'none',stroke:colors[i],'stroke-width':11,'stroke-linecap':'round',pathLength:1,opacity:.77});
   const glint=node('path',{d:forward,fill:'none',stroke:'#efe2bc','stroke-width':1.4,'stroke-dasharray':'.008 .016',pathLength:1,opacity:.58});
   const seam=node('path',{d:forward,fill:'none',stroke:'#0f1010','stroke-width':8,'stroke-dasharray':'.008 .025',pathLength:1,opacity:.54});
   const tip=node('circle',{fill:colors[i],r:4.3,opacity:0});
   group.append(band,glint,seam,tip);paths.append(group);
   const shuttle=document.createElement('img');shuttle.className='shuttle';shuttle.alt='';shuttle.draggable=false;shuttle.src=A.shuttles[i];decodes.push(shuttle.decode());this.stage.append(shuttle);
   const label=document.createElement('label');label.className='sw';label.dataset.thread=labels[i];
   const [left,top]=pts[0], angle=Math.atan2((y-top)*663,(x-left)*900);
   label.style.left=(left*100-1)+'%';label.style.top=(top*100-6.5)+'%';
   label.style.width=(Math.hypot((x-left)*900,(y-top)*663)/9+8)+'%';
   label.style.transform='rotate('+angle+'rad)';
   label.style.setProperty('--thread',colors[i]);
   const input=document.createElement('input');input.type='checkbox';input.setAttribute('aria-label',labels[i]+' thread');
   label.append(input);this.stage.append(label);
   const row={input,shuttle,band,glint,seam,tip,group,x,y,origin:end,start,progress:0,token:0,frame:0};
   this.#rows.push(row);
   input.addEventListener('input',e=>e.stopPropagation());
   input.addEventListener('change',e=>{e.stopPropagation();this.#animate(i,input.checked);});
  }
  this.ready=Promise.all(decodes);
 }
 connectedCallback(){this.#restore(this.getAttribute('value')??this.#state);this.#enable();}
 disconnectedCallback(){for(const r of this.#rows){r.token++;cancelAnimationFrame(r.frame);}this.#audio?.close().catch(()=>{});this.#audio=null;}
 attributeChangedCallback(k,old,v){if(k==='value'&&old!==v)this.#restore(v);else this.#enable();}
 formResetCallback(){this.#restore(this.getAttribute('value'));}
 formDisabledCallback(v){this.#disabled=v;this.#enable();}
 get value(){return this.#state;}
 set value(v){this.#restore(v);}
 get status(){return labels.filter((_,i)=>this.#state&(1<<i)).join(' · ')||'Unwoven';}
 #enable(){const y=this.#disabled||this.hasAttribute('disabled');for(const r of this.#rows)r.input.disabled=y;this.stage.setAttribute('aria-disabled',y);}
 #say(){this.read.textContent=this.status;this.#form?.setFormValue(String(this.#state));}
 #restore(v){
  this.#state=set(Math.floor(Number(v)||0),0,7);
  this.#rows.forEach((r,i)=>{
   r.token++;cancelAnimationFrame(r.frame);r.input.checked=Boolean(this.#state&(1<<i));r.progress=Number(r.input.checked);this.#paint(r,r.progress,0,false);
  });
  this.#say();
 }
 #paint(r,progress,travel,tipVisible){
  const p=set(progress);r.group.style.visibility=p>.003?'visible':'hidden';
  r.band.style.strokeDasharray=p+' 1';
  const point=r.band.getPointAtLength(r.band.getTotalLength()*p);
  const [a,b]=r.origin, [x,y]=r.start;
  const deltaX=(x-a)*travel*.96, deltaY=(y-b)*travel+Math.sin(travel*Math.PI)*9;
  r.shuttle.style.transform='translate('+(deltaX/9)+'%, '+(deltaY/6.63)+'%) rotate('+(Math.sin(travel*2*Math.PI)*1.4)+'deg)';
  const clip='inset(0 0 0 '+((point.x-4)/9)+'%)';
  r.seam.style.clipPath=r.glint.style.clipPath=clip;
  r.tip.setAttribute('cx',point.x);r.tip.setAttribute('cy',point.y);
  r.tip.style.opacity=tipVisible?.85:0;
 }
 #commit(i,on){
  const previous=this.#state;
  if(on)this.#state|=(1<<i);else this.#state&=~(1<<i);
  this.#say();if(previous===this.#state)return;
  this.#sound(on,i);
  const detail={kind:'travel-loom',value:this.#state,status:this.status,thread:labels[i],selected:on};
  this.dispatchEvent(E('input',detail));this.dispatchEvent(E('change',detail));
 }
 #animate(i,on){
  const r=this.#rows[i];
  const from=r.progress, token=++r.token;
  cancelAnimationFrame(r.frame);
  if(still()){r.progress=Number(on);this.#paint(r,r.progress,0,false);this.#commit(i,on);return;}
  const begin=performance.now();let contact=false;
  const tick=t=>{
   if(token!==r.token||!this.isConnected)return;
   const seconds=(t-begin)/1000, a=set(seconds/.31), b=set((seconds-.31)/.27);
   const ease=x=>x*x*(3-2*x);
   r.progress=from+(Number(on)-from)*ease(a);
   const travel=seconds<.31?ease(a):1-ease(b);
   this.#paint(r,r.progress,travel,seconds<.33);
   if(!contact&&seconds>=.31){contact=true;this.#commit(i,on);}
   if(seconds<.58)r.frame=requestAnimationFrame(tick);else this.#paint(r,r.progress,0,false);
  };
  r.frame=requestAnimationFrame(tick);
 }
 #sound(on,i){
  if(!this.hasAttribute('sound')||document.hidden||window.RelicKit?.muted||window.Fellowship?.muted)return;
  try{
   const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
   this.#audio??=new C();this.#audio.resume().catch(()=>{});
   const a=this.#audio,t=a.currentTime,g=a.createGain(),f=a.createBiquadFilter();
   f.type='bandpass';f.frequency.value=(on?960:1850)+i*180;f.Q.value=.63;
   g.gain.setValueAtTime(.076,t);g.gain.exponentialRampToValueAtTime(.001,t+.087);
   const b=a.createBuffer(1,Math.ceil(a.sampleRate*.09),a.sampleRate),v=b.getChannelData(0);
   for(let j=0;j<v.length;j++)v[j]=(Math.random()*2-1)*(Math.sin(j*.022)**2)*Math.exp(-j/(a.sampleRate*.035));
   const s=a.createBufferSource();s.buffer=b;s.connect(f).connect(g).connect(a.destination);s.start(t);s.onended=()=>g.disconnect();
  }catch{}
 }
}
customElements.define(name,TravelLoom);
})();
