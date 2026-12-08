import { imageAsset } from './components.js';
import { createStoryProgress } from './story-progress.js';

export const BOOK_REVEAL_DURATION = 11070;
export const BOOK_REVEAL_CONGRATS_AT = 3310;
export const BOOK_REVEAL_CALM_DURATION = 1000;
const EASE={out:'cubic-bezier(.2,.8,.2,1)',in:'cubic-bezier(.5,0,.75,0)',fall:'cubic-bezier(.55,0,1,.45)'};
const COLORS=['#9BC53D','#F28C28','#E4468A','#7F8FD8','#F5D547','#5FC3B8'];
const beats=[[600,'exit'],[1050,'shadow'],[1950,'drop'],[2410,'landing'],[3310,'congrats'],[9510,'congrats-out'],[9770,'title'],[10070,'title-burst'],[10570,'hint'],[11070,'done']];

// One clock for both the visible beats and completion, including clean mid-run replay.
export function createBookRevealTimeline({onBeat,onDone=()=>{},clock=globalThis,calm=false}){
  let timers=[],generation=0,settle;
  function cancel(){generation++;timers.forEach(id=>clock.clearTimeout(id));timers=[];settle?.(false);settle=null;}
  function play(){
    cancel();const run=generation;const finished=new Promise(resolve=>{settle=resolve;});
    onBeat(calm?'calm-start':'start');
    for(const [time,beat] of calm?[[600,'calm-title'],[1000,'done']]:beats){
      timers.push(clock.setTimeout(()=>{
        if(run!==generation)return;onBeat(beat);
        if(beat==='done'){settle?.(true);settle=null;onDone();}
      },time));
    }
    return finished;
  }
  return {play,cancel};
}

const node=(tag,cls)=>{const n=document.createElement(tag);n.className=cls;return n;};
const svgNS='http://www.w3.org/2000/svg';
function star(color){const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('viewBox','-10 -10 20 20');const path=document.createElementNS(svgNS,'path');path.setAttribute('fill',color);path.setAttribute('d','M0-10C1-2 2-1 10 0 2 1 1 2 0 10-1 2-2 1-10 0-2-1-1-2 0-10Z');svg.append(path);return svg;}
function arrow(){const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('viewBox','0 0 24 24');for(const [key,value] of Object.entries({fill:'none',stroke:'#1E1E1E','stroke-width':'2.6','stroke-linecap':'round','stroke-linejoin':'round'}))svg.setAttribute(key,value);const path=document.createElementNS(svgNS,'path');path.setAttribute('d','M12 4v15M5.5 12.5L12 19l6.5-6.5');svg.append(path);return svg;}

// coverSrc is optional: the app supplies its existing cover, spine, and page stack together.
export function createBookReveal(frame,{previous,title,characterName='Kylie',coverSrc,cover,onDone=()=>{},onCelebrate=()=>{},onSound,calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,clock=globalThis,random=Math.random}={}){
  const coverTemplate=cover||node('div','book-reveal-cover-source');
  if(!cover)for(const item of frame.querySelectorAll('.book-page-stack,.book-cover-spine,.book-spine-texture,.book-cover-sheet'))coverTemplate.append(item.cloneNode(true));
  coverTemplate.querySelector('.book-cover-title')?.remove();
  const pageTemplate=node('div','book-reveal-last-page');
  for(const item of previous?.querySelectorAll('.story-scene-page,.story-scene-fade,.story-scene-caption')||[])pageTemplate.append(item.cloneNode(true));
  const progressTemplate=previous?.querySelector('.story-path-progress')?.cloneNode(true)||createStoryProgress({stage:3,complete:true}).element;
  let layer,canvas,ctx,book,shadow,page,path,congrats,badge,hint,parts=[],raf=0,lastTick=0,frameRemainder=0,animations=new Set(),destroyed=false;
  const sound=name=>{onSound?.(name);frame.dispatchEvent(new CustomEvent('reveal-sound',{bubbles:true,detail:name}));};
  function animate(element,keyframes,options={}){
    const animation=element.animate(keyframes,{duration:600,easing:EASE.out,fill:'forwards',...options});animations.add(animation);
    animation.finished.catch(()=>{});return animation;
  }
  function temporary(element,keyframes,options){layer.append(element);const a=animate(element,keyframes,options);a.finished.then(()=>{animations.delete(a);element.remove();}).catch(()=>{});}
  function clear(){
    for(const animation of animations)animation.cancel();animations.clear();
    clock.cancelAnimationFrame(raf);raf=0;lastTick=0;frameRemainder=0;parts=[];ctx?.clearRect(0,0,1920,1080);
    frame.replaceChildren();
  }
  function paper(cls,text){const outer=node('div',`book-reveal-paper ${cls}`),inner=node('div','');inner.textContent=text;outer.append(inner);layer.append(outer);return outer;}
  function makeHint(animateIn=true){
    hint=node('div','book-reveal-hint');hint.append(arrow(),document.createTextNode('look at iPad to view your story'));layer.append(hint);
    if(animateIn){animate(hint,[{opacity:0,transform:'translate(-50%,20px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:500});animate(hint.querySelector('svg'),[{transform:'translateY(0)'},{transform:'translateY(14px)'}],{duration:600,iterations:Infinity,direction:'alternate',easing:'ease-in-out',fill:'none'});}
  }
  function build(){
    frame.classList.add('book-reveal');frame.dataset.revealPhase='start';frame.setAttribute('aria-busy','true');
    const background=imageAsset('970b4.png',1920,1081,'book-reveal-background');
    layer=node('div','book-reveal-layer');canvas=node('canvas','book-reveal-fx');canvas.width=1920;canvas.height=1080;canvas.setAttribute('aria-hidden','true');ctx=canvas.getContext('2d');frame.append(background,layer,canvas);
    page=pageTemplate.cloneNode(true);path=node('div','book-reveal-old-path');path.append(progressTemplate.cloneNode(true));layer.append(page,path);
    shadow=node('div','book-reveal-shadow');book=node('div','book-reveal-volume');
    if(coverSrc){const image=node('img','book-reveal-cover-image');image.src=coverSrc;image.alt=title;book.append(image);}else book.append(coverTemplate.cloneNode(true));
    layer.append(shadow,book);
  }
  function burst(x,y,count,{angle=-90,spread=60,speed=[14,26]}={}){
    for(let i=0;i<count;i++){const a=(angle+(random()-.5)*spread)*Math.PI/180,s=speed[0]+random()*(speed[1]-speed[0]);parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:random()*6.3,vr:(random()-.5)*.3,w:12+random()*12,h:7+random()*8,c:COLORS[i%6],round:random()<.4,f:random()*6.3,life:0});}
    if(!raf){lastTick=0;raf=clock.requestAnimationFrame(tick);}
  }
  function tick(time){
    frameRemainder+=lastTick?Math.min(100,time-lastTick):1000/60;lastTick=time;
    const steps=Math.floor(frameRemainder/(1000/60));frameRemainder-=steps*1000/60;
    ctx.clearRect(0,0,1920,1080);parts=parts.filter(p=>p.y<1180&&p.life<520);
    for(const p of parts){
      for(let i=0;i<steps;i++){p.vx*=.982;p.vy=Math.min(p.vy*.982+.42,7.5);p.x+=p.vx+Math.sin(p.f)*.8;p.y+=p.vy;p.r+=p.vr;p.f+=.14;p.life++;}
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.fillStyle=p.c;const flip=Math.abs(Math.cos(p.f));
      if(p.round){ctx.beginPath();ctx.ellipse(0,0,p.h*.7,p.h*.7*flip+1,0,0,6.29);ctx.fill();}else ctx.fillRect(-p.w/2,-p.h/2*flip,p.w,p.h*flip);ctx.restore();
    }
    frame.dataset.particleCount=String(parts.length);raf=parts.length?clock.requestAnimationFrame(tick):0;
  }
  function dust(x,y,dir){for(let i=0;i<9;i++){
    const size=70+random()*70,a=(dir>0?-10-random()*50:-170+random()*50)*Math.PI/180,d=120+random()*140,el=node('div','book-reveal-puff');
    Object.assign(el.style,{left:`${x-size/2}px`,top:`${y-size/2}px`,width:`${size}px`,height:`${size}px`});
    temporary(el,[{transform:'scale(.3)',opacity:.95},{transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d*.45}px) scale(1.5)`,opacity:0}],{duration:760,delay:i*18,easing:'cubic-bezier(.1,.7,.3,1)'});
  }}
  function twinkle(x,y,delay=0,scale=1,color='#F5D547'){
    const el=node('div','book-reveal-twinkle');Object.assign(el.style,{left:`${x-28}px`,top:`${y-28}px`});el.append(star(color));
    temporary(el,[{transform:'scale(0) rotate(0)',opacity:1},{transform:`scale(${scale}) rotate(90deg)`,opacity:1,offset:.4},{transform:'scale(0) rotate(180deg)',opacity:0}],{duration:900,delay,easing:'ease-out'});
  }
  function beat(name){
    frame.dataset.revealPhase=name;
    if(name==='start'||name==='calm-start'){
      build();if(name==='calm-start'){page.remove();path.remove();shadow.remove();book.style.opacity='1';animate(book,[{opacity:0,transform:'scale(.97)'},{opacity:1,transform:'none'}],{duration:500});}return;
    }
    if(name==='exit'){
      animate(path,[{transform:'none',opacity:1},{transform:'translateY(-230px)',opacity:0}],{duration:600,easing:EASE.in});
      animate(page,[{transform:'none'},{transform:'translateY(1000px) rotate(4deg)'}],{duration:700,easing:EASE.in});
    }else if(name==='shadow'){
      sound('whoosh-rise');animate(shadow,[{transform:'scale(.12)',opacity:.15},{transform:'scale(.35)',opacity:.4,offset:.35},{transform:'scale(.30)',opacity:.35,offset:.5},{transform:'scale(.80)',opacity:.75}],{duration:1300,easing:'ease-in'});
    }else if(name==='drop'){
      book.style.opacity='1';animate(shadow,[{transform:'scale(.8)',opacity:.75},{transform:'scale(1)',opacity:1}],{duration:440,easing:EASE.fall});
      animate(book,[{transform:'translateY(-1200px) rotate(-3deg)'},{transform:'none'}],{duration:460,easing:EASE.fall});
    }else if(name==='landing'){
      sound('thud');sound('fanfare');
      animate(layer,[{transform:'none'},{transform:'translate(-7px,5px)'},{transform:'translate(6px,-4px)'},{transform:'translate(-3px,2px)'},{transform:'none'}],{duration:260,fill:'none'});
      dust(300,915,-1);dust(1620,915,1);burst(80,1080,70,{angle:-62,spread:26,speed:[24,36]});burst(1840,1080,70,{angle:-118,spread:26,speed:[24,36]});
      animate(shadow,[{transform:'scale(1.12,.8)'},{transform:'scale(1)'}],{duration:300});
      animate(book,[{transform:'none'},{transform:'translateY(12px) scale(1.07,.86)',offset:.18},{transform:'translateY(-54px) scale(.98,1.03)',offset:.5},{transform:'translateY(3px) scale(1.01,.98)',offset:.78},{transform:'none'}],{duration:760,easing:'ease-out'});
      for(let i=0;i<6;i++)twinkle(330+i*250,170+(i%2)*70,250+i*70,1,COLORS[i]);
    }else if(name==='congrats'){
      onCelebrate();
      sound('pop');congrats=paper('book-reveal-congrats',`Congratulations! You’ve made it,\nyou’ve made ${characterName}’s Story!`);
      animate(congrats,[{transform:'translateX(-50%) scale(.3) rotate(-6deg)',opacity:0},{transform:'translateX(-50%) scale(1.06) rotate(1.5deg)',opacity:1,offset:.7},{transform:'translateX(-50%) scale(1) rotate(0)',opacity:1}],{duration:650});
      for(let i=0;i<7;i++)twinkle(520+random()*880,330+random()*440,i*140,1.2,COLORS[i%6]);
    }else if(name==='congrats-out')animate(congrats,[{transform:'translateX(-50%) scale(1)',opacity:1},{transform:'translateX(-50%) translateY(-150px) scale(.6)',opacity:0}],{duration:420,easing:EASE.in});
    else if(name==='title'||name==='calm-title'){
      if(name==='calm-title')onCelebrate();
      badge=paper('book-reveal-title',title);
      if(name==='calm-title')animate(badge,[{opacity:0},{opacity:1}],{duration:400});
      else{sound('stamp');animate(badge,[{transform:'translateX(-50%) scale(1.5) rotate(4deg)',opacity:0},{transform:'translateX(-50%) scale(.94) rotate(-1.5deg)',opacity:1,offset:.6},{transform:'translateX(-50%) scale(1) rotate(0)',opacity:1}],{duration:520,easing:'ease-out'});}
    }else if(name==='title-burst')burst(960,300,44,{spread:170,speed:[8,16]});
    else if(name==='hint')makeHint();
    else if(name==='done'){if(calm)makeHint(false);frame.setAttribute('aria-busy','false');}
  }
  const timeline=createBookRevealTimeline({clock,calm,onBeat:beat,onDone});
  let finished;
  function play(){if(destroyed)return Promise.resolve(false);timeline.cancel();clear();finished=timeline.play();return finished;}
  function settle(){
    if(destroyed)return;timeline.cancel();clear();build();page.remove();path.remove();
    book.style.opacity='1';shadow.style.opacity='1';badge=paper('book-reveal-title',title);makeHint(false);
    frame.dataset.revealPhase='done';frame.dataset.particleCount='0';frame.setAttribute('aria-busy','false');
  }
  return {play,replay:play,settle,get finished(){return finished;},destroy(){if(destroyed)return;destroyed=true;timeline.cancel();clear();}};
}
