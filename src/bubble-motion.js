const selectors='.curio-bubble,.story-prompt,.scene-bubble,.camera-bubble,.tv-handoff-heading';
const overlays='.story-overlay,.tv-attention';
const easeOut='cubic-bezier(.22,1,.36,1)';
let filterId=0;
const textKey=element=>element.dataset.motionText||element.textContent.trim();
const bubbles=root=>[...(root?.matches?.(selectors)?[root]:[]),...root?.querySelectorAll(selectors)||[]];
export function boilFrame(elapsed){
  const p=Math.min(1,Math.max(0,(elapsed-120)/1200));
  return {strength:28-25*(1-(1-p)**3),seed:Math.floor(elapsed/125)%6+1};
}
function controller(element){
  const animations=[];let stopped=false,timer,frame;
  const finish=()=>{
    stopped=true;clearInterval(timer);cancelAnimationFrame(frame);
    for(const animation of animations){try{animation.finish();}catch{animation.cancel();}}
    element.style.opacity='1';element.style.scale='1';
    const paper=element.querySelector('.curio-bubble-shape');if(paper)paper.style.visibility='';
    element.querySelector('.curio-cloud-paper')?.remove();
  };
  const control={finish,destroy:finish,get stopped(){return stopped;},play(target,frames,options){const a=target.animate(frames,{fill:'both',...options});animations.push(a);return a;},setTimer(value){timer=value;},setFrame(value){frame=value;}};
  element.bubbleMotion=control;return control;
}
// Measure actual font/layout line breaks, including explicit paragraph breaks.
function splitLines(container){
  const paragraphs=container.matches('p')?[container]:[...container.querySelectorAll('p')];
  const lines=[];
  for(const p of paragraphs){
    const rows=[];
    for(const hardLine of p.textContent.split('\n')){
      p.replaceChildren();
      const words=hardLine.trim().split(/\s+/).filter(Boolean).map(word=>{const span=document.createElement('span');span.textContent=word;p.append(span,document.createTextNode(' '));return span;});
      let row=[],lastTop;
      for(const word of words){const top=word.getBoundingClientRect().top;if(lastTop!==undefined&&Math.abs(top-lastTop)>2){rows.push(row.join(' '));row=[];}row.push(word.textContent);lastTop=top;}
      if(row.length)rows.push(row.join(' '));
    }
    p.replaceChildren(...rows.map(text=>{const span=document.createElement('span');span.className='bubble-text-line';span.textContent=text;lines.push(span);return span;}));
  }
  return lines;
}
async function ready(element,control){
  const paper=element.querySelector('img');
  const decoded=element.paperReady?await element.paperReady:await paper?.decode().then(()=>true,()=>false);
  await document.fonts.ready;
  if(decoded===false||control.stopped)return false;
  return new Promise(resolve=>control.setFrame(requestAnimationFrame(()=>resolve(!control.stopped&&element.isConnected))));
}
function questionMotion(card){
  card.dataset.motion='a7';card.style.opacity='0';card.style.transformOrigin='50% 100%';
  const control=controller(card);
  ready(card,control).then(ok=>{
    if(!ok)return;
    const lines=splitLines(card.querySelector('p'));
    card.dataset.motionReady='true';card.dispatchEvent(new CustomEvent('curio:question-ready',{bubbles:true}));
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){control.play(card,[{opacity:0},{opacity:1}],{duration:300});return;}
    const rect=card.getBoundingClientRect(),scale=rect.height/card.offsetHeight||1;
    const mic=card.closest('.screen,.story-ipad')?.querySelector('.curio-voice-button'),micRect=mic?.getBoundingClientRect();
    const dy=micRect?.height?(micRect.top+micRect.height/2-rect.bottom)/scale:700-(card.offsetTop+card.offsetHeight);
    control.play(card,[{opacity:0,transform:`translateY(${dy}px) scale(.08)`},{opacity:1,offset:.2},{opacity:1,transform:'translateY(-6px) scale(1.05)',offset:.72},{opacity:1,transform:'none'}],{duration:1280,easing:easeOut});
    lines.forEach((line,i)=>control.play(line,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:1040,delay:i*840,easing:'cubic-bezier(.65,0,.35,1)'}));
  });
  return control;
}
function makeBoil(cloud){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),id=`curio-boil-${++filterId}`;
  svg.classList.add('curio-cloud-paper');svg.setAttribute('width','740');svg.setAttribute('height','225');svg.setAttribute('viewBox','0 0 740 225');svg.setAttribute('aria-hidden','true');
  svg.innerHTML=`<defs><filter id="${id}" x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="1"/><feDisplacementMap in="SourceGraphic" scale="28" xChannelSelector="R" yChannelSelector="G"/></filter></defs><image width="740" height="225" filter="url(#${id})"/>`;
  const paper=cloud.querySelector('.curio-bubble-shape'),image=svg.querySelector('image');
  image.addEventListener('load',()=>{if(svg.isConnected)paper.style.visibility='hidden';},{once:true});
  image.addEventListener('error',()=>{paper.style.visibility='';svg.remove();},{once:true});
  image.setAttribute('href',paper.src);
  // Keep decoded paper until the filtered SVG is ready; restore it on dismissal.
  cloud.prepend(svg);return {turbulence:svg.querySelector('feTurbulence'),displacement:svg.querySelector('feDisplacementMap')};
}
function cloudMotion(cloud,{enter=true}={}){
  const control=controller(cloud),cover=cloud.closest(overlays);
  const scrim=document.createElement('div');scrim.className='cloud-scrim';cover.classList.add('cloud-overlay');cover.prepend(scrim);
  ready(cloud,control).then(ok=>{
    if(!ok)return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,lines=splitLines(cloud.querySelector('.curio-bubble-text'));
    if(enter){
      control.play(scrim,[{opacity:0},{opacity:1}],{duration:480,easing:'linear'});
      control.play(cloud,reduced?[{opacity:0},{opacity:1}]:[{opacity:0,scale:.9},{opacity:1,scale:1}],{duration:reduced?300:1000,delay:reduced?0:120,easing:easeOut});
      if(!reduced)lines.forEach((line,i)=>control.play(line,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:640,delay:920+i*180,easing:easeOut}));
    }else{scrim.style.opacity='1';cloud.style.opacity='1';}
    if(reduced)return;
    const {turbulence,displacement}=makeBoil(cloud),start=performance.now();
    const tick=()=>{
      if(!cloud.isConnected){control.destroy();return;}
      const elapsed=performance.now()-start,{strength,seed}=boilFrame(elapsed);
      displacement.setAttribute('scale',String(enter?strength:3));turbulence.setAttribute('seed',String(seed));
    };
    tick();control.setTimer(setInterval(tick,125));
  });return control;
}
function freezeBehind(cover){
  const screen=cover.closest('.screen,.story-tv')||cover.parentElement;if(!screen)return;
  for(const bubble of bubbles(screen)){
    if(cover.contains(bubble))continue;
    bubble.classList.add('bubble-no-enter');bubble.bubbleMotion?.finish();
    for(const animation of bubble.getAnimations({subtree:true})){try{animation.finish();}catch{animation.pause();}}
    bubble.style.opacity='1';
  }
}
// Rendering live speech updates must not replay an existing question.
export function animateNewBubbles(next,previous){
  if(!next)return;
  const visible=new Set(bubbles(previous).map(textKey));previous?.bubbleMotion?.destroy();
  const covers=[...(next.matches?.(overlays)?[next]:[]),...next.querySelectorAll(overlays)];
  covers.forEach(freezeBehind);
  const controls=[];
  for(const bubble of bubbles(next)){
    const key=textKey(bubble),same=visible.has(key);bubble.dataset.motionText=key;
    const behind=covers.some(cover=>!cover.contains(bubble));
    if(behind||same)bubble.classList.add('bubble-no-enter');
    if(behind)continue;
    if(bubble.bubbleMotion){controls.push(bubble.bubbleMotion);continue;}
    if(bubble.matches('.curio-cloud')&&bubble.closest(overlays))controls.push(cloudMotion(bubble,{enter:!same}));
    else if(!same&&bubble.matches('.story-prompt:not(.story-prompt-intro)'))controls.push(questionMotion(bubble));
  }
  next.bubbleMotion={destroy(){controls.forEach(control=>control.destroy());}};
}
