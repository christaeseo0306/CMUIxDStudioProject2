import { animateNewBubbles } from './bubble-motion.js';
import { figmaAssets } from './figma-assets.js';
const base = new URL('../assets/figma/', import.meta.url);
const file = name => new URL(name, base).href;
export function imageAsset(name, width, height, className = '') {
  const image = document.createElement('img');
  image.src = file(name); image.alt = ''; image.width = width; image.height = height; image.className = className; image.draggable = false;
  return image;
}
function element(tag, className) { const node = document.createElement(tag); node.className = className; return node; }
function texture(large = false) { const wrap = element('span', `curio-texture${large ? ' curio-texture-large' : ''}`); wrap.setAttribute('aria-hidden', 'true'); wrap.append(imageAsset('8d312.png', 235, 323)); return wrap; }
export function createButton({ label = 'Create', size = 'small', variant = 'primary', onClick, disabled = false } = {}) {
  const button = element('button', `curio-button curio-button-${size} curio-button-${variant}`); button.type = 'button'; button.disabled = disabled;
  const nodes = { primary: { small: '281:1359', medium: '281:1351', large: '281:1353' }, secondary: { small: '388:3449', medium: '388:3446', large: '388:3452' } };
  button.dataset.nodeId = nodes[variant][size];
  const text = element('span', 'curio-button-label'); text.textContent = label;
  if (variant === 'primary') button.append(texture(size === 'large'));
  button.append(text); if (onClick) button.addEventListener('click', onClick); return button;
}
// Shared cross-device attention message, Figma 548:6043 / 548:6129.
export function createTVAttention({onNext}={}) {
  const cover=element('div','tv-attention');
  const bubble=createCuriousBubble({lines:['Look at your TV!'],asset:'03db7.svg'});
  bubble.classList.add('tv-attention-bubble','curio-cloud');
  bubble.setAttribute('role','status');cover.append(bubble);
  if(onNext){
    const next=createNextButton({textured:true,onClick:onNext});next.classList.add('tv-attention-next');
    const hint=element('p','tv-attention-tooltip');hint.id='handoff-ready-tooltip';hint.setAttribute('role','tooltip');hint.textContent='Press when you’re ready';
    next.setAttribute('aria-describedby',hint.id);cover.append(next,hint);
  }
  queueMicrotask(()=>{if(cover.isConnected&&!bubble.bubbleMotion)animateNewBubbles(cover);});
  return cover;
}
export function createVoiceButton({ state = 'idle', onClick } = {}) {
  const wrap = element('div', 'curio-voice'); wrap.dataset.nodeId = '370:2334';
  const outer = imageAsset('5882d.svg', 144, 144, 'curio-pulse curio-pulse-outer');
  const inner = imageAsset('b31de.svg', 124, 124, 'curio-pulse curio-pulse-inner');
  const button = element('button', 'curio-voice-button'); button.type = 'button';
  const mic = imageAsset('86d33.svg', 40, 40, 'curio-mic');
  const dots = element('span', 'curio-dots'); dots.setAttribute('aria-hidden', 'true');
  ['b2e23.svg', '3550d.svg', '59bb6.svg'].forEach(name => dots.append(imageAsset(name, 14, 14)));
  button.append(imageAsset('8d312.png', 104, 104, 'curio-voice-texture'), mic, dots); wrap.append(outer, inner, button);
  const setState = next => {
    if (!['idle', 'listening', 'loading'].includes(next)) throw new Error('Unknown voice state');
    wrap.dataset.state = next; button.setAttribute('aria-label', { idle: 'Start listening preview', listening: 'Stop listening preview', loading: 'Loading preview' }[next]);
    button.setAttribute('aria-pressed', String(next === 'listening')); button.disabled = next === 'loading';
    mic.hidden = next === 'loading'; dots.hidden = next !== 'loading'; outer.hidden = inner.hidden = next !== 'listening';
  };
  setState(state); if (onClick) button.addEventListener('click', onClick); return { element: wrap, button, setState };
}
export function createNextButton({ disabled = false, textured = false, onClick } = {}) {
  const button = element('button', `curio-next${textured ? ' curio-next-textured' : ''}`); button.type = 'button'; button.disabled = disabled; button.setAttribute('aria-label', 'Next');
  if (textured) button.append(texture()); button.append(imageAsset(textured ? '12463.svg' : '7a22d.svg', textured ? 48 : 36, textured ? 48 : 36, 'curio-next-icon'));
  if (onClick) button.addEventListener('click', onClick); return button;
}
export function createButtonArea({ nextDisabled = false, onNext, onVoice } = {}) {
  const area = element('div', 'curio-button-area'); area.dataset.nodeId = '370:2341';
  const spacer = element('span', 'curio-button-area-spacer'); spacer.setAttribute('aria-hidden', 'true');
  const voice = createVoiceButton({ onClick: onVoice }); const next = createNextButton({ disabled: nextDisabled, onClick: onNext }); area.append(spacer, voice.element, next); return area;
}
export function createInputField({ withNext = false, label = 'Character name', onSubmit } = {}) {
  const wrap = element('form', `curio-input-field${withNext ? ' curio-input-with-next' : ''}`); wrap.dataset.nodeId = withNext ? '370:2363' : '370:2371';
  const paper = element('div', 'curio-input-paper');
  paper.append(imageAsset(withNext ? 'de81c.svg' : '1fc04.svg', withNext ? 500 : 700, 116, 'curio-input-shape'));
  const input = element('input', 'curio-input'); input.type = 'text'; input.placeholder = 'Type a name...'; input.setAttribute('aria-label', label); input.autocomplete = 'off'; input.maxLength = 24;
  paper.append(input); wrap.append(paper);
  const next = withNext ? createNextButton({ disabled: true, textured: true }) : null;
  if (next) { next.type = 'submit'; wrap.append(next); input.addEventListener('input', () => { next.disabled = !input.value.trim(); }); }
  wrap.addEventListener('submit', event => { event.preventDefault(); if (input.value.trim()) onSubmit?.(input.value.trim()); });
  return { element: wrap, input, next };
}
export function createCuriousBubble({ variant = 'default', lines, asset } = {}) {
  const long = variant === 'long'; const bubble = element('div', `curio-bubble${long ? ' curio-bubble-long' : ''}`); bubble.dataset.nodeId = long ? '370:2379' : '370:2375';
  const filename=asset||(long?'44d02.svg':'c8f3c.svg'),meta=figmaAssets[filename];
  const paper=imageAsset(filename,meta.width,meta.height,'curio-bubble-shape');paper.decoding='sync';
  bubble.dataset.paperState='loading';bubble.append(paper);
  const text = element('div', 'curio-bubble-text');
  for (const line of lines ?? ["Let's give it a name!", long ? "Let's give it a name!Let's give it a name!" : "Let's give it a name!"]) { const p = document.createElement('p'); p.textContent = line; text.append(p); }
  bubble.append(text);
  // Keep paper and text together, including on a cold cache or slow iPad connection.
  bubble.paperReady=(async()=>{
    try{await paper.decode();}
    catch{
      paper.src=filename==='44d02.svg'?file('a6586.svg'):`${file(filename)}?retry=1`;
      try{await paper.decode();}catch{bubble.dataset.paperState='error';return false;}
    }
    bubble.dataset.paperState='ready';return true;
  })();
  return bubble;
}

// Shared with the finished-book hint, so story questions use the same arrow.
export function createDownArrow(){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  for(const [key,value] of Object.entries({fill:'none',stroke:'#1E1E1E','stroke-width':'2.6','stroke-linecap':'round','stroke-linejoin':'round'}))svg.setAttribute(key,value);
  const path=document.createElementNS(ns,'path');path.setAttribute('d','M12 4v15M5.5 12.5L12 19l6.5-6.5');svg.append(path);return svg;
}
