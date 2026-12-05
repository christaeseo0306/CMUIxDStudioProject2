import { createButton, createNextButton, createInputField, createCuriousBubble, imageAsset } from './components.js';
import { figmaAssets } from './figma-assets.js';

const $ = selector => document.querySelector(selector);
const frames = [
  ['demo-home','Demo setup','388:4288'], ['home','Starting screen','388:4267'],
  ['onboarding-find','Find something','391:3586'], ['onboarding-draw','Bring it to life','391:3606'],
  ['onboarding-story','Build its story','391:3648'], ['onboarding-book','Become a book','391:3670'],
  ['intro','Find my character','375:2578'], ['camera','Camera','375:2589'], ['detected','Cup detected','375:2603'],
  ['cutout','Confirm cutout','375:2621'], ['draw','Start drawing','388:4315'], ['drawn','Drawing complete','388:4496'],
  ['reveal','Character reveal','388:4797'], ['name','Name your character','388:4862'],
  ['name-filled','Name entered','388:4906'], ['send','Swipe character up','388:4946']
];
const featureNames = [['recognition','Object recognition'],['cutout','Background removal'],['character','Character transformation'],['speech','Speech recognition'],['story','Story engine'],['scene','Scene generation'],['voice','Narration / AI voice']];
const blankSettings = () => Object.fromEntries(featureNames.map(([id]) => [id,{mode:'demo',provider:'',model:''}]));
const state = { screen:'demo-home', name:'', strokes:[], redo:[], sample:false, tool:'orange', selected:false, sent:false };
let settings = blankSettings();
try { settings = {...settings,...JSON.parse(localStorage.getItem('curio-ai-settings') || '{}')}; } catch { /* Keep defaults when storage is unavailable. */ }
try {
  const saved = JSON.parse(sessionStorage.getItem('curio-character-demo') || 'null');
  if (saved) { state.name = typeof saved.name === 'string' ? saved.name.slice(0,24) : ''; state.sample = saved.sample === true; state.strokes = Array.isArray(saved.strokes) ? saved.strokes : []; }
} catch { /* The demo also works without session storage. */ }
let screenTimer, sendTimer, currentStroke;
let cleanupDrawing = () => {};
const stage = $('#stage');
const el = (tag,className='',text='') => { const n=document.createElement(tag); n.className=className; if(text) n.textContent=text; return n; };
const pos = (node,x,y) => { Object.assign(node.style,{position:'absolute',left:`${x}px`,top:`${y}px`}); return node; };
function save() { try { sessionStorage.setItem('curio-character-demo',JSON.stringify({name:state.name,sample:state.sample,strokes:state.strokes})); } catch { /* Storage is optional. */ } }
function art(file,x,y,width,height,parent=screen,style={}) {
  const meta=figmaAssets[file]; if(!meta) throw Error(`Missing asset metadata: ${file}`);
  const svg=file.endsWith('.svg');
  const image=imageAsset(file,svg?meta.width:width??meta.width,svg?meta.height:height??meta.height,'scene-art');
  pos(image,x,y); Object.assign(image.style,style);
  parent.append(image); return image;
}
function layer(x,y,width,height,parent=screen,className='scene-layer') { const n=el('div',className); pos(n,x,y); n.style.width=`${width}px`; n.style.height=`${height}px`; parent.append(n); return n; }
let screen;
function button(label,x,y,size='large',variant='primary',action=advance) {
  const b=createButton({label,size,variant,onClick:action}); b.classList.add('scene-button'); pos(b,x,y); screen.append(b); return b;
}
function textButton(label,x,y,action,className='scene-link') { const b=el('button',className,label); b.type='button'; pos(b,x,y); b.addEventListener('click',action); screen.append(b); return b; }
function next(x=1079.2,y=700,{disabled=false,onClick=advance}={}) { const b=createNextButton({textured:true,disabled,onClick}); b.classList.add('scene-next'); pos(b,x,y); screen.append(b); return b; }
function heading(title,subtitle) { const h=el('h1','scene-heading',title); screen.append(h); if(subtitle) screen.append(el('p','scene-subtitle',subtitle)); }
function homeIndicator() { screen.append(el('div','home-indicator')); }
function bubble(text,x=230,y=80,variant='default',asset) {
  const b=createCuriousBubble({variant,lines:[text]}); b.classList.add('scene-bubble'); pos(b,x,y);
  if(asset){const old=b.querySelector('img'); const m=figmaAssets[asset];old.replaceWith(imageAsset(asset,m.width,m.height,'curio-bubble-shape'));}
  screen.append(b); return b;
}
function cameraBubble(text,x=275,y=36,small=false) {
  const b=layer(x,y,small?365:630,small?90:102,screen,'scene-bubble camera-bubble'+(small?' camera-bubble-small':''));
  const a=small?'3a011.svg':'bfdde.svg'; art(a,-10,-6,undefined,undefined,b); b.append(el('p','',text)); return b;
}
function logo(){ art('3bd5b.svg',343.898,293.999); art('b7336.svg',395.201,304.902); }
function closeCamera() { const b=textButton('',40,40,()=>go('intro'),'close-scene'); b.setAttribute('aria-label','Close camera'); b.append(imageAsset('3373b.svg',28,28)); }
function onboarding(step){
  textButton('Skip',1056,73,()=>go('intro'));
  next();
  art(['706d9.svg','87eb5.svg','c1e43.svg'][step],548,765);
}
function rotatedRaster(file,x,y,w,h,innerW,innerH,rotation,parent=screen,flipY=false){
  const outer=layer(x,y,w,h,parent); outer.style.display='grid';outer.style.placeItems='center';
  const inner=el('div'); Object.assign(inner.style,{width:`${innerW}px`,height:`${innerH}px`,position:'relative',transform:`rotate(${rotation}deg)${flipY?' scaleY(-1)':''}`});outer.append(inner);art(file,0,0,innerW,innerH,inner);return outer;
}
function hero(){
  if (state.strokes.length) {
    const group=layer(0,0,1180,820,screen,'hero-visual');
    art('fd8cb.png',state.sample?358:364,284,387.672,323.345,group);
    if(state.sample) addSampleStrokes(group);
    const c=el('canvas','custom-hero');c.width=2020;c.height=1030; group.append(c);paint(c);
    return;
  }
  const outer=el('div','hero-object hero-visual');const inner=el('div');const image=imageAsset('ca973.png',450.344,413.56);inner.append(image);outer.append(inner);screen.append(outer);
}
function confetti(){
  const left=layer(58,158,254,550,screen,'confetti-crop');const li=imageAsset('eda77.png',919,550);Object.assign(li.style,{width:'361.69%',left:'0'});left.append(li);
  const right=layer(840,148,270,539,screen,'confetti-crop');const ri=imageAsset('eda77.png',898,539);Object.assign(ri.style,{width:'332.56%',left:'-232.55%'});right.append(ri);
}
const sampleVectors = [
  ['5519d.svg',637.193,475.786],['abd30.svg',651.035,496.494],['29b20.svg',666.644,471.857],['237c9.svg',672.393,484.131],
  ['95436.svg',547.872,479.282],['7ed3a.svg',567.074,493.818],['eee15.svg',541.552,484.438],['519a5.svg',535.663,493.314],
  ['91d66.svg',615.909,530.785],['c6ac4.svg',562.819,535.335],['87c8d.svg',579.549,548.362],['549e7.svg',591.084,555.075],
  ['01091.svg',534.268,606.065],['6f63e.svg',593.797,606.598],['3b0a2.svg',708.303,426.602],['2e975.svg',383.986,417.05],
  ['04bab.svg',777.689,403.593],['2a991.svg',782.775,417.902],['fdaee.svg',363.917,398.149],['f5287.svg',366.037,404.799],
  ['a21d0.svg',515.885,660.185],['c7ee4.svg',532.276,657.25],['c5969.svg',603.29,679.071],['c10cc.svg',620.847,669.589],['eff48.svg',537.763,651.411]
];
function addSampleStrokes(parent=screen){ const sample=layer(0,0,1180,820,parent,'sample-strokes');for(const [f,x,y]of sampleVectors)art(f,x-1.767,y-1.767,undefined,undefined,sample);return sample; }
const colors={pencil:'#44413a',purple:'#b951d4',yellow:'#ffca00',orange:'#ff8200',red:'#f32d37'};
function paint(canvas,extra=currentStroke){
  const c=canvas.getContext('2d'); c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,1010,515);
  for(const stroke of [...state.strokes,...(extra?[extra]:[])]){
    if(!stroke.points?.length)continue;
    c.globalCompositeOperation=stroke.erase?'destination-out':'source-over';c.strokeStyle=stroke.color;c.fillStyle=stroke.color;c.lineWidth=stroke.width;c.lineCap='round';c.lineJoin='round';
    if(stroke.points.length===1){c.beginPath();c.arc(stroke.points[0].x,stroke.points[0].y,stroke.width/2,0,Math.PI*2);c.fill();continue;}
    c.beginPath();stroke.points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();
  }
  c.globalCompositeOperation='source-over';
}
function drawingTool(tool,y,{file='45d65.png',cropLeft,width=307}={}){
  const selected=state.tool===tool;const x=selected?968:1071;
  const b=el('button','drawing-tool');b.type='button';b.setAttribute('aria-label',tool==='pencil'?'Pencil':`${tool} crayon`);b.setAttribute('aria-pressed',String(selected));pos(b,x,y);b.style.width=`${width}px`;
  const rotation=el('span','tool-rotation');const crop=el('span',`tool-crop${tool==='pencil'?' pencil-crop':tool==='purple'?' purple-crop':''}`);
  const img=imageAsset(file,figmaAssets[file].width,figmaAssets[file].height);if(cropLeft!==undefined)img.style.left=cropLeft;crop.append(img);rotation.append(crop);b.append(rotation);screen.append(b);
  b.addEventListener('click',()=>{state.tool=tool;for(const node of screen.querySelectorAll('.drawing-tool')){const active=node===b;node.setAttribute('aria-pressed',String(active));node.style.left=active?'968px':'1071px';}});
}
function drawScreen(){
  const paper=el('div','paper-background');const rotated=el('div','paper-rotated');rotated.append(imageAsset('c7fca.png',figmaAssets['c7fca.png'].width,figmaAssets['c7fca.png'].height));paper.append(rotated);screen.append(paper);
  const holes=el('div','paper-holes');for(let i=0;i<26;i++)holes.append(el('span'));screen.append(holes);
  art('fd8cb.png',state.sample?358:364,284,387.672,323.345);
  let sample=state.sample?addSampleStrokes():null;
  const canvas=el('canvas');canvas.id='drawing-canvas';canvas.width=2020;canvas.height=1030;canvas.setAttribute('aria-label','Draw a face, arms, legs, or decorations on your cup');screen.append(canvas);paint(canvas,null);
  const tray=el('div','tool-tray');screen.append(tray);
  drawingTool('pencil',255,{file:'2190b.png',width:274});drawingTool('purple',342,{file:'6ab1d.png'});
  drawingTool('yellow',422,{cropLeft:'-379.38%'});drawingTool('orange',502,{cropLeft:'-281.08%'});drawingTool('red',582,{cropLeft:'-179.38%'});
  const history=(label,file,x,action)=>{const b=textButton('',x,138,action,'history-button');b.setAttribute('aria-label',label);b.append(imageAsset(file,28,28));return b;};
  const back=history('Undo','d87b0.svg',1022,()=>{if(state.strokes.length)state.redo.push(state.strokes.pop());else if(state.sample){state.sample=false;state.redo.push({sample:true});sample?.remove();sample=null;}save();paint(canvas,null);update();});
  const forward=history('Redo','0488a.svg',1098,()=>{const entry=state.redo.pop();if(entry?.sample){state.sample=true;sample=addSampleStrokes();screen.insertBefore(sample,canvas);}else if(entry)state.strokes.push(entry);save();paint(canvas,null);update();});
  const done=next(1079.2,700,{disabled:!state.sample&&!state.strokes.length,onClick:()=>go('reveal')});
  const update=()=>{done.disabled=!state.sample&&!state.strokes.length;back.disabled=!state.strokes.length&&!state.sample;forward.disabled=!state.redo.length;const filled=state.sample||state.strokes.length;screen.dataset.nodeId=filled?'388:4496':'388:4315';};
  update();
  const point=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*1010/r.width,y:(e.clientY-r.top)*515/r.height};};
  const start=e=>{if(e.button!==0)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);currentStroke={color:colors[state.tool],width:state.tool==='pencil'?3.5:6,points:[point(e)]};state.redo=[];paint(canvas);};
  const move=e=>{if(!currentStroke)return;currentStroke.points.push(point(e));paint(canvas);};
  const end=()=>{if(!currentStroke)return;state.strokes.push(currentStroke);currentStroke=null;save();update();};
  canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  cleanupDrawing=()=>{end();};
  const b=layer(230,98,720,120,screen,'scene-bubble');art('e656d.svg',-10,-6,undefined,undefined,b);b.append(el('p','','Add eyes, a smile, a hat…'));
  homeIndicator();
}
function announce(message){$('#demo-announcement').textContent=message;}
function message(title,text,label='Okay',action=()=>{}){
  $('#message-title').textContent=title;$('#message-text').textContent=text;$('#message-action').textContent=label;
  $('#message-action').onclick=()=>{$('#demo-message').close();action();};$('#demo-message').showModal();
}
function sendCharacter(){
  if(state.sent)return;state.sent=true;screen.classList.add('sending');announce(`${state.name||'Your character'} is moving up!`);
  sendTimer=setTimeout(()=>{
    // A future TV view can subscribe to this handoff without changing the gesture.
    window.dispatchEvent(new CustomEvent('curio:character-handoff',{detail:{name:state.name,source:'ipad',sample:state.sample,strokes:structuredClone(state.strokes)}}));
    message(`${state.name||'Your character'} is ready!`,'Character setup is complete. The TV entrance animation will connect here later.','Back to character',()=>{state.sent=false;screen.classList.remove('sending');});
  },matchMedia('(prefers-reduced-motion: reduce)').matches?0:720);
}
function render(){
  clearTimeout(screenTimer);clearTimeout(sendTimer);cleanupDrawing();cleanupDrawing=()=>{};currentStroke=null;
  screen=el('section','screen');screen.dataset.screen=state.screen;screen.dataset.nodeId=frames.find(f=>f[0]===state.screen)?.[2]||'';screen.setAttribute('aria-label',frames.find(f=>f[0]===state.screen)?.[1]||'Character setup');stage.replaceChildren(screen);state.sent=false;
  $('#screen-picker').value=state.screen;$('#previous-screen').disabled=state.screen==='demo-home';$('#next-screen').disabled=state.screen==='send';
  $('#sample-drawing').hidden=!['draw','drawn'].includes(state.screen);
  switch(state.screen){
    case 'demo-home':
      logo();homeIndicator();button('iPad Screen',249,564,'medium','primary',()=>go('home'));
      button('TV Screen',633,564,'medium','primary',()=>message('iPad demo','This version focuses on iPad character setup. TV pairing will be connected in a later version.','Use iPad Screen',()=>go('home')));
      textButton('AI Setting',842,57,openSettings,'scene-link ai-setting-trigger');break;
    case 'home': logo();homeIndicator();button('Start',430,670,'medium');break;
    case 'onboarding-find':
      heading('Find something in your room','A toy, a sock, a spoon… anything!');onboarding(0);art('478e6.svg',417.1025,299.1025);
      rotatedRaster('6fab7.png',746,400,182.776,230.496,134.974,202.461,-165,screen,true);
      rotatedRaster('d1e28.png',207.29,288.61,196.519,178.915,160.092,128.119,157.91,screen,true);
      rotatedRaster('eb740.png',772.81,300.53,136.925,117.806,121,97,-10.72);
      rotatedRaster('cae1d.png',363,257,418.953,376.286,346.535,276.438,19.51);
      rotatedRaster('bde81.png',212.2,425.71,227.24,203.371,188.812,150.62,-18.77);break;
    case 'onboarding-draw':
      heading('Bring it to life','Add eyes, a smile, a hat…');onboarding(1);
      art('c9962.svg',380.99,548.1,undefined,undefined,screen,{transform:'rotate(146.54deg)',transformOrigin:'center'});
      art('f2a38.svg',723.5,364.2,undefined,undefined,screen,{transform:'rotate(33.09deg)',transformOrigin:'center'});
      art('b9ade.png',416,285,348,348);break;
    case 'onboarding-story':{
      heading('Answer questions, build its story','Say anything, your story grows');onboarding(2);
      rotatedRaster('ba30a.png',266,300,305.51,305.51,279.163,279.163,5.7);
      const b=layer(537,350,358,79.556,screen,'scene-bubble');art('e5790.svg',-4.972,-2.983,undefined,undefined,b);b.append(el('p','','What if cup could swim?'));b.querySelector('p').style.fontSize='27.844px';
      art('4e866.svg',554.957,466);art('1a31b.svg',791.5,466,undefined,undefined,screen,{transform:'scaleX(-1)'});art('00860.svg',693.5,466);break;
    }
    case 'onboarding-book': heading('Watch it become a book!','Turn the pages and watch it move');art('0dfba.png',365,284,451,301);button('Let’s make one!',390,681);break;
    case 'intro':{
      heading('Every story needs a hero!','Look around. Who could be the main character of your story?');art('c6c19.png',328,316,523,282);
      const b=button('Find my Character',346,663);b.classList.add('find-character-button');art('9c50a.svg',53,22,undefined,undefined,b);break;
    }
    case 'camera':case 'detected':{
      art('2b0ca.png',-60,-46,1240,930);closeCamera();art('84d4b.svg',988,338);
      const cap=textButton('',1000,350,()=>go('cutout'),'camera-capture');cap.setAttribute('aria-label','Take photo of selected cup');cap.disabled=!state.selected;art('8d312.png',0,0,120,120,cap);art('02646.svg',34,34,undefined,undefined,cap);
      const help=el('p','camera-help',state.selected?'Take a photo':'Pick one first');screen.append(help);cameraBubble('Find your main character!');
      if(state.screen==='detected'){
        const target=textButton('',444,324,()=>{state.selected=true;target.setAttribute('aria-pressed','true');cap.disabled=false;help.textContent='Take a photo';announce('Cup selected. You can take a photo now.');},'cup-target');target.setAttribute('aria-label','Select the espresso cup');target.setAttribute('aria-pressed',String(state.selected));target.append(imageAsset('99230.svg',291,250.26));
        cameraBubble('How about this cup?',407,210,true);
      }else screenTimer=setTimeout(()=>{if(state.screen==='camera')go('detected');},1200);
      break;
    }
    case 'cutout': closeCamera();cameraBubble('Shall we bring it to life?');art('fd8cb.png',379,222,384,320.282);art('25acb.svg',368.05,213.145);button('Keep looking',191,651,'large','secondary',()=>{state.selected=false;go('camera');});button('Yes, this one!',617,651,'large','primary',()=>go(state.sample||state.strokes.length?'drawn':'draw'));break;
    case 'draw':case 'drawn': drawScreen();break;
    case 'reveal':{
      hero();confetti();bubble('Say hi to your hero!',230,78);
      const target=textButton('',313,238,()=>go('name'),'hero-hit-area');target.setAttribute('aria-label','Continue to name your character');
      screenTimer=setTimeout(()=>{if(state.screen==='reveal')go('name');},3500);break;
    }
    case 'name':case 'name-filled':{
      // Render the hero first so it never covers the prompt or input.
      hero();bubble("Let's give it a name!",230,80,'default','45b65.svg');
      const field=createInputField({withNext:true,onSubmit:name=>{state.name=name;save();go('send');}});field.element.classList.add('name-field');
      const old=field.element.querySelector('.curio-input-shape');old.replaceWith(imageAsset('fa8b9.svg',500,116,'curio-input-shape'));
      field.input.value=state.name;field.next.disabled=!state.name.trim();field.input.addEventListener('input',()=>{state.name=field.input.value;save();screen.dataset.nodeId=state.name.trim()?'388:4906':'388:4862';});screen.append(field.element);break;
    }
    case 'send':{
      hero();bubble(`Swipe ${state.name||'your hero'} up to the TV Screen`,140,80,'long','4c815.svg');
      const b=textButton('',530,630,sendCharacter,'send-button');b.setAttribute('aria-label','Send character up');b.append(imageAsset('484ce.svg',56,56));screen.append(el('p','swipe-label','Swipe up!'));
      for(const [top,file,opacity]of [[580,'42b34.svg',.2],[604,'42b34.svg',.2],[641.03,'564a8.svg',1]]){const h=layer(606,top,109,109,screen,'swipe-hand');h.style.opacity=opacity;const inner=el('div');inner.append(imageAsset(file,59.3929,64.4001));h.append(inner);}
      let start;
      screen.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;start={x:e.clientX,y:e.clientY};screen.setPointerCapture(e.pointerId);});
      screen.addEventListener('pointerup',e=>{if(!start)return;const dy=start.y-e.clientY,dx=Math.abs(start.x-e.clientX);if(dy>Math.max(24,screen.getBoundingClientRect().height*.08)&&dy>dx)sendCharacter();start=null;});
      screen.addEventListener('pointercancel',()=>{start=null;});break;
    }
  }
  announce(frames.find(f=>f[0]===state.screen)?.[1]||'Character setup');
}
function go(id,{sample=false}={}){
  if(!frames.some(f=>f[0]===id))return;
  if(id==='drawn'&&sample){state.sample=true;state.strokes=[];state.redo=[];save();}
  if(id==='name-filled'&&!state.name)state.name='Kylie';
  state.screen=id;const hash=`#${id}`;if(location.hash!==hash)history.pushState(null,'',hash);render();
}
function advance(){const index=frames.findIndex(f=>f[0]===state.screen);if(index<frames.length-1)go(frames[index+1][0]);}
function openSettings(){
  const fields=$('#settings-fields');fields.replaceChildren();$('#settings-feedback').textContent='';
  for(const [id,name]of featureNames){
    const config=settings[id]||blankSettings()[id];const row=el('div','setting-row');const title=el('div','setting-title',name);title.append(el('span','',config.mode==='live'?'Live selected · not connected':'Demo fallback ready'));row.append(title);
    const modeLabel=el('label','','Mode');const mode=el('select');mode.name=`${id}-mode`;for(const [value,label]of [['demo','Demo fallback'],['live','Live API (later)']]){const o=el('option','',label);o.value=value;mode.append(o);}mode.value=config.mode;modeLabel.append(mode);row.append(modeLabel);
    for(const key of ['provider','model']){const label=el('label','',key==='provider'?'Provider':'Model');const input=el('input');input.name=`${id}-${key}`;input.value=config[key]||'';input.placeholder=key==='provider'?'Provider name':'Model ID';input.maxLength=100;label.append(input);row.append(label);}
    mode.addEventListener('change',()=>{title.querySelector('span').textContent=mode.value==='live'?'Live selected · not connected':'Demo fallback ready';});fields.append(row);
  }
  $('#ai-settings').showModal();
}
$('#settings-form').addEventListener('submit',e=>{
  e.preventDefault();const data=new FormData(e.currentTarget);settings=Object.fromEntries(featureNames.map(([id])=>[id,{mode:data.get(`${id}-mode`),provider:data.get(`${id}-provider`).trim(),model:data.get(`${id}-model`).trim()}]));
  try{localStorage.setItem('curio-ai-settings',JSON.stringify(settings));$('#ai-settings').close();announce('AI settings saved on this device.');}catch{$('#settings-feedback').textContent='Settings applied for this visit. This browser could not save them for later.';}
});
$('.dialog-close').addEventListener('click',()=>$('#ai-settings').close());
$('#demo-all').addEventListener('click',()=>{for(const select of document.querySelectorAll('#settings-fields select')){select.value='demo';select.dispatchEvent(new Event('change'));}$('#settings-feedback').textContent='All features set to Demo fallback. Select Save settings to keep this choice.';});
for(const [id,name]of frames){const option=el('option','',name);option.value=id;$('#screen-picker').append(option);}
$('#screen-picker').addEventListener('change',e=>go(e.target.value,{sample:e.target.value==='drawn'}));
$('#previous-screen').addEventListener('click',()=>{const index=frames.findIndex(f=>f[0]===state.screen);if(index>0)go(frames[index-1][0]);});
$('#next-screen').addEventListener('click',advance);
$('#sample-drawing').addEventListener('click',()=>go('drawn',{sample:true}));
$('#restart-demo').addEventListener('click',()=>message('Start over?','This clears the current drawing and character name. Your AI settings will stay saved.','Start over',()=>{Object.assign(state,{name:'',strokes:[],redo:[],sample:false,selected:false,sent:false});save();go('demo-home');$('#demo-controls').open=false;}));
window.addEventListener('popstate',()=>{const id=location.hash.slice(1);if(frames.some(f=>f[0]===id))go(id);});
function resize(){const width=window.visualViewport?.width||innerWidth;const height=window.visualViewport?.height||innerHeight;const scale=Math.min(width/1180,height/820);stage.style.transform=`scale(${scale})`;$('#stage-wrap').style.width=`${1180*scale}px`;$('#stage-wrap').style.height=`${820*scale}px`;$('#demo-viewport').style.minHeight=`${height}px`;}
window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);resize();
const initial=location.hash.slice(1);go(frames.some(f=>f[0]===initial)?initial:'demo-home',{sample:initial==='drawn'});
