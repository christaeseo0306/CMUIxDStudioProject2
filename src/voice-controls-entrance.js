const EASE_OUT='cubic-bezier(.22,1,.36,1)',SOFT='cubic-bezier(.25,.8,.25,1)';
const SCALE=1.56862745;
// Native buttons remain at rest. These elements are their visual children.
export function playVoiceControlsEntrance({voice,arrow,label,calm=false}={}){
  const animations=[];let disposed=false;
  const animate=(el,frames,options)=>{if(!el)return;const a=el.animate(frames,{fill:'both',easing:'linear',...options});animations.push(a);};
  for(const [el,delay,duration]of [[voice,0,620],[arrow,140,560]]){
    if(calm){animate(el,[{opacity:0},{opacity:1}],{duration:240,delay:el===voice?0:100,easing:EASE_OUT});continue;}
    animate(el,[{transform:`translateY(${300/SCALE}px)`,easing:EASE_OUT},{transform:`translateY(${-14/SCALE}px)`,offset:.7,easing:SOFT},{transform:'none'}],{duration,delay});
    animate(el,[{opacity:0},{opacity:1}],{duration:duration*.25,delay,easing:EASE_OUT});
  }
  animate(label,calm?[{opacity:0},{opacity:1}]:[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:calm?240:380,delay:calm?200:560,easing:EASE_OUT});
  const done=Promise.all(animations.map(a=>a.finished)).then(()=>!disposed,()=>false);
  return {done,finish(){if(!disposed)for(const a of animations)try{a.finish();}catch{}},destroy(){disposed=true;for(const a of animations)a.cancel();}};
}

export function attachVoiceControlsEntrance(target,voice,arrow,label,{doc=document,calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches}={}){
  const voiceVisual=doc.createElement('span');voiceVisual.className='voice-control-entrance';voiceVisual.append(...voice.button.childNodes);voice.button.append(voiceVisual);
  const arrowVisual=doc.createElement('span');arrowVisual.className='arrow-control-visual';arrowVisual.append(...arrow.childNodes);arrow.append(arrowVisual);arrow.classList.add('arrow-control-fixed');
  let motion=null,shown=false,disposed=false,generation=0;
  const entering=value=>{target.dataset.controlsEntering=String(value);};
  const stop=()=>{++generation;motion?.destroy();motion=null;entering(false);};
  const finish=()=>motion?.finish();
  const key=e=>{if(e.key==='Enter'||e.key===' ')finish();};
  const visibility=()=>{if(doc.hidden)stop();};
  target.addEventListener('pointerdown',finish,true);target.addEventListener('keydown',key,true);doc.addEventListener('visibilitychange',visibility);
  return {update(visible){
    if(disposed||visible===shown)return;shown=visible;
    if(!visible){stop();return;}
    if(target.dataset.controlsPresented==='true'||doc.hidden){entering(false);return;}
    target.dataset.controlsPresented='true';entering(true);const token=++generation;
    motion=playVoiceControlsEntrance({voice:voiceVisual,arrow:arrowVisual,label,calm:calm()});
    motion.done.then(ok=>{if(!ok||disposed||token!==generation)return;motion?.destroy();motion=null;entering(false);});
  },destroy(){if(disposed)return;disposed=true;stop();target.removeEventListener('pointerdown',finish,true);target.removeEventListener('keydown',key,true);doc.removeEventListener('visibilitychange',visibility);}};
}
