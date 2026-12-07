import { createStoryProgress,progressLabels } from './story-progress.js';

export function mountProgressPlayground(root){
  const $=selector=>root.querySelector(selector);let stage=0,timer,playing=false;const last=progressLabels.length-1;
  const progress=createStoryProgress({motion:true,onSelect:value=>{pause();select(value);}});
  $('.progress-preview-fit').append(progress.element);
  function select(value){stage=value;progress.setStage(stage);$('#progress-status').textContent=`${progressLabels[stage]} · ${stage+1} of ${progressLabels.length}`;$('#progress-previous').disabled=stage===0;$('#progress-next').disabled=stage===last;}
  function pause(){clearTimeout(timer);playing=false;$('#progress-play').textContent='Play stages';$('#progress-play').setAttribute('aria-pressed','false');}
  function schedule(){timer=setTimeout(()=>{if(!playing)return;if(stage===last){pause();finish();return;}select(stage+1);schedule();},Number($('#progress-duration').value)+1100);}
  $('#progress-play').onclick=()=>{if(playing){pause();return;}if(stage===last)select(0);playing=true;$('#progress-play').textContent='Pause stages';$('#progress-play').setAttribute('aria-pressed','true');schedule();};
  $('#progress-previous').onclick=()=>{pause();select(Math.max(0,stage-1));};
  $('#progress-next').onclick=()=>{pause();select(Math.min(last,stage+1));};
  function finish(){select(last);progress.setComplete();$('#progress-status').textContent=`${progressLabels[last]} · Story complete`;}
  $('#progress-complete').onclick=()=>{pause();finish();};
  $('#progress-replay').onclick=()=>{pause();progress.replay();};
  $('#progress-reset').onclick=()=>{pause();select(0);progress.replay();};
  $('#progress-duration').oninput=e=>{const duration=Number(e.target.value);progress.setDuration(duration);$('#progress-duration-value').textContent=`${duration} ms`;if(playing){clearTimeout(timer);schedule();}};
  $('#progress-reduced').onchange=e=>progress.setReducedMotion(e.target.checked);
  const fit=()=>{const scale=Math.min(1,$('.progress-preview-fit').clientWidth/800);progress.element.style.transform=`scale(${scale})`;progress.element.style.transformOrigin='top left';$('.progress-preview-fit').style.height=`${150*scale}px`;};
  new ResizeObserver(fit).observe($('.progress-preview-fit'));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  window.addEventListener('pagehide',pause);select(0);fit();
}
