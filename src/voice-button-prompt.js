export const VOICE_PROMPT_IDLE_MS=3000;
// A repeated snapshot must not postpone the invitation. Only real input or a
// change in eligibility resets the idle clock; leaving cancels it completely.
export function createVoicePromptIdle({onPrompt=()=>{},clock=globalThis,idleMs=VOICE_PROMPT_IDLE_MS}={}){
  let eligible=false,visible=true,disposed=false,timer=null,prompting=false;
  const stop=()=>{clock.clearTimeout(timer);timer=null;if(prompting){prompting=false;onPrompt(false);}};
  const schedule=()=>{stop();if(!disposed&&eligible&&visible)timer=clock.setTimeout(()=>{timer=null;if(!disposed&&eligible&&visible){prompting=true;onPrompt(true);}},idleMs);};
  return {setEligible(value){value=!!value;if(value===eligible)return;eligible=value;schedule();},setVisible(value){value=!!value;if(value===visible)return;visible=value;schedule();},interact:schedule,destroy(){disposed=true;stop();},get prompting(){return prompting;}};
}

export function attachVoiceButtonPrompt(target,voice,{document:doc=document,clock=globalThis}={}){
  const wrap=voice.element,button=voice.button;wrap.classList.add('voice-prompt-enabled');
  // The native button never moves. Only its visual child hops, including texture,
  // mic and shadow. The resting 163 px hit area stays available throughout.
  const visual=doc.createElement('span');visual.className='voice-prompt-visual';visual.append(...button.childNodes);button.append(visual);
  const halo=doc.createElement('span');halo.className='voice-prompt-halo';halo.setAttribute('aria-hidden','true');wrap.append(halo);
  const path='M0-9 L2.6-2.8 9.4-2.8 4-1.1 6.2 7.6 0 3.1 -6.2 7.6 -4-1.1 -9.4-2.8 -2.6-2.8 Z';
  for(const [i,color]of ['#F08A24','#C8E04A','#C8E04A'].entries()){
    const star=doc.createElementNS('http://www.w3.org/2000/svg','svg'),shape=doc.createElementNS('http://www.w3.org/2000/svg','path');
    star.setAttribute('viewBox','-10 -10 20 20');star.setAttribute('aria-hidden','true');star.setAttribute('focusable','false');star.classList.add('voice-prompt-star',`voice-prompt-star-${i+1}`);shape.setAttribute('d',path);shape.setAttribute('fill',color);star.append(shape);wrap.append(star);
  }
  const idle=createVoicePromptIdle({clock,onPrompt:active=>wrap.classList.toggle('voice-prompting',active)});
  let allowed=false,disposed=false;
  const blocked=()=>target.dataset.controlsEntering==='true'||!target.isConnected||target.inert||wrap.dataset.state!=='idle'||button.disabled||!!target.querySelector('.story-overlay,.curio-bubble,.scene-bubble')||!!doc.querySelector('dialog[open],#demo-controls[open]')||!target.querySelector('.story-answer-input')?.hidden;
  const refresh=()=>{if(!disposed)idle.setEligible(allowed&&!blocked());};
  const interaction=()=>{idle.interact();refresh();};
  const visibility=()=>idle.setVisible(!doc.hidden);
  for(const event of ['pointerdown','keydown','input'])doc.addEventListener(event,interaction,true);
  doc.addEventListener('visibilitychange',visibility);
  const observer=new MutationObserver(refresh);observer.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden','inert','disabled','data-state','data-controls-entering']});
  visibility();
  return {update(enabled){allowed=enabled;refresh();},destroy(){if(disposed)return;disposed=true;idle.destroy();observer.disconnect();for(const event of ['pointerdown','keydown','input'])doc.removeEventListener(event,interaction,true);doc.removeEventListener('visibilitychange',visibility);}};
}
