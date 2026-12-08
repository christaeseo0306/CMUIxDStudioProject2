const selectors='.curio-bubble,.story-prompt,.scene-bubble,.camera-bubble,.tv-handoff-heading';
// Rendering live speech updates must not replay a question that is already on screen.
export function animateNewBubbles(next,previous){
  if(!next)return;
  const key=element=>element.textContent.trim();
  const visible=new Set([...previous?.querySelectorAll(selectors)||[]].map(key));
  for(const bubble of next.querySelectorAll(selectors))if(visible.has(key(bubble)))bubble.classList.add('bubble-no-enter');
}
