import { renderStoryTV } from './story-ui.js';
import { newStory, enterStoryStep, revealStoryScene } from './story-flow.js';

// Reuse the real TV renderer and timing so this preview matches the paired prototype.
export function mountRevealPlayground(root){
  const host=root.querySelector('.reveal-preview'),status=root.querySelector('.reveal-status');
  const story=revealStoryScene(enterStoryStep({...newStory(),sampleArtwork:true},'story-setting'));
  let frame,started=false;
  function fit(){if(frame)frame.style.transform=`scale(${host.clientWidth/1920})`;}
  function render(animate){
    frame?.storyReveal?.destroy();
    frame=renderStoryTV(story,'Kylie',null,{imageReveal:animate,onRevealPhase:phase=>{
      const messages={drawing:'Drawing the sample image…',caption:'Revealing the story caption…',complete:'Complete · replay whenever you like.',error:'The sample image could not load. Try replaying.'};
      status.textContent=messages[phase]||'';
    }});
    host.replaceChildren(frame);fit();
  }
  function play(){started=true;status.textContent='Loading sample artwork…';render(true);}
  root.querySelector('.reveal-replay').onclick=()=>{host.scrollIntoView({block:'center',behavior:'instant'});play();};
  new ResizeObserver(fit).observe(host);
  // Start when the sample is on screen, so visitors see the animation from the beginning.
  const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)&&!started){observer.disconnect();play();}},{threshold:.25});
  render(false);observer.observe(host);
  window.addEventListener('pagehide',()=>{observer.disconnect();frame?.storyReveal?.destroy();});
}
