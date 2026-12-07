import { createCrayonReveal } from './crayon-reveal.js';

// A caption-only timeline keeps paired completion/voice cues working on blank pages.
export function createCaptionReveal(onUpdate){
  const duration=3200;let raf=0,done=null,destroyed=false;
  function stop(){cancelAnimationFrame(raf);raf=0;if(done){const settle=done;done=null;settle(false);}}
  function render(t){if(!destroyed)onUpdate(t);}
  render(0);
  return {ready:Promise.resolve(),duration,
    play(from=0){stop();if(destroyed)return Promise.resolve(false);const start=performance.now()-from;return new Promise(resolve=>{done=resolve;const tick=now=>{const t=Math.min(duration,now-start);render(t);if(t<duration)raf=requestAnimationFrame(tick);else{raf=0;const settle=done;done=null;settle?.(true);}};raf=requestAnimationFrame(tick);});},
    seek(t){stop();render(t);},showFinal(){stop();render(duration);},
    destroy(){stop();destroyed=true;}
  };
}

// Timing and mask geometry follow the supplied crayon-reveal-spec.md.
export function attachStoryReveal(frame,drawing,caption,{imageUrl,onPhase=()=>{}}){
  let elapsed=0,disposed=false,decoded=false,captionReported=false,complete=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  frame.dataset.revealState='loading';
  const onUpdate=t=>{
    elapsed=t;const c=1-(1-Math.min(1,Math.max(0,(t-2600)/600)))**3;
    caption.style.opacity=String(c);caption.style.transform=`translateY(${(1-c)*36}px)`;
    if(t>=2600&&!captionReported){captionReported=true;onPhase('caption');}
  };
  const reveal=imageUrl?createCrayonReveal(drawing,{imageUrl,duration:3200,onUpdate}):createCaptionReveal(onUpdate);
  // Lift the tool above the paper edge fades, retaining the supplied SVG geometry.
  const tool=imageUrl?document.createElementNS('http://www.w3.org/2000/svg','svg'):null;
  if(tool){tool.setAttribute('viewBox','0 0 1287 724');tool.setAttribute('aria-hidden','true');tool.classList.add('story-crayon-tool');
  tool.append(drawing.querySelector('.crayon'));frame.append(tool);}
  function finish(){if(disposed||complete)return;complete=true;frame.dataset.revealState='complete';onPhase('complete');}
  async function play(){
    if(disposed||!decoded||!frame.isConnected||document.hidden||complete)return;
    if(reduced.matches){reveal.showFinal();finish();return;}
    frame.dataset.revealState='drawing';onPhase('drawing');
    const done=await reveal.play(elapsed);if(done&&!disposed)finish();
  }
  function visibility(){if(document.hidden)reveal.seek(elapsed);else play();}
  function motionChange(){if(reduced.matches&&decoded&&!complete){reveal.showFinal();finish();}}
  document.addEventListener('visibilitychange',visibility);reduced.addEventListener('change',motionChange);
  const ready=reveal.ready.then(()=>{decoded=true;play();}).catch(()=>{if(!disposed){frame.dataset.revealState='error';onPhase('error');}});
  return {ready,destroy(){disposed=true;reveal.destroy();tool?.remove();document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',motionChange);}};
}
