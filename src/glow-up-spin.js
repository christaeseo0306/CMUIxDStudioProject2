const EASE={out:'cubic-bezier(.22,1,.36,1)',in:'cubic-bezier(.55,0,1,.45)',soft:'cubic-bezier(.25,.8,.25,1)',gravity:'cubic-bezier(.45,0,.9,.55)',glow:'cubic-bezier(.65,0,.35,1)'};
export const GLOW_UP_DURATION=2680;
export function createGlowUpTimeline({clock=globalThis,onBeat=()=>{},onComplete=()=>{}}={}){
  let timers=[],active=false;
  const cancel=()=>{active=false;timers.forEach(id=>clock.clearTimeout(id));timers=[];};
  return {play(){if(active)return false;active=true;onBeat('tap');
    for(const [at,name]of [[150,'ui-exit'],[300,'glow'],[800,'crouch'],[1150,'background'],[1275,'spin'],[1300,'flash'],[1320,'particles'],[1340,'swap'],[1620,'drop'],[1802,'touchdown'],[1835,'pop'],[1850,'confetti'],[1900,'banner'],[2060,'bubble'],[2320,'text'],[2680,'complete']])timers.push(clock.setTimeout(()=>{if(!active)return;onBeat(name);if(name==='complete'){cancel();onComplete();}},at));return true;},cancel,get active(){return active;}};
}

export function createGlowUpSpin(root,{photo,strokeLayers,tools,holes,home,banner,hero,confetti,bubble,onComplete=()=>{},calm=matchMedia('(prefers-reduced-motion: reduce)').matches,random=Math.random,clock=globalThis}={}){
  const animations=new Set();let disposed=false;
  const make=(cls,parent=root)=>{const el=document.createElement('div');el.className=cls;parent.append(el);return el;};
  const animate=(el,frames,options)=>{if(!el)return;const a=el.animate(frames,{fill:'both',...options});animations.add(a);a.finished.catch(()=>{});return a;};
  root.classList.add('glow-up-running');root.inert=true;root.setAttribute('aria-busy','true');root.bubbleMotion?.destroy();
  const cream=make('glow-cream'),cup=make('glow-cup'),strokes=make('glow-strokes',cup),tray=make('glow-tools'),fx=make('glow-fx');
  // Reparent the real photo/canvas and sample paths without changing their frame coordinates.
  if(photo){photo.style.left=`${parseFloat(photo.style.left)-358}px`;photo.style.top=`${parseFloat(photo.style.top)-284}px`;photo.style.zIndex='0';cup.prepend(photo);}
  for(const layer of strokeLayers.filter(Boolean))strokes.append(layer);
  for(const el of tools.filter(Boolean)){const position=getComputedStyle(el);const x=parseFloat(el.style.left||position.left),y=parseFloat(el.style.top||position.top);el.style.transition='none';el.style.left=`${x-950}px`;el.style.top=`${y-120}px`;tray.append(el);}
  for(const [el,z]of [[holes,2],[home,2],[banner,3],[confetti[0],4],[confetti[1],4],[hero,6],[fx,7],[bubble,8]])if(el)el.style.zIndex=String(z);
  hero.style.transformOrigin='50% 100%';hero.style.opacity='0';bubble.style.opacity='0';confetti.forEach(el=>el.style.opacity='0');
  const text=bubble.querySelector('.curio-bubble-text');text.style.opacity='0';
  const ring=make('glow-tap-ring',fx);
  animate(ring,calm?[{opacity:.9},{opacity:0}]:[{opacity:.9,transform:'scale(.7)'},{opacity:0,transform:'scale(1.6)'}],{duration:450,easing:EASE.out});
  const exit=calm?[{opacity:1},{opacity:0}]:[{transform:'translateX(0)',opacity:1},{transform:'translateX(280px)',opacity:0}];
  animate(tray,exit,{duration:520,delay:150,easing:EASE.in});
  animate(holes,calm?[{opacity:1},{opacity:0}]:[{transform:'translateY(0)',opacity:1},{transform:'translateY(-70px)',opacity:0}],{duration:460,delay:210,easing:EASE.in});
  animate(home,[{opacity:1},{opacity:0}],{duration:300,delay:150,easing:'linear'});
  animate(strokes,[{filter:'drop-shadow(0 0 0 rgba(255,200,40,0))'},{filter:'drop-shadow(0 0 9px rgba(255,200,40,1))',offset:.3},{filter:'drop-shadow(0 0 3px rgba(255,200,40,.6))',offset:.55},{filter:'drop-shadow(0 0 12px rgba(255,200,40,1))'}],{duration:600,delay:300,easing:EASE.glow});
  animate(photo,[{filter:'brightness(1)'},{filter:'brightness(1.25) saturate(.8)'}],{duration:600,delay:300,easing:EASE.glow});
  animate(cream,[{opacity:0},{opacity:1}],{duration:450,delay:1150,easing:EASE.glow});
  if(calm){
    animate(cup,[{opacity:1},{opacity:0}],{duration:400,delay:1150,easing:EASE.glow});
    animate(hero,[{opacity:0},{opacity:1}],{duration:400,delay:1150,easing:EASE.glow});
  }else{
    animate(cup,[{transform:'none',easing:EASE.out},{transform:'scale(1.08,.88)',offset:.33,easing:EASE.out},{transform:'translateY(-60px) scale(.96,1.06)',offset:.88,easing:EASE.in},{transform:'translateY(-60px) scale(0,1.02)'}],{duration:540,delay:800,easing:'linear'});
    animate(hero,[{opacity:1,transform:'translateY(-60px) scaleX(0)',filter:'brightness(2)',easing:EASE.out},{opacity:1,transform:'translateY(-60px) scaleX(1.05)',offset:.25,easing:EASE.soft},{opacity:1,transform:'translateY(-60px) scaleX(1)',filter:'brightness(1.3)',offset:.4,easing:EASE.gravity},{opacity:1,transform:'translateY(0) scale(1)',filter:'brightness(1)',offset:.66,easing:EASE.soft},{opacity:1,transform:'scale(1.1,.9)',filter:'brightness(1)',offset:.8,easing:EASE.soft},{opacity:1,transform:'none',filter:'brightness(1)'}],{duration:700,delay:1340,easing:'linear'});
    const flash=make('glow-flash',fx);animate(flash,[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'scale(1)',offset:.3},{opacity:0,transform:'scale(1.4)'}],{duration:520,delay:1300,easing:EASE.out});
  }
  for(const [i,el]of confetti.entries()){
    el.style.transformOrigin=i?'0% 50%':'100% 50%';
    animate(el,calm?[{opacity:0},{opacity:1}]:[{opacity:0,transform:`scale(.2) rotate(${i?-18:18}deg)`},{opacity:1,transform:`scale(1.06) rotate(${i?2:-2}deg)`,offset:.65},{opacity:1,transform:'none'}],{duration:calm?300:640,delay:1850+i*70,easing:EASE.out});
  }
  animate(banner,calm?[{opacity:1},{opacity:0}]:[{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.9,.8)'}],{duration:240,delay:1900,easing:EASE.in});
  animate(bubble,calm?[{opacity:0},{opacity:1}]:[{opacity:0,transform:'scale(.85,.7)'},{opacity:1,transform:'scale(1.04,1.06)',offset:.6},{opacity:1,transform:'scale(1)'}],{duration:520,delay:2060,easing:EASE.soft});
  animate(text,calm?[{opacity:0},{opacity:1}]:[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:360,delay:2320,easing:EASE.out});
  function particles(){
    const colors=['#E8346B','#F4B324','#3F6FD8','#8E5BC8','#FF8A1F'];
    for(let i=0;i<18;i++){
      const a=random()*Math.PI*2,r=220+random()*100,size=9+random()*9,spin=(random()-.5)*540;
      const p=make(`glow-particle glow-particle-${i%3}`,fx);Object.assign(p.style,{width:`${size}px`,height:`${size}px`,marginLeft:`${-size/2}px`,marginTop:`${-size/2}px`,background:colors[i%colors.length]});
      animate(p,[{opacity:1,transform:`translate(${Math.cos(a)*140}px,${Math.sin(a)*140*.8}px) rotate(0deg)`},{opacity:1,offset:.7},{opacity:0,transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r*.8}px) rotate(${spin}deg)`}],{duration:650+random()*300,easing:EASE.out});
    }
  }
  const timeline=createGlowUpTimeline({clock,onBeat:beat=>{
    if(disposed)return;root.dataset.glowBeat=beat;
    if(beat==='particles'&&!calm)particles();
    if(beat==='swap'&&!calm)cup.style.visibility='hidden';
    if(beat==='pop')root.dispatchEvent(new CustomEvent('glow-up-sound',{bubbles:true,detail:{name:'confetti-pop',at:1835}}));
  },onComplete:()=>{if(!disposed)onComplete();}});
  timeline.play();
  return {destroy(){if(disposed)return;disposed=true;timeline.cancel();animations.forEach(a=>a.cancel());animations.clear();root.inert=false;root.removeAttribute('aria-busy');fx.remove();},get active(){return timeline.active;}};
}
