import {imageAsset,createDownArrow} from './components.js';

// Timings/keyframes from the supplied “Pile in place” HTML reference.
const EASE={out:'cubic-bezier(.2,.8,.2,1)',back:'cubic-bezier(.34,1.56,.64,1)',turn:'cubic-bezier(.45,0,.25,1)'};
const COLORS=['#9BC53D','#F28C28','#E4468A','#7F8FD8','#F5D547','#5FC3B8'];
export const pilePose=depth=>{const d=Math.min(4,Math.max(0,depth));return `translate(${-d*34}px, ${-d*24}px) rotate(${[0,-4.2,3.4,-2.4,3.8][d]}deg) scale(${1-d*.02})`;};
export const sceneTextDuration=text=>text.trim().split(/\s+/).filter(Boolean).length*120+220;
export const sceneRevealTiming=(text,calm=false)=>({caption:calm?400:1070,complete:calm?400:1070+sceneTextDuration(text)});
const node=(tag,cls='',text='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el;};

export function createSceneReveal(frame,{textMode='word',calm=false,onSound=()=>{},onPhase=()=>{},createImage=()=>new Image()}={}){
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  const reduced=()=>calm||preference.matches;
  const layer=node('div','pile-layer');frame.classList.add('pile-scene');
  frame.append(imageAsset('970b4.png',1920,1081,'pile-background'),layer);
  let cards=[],hint,arrow,qPage,drawing,newPage,drawingReady,disposed=false,pencilLoop=false,imageGeneration=0;
  const animations=new Set(),timers=new Map(),loops=new Set(),decoding=new Set();
  const sound=name=>{if(disposed&&name!=='pencil-loop-stop')return;onSound(name);frame.dispatchEvent(new CustomEvent('reveal-sound',{bubbles:true,detail:name}));};
  function pause(ms){if(disposed)return Promise.resolve(false);return new Promise(resolve=>{const id=setTimeout(()=>{timers.delete(id);resolve(!disposed);},ms);timers.set(id,resolve);});}
  function animate(el,keyframes,options={}){
    if(disposed||!el)return Promise.resolve(false);
    const a=el.animate(keyframes,{duration:600,easing:EASE.out,fill:'forwards',...options});animations.add(a);
    return a.finished.then(()=>{animations.delete(a);return !disposed;},()=>{animations.delete(a);return false;});
  }
  function loop(el,keyframes,options){if(disposed)return;const a=el.animate(keyframes,{easing:'ease-in-out',direction:'alternate',iterations:Infinity,...options});animations.add(a);loops.add(a);a.finished.catch(()=>{});}
  function freeze(el){for(const a of el.getAnimations()){try{a.commitStyles();}catch{}a.cancel();animations.delete(a);loops.delete(a);}}
  function stopPencil(){if(pencilLoop){pencilLoop=false;sound('pencil-loop-stop');}if(drawing)for(const el of [drawing,...drawing.querySelectorAll('*')])freeze(el);}
  function textNodes(root,text){
    root.replaceChildren();
    const lines=[];
    for(const [index,line] of (Array.isArray(text)?text.join('\n'):text).split('\n').entries()){
      if(index)root.append(document.createElement('br'));
      const ln=node('span','pile-line');ln.style.opacity='0';
      for(const word of line.trim().split(/\s+/).filter(Boolean)){const w=node('span','pile-word',word+' ');w.style.opacity='0';ln.append(w);}
      root.append(ln);lines.push(ln);
    }
    return lines;
  }
  async function textIn(root,delay=0){
    const lines=[...root.querySelectorAll('.pile-line')],words=[...root.querySelectorAll('.pile-word')];
    if(reduced()){for(const el of [...lines,...words])el.style.opacity='1';return true;}
    if(textMode==='word'){
      lines.forEach(el=>el.style.opacity='1');
      words.forEach((el,i)=>animate(el,[{opacity:0,transform:'translateY(10px) scale(.9)'},{opacity:1,transform:'translateY(-2px) scale(1.04)',offset:.6},{opacity:1,transform:'none'}],{duration:220,delay:delay+i*120,easing:'ease-out'}));
      return pause(delay+words.length*120+220);
    }
    words.forEach(el=>el.style.opacity='1');
    lines.forEach((el,i)=>animate(el,[{opacity:0,transform:'translateX(-70px)',clipPath:'inset(0 100% 0 0)'},{opacity:1,transform:'none',clipPath:'inset(0 0 0 0)'}],{duration:620,delay:delay+i*180}));
    return pause(delay+lines.length*180+620);
  }
  function twinkle(x,y,delay=0,scale=1,color='#F5D547'){
    if(reduced()||disposed)return;
    const el=node('div','pile-twinkle');el.style.left=`${x-28}px`;el.style.top=`${y-28}px`;
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','-10 -10 20 20');path.setAttribute('fill',color);path.setAttribute('d','M0-10C1-2 2-1 10 0 2 1 1 2 0 10-1 2-2 1-10 0-2-1-1-2 0-10Z');svg.append(path);el.append(svg);layer.append(el);
    animate(el,[{transform:'scale(0) rotate(0)',opacity:1},{transform:`scale(${scale}) rotate(90deg)`,opacity:1,offset:.4},{transform:'scale(0) rotate(180deg)',opacity:0}],{duration:900,delay,easing:'ease-out'}).then(()=>el.remove());
  }
  function makeCard(text){
    const card=node('div','pile-card'),face=node('div','pile-face'),body=node('div','pile-card-text');
    card.append(imageAsset('48953.png',1232,492,'pile-card-paper'));textNodes(body,text);face.append(body);card.append(face);layer.append(card);return card;
  }
  function showHint(){
    if(hint)return;hint=node('div','pile-hint','please answer using mic');arrow=node('div','pile-arrow');arrow.append(createDownArrow());layer.append(hint,arrow);
    for(const el of [hint,arrow])animate(el,[{opacity:0},{opacity:1}],{duration:reduced()?200:300});
    if(!reduced())loop(arrow,[{transform:'translateY(0)'},{transform:'translateY(14px)'}],{duration:600});
  }
  function hideHint(){for(const el of [hint,arrow])if(el){for(const child of [el,...el.querySelectorAll('*')])freeze(child);el.remove();}hint=arrow=null;}
  function setQuestionNarration(status){
    if(disposed||frame.dataset.motionPhase!=='question')return;
    if(['complete','muted'].includes(status))showHint();else hideHint();
  }
  function restoreQuestions(texts){
    for(const text of texts){const card=makeCard(text);cards.push(card);for(const el of card.querySelectorAll('.pile-line,.pile-word'))el.style.opacity='1';}
    cards.forEach((card,j)=>{card.style.zIndex=String(30+j);card.style.transform=pilePose(cards.length-1-j);});
  }
  async function askQuestion(text,{onTextStart=()=>{}}={}){
    if(disposed)return false;hideHint();frame.dataset.motionPhase='question';
    const i=cards.length;
    cards.forEach((card,j)=>{
      const pose=pilePose(i-j);
      if(reduced())card.style.transform=pose;
      else animate(card,[{transform:card.style.transform||'none'},{transform:pose}],{duration:360,delay:60}).then(ok=>{if(ok)card.style.transform=pose;});
    });
    const card=makeCard(text);card.style.zIndex=String(30+i);cards.push(card);sound('pop');
    if(reduced())animate(card,[{opacity:0},{opacity:1}],{duration:200});
    else{
      animate(card,[{transform:'scale(0) rotate(-8deg)',opacity:0},{transform:'scale(1.08) rotate(1.5deg)',opacity:1,offset:.6},{transform:'scale(.98) rotate(-.4deg)',opacity:1,offset:.82},{transform:'none',opacity:1}],{duration:560});
      [[420,330],[1500,320],[1480,760],[440,760]].forEach(([x,y],k)=>twinkle(x,y,140+k*60,.8,COLORS[(i+k)%6]));
    }
    if(!reduced()&&!await pause(320))return false;
    if(disposed)return false;onTextStart();return textIn(card.querySelector('.pile-card-text'));
  }
  async function markAnswered(){
    if(disposed||!cards.length)return false;sound('answered');
    if(reduced())return true;
    return animate(cards.at(-1),[{transform:'scale(1)'},{transform:'scale(1.03)'},{transform:'scale(1)'}],{duration:360,fill:'none'});
  }
  function page(){const el=node('div','pile-page story-scene-page'),holes=node('div','pile-holes');for(let i=0;i<16;i++)holes.append(node('i'));el.append(holes);layer.append(el);return el;}
  function startDrawing(){
    if(drawingReady)return drawingReady;
    drawingReady=(async()=>{
      if(disposed)return false;frame.dataset.motionPhase='drawing';onPhase('drawing');
      for(const el of [hint,arrow])if(el)animate(el,[{opacity:1},{opacity:0}],{duration:reduced()?200:300}).then(()=>{freeze(el);el.remove();});hint=arrow=null;
      qPage=page();qPage.classList.add('pile-question-page');qPage.style.zIndex='11';sound('paper-slide');
      if(!reduced()&&!await animate(qPage,[{transform:'translateY(1150px)'},{transform:'none'}],{duration:620}))return false;
      if(disposed)return false;
      cards.forEach((card,j)=>{freeze(card);qPage.append(card);card.style.left='260px';card.style.top='277px';const pose=pilePose(cards.length-1-j)+' scale(.84)';
        if(reduced())card.style.transform=pose;else animate(card,[{transform:card.style.transform||'none'},{transform:pose}],{duration:420,delay:j*40,easing:EASE.back});});
      if(!reduced()&&!await pause(500))return false;
      if(disposed)return false;drawing=node('div','pile-drawing');
      // Pencil geometry is taken verbatim from the supplied reference.
      drawing.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 38l4-12 20-20 8 8-20 20z" fill="#F5D547" stroke="#5E6B3B" stroke-width="3" stroke-linejoin="round"/><path d="M10 38l4-12 8 8z" fill="#F6D8B0" stroke="#5E6B3B" stroke-width="3" stroke-linejoin="round"/></svg>';
      const label=node('span','','Drawing your idea');for(let i=0;i<3;i++)label.append(node('i'));drawing.append(label);qPage.append(drawing);
      animate(drawing,[{opacity:0},{opacity:1}],{duration:300});
      if(!reduced())loop(drawing.querySelector('svg'),[{transform:'rotate(-12deg) translate(-4px,2px)'},{transform:'rotate(10deg) translate(4px,-2px)'}],{duration:260});
      drawing.querySelectorAll('i').forEach((el,k)=>loop(el,[{transform:'translateY(0)'},{transform:'translateY(-10px)'}],{duration:300,delay:k*100}));
      pencilLoop=true;sound('pencil-loop-start');return true;
    })();return drawingReady;
  }
  async function illustratedPage(src,lines){
    const el=page();el.style.zIndex='9';el.style.visibility='hidden';
    const win=node('div','pile-window'),image=createImage();image.alt='Story illustration';image.src=src;win.append(image);
    const caption=node('div','pile-caption story-scene-caption');textNodes(caption,lines);el.append(win,caption);
    let timeout;
    decoding.add(image);
    try{
      const deadline=new Promise((resolve,reject)=>{timeout=setTimeout(()=>{timers.delete(timeout);reject(Error('Story image timed out.'));},30000);timers.set(timeout,()=>resolve(false));});
      const loaded=await Promise.race([image.decode().then(()=>true),deadline]);
      if(!loaded||disposed)throw Error('Scene cancelled.');
    }catch(error){el.remove();throw error;}
    finally{clearTimeout(timeout);timers.delete(timeout);decoding.delete(image);}
    return {el,caption};
  }
  async function revealImage(src,captionLines){
    const generation=++imageGeneration;
    if(!await startDrawing()||disposed)return false;
    let loaded;
    try{loaded=await illustratedPage(src,captionLines);}catch{if(!disposed&&generation===imageGeneration){frame.dataset.motionPhase='error';onPhase('error');}return false;}
    if(disposed||generation!==imageGeneration){loaded.el.remove();return false;}
    newPage=loaded.el;newPage.style.visibility='';const caption=loaded.caption;
    animate(drawing,[{opacity:1},{opacity:0}],{duration:200});stopPencil();sound('page-turn');frame.dataset.motionPhase='turn';
    const shade=node('div','pile-shade');newPage.append(shade);
    animate(shade,[{opacity:.9},{opacity:0}],{duration:reduced()?400:900,easing:'ease-out'}).then(()=>shade.remove());
    const done=reduced()?await animate(qPage,[{opacity:1},{opacity:0}],{duration:400}):await animate(qPage,[{transform:'perspective(3200px) rotateY(0)'},{transform:'perspective(3200px) rotateY(-12deg)',offset:.15},{transform:'perspective(3200px) rotateY(-100deg)'}],{duration:950,easing:EASE.turn});
    if(!done||disposed||generation!==imageGeneration)return false;
    qPage.remove();cards=[];qPage=drawing=null;
    if(!reduced()&&!await pause(120))return false;
    sound('chime');[[300,130],[1640,150],[1660,760],[260,780],[960,90]].forEach(([x,y],i)=>twinkle(x,y,i*110,.9,COLORS[i]));
    frame.dataset.motionPhase='caption';onPhase('caption');
    if(!await textIn(caption)||disposed)return false;
    frame.dataset.motionPhase='complete';onPhase('complete');return true;
  }
  async function settleImage(src,lines){
    const generation=++imageGeneration;let loaded;
    try{loaded=await illustratedPage(src,lines);}catch{if(!disposed)onPhase('error');return false;}
    if(disposed||generation!==imageGeneration){loaded.el.remove();return false;}
    stopPencil();for(const card of cards)card.remove();cards=[];qPage?.remove();hint?.remove();arrow?.remove();newPage?.remove();
    newPage=loaded.el;newPage.style.visibility='';for(const el of newPage.querySelectorAll('.pile-line,.pile-word'))el.style.opacity='1';
    frame.dataset.motionPhase='complete';onPhase('caption');onPhase('complete');return true;
  }
  function reduceMotion(){if(!reduced())return;for(const a of animations){try{a.finish();}catch{a.cancel();}}for(const a of loops)a.cancel();loops.clear();}
  preference.addEventListener('change',reduceMotion);
  return {askQuestion,setQuestionNarration,markAnswered,startDrawing,revealImage,settleImage,restoreQuestions,pause,
    destroy(){if(disposed)return;stopPencil();disposed=true;++imageGeneration;for(const a of animations)a.cancel();animations.clear();loops.clear();for(const [id,resolve]of timers){clearTimeout(id);resolve(false);}timers.clear();for(const image of decoding)image.src='';decoding.clear();preference.removeEventListener('change',reduceMotion);layer.remove();},
    get calm(){return reduced();},get phase(){return frame.dataset.motionPhase;}
  };
}
