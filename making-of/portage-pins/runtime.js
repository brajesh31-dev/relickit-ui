/* Portage Pins, RelicKit UI. MIT. Generated bundle in portage-pins/. */
(() => {
  const art = /* @ASSETS@ */ null;
  const ids = ['alder', 'ford', 'ridge'];
  const names = { alder: 'Alder Cut', ford: 'Glass Ford', ridge: 'Kestrel Ridge' };
  const parse = value => {
    const parts = typeof value === 'string' ? value.split(',').map(v => v.trim().toLowerCase()) : [];
    return parts.length === 3 && new Set(parts).size === 3 && parts.every(v => ids.includes(v)) ? parts : [...ids];
  };
  const spot = slot => [20.13, 50, 79.87][slot];
  const title = name => name in names ? names[name] : '';
  const sheet = `
    <style>
      :host{width:100%;min-width:0;display:block;color:#fcdb9a;font-family:Georgia,serif}
      :host([hidden]){display:none}
      *{box-sizing:border-box}
      .board{width:100%;aspect-ratio:900/436;position:relative;isolation:isolate;container-type:inline-size}
      .base{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;user-select:none}
      .legend,.footer{position:absolute;left:12%;right:12%;text-align:center;margin:0;line-height:1;pointer-events:none;color:#f0d09c;text-shadow:0 2px 2px #170e05;font-size:clamp(9px,2.45cqi,16px)}
      .legend{top:11.7%;text-transform:uppercase;letter-spacing:.20em;font-weight:bold}
      .footer{top:84.7%;letter-spacing:.085em}
      .plate{position:absolute;left:var(--x);top:51%;width:27%;height:62%;transform:translate(-50%,-50%);border-radius:4%;border:2px solid transparent;pointer-events:none}
      .plate[data-target]{border:2px solid #ffe1a1;background:#ffdf861c;box-shadow:0 0 13px #d69255, inset 0 0 15px #d6925547}
      button{position:absolute;left:var(--x);top:51%;width:25.8%;height:auto;aspect-ratio:464/540;transform:translate(-50%,-50%);touch-action:none;user-select:none;background:transparent;border:0;border-radius:5%;padding:0;color:#211409;cursor:grab;transition:left .21s cubic-bezier(.2,.8,.3,1),transform .18s cubic-bezier(.22,.8,.3,1);font:inherit;isolation:isolate}
      button img{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;user-select:none;filter:drop-shadow(0 3px 2px #170a05c2)}
      button span{position:absolute;pointer-events:none;font-size:clamp(9px,2.6cqi,17px);font-weight:bold;left:4%;right:4%;top:76%;line-height:1.04;text-align:center;text-shadow:0 1px #e7bf83}
      button:hover img{filter:brightness(1.08) drop-shadow(0 3px 2px #170a05c2)}
      button:active{transform:translate(-50%,-47%) scale(.985)}
      button[data-up]{transform:translate(calc(-50% + var(--dx,0px)),calc(-56% + var(--dy,0px))) scale(1.055) rotate(-3deg);cursor:grabbing;z-index:3}
      button[data-up] img{filter:drop-shadow(1px 9px 5px #0c0703bd) brightness(1.035)}
      button[data-drag]{transition:none}
      button:focus-visible{outline:2px solid #fff0af;outline-offset:2px;z-index:4}
      button[data-land]{animation:seat .31s cubic-bezier(.22,.5,.2,1)}
      button:disabled{cursor:default}
      @keyframes seat{45%{transform:translate(-50%,-44%) scale(.97)} 72%{transform:translate(-50%,-52%) scale(1.012)}}
      @media (prefers-reduced-motion:reduce){button{transition:none}button[data-land]{animation:none}button[data-up]{transform:translate(calc(-50% + var(--dx,0px)),calc(-50% + var(--dy,0px)))}}
      @media(forced-colors:active){button{background:ButtonFace;color:ButtonText;border:1px solid ButtonText}button span{text-shadow:none}.plate[data-target]{border-color:Highlight}.legend,.footer{color:CanvasText;text-shadow:none}}
      .at{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    </style>
    <section class="board" role="group" aria-label="Portage Pins route order" aria-describedby="help">
      <img class="base" draggable="false" alt="">
      <p class="legend" aria-hidden="true">Portage · Route Survey</p>
      <p class="footer" aria-hidden="true">Lift a pin · Drop on a stop</p>
      <p class="at" id="help">Drag a pin or select two stops. With the keyboard, press Space to lift a focused pin, use Left or Right to choose a position, then press Space to place it. Escape cancels.</p>
      <output class="at" role="status" aria-live="polite"></output>
    </section>`;
  let audio;
  function foley(el, type) {
    if (!el.hasAttribute('sound')) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audio ??= new AC();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const t = audio.currentTime;
      for (const [frequency, volume, life] of (type === 'seat' ? [[220,.044,.075],[1130,.024,.105],[1710,.014,.06]] : [[780,.017,.055],[1110,.008,.04]])) {
        const wave = audio.createOscillator(), g = audio.createGain();
        wave.type='triangle'; wave.frequency.setValueAtTime(frequency,t);wave.frequency.exponentialRampToValueAtTime(frequency*.66,t+life);
        g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(volume,t+.004);g.gain.exponentialRampToValueAtTime(.00001,t+life);
        wave.connect(g).connect(audio.destination);wave.start(t);wave.stop(t+life);
      }
    } catch { /* Browser audio is a nonessential layer. */ }
  }
  class PortagePins extends HTMLElement {
    static formAssociated = true;
    static observedAttributes = ['value','disabled'];
    #internals; #order = [...ids]; #board; #slots = []; #tiles = new Map(); #status; #held = null; #pointer = null; #inactive = false; #ready = false;
    constructor() {
      super();
      this.#internals = this.attachInternals();
      this.attachShadow({mode:'open'}).innerHTML = sheet;
      this.#board = this.shadowRoot.querySelector('section');
      this.#status = this.#board.querySelector('output');
      this.#board.querySelector('.base').src = art.board;
      ids.forEach((id,i) => {
        const slot = document.createElement('i'); slot.className = 'plate'; slot.setAttribute('aria-hidden','true');
        slot.style.setProperty('--x', spot(i)+'%'); this.#slots.push(slot); this.#board.append(slot);
        const button = document.createElement('button'); button.type = 'button'; button.dataset.tile = id;
        const img = document.createElement('img'); img.src = art.tiles[i]; img.alt = ''; img.draggable = false;
        const span = document.createElement('span'); span.textContent = title(id);
        button.append(img, span); this.#tiles.set(id,button); this.#board.append(button);
      });
      for (const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','click','keydown','focusout','animationend']) {
        this.#board.addEventListener(type, event => this.#handle(event));
      }
    }
    connectedCallback() { if (!this.#ready) this.#order = parse(this.getAttribute('value')); this.#ready=true; this.#render(true); }
    get value() { return this.#order.join(','); }
    set value(value) { this.setAttribute('value', value); }
    get disabled() { return this.hasAttribute('disabled'); }
    set disabled(value) { this.toggleAttribute('disabled', value); }
    attributeChangedCallback(name) {
      if (name === 'value') { this.#cancel(); this.#order = parse(this.getAttribute('value')); this.#render(true); }
      else this.#render(false);
    }
    formDisabledCallback(value) { this.#inactive = value; if (value) this.#cancel(); this.#render(false); }
    formResetCallback() { this.#cancel(); this.#order = parse(this.getAttribute('value')); this.#render(true); this.#status.textContent = 'Route reset.'; }
    formStateRestoreCallback(value) { this.#cancel(); this.#order = parse(value); this.#render(true); }
    #render(sort) {
      this.#order.forEach((id,i) => {
        const button=this.#tiles.get(id);
        button.style.setProperty('--x',spot(i)+'%');
        button.setAttribute('aria-label',`${title(id)}, stop ${i+1} of 3`);
        button.setAttribute('aria-pressed',String(this.#held?.id===id));
        button.disabled=this.#inactive || this.disabled;
        button.toggleAttribute('data-up',this.#held?.id===id);
        button.toggleAttribute('data-drag',this.#pointer?.dragging && this.#pointer.id===id);
        this.#slots[i].toggleAttribute('data-target',this.#held?.target===i && this.#held?.id!==id);
      });
      if (sort) {
        const focused=this.shadowRoot.activeElement;
        if (this.#order.some((id,i)=>this.#board.querySelectorAll('button')[i]?.dataset.tile!==id)) {
          for (const id of this.#order) this.#board.append(this.#tiles.get(id));
          focused?.focus({preventScroll:true});
        }
        this.#internals.setFormValue(this.value);
      }
    }
    #lift(id, mode) {
      this.#held={id,mode,target:this.#order.indexOf(id)}; this.#tiles.get(id).removeAttribute('data-land');
      this.#render(false);this.#status.textContent=`${title(id)} lifted. Choose a stop.`; foley(this,'lift');
    }
    #clearPointer() {
      if (!this.#pointer) return;
      const {id,pid}=this.#pointer;this.#pointer=null;
      const button = this.#tiles.get(id);
      for (const prop of ['--dx','--dy']) button.style.removeProperty(prop);
      if (button.hasPointerCapture(pid)) button.releasePointerCapture(pid);
    }
    #cancel(announce=false) {
      if (!this.#held && !this.#pointer) return;
      this.#held=null;this.#clearPointer();this.#render(false);
      if (announce) this.#status.textContent='Reorder cancelled.';
    }
    #place(target) {
      const {id}=this.#held, from=this.#order.indexOf(id), previous=this.value;
      this.#held=null;this.#clearPointer();
      if (from!==target) { this.#order.splice(from,1); this.#order.splice(target,0,id); }
      this.#render(from!==target);
      if (from!==target) {
        this.#tiles.get(id).setAttribute('data-land','');
        this.#status.textContent=`${title(id)} placed at stop ${target+1}. Route: ${this.#order.map(title).join(', ')}.`;
        foley(this,'seat');
        this.dispatchEvent(new CustomEvent('change',{bubbles:true,composed:true,detail:{value:this.value,previous,order:[...this.#order]}}));
      } else this.#status.textContent=`${title(id)} returned to stop ${target+1}.`;
    }
    #target(x,y) {
      const b=this.#board.getBoundingClientRect(), fx=(x-b.left)/b.width, fy=(y-b.top)/b.height;
      if (fx<.057 || fx>.943 || fy<.16 || fy>.84) return null;
      return fx<.35 ? 0 : fx>.65 ? 2 : 1;
    }
    #handle(event) {
      const tile=event.target.closest?.('button');
      if (!tile || tile.disabled) return;
      const id=tile.dataset.tile, p=this.#pointer, h=this.#held;
      switch (event.type) {
        case 'pointerdown':
          if (!event.isPrimary || event.button!==0 || p) return;
          this.#ignoreClick=null; tile.focus({preventScroll:true});
          this.#pointer={id,pid:event.pointerId,x:event.clientX,y:event.clientY,dragging:false};
          tile.setPointerCapture(event.pointerId);
          break;
        case 'pointermove':
          if (!p || p.pid!==event.pointerId) return;
          if (!p.dragging && Math.hypot(event.clientX-p.x,event.clientY-p.y)<6) return;
          if (!p.dragging) { p.dragging=true; this.#lift(id,'drag'); }
          this.#held.target=this.#target(event.clientX,event.clientY);
          tile.style.setProperty('--dx',`${event.clientX-p.x}px`);
          tile.style.setProperty('--dy',`${event.clientY-p.y}px`);
          this.#render(false);
          break;
        case 'pointerup':
          if (!p || p.pid!==event.pointerId) return;
          if (p.dragging) {
            const target=this.#target(event.clientX,event.clientY);
            this.#ignoreClick = {id,until:performance.now()+500};
            if (target===null) this.#cancel(true); else this.#place(target);
          } else this.#clearPointer();
          break;
        case 'pointercancel': case 'lostpointercapture':
          if (p?.pid===event.pointerId) this.#cancel(true);
          break;
        case 'click':
          if (event.detail && this.#ignoreClick?.id===id && performance.now()<this.#ignoreClick.until) { this.#ignoreClick=null;return; }
          if (!h) this.#lift(id,event.detail ? 'pick' : 'keys');
          else if (h.id!==id) this.#place(this.#order.indexOf(id));
          else this.#place(h.target);
          break;
        case 'keydown':
          if (event.key==='Escape' && h) {event.preventDefault();this.#cancel(true);return;}
          if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
          event.preventDefault();
          const at=h?.target ?? this.#order.indexOf(id);
          const target=event.key==='Home' ? 0 : event.key==='End' ? 2 : Math.max(0,Math.min(2,at+(event.key==='ArrowLeft' ? -1 : 1)));
          if (h) {
            h.target=target;this.#render(false);
            this.#status.textContent=`Place ${title(h.id)} at stop ${target+1}.`;
          } else this.#tiles.get(this.#order[target]).focus();
          break;
        case 'focusout':
          if (h && h.mode!=='drag' && !this.#board.contains(event.relatedTarget)) this.#cancel();
          break;
        case 'animationend':
          tile.removeAttribute('data-land');
          break;
      }
    }
    #ignoreClick = null;
  }
  if (!customElements.get('fellowship-portage-pins')) customElements.define('fellowship-portage-pins',PortagePins);
})();
