import { imageAsset } from './components.js';

export const progressLabels=['What if','What happened','Explore','The end','My book'];
const node=(tag,className)=>{const n=document.createElement(tag);n.className=className;return n;};
export function createStoryProgress({stage=0,onSelect,motion=false,duration=650,reducedMotion=false}={}){
  const element=node('ol','story-path-progress');element.setAttribute('aria-label','Story progress');element.dataset.motion=String(motion);
  const track=node('div','story-progress-track'),fill=node('div','story-progress-fill');fill.append(imageAsset('8d312.png',660,20));element.append(track,fill);
  const inactive=['','77288.svg','dc389.svg','9ad17.svg','2adf7.svg'],icons=['f061a.svg','b84a9.svg','d87d0.svg'];
  const items=progressLabels.map((label,i)=>{
    const item=node('li','story-progress-step');item.style.left=`${i===4?676:16+i*165}px`;
    const control=node(onSelect?'button':'div','story-progress-control');
    if(onSelect){control.type='button';control.setAttribute('aria-label',label);control.onclick=()=>onSelect(i);}
    const symbol=node('div','story-progress-symbol'),text=node('span','story-progress-label');text.textContent=label;
    control.append(symbol,text);item.append(control);element.append(item);return {item,control,symbol};
  });
  let current=-1,replayAnimation,initialized=false;
  function setStage(next,{replay=false}={}){
    if(!Number.isInteger(next)||next<0||next>4)throw Error('Unknown story progress stage');
    current=next;element.dataset.stage=String(next);fill.style.transform=`scaleX(${next/4})`;
    items.forEach(({item,control,symbol},i)=>{
      const status=i<next?'complete':i===next?'active':'future';
      if(item.dataset.status===status&&!replay)return;
      item.dataset.status=status;item.removeAttribute('aria-current');control.removeAttribute('aria-current');
      if(i===next){item.setAttribute('aria-current','step');if(onSelect)control.setAttribute('aria-current','step');}
      symbol.replaceChildren();
      if(i>next||i===next&&i>=3)symbol.append(imageAsset(inactive[i],i===4?124:108,i===4?124:108,'story-progress-inactive'));
      else symbol.append(imageAsset(i<next?'19728.png':'91cff.png',84,84,'story-progress-circle'),imageAsset(i<next?'3d49a.svg':icons[i],30,30,'story-progress-icon'));
      if(i===next)for(const [x,y,file]of [[0,10,'cae3c.svg'],[86,2,'e8d62.svg'],[4,84,'e8d62.svg'],[84,82,'cae3c.svg']]){
        const star=imageAsset(file,22,22,'story-progress-star');star.style.left=`${x}px`;star.style.top=`${y}px`;symbol.append(star);
      }
      if(motion&&initialized&&status!=='future'){symbol.classList.remove('story-progress-pop');void symbol.offsetWidth;symbol.classList.add('story-progress-pop');}
    });
  }
  function setDuration(value){duration=Math.max(200,Math.min(2000,Number(value)||650));element.style.setProperty('--progress-duration',`${duration}ms`);}
  function setReducedMotion(value){reducedMotion=!!value;element.dataset.reducedMotion=String(reducedMotion);if(reducedMotion)replayAnimation?.cancel();}
  function replay(){
    setStage(current,{replay:true});replayAnimation?.cancel();
    if(motion&&!reducedMotion&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)replayAnimation=fill.animate([{transform:'scaleX(0)'},{transform:`scaleX(${current/4})`}],{duration,easing:'cubic-bezier(.22,.75,.25,1)'});
  }
  setDuration(duration);setReducedMotion(reducedMotion);setStage(stage);initialized=true;
  return {element,setStage,setDuration,setReducedMotion,replay};
}
