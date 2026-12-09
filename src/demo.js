import {StoryNarrationGate,StoryContinuation,storyControlState} from './story-presentation.js';
import {createGlowUpSpin} from './glow-up-spin.js';
import {GlowUpSound} from './glow-up-sound.js';
import {sceneRevealTiming} from './scene-reveal-motion.js';
import {StoryMusic,musicTrackFor} from './background-music.js';
import { RoutedVoiceover } from './routed-voiceover.js';
import { voiceoverCue } from './voiceover-script.js';
import { voiceoverAssets } from './voiceover-assets.js';
import { paintDrawing,createDrawingStroke } from './crayon-brush.js';
import { createButton, createNextButton, createInputField, createCuriousBubble, createTVAttention, imageAsset } from './components.js';
import { figmaAssets } from './figma-assets.js';
import { CameraController } from './camera.js';
import { DeviceSession } from './session-client.js';
import { storySteps, getStoryStep, storySceneFor } from './story-flow.js';
import { StoryController } from './story-controller.js';
import { renderStoryIPad, updateStorySpeech, updateStoryPresentation } from './story-ui.js';
import { updateBookNarration } from './book-ui.js';
import { renderOnboardingArtwork,renderIntroMarch } from './onboarding-art.js';
import { BOOK_REVEAL_LANDING_AT,BOOK_REVEAL_DURATION,BOOK_REVEAL_CALM_DURATION,BOOK_REVEAL_CONGRATS_AT } from './book-reveal.js';
import { animateNewBubbles } from './bubble-motion.js';

const $ = selector => document.querySelector(selector);
const frames = [
  ['demo-home','Demo setup','388:4288'], ['home','Starting screen','388:4267'],
  ['onboarding-find','Find something','391:3586'], ['onboarding-draw','Bring it to life','391:3606'],
  ['onboarding-story','Build its story','391:3648'], ['onboarding-book','Become a book','391:3670'],
  ['intro','Find my character','375:2578'], ['camera','Camera','375:2589'], ['detected','Cup detected','375:2603'],
  ['cutout','Confirm cutout','375:2621'], ['draw','Start drawing','388:4315'], ['drawn','Drawing complete','388:4496'],
  ['reveal','Character reveal','388:4797'], ['name','Name your character','388:4862'],
  ['name-filled','Confirm name','486:10247'], ['send','Swipe character up','548:6011'],
  ...storySteps.map(step=>[step.id,step.label,step.node])
];
const featureNames = [['recognition','Object recognition'],['cutout','Background removal'],['character','Character transformation'],['speech','Speech recognition'],['story','Story engine'],['scene','Scene generation'],['voice','Narration / AI voice']];
const blankSettings = () => Object.fromEntries(featureNames.map(([id]) => [id,{mode:'demo',provider:'',model:''}]));
const state = { screen:'demo-home', name:'', strokes:[], redo:[], sample:false, tool:'orange', selected:false, sent:false, photo:null, cameraMode:'live', handoffId:'', phase:'setup' };
const camera=new CameraController();
let revealState={id:'',phase:'complete',room:''},revealTimers=[];

let bookReadKey='',bookReadComplete=false,narrationStatus='ready';
let celebrationKey='',celebrationComplete=true;
let voiceoverEnabled=true;try{voiceoverEnabled=localStorage.getItem('curio-voiceover')!=='off';}catch{}
const music=new StoryMusic();document.body.append(...music.elements);
const bookCheer=new GlowUpSound({url:new URL('../assets/sounds/book-landing-yay.mp3',import.meta.url).href,delay:BOOK_REVEAL_LANDING_AT,level:.5});
const glowSound=new GlowUpSound();glowSound.setEnabled(voiceoverEnabled);
let glowMotion=null,glowCue=null,revealSettled=false;
const storyReadGate=new StoryNarrationGate();
const storyContinuation=new StoryContinuation();
const narration=new RoutedVoiceover({enabled:voiceoverEnabled,onCommand:()=>{updateMusic();syncSoon(true);},onComplete:cue=>{onStoryNarrationComplete(cue);if(cue.key===celebrationKey){celebrationComplete=true;followNarration();}if(cue.key===bookReadKey){bookReadComplete=true;refreshBookVoice();}},onStatus:status=>{
  if(narration?.cue?.key===celebrationKey&&['error','missing','muted','blocked'].includes(status))celebrationComplete=true;
  music.setDucking('voice',['loading','playing'].includes(status));
  storyReadGate.status(narration.cue,status);
  narrationStatus=status;if(['loading','playing'].includes(status)&&narration.key===bookReadKey)bookReadComplete=false;
  $('#curio-voice-status').dataset.cue=narration.cue?.id||'';
  const messages={ready:'Ready',loading:'Loading Curio’s voice…',playing:'Curio is speaking',muted:'Curio’s voice is off',blocked:narration.remote?'Click Enable TV sound on the laptop':'Tap anywhere to enable Curio’s voice',missing:'Voiceover has not been generated for this screen',error:'Voiceover could not play. Tap Replay to try again.'};
  $('#curio-voice-status').textContent=messages[status]||'';refreshBookVoice();refreshStoryControls();
}});
function updateMusic(){bookCheer.setEnabled(voiceoverEnabled&&!narration.remote);music.setMicrophoneActive(story.value.mic!=='idle');music.setTrack(musicTrackFor(state.screen,story.value));music.setOutputEnabled(!narration.remote);music.setDucking('microphone',story.value.mic!=='idle');}
function followNarration(){
  updateMusic();
  if(story.value.book&&getStoryStep(state.screen)){
    if(bookIsRevealing()){
      if(revealState.phase==='caption'){
        const cue=voiceoverCue({screen:'book-celebration',name:state.name||'Kylie'});cue.key+=`:${story.value.revealId}`;
        if(cue.key!==celebrationKey){celebrationKey=cue.key;celebrationComplete=false;}
        narration.follow(cue);
      }else narration.stop();
      return;
    }
    if(bookIsOpening()&&narration.cue?.key===celebrationKey&&!celebrationComplete)return;
    const cue=voiceoverCue({screen:state.screen,name:state.name||'Kylie',story:story.value});
    if(bookReadKey!==cue.key){bookReadKey=cue.key;bookReadComplete=false;}
    narration.follow(cue);return;
  }
  if(getStoryStep(state.screen)&&story.value.mic!=='idle'){narration.stop();return;}
  const step=getStoryStep(state.screen);
  if(step?.kind==='reveal'&&(story.value.tvMode!=='scene'||!['caption','complete'].includes(revealState.phase))){narration.follow(null);return;}
  const spokenStory=getStoryStep(state.screen)?.kind==='reveal'&&story.value.tvMode==='scene'&&!['caption','complete'].includes(revealState.phase)?{...story.value,tvMode:'loading'}:story.value;
  const cue=voiceoverCue({screen:state.screen,name:state.name||'Kylie',story:spokenStory});storyReadGate.request(cue);narration.follow(cue);
}

function storyPresentation(){return storyControlState(story.value,{readComplete:storyReadGate.complete,revealComplete:revealCanContinue(),imageGenerating:getStoryStep(state.screen)?.kind==='reveal'&&(story.value.tvMode!=='scene'||!['caption','complete'].includes(revealState.phase)),status:revealState.phase==='error'?'generation-error':narrationStatus});}
function refreshStoryControls(){
  if(!screen||!getStoryStep(state.screen)||story.value.book)return;
  updateStoryPresentation(screen,story.value,storyPresentation());$('#next-screen').disabled=!canAdvanceStory();
  advanceAfterScene();
}
function onStoryNarrationComplete(cue){
  if(!getStoryStep(state.screen)||story.value.book||!storyReadGate.finish(cue))return;
  refreshStoryControls();syncSoon(true);advanceAfterScene();
}
function advanceAfterScene(){
  const context=`${state.screen}:${story.value.revealId||''}`;
  storyContinuation.update(context,!document.hidden&&!!getStoryStep(state.screen)&&!story.value.book&&storyPresentation().autoAdvance,()=>{if(context===`${state.screen}:${story.value.revealId||''}`&&storyPresentation().autoAdvance)story.next();});
}

function bookVoiceState(){
  const cue=getStoryStep(state.screen)&&story.value.book?voiceoverCue({screen:state.screen,name:state.name||'Kylie',story:story.value}):null;
  return {complete:!bookIsRevealing()&&!!cue&&cue.key===bookReadKey&&bookReadComplete,status:bookIsRevealing()?'revealing':narrationStatus};
}
function bookIsOpening(){return !!story.value.book&&story.value.book.page===0&&story.value.book.turnId===story.value.revealId;}
function bookIsRevealing(){return bookIsOpening()&&!revealCanContinue();}
function refreshBookVoice(){if(getStoryStep(state.screen)&&story.value.book&&screen)updateBookNarration(screen,bookVoiceState());}
function setCurioVoice(enabled){
  glowSound.setEnabled(enabled);bookCheer.setEnabled(enabled&&!narration.remote);
  voiceoverEnabled=enabled;narration.setEnabled(enabled);const toggle=$('#curio-voice-toggle');toggle.textContent=`Curio voice: ${enabled?'On':'Off'}`;toggle.setAttribute('aria-pressed',String(enabled));
  try{localStorage.setItem('curio-voiceover',enabled?'on':'off');}catch{}
}
function replayCurioVoice(){
  if(story.value.book&&getStoryStep(state.screen)){bookReadComplete=false;voiceoverEnabled?narration.replay():setCurioVoice(true);refreshBookVoice();return;}
  if(story.value.mic!=='idle')story.typeInstead();voiceoverEnabled?narration.replay():setCurioVoice(true);
}
let cameraRect={x:350,y:240,width:480,height:400};
let syncTimer,syncGeneration=0,transitionTimer,transitioning=false,characterCacheKey,characterCache;
let settings = blankSettings();
try { settings = {...settings,...JSON.parse(localStorage.getItem('curio-ai-settings') || '{}')}; } catch { /* Keep defaults when storage is unavailable. */ }
try {
  const saved = JSON.parse(sessionStorage.getItem('curio-character-demo') || 'null');
  if (saved) { state.name = typeof saved.name === 'string' ? saved.name.slice(0,24) : ''; state.sample = saved.sample === true; state.strokes = Array.isArray(saved.strokes) ? saved.strokes : []; state.photo=typeof saved.photo==='string'&&saved.photo.startsWith('data:image/jpeg;base64,')?saved.photo:null; }
} catch { /* The demo also works without session storage. */ }
const HANDOFF_LAUNCH_MS=820;
const HANDOFF_HOLD_MS=3000;
let screenTimer, sendTimer, currentStroke;
let cleanupDrawing = () => {};
const stage = $('#stage');
const el = (tag,className='',text='') => { const n=document.createElement(tag); n.className=className; if(text) n.textContent=text; return n; };
const pos = (node,x,y) => { Object.assign(node.style,{position:'absolute',left:`${x}px`,top:`${y}px`}); return node; };
function save() { try { sessionStorage.setItem('curio-character-demo',JSON.stringify({name:state.name,sample:state.sample,strokes:state.strokes,photo:state.photo})); } catch { /* Storage is optional. */ } syncSoon(); }
function art(file,x,y,width,height,parent=screen,style={}) {
  const meta=figmaAssets[file]; if(!meta) throw Error(`Missing asset metadata: ${file}`);
  const svg=file.endsWith('.svg');
  const image=imageAsset(file,svg?meta.width:width??meta.width,svg?meta.height:height??meta.height,'scene-art');
  pos(image,x,y); Object.assign(image.style,style);
  parent.append(image); return image;
}
function layer(x,y,width,height,parent=screen,className='scene-layer') { const n=el('div',className); pos(n,x,y); n.style.width=`${width}px`; n.style.height=`${height}px`; parent.append(n); return n; }
let screen;
const onboardingControls=el('div','onboarding-controls');onboardingControls.hidden=true;
const story=new StoryController({scriptedSpeech:true,canAdvanceBook:()=>bookVoiceState().complete,canProceed:()=>canAdvanceStory(),canListen:()=>storyPresentation().micEnabled,name:()=>state.name||'Kylie',onNavigate:id=>go(id),onChange:kind=>{if(getStoryStep(state.screen)){if(kind==='transcript'){updateMusic();updateStorySpeech(screen,story.value,{draft:story.draft,message:story.speechMessage});$('#next-screen').disabled=!canAdvanceStory();return;}render();syncSoon(true);}}});
function button(label,x,y,size='large',variant='primary',action=advance) {
  const b=createButton({label,size,variant,onClick:action}); b.classList.add('scene-button'); pos(b,x,y); screen.append(b); return b;
}
function textButton(label,x,y,action,className='scene-link') { const b=el('button',className,label); b.type='button'; pos(b,x,y); b.addEventListener('click',action); screen.append(b); return b; }
function next(x=1079.2,y=700,{disabled=false,onClick=advance}={}) { const b=createNextButton({textured:true,disabled,onClick}); b.classList.add('scene-next'); pos(b,x,y); screen.append(b); return b; }
function heading(title,subtitle) { const h=el('h1','scene-heading',title); screen.append(h); if(subtitle) screen.append(el('p','scene-subtitle',subtitle)); }
function homeIndicator() { screen.append(el('div','home-indicator')); }
function bubble(text,x=230,y=80,variant='default',asset) {
  const b=createCuriousBubble({variant,lines:[text],asset}); b.classList.add('scene-bubble'); pos(b,x,y);
  screen.append(b); return b;
}
function cameraBubble(text,x=275,y=36,small=false) {
  const b=layer(x,y,small?365:630,small?90:102,screen,'scene-bubble camera-bubble'+(small?' camera-bubble-small':''));
  const a=small?'3a011.svg':'bfdde.svg'; art(a,-10,-6,undefined,undefined,b); b.append(el('p','',text)); return b;
}
function logo(){ art('3bd5b.svg',343.898,293.999); art('b7336.svg',395.201,304.902); }
function closeCamera() { const b=textButton('',40,40,()=>go('intro'),'close-scene'); b.setAttribute('aria-label','Close camera'); b.append(imageAsset('3373b.svg',28,28)); }
function cupPhoto(x,y,width,height,parent=screen){
  if(!state.photo)return art('fd8cb.png',x,y,width,height,parent);
  const img=el('img','scene-art photo-crop');img.src=state.photo;img.alt='Your captured object';img.width=width;img.height=height;pos(img,x,y);parent.append(img);return img;
}
function onboarding(step){
  onboardingControls.hidden=false;
  if(!onboardingControls.childElementCount){
    const skip=textButton('Skip',1056,73,()=>go('intro'));skip.classList.add('onboarding-skip');
    const forward=next();forward.classList.add('onboarding-next');
    const back=next(24,700,{onClick:()=>{const index=frames.findIndex(frame=>frame[0]===state.screen);if(index>0)go(frames[index-1][0]);}});back.classList.add('onboarding-back');back.setAttribute('aria-label','Back');
    onboardingControls.append(skip,back,forward);
  }
  for(const control of onboardingControls.querySelectorAll('.onboarding-skip,.onboarding-next'))control.hidden=step===3;
  onboardingControls.querySelector('.onboarding-dots')?.remove();
  if(step<3)art(['706d9.svg','87eb5.svg','c1e43.svg'][step],548,765,undefined,undefined,onboardingControls).classList.add('onboarding-dots');
}
function rotatedRaster(file,x,y,w,h,innerW,innerH,rotation,parent=screen,flipY=false){
  const outer=layer(x,y,w,h,parent); outer.style.display='grid';outer.style.placeItems='center';
  const inner=el('div'); Object.assign(inner.style,{width:`${innerW}px`,height:`${innerH}px`,position:'relative',transform:`rotate(${rotation}deg)${flipY?' scaleY(-1)':''}`});outer.append(inner);art(file,0,0,innerW,innerH,inner);return outer;
}
function hero(){
  // WOZ transformation: the completed photo/drawing is replaced by the prepared Curio illustration.
  const outer=el('div','hero-object hero-visual');outer.dataset.artMode='illustrated';const inner=el('div');const image=imageAsset('ca973.png',450.344,413.56);image.alt='Your character in the Curio art style';inner.append(image);outer.append(inner);screen.append(outer);return outer;
}
function confetti(){
  const left=layer(58,158,254,550,screen,'hero-confetti-crop'),li=imageAsset('eda77.png',919,550);Object.assign(li.style,{width:'361.69%',left:'0'});left.append(li);
  const right=layer(840,148,270,539,screen,'hero-confetti-crop'),ri=imageAsset('eda77.png',898,539);Object.assign(ri.style,{width:'332.56%',left:'-232.55%'});right.append(ri);return [left,right];
}
function cancelGlow(){glowMotion?.destroy();glowMotion=null;glowSound.follow(null);glowCue=null;transitioning=false;}
function transformDrawing(event){
  if(glowMotion||transitioning||!['draw','drawn'].includes(state.screen)||!state.sample&&!state.strokes.length)return;
  cleanupDrawing();cleanupDrawing=()=>{};clearTimeout(screenTimer);narration.follow(null);transitioning=true;
  const source=screen,photo=source.querySelector('.scene-art.photo-crop')||[...source.children].find(el=>el.tagName==='IMG'&&el.src.includes('fd8cb.png'));
  const banner=source.querySelector('.scene-bubble'),illustration=hero(),decoration=confetti(),targetBubble=bubble('Say hi to your hero!',230,78);
  if(event?.isTrusted){glowCue={id:crypto.randomUUID(),startedAt:Date.now()};if(!session.room)glowSound.follow(glowCue);}
  glowMotion=createGlowUpSpin(source,{photo,strokeLayers:[source.querySelector('.sample-strokes'),source.querySelector('#drawing-canvas')],tools:[...source.querySelectorAll('.tool-tray,.drawing-tool,.history-button,.scene-next')],holes:source.querySelector('.paper-holes'),home:source.querySelector('.home-indicator'),banner,hero:illustration,confetti:decoration,bubble:targetBubble,onComplete:()=>{
    glowMotion?.destroy();glowMotion=null;transitioning=false;go('reveal',{settledHero:true});
  }});$('#next-screen').disabled=true;syncSoon(true);
}

const sampleVectors = [
  ['5519d.svg',637.193,475.786],['abd30.svg',651.035,496.494],['29b20.svg',666.644,471.857],['237c9.svg',672.393,484.131],
  ['95436.svg',547.872,479.282],['7ed3a.svg',567.074,493.818],['eee15.svg',541.552,484.438],['519a5.svg',535.663,493.314],
  ['91d66.svg',615.909,530.785],['c6ac4.svg',562.819,535.335],['87c8d.svg',579.549,548.362],['549e7.svg',591.084,555.075],
  ['01091.svg',534.268,606.065],['6f63e.svg',593.797,606.598],['3b0a2.svg',708.303,426.602],['2e975.svg',383.986,417.05],
  ['04bab.svg',777.689,403.593],['2a991.svg',782.775,417.902],['fdaee.svg',363.917,398.149],['f5287.svg',366.037,404.799],
  ['a21d0.svg',515.885,660.185],['c7ee4.svg',532.276,657.25],['c5969.svg',603.29,679.071],['c10cc.svg',620.847,669.589],['eff48.svg',537.763,651.411]
];
let sampleBasePromise,sampleBase;
function sampleDrawing(){
  if(sampleBasePromise)return sampleBasePromise;
  sampleBasePromise=Promise.all(sampleVectors.map(async([file,x,y])=>{
    const image=new Image();image.src=new URL(`../assets/figma/${file}`,import.meta.url).href;await image.decode();return {image,x,y,meta:figmaAssets[file]};
  })).then(parts=>{
    const canvas=document.createElement('canvas');canvas.width=2020;canvas.height=1030;
    const ctx=canvas.getContext('2d');ctx.scale(2,2);
    for(const {image,x,y,meta}of parts)ctx.drawImage(image,x-1.767,y-1.767-235,meta.width,meta.height);
    sampleBase=canvas;return canvas;
  }).catch(error=>{sampleBasePromise=null;throw error;});return sampleBasePromise;
}
const colors={purple:'#b951d4',yellow:'#ffca00',orange:'#ff8200',red:'#f32d37'};
function paint(canvas,extra=currentStroke){paintDrawing(canvas,state.strokes,extra,state.sample?sampleBase:null);}
function drawingTool(tool,y,{file='45d65.png',cropLeft,width=307}={}){
  const selected=state.tool===tool;const x=selected?968:1071;
  const b=el('button','drawing-tool');b.type='button';b.setAttribute('aria-label',tool==='pencil'?'Eraser':`${tool} crayon`);b.setAttribute('aria-pressed',String(selected));pos(b,x,y);b.style.width=`${width}px`;
  const rotation=el('span','tool-rotation');const crop=el('span',`tool-crop${tool==='pencil'?' pencil-crop':tool==='purple'?' purple-crop':''}`);
  const img=imageAsset(file,figmaAssets[file].width,figmaAssets[file].height);if(cropLeft!==undefined)img.style.left=cropLeft;crop.append(img);rotation.append(crop);b.append(rotation);screen.append(b);
  b.addEventListener('click',()=>{state.tool=tool;for(const node of screen.querySelectorAll('.drawing-tool')){const active=node===b;const wasActive=node.getAttribute('aria-pressed')==='true';if(active!==wasActive)node.dataset.selectionMotion=active?'selected':'unselected';node.setAttribute('aria-pressed',String(active));node.style.left=active?'968px':'1071px';}});
}
function drawScreen(){
  glowSound.prepare().catch(()=>{});
  for(const file of ['ca973.png','eda77.png','c8f3c.svg']){const image=new Image();image.src=new URL(`../assets/figma/${file}`,import.meta.url).href;image.decode().catch(()=>{});}
  const paper=el('div','paper-background');const rotated=el('div','paper-rotated');rotated.append(imageAsset('c7fca.png',figmaAssets['c7fca.png'].width,figmaAssets['c7fca.png'].height));paper.append(rotated);screen.append(paper);
  const holes=el('div','paper-holes');for(let i=0;i<26;i++)holes.append(el('span'));screen.append(holes);
  cupPhoto(state.sample?358:364,284,387.672,323.345);
  const drawingScreen=screen;
  const loadSample=()=>sampleDrawing().then(()=>{if(drawingScreen.isConnected)paint(canvas);}).catch(()=>announce('Sample drawing could not load. Please try again.'));
  const canvas=el('canvas');canvas.id='drawing-canvas';canvas.width=2020;canvas.height=1030;canvas.setAttribute('aria-label','Draw a face, arms, legs, or decorations on your cup');screen.append(canvas);paint(canvas,null);if(state.sample)loadSample();
  const tray=el('div','tool-tray');screen.append(tray);
  drawingTool('pencil',255,{file:'2190b.png',width:274});drawingTool('purple',342,{file:'6ab1d.png'});
  drawingTool('yellow',422,{cropLeft:'-379.38%'});drawingTool('orange',502,{cropLeft:'-281.08%'});drawingTool('red',582,{cropLeft:'-179.38%'});
  const history=(label,file,x,action)=>{const b=textButton('',x,138,action,'history-button');b.setAttribute('aria-label',label);b.append(imageAsset(file,28,28));return b;};
  const back=history('Undo','d87b0.svg',1022,()=>{if(state.strokes.length)state.redo.push(state.strokes.pop());else if(state.sample){state.sample=false;state.redo.push({sample:true});}save();paint(canvas,null);update();});
  const forward=history('Redo','0488a.svg',1098,()=>{const entry=state.redo.pop();if(entry?.sample){state.sample=true;loadSample();}else if(entry)state.strokes.push(entry);save();paint(canvas,null);update();});
  const done=next(1079.2,700,{disabled:!state.sample&&!state.strokes.length,onClick:transformDrawing});
  const update=()=>{done.disabled=!state.sample&&!state.strokes.length;back.disabled=!state.strokes.length&&!state.sample;forward.disabled=!state.redo.length;const filled=state.sample||state.strokes.length;screen.dataset.nodeId=filled?'388:4496':'388:4315';};
  update();
  const point=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*1010/r.width,y:(e.clientY-r.top)*515/r.height};};
  const start=e=>{if(e.button!==0)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);currentStroke=createDrawingStroke(state.tool,colors[state.tool],point(e));state.redo=[];paint(canvas);};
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
  if(state.sent)return;
  narration.stop();
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:HANDOFF_LAUNCH_MS;
  screen.style.setProperty('--character-send-duration',`${duration}ms`);screen.classList.remove('swipe-dragging');
  const button=screen.querySelector('.send-button');if(button)button.disabled=true;
  story.restart();state.sent=true;state.phase='departing';state.handoffId=crypto.randomUUID();syncSoon(true);screen.classList.add('sending');announce(`${state.name||'Your character'} is moving up!`);
  sendTimer=setTimeout(()=>{
    // Keep the local event and paired TV in step with the completed launch.
    window.dispatchEvent(new CustomEvent('curio:character-handoff',{detail:{name:state.name,source:'ipad',sample:state.sample,strokes:structuredClone(state.strokes)}}));
    state.phase='arrived';syncSoon(true);screen.classList.add('handoff-arrived');screen.dataset.nodeId='548:6043';
    screen.append(createTVAttention());
    announce('Look at your TV!');
    sendTimer=setTimeout(()=>{
      if(state.screen==='send'&&state.phase==='arrived')go('story-choice');
    },HANDOFF_HOLD_MS);
  },duration);
}
function render(){
  const previousScreen=screen;previousScreen?.storyVoicePrompt?.destroy();previousScreen?.storyControlsEntrance?.destroy();
  storyContinuation.cancel();
  storyReadGate.enter(`${state.screen}:${story.value.revealId||''}:${story.value.book?.turnId||''}`);
  clearTimeout(screenTimer);clearTimeout(sendTimer);cleanupDrawing();cleanupDrawing=()=>{};currentStroke=null;
  screen=el('section','screen');screen.dataset.screen=state.screen;if(previousScreen?.dataset.screen===state.screen&&previousScreen.dataset.controlsPresented==='true')screen.dataset.controlsPresented='true';screen.dataset.nodeId=frames.find(f=>f[0]===state.screen)?.[2]||'';screen.setAttribute('aria-label',frames.find(f=>f[0]===state.screen)?.[1]||'Character setup');stage.replaceChildren(screen,onboardingControls);onboardingControls.hidden=true;state.sent=false;
  $('#screen-picker').value=state.screen;$('#previous-screen').disabled=state.screen==='demo-home';$('#next-screen').disabled=state.screen==='send'||(getStoryStep(state.screen)&&!canAdvanceStory());
  $('#sample-artwork').textContent=`Sample artwork: ${story.value.sampleArtwork?'On':'Off'}`;
  $('#sample-artwork').setAttribute('aria-pressed',String(story.value.sampleArtwork===true));
  $('#sample-artwork').disabled=story.value.mic!=='idle';
  $('#replay-image').hidden=!!story.value.book||getStoryStep(state.screen)?.kind!=='reveal'||story.value.tvMode!=='scene';
  $('#sample-drawing').hidden=!['draw','drawn'].includes(state.screen);
  $('#scripted-answer').hidden=getStoryStep(state.screen)?.kind!=='question';
  $('#reveal-scene').hidden=getStoryStep(state.screen)?.kind!=='reveal'||story.value.tvMode==='scene';
  watchStoryReveal();followNarration();
  if(getStoryStep(state.screen)){renderStoryIPad(screen,story.value,state.name||'Kylie',{presentation:storyPresentation,replayVoice:replayCurioVoice,retryScene:()=>story.replayReveal(),start:()=>go('story-intro'),voice:()=>{narration.stop();story.listen();},next:()=>story.next(),refresh:render,canContinueReveal:revealCanContinue,previousQuestion:()=>story.previousQuestion(),editAnswer:text=>story.editAnswer(text),commitAnswer:()=>story.commitAnswer(),typeInstead:()=>{narration.stop();story.typeInstead();},speechState:()=>({draft:story.draft,message:story.speechMessage}),book:{next:()=>story.turnBook(1),previous:()=>story.turnBook(-1),reopen:()=>story.reopenBook(),replayVoice:replayCurioVoice,narration:bookVoiceState}});animateNewBubbles(screen,previousScreen);announce(getStoryStep(state.screen).label);syncSoon();return;}
  switch(state.screen){
    case 'demo-home':
      logo();homeIndicator();button('iPad Screen',249,564,'medium','primary',()=>go('home'));
      button('TV Screen',633,564,'medium','primary',()=>{location.href=new URL('./tv.html',location.href).href;});
      textButton('AI Setting',842,57,openSettings,'scene-link ai-setting-trigger');break;
    case 'home': logo();homeIndicator();button('Start',430,670,'medium');break;
    case 'onboarding-find':
      heading('Find something in your room','A toy, a sock, a spoon… anything!');onboarding(0);screen.append(renderOnboardingArtwork(0));break;
    case 'onboarding-draw':
      heading('Bring it to life','Add eyes, a smile, a hat…');onboarding(1);screen.append(renderOnboardingArtwork(1));break;
    case 'onboarding-story':
      heading('Answer questions, build its story','Say anything, your story grows');onboarding(2);screen.append(renderOnboardingArtwork(2));break;
    case 'onboarding-book':
      heading('Watch it become a book!','Turn the pages and watch it move');screen.append(renderOnboardingArtwork(3));button('Let’s make one!',390,681);onboarding(3);break;
    case 'intro':{
      heading('Every story needs a hero!','Look around. Who could be the main character of your story?');screen.append(renderIntroMarch());
      const b=button('Find my Character',346,663);b.classList.add('find-character-button');art('9c50a.svg',53,22,undefined,undefined,b);break;
    }
    case 'camera':case 'detected':{
      if(state.cameraMode==='live'){liveCameraScreen();break;}
      art('2b0ca.png',-60,-46,1240,930);closeCamera();art('84d4b.svg',988,338);
      const cap=textButton('',1000,350,()=>{state.photo=null;state.strokes=[];state.redo=[];state.sample=false;save();go('cutout');},'camera-capture');cap.setAttribute('aria-label','Take photo of selected cup');cap.disabled=!state.selected;art('8d312.png',0,0,120,120,cap);art('02646.svg',34,34,undefined,undefined,cap);
      const help=el('p','camera-help',state.selected?'Take a photo':'Pick one first');screen.append(help);cameraBubble('Find your main character!');
      if(state.screen==='detected'){
        const target=textButton('',444,324,()=>{state.selected=true;target.setAttribute('aria-pressed','true');cap.disabled=false;help.textContent='Take a photo';announce('Cup selected. You can take a photo now.');},'cup-target');target.setAttribute('aria-label','Select the espresso cup');target.setAttribute('aria-pressed',String(state.selected));target.append(imageAsset('99230.svg',291,250.26));
        cameraBubble('How about this cup?',407,210,true);
      }else screenTimer=setTimeout(()=>{if(state.screen==='camera')go('detected');},1200);
      textButton('Use live camera',28,755,()=>{state.cameraMode='live';state.selected=false;go('camera');},'camera-fallback');
      break;
    }
    case 'cutout': closeCamera();cameraBubble(state.photo?'Shall we bring this photo to life?':'Shall we bring it to life?');cupPhoto(379,222,384,320.282);if(!state.photo)art('25acb.svg',368.05,213.145);button('Keep looking',191,651,'large','secondary',()=>{state.selected=false;go('camera');});button('Yes, this one!',617,651,'large','primary',()=>go(state.sample||state.strokes.length?'drawn':'draw'));break;
    case 'draw':case 'drawn': drawScreen();break;
    case 'reveal':{
      hero();confetti();bubble('Say hi to your hero!',230,78);
      if(revealSettled)screen.classList.add('hero-settled');
      const target=textButton('',313,238,()=>go('name'),'hero-hit-area');target.setAttribute('aria-label','Continue to name your character');
      screenTimer=setTimeout(()=>{if(state.screen==='reveal')go('name');},3500);break;
    }
    case 'name':{
      // Render the hero first so it never covers the prompt or input.
      hero();bubble("Let's give it a name!",230,80,'default','45b65.svg');
      const field=createInputField({withNext:true,onSubmit:name=>{state.name=name;save();go('name-filled');}});field.element.classList.add('name-field');
      const old=field.element.querySelector('.curio-input-shape');old.replaceWith(imageAsset('fa8b9.svg',500,116,'curio-input-shape'));
      field.input.value=state.name;field.next.disabled=!state.name.trim();field.input.addEventListener('input',()=>{state.name=field.input.value;save();screen.dataset.nodeId=state.name.trim()?'388:4906':'388:4862';});screen.append(field.element);break;
    }
    case 'name-filled':{
      hero();bubble(`What a nice name, ${state.name||'Kylie'}! Is that right?`,140,80,'long','a6586.svg');
      button('Keep looking',191,651,'large','secondary',()=>go('name'));
      button('Yes, this one!',617,651,'large','primary',()=>go('send'));break;
    }
    case 'send':{
      hero();bubble(`Swipe ${state.name||'your hero'} up to the TV Screen`,140,80,'long','a6586.svg');
      const b=textButton('',530,630,sendCharacter,'send-button');b.setAttribute('aria-label','Send character up');b.append(imageAsset('42eb7.svg',56,56));screen.append(el('p','swipe-label','Swipe up!'));
      for(const [top,file,gesture]of [[580,'6fc25.svg','trail-far'],[604,'6fc25.svg','trail-near'],[641.03,'6fc25.svg','lead']]){const h=layer(606,top,109,109,screen,'swipe-hand');h.dataset.gesture=gesture;h.setAttribute('aria-hidden','true');const inner=el('div');inner.append(imageAsset(file,59.3929,64.4001));h.append(inner);}
      let start;
      const resetGesture=()=>{start=null;screen.classList.remove('swipe-dragging');for(const property of ['--swipe-x','--swipe-y','--swipe-tilt'])screen.style.removeProperty(property);};
      const follow=e=>{
        if(!start||state.sent||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
        const scale=screen.getBoundingClientRect().width/1180;
        const dx=Math.max(-26,Math.min(26,(e.clientX-start.x)/scale*.2));
        const dy=Math.max(-140,Math.min(0,(e.clientY-start.y)/scale*.55));
        screen.style.setProperty('--swipe-x',`${dx}px`);screen.style.setProperty('--swipe-y',`${dy}px`);screen.style.setProperty('--swipe-tilt',`${dx*.12}deg`);
      };
      screen.addEventListener('pointerdown',e=>{if(state.sent||e.button!==0||e.target.closest('button'))return;e.preventDefault();start={x:e.clientX,y:e.clientY};screen.classList.add('swipe-dragging');screen.setPointerCapture(e.pointerId);});
      screen.addEventListener('pointermove',follow);
      screen.addEventListener('pointerup',e=>{if(!start)return;follow(e);const dy=start.y-e.clientY,dx=Math.abs(start.x-e.clientX);if(dy>Math.max(24,screen.getBoundingClientRect().height*.08)&&dy>dx){start=null;sendCharacter();}else resetGesture();});
      screen.addEventListener('pointercancel',resetGesture);
      screen.addEventListener('lostpointercapture',()=>{if(start)resetGesture();});break;
    }
  }
  if(state.screen.startsWith('onboarding-'))enableOnboardingSwipe(screen);
  if(!(state.screen==='reveal'&&revealSettled))animateNewBubbles(screen,previousScreen);
  announce(frames.find(f=>f[0]===state.screen)?.[1]||'Character setup');syncSoon();
}
function go(id,{sample=false,resume=false,settledHero=false}={}){
  if(!frames.some(f=>f[0]===id))return;
  if(glowMotion)cancelGlow();
  if(transitioning)return;
  revealSettled=settledHero;
  if(id!=='reveal'){glowSound.follow(null);glowCue=null;}
  if(getStoryStep(id))story.enter(id,{resume});else story.leave();
  const previous=state.screen;const outgoing=screen;
  const adjacent=Math.abs(frames.findIndex(f=>f[0]===id)-frames.findIndex(f=>f[0]===previous))===1;
  const slide=previous!==id&&adjacent&&(previous.startsWith('onboarding-')||id.startsWith('onboarding-'))&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!['camera','detected'].includes(id))camera.stop();
  if(id==='drawn'&&sample){state.sample=true;state.strokes=[];state.redo=[];state.photo=null;save();}
  if(id==='name-filled'&&!state.name)state.name='Kylie';
  state.screen=id;state.phase='setup';const hash=`#${id}`;if(location.hash!==hash)history.pushState(null,'',hash);render();
  if(slide&&outgoing){const direction=frames.findIndex(f=>f[0]===id)>frames.findIndex(f=>f[0]===previous)?'next':'previous';transitioning=true;outgoing.classList.add('onboarding-out',`exit-${direction}`);outgoing.setAttribute('aria-hidden','true');outgoing.inert=true;stage.prepend(outgoing);screen.classList.add(`enter-${direction}`);clearTimeout(transitionTimer);transitionTimer=setTimeout(()=>{outgoing.remove();screen.classList.remove('enter-next','enter-previous');transitioning=false;},400);}
}
function enableOnboardingSwipe(target){
  let start;
  target.addEventListener('pointerdown',e=>{if(e.target.closest('button,a,input,select'))return;start={x:e.clientX,y:e.clientY};target.setPointerCapture(e.pointerId);});
  target.addEventListener('pointerup',e=>{if(!start)return;const dx=e.clientX-start.x,dy=Math.abs(e.clientY-start.y);start=null;if(Math.abs(dx)<Math.max(35,target.getBoundingClientRect().width*.1)||Math.abs(dx)<dy*1.25)return;const index=frames.findIndex(f=>f[0]===state.screen);const nextFrame=frames[index+(dx<0?1:-1)];if(nextFrame&&(nextFrame[0].startsWith('onboarding-')||(dx<0&&state.screen==='onboarding-book')))go(nextFrame[0]);});
  target.addEventListener('pointercancel',()=>{start=null;});
}
function liveCameraScreen(){
  const video=el('video','camera-video');video.setAttribute('playsinline','');video.setAttribute('muted','');screen.append(video);
  const select=textButton('',0,0,()=>{},'camera-select-area');select.setAttribute('aria-label','Select the object in the live camera');select.style.removeProperty('left');select.style.removeProperty('top');
  const outline=layer(cameraRect.x,cameraRect.y,cameraRect.width,cameraRect.height,screen,'live-selection');outline.hidden=true;
  const label=el('p','camera-live-label','Opening your camera…');screen.append(label);
  closeCamera();art('84d4b.svg',988,338);
  const cap=textButton('',1000,350,()=>{
    try{state.photo=camera.capture(video,cameraRect);state.strokes=[];state.redo=[];state.sample=false;save();go('cutout');}
    catch(error){announce(error.message);label.textContent=error.message;}
  },'camera-capture');cap.disabled=true;cap.setAttribute('aria-label','Capture your selected object');art('8d312.png',0,0,120,120,cap);art('02646.svg',34,34,undefined,undefined,cap);
  const help=el('p','camera-help','Pick one first');screen.append(help);cameraBubble('Find your main character!');
  const fallback=()=>{camera.stop();state.cameraMode='demo';state.selected=false;go('camera');};
  const fallbackButton=textButton('Use demo image',28,755,fallback,'camera-fallback');
  select.addEventListener('click',e=>{
    if(!video.videoWidth)return;const r=screen.getBoundingClientRect();const x=(e.clientX-r.left)*1180/r.width,y=(e.clientY-r.top)*820/r.height;
    cameraRect={x:Math.max(80,Math.min(660,x-240)),y:Math.max(150,Math.min(400,y-200)),width:480,height:400};
    Object.assign(outline.style,{left:`${cameraRect.x}px`,top:`${cameraRect.y}px`});outline.hidden=false;state.selected=true;cap.disabled=false;help.textContent='Take a photo';label.textContent='Live camera · selected photo area';
  });
  const current=screen;
  camera.start(video).then(ready=>{if(ready&&screen===current)label.textContent='Live camera · tap your object';}).catch(error=>{
    if(screen!==current)return;camera.stop();label.textContent='';
    const notice=layer(230,620,720,150,screen,'camera-notice');
    const denied=error.name==='NotAllowedError';notice.append(el('p','',denied?'Camera permission was not granted. Allow camera access in your browser and retry.':error.message||'The camera is unavailable on this device.'));
    const retry=el('button','','Try camera again');retry.type='button';retry.onclick=()=>render();notice.append(retry);fallbackButton.style.top='755px';
  });
}
async function characterImage(){
  const illustrated=['reveal','name','name-filled','send'].includes(state.screen)||!!getStoryStep(state.screen);
  if(!illustrated&&!state.photo&&!state.strokes.length&&!state.sample)return null;
  const cacheKey=JSON.stringify([illustrated,state.photo,state.sample,state.strokes]);if(cacheKey===characterCacheKey)return characterCache;
  const load=src=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Character artwork could not load.'));image.src=src;});
  const canvas=document.createElement('canvas');canvas.width=826;canvas.height=574;const ctx=canvas.getContext('2d');ctx.scale(.7,.7);
  if(illustrated){
    const image=await load(new URL('../assets/figma/ca973.png',import.meta.url).href);
    ctx.save();ctx.translate(590.184,443.219);ctx.rotate(17.61*Math.PI/180);ctx.drawImage(image,-450.344/2,-413.56/2,450.344*.9988,413.56*.9989);ctx.restore();
  }else{
    const photo=await load(state.photo||new URL('../assets/figma/fd8cb.png',import.meta.url).href);ctx.drawImage(photo,state.sample?358:364,284,387.672,323.345);
    if(state.sample)await sampleDrawing();
    const strokes=document.createElement('canvas');strokes.width=2020;strokes.height=1030;paint(strokes,null);ctx.drawImage(strokes,0,235,1010,515);
  }
  characterCache=canvas.toDataURL('image/png');
  if(characterCache.length>750000){ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#fffdf8';ctx.fillRect(0,0,1180,820);characterCache=canvas.toDataURL('image/jpeg',.85);}
  characterCacheKey=cacheKey;return characterCache;
}
function syncSoon(immediate=false){
  clearTimeout(syncTimer);if(!session?.room)return;session.watchVoice(narration.command?.cue?narration.command.requestId:'');const generation=++syncGeneration;
  syncTimer=setTimeout(async()=>{try{const character=await characterImage();if(generation!==syncGeneration)return;session.publish({screen:state.screen,name:state.name,phase:state.phase,handoffId:state.handoffId,character,voice:narration.command,glowUp:glowCue,storyPlayback:getStoryStep(state.screen)&&!story.value.book?{readComplete:storyReadGate.complete,status:narrationStatus}:null,music:musicTrackFor(state.screen,story.value),...(getStoryStep(state.screen)?{story:story.value}:{})});}catch(error){announce(error.message);}},immediate?0:300);
}
function pairingDialog(){ $('#pairing-feedback').textContent=session.room?`Paired with ${session.room.code.slice(0,4)}-${session.room.code.slice(4)}.`:'';$('#pairing-disconnect').hidden=!session.room;$('#tv-pairing').showModal(); }
function revealCanContinue(){return !story.value.revealId||(revealState.id===story.value.revealId&&revealState.phase==='complete');}
function setRevealPhase(update){
  if(!update||update.id!==story.value.revealId||update.id!==revealState.id)return;
  if(update.phase===revealState.phase)return;revealState.phase=update.phase;
  const next=screen.querySelector('.story-reveal-next');if(next)next.disabled=!revealCanContinue();
  $('#next-screen').disabled=!canAdvanceStory();
  if(getStoryStep(state.screen)?.kind==='reveal'){screen.querySelector('.story-overlay')?.setAttribute('aria-busy',String(!revealCanContinue()));followNarration();}
  refreshBookVoice();refreshStoryControls();advanceAfterScene();
  if(update.phase==='complete')session.watchReveal('');
}
function watchStoryReveal(){
  const id=(bookIsOpening()||!story.value.book&&getStoryStep(state.screen)?.kind==='reveal'&&story.value.tvMode==='scene')?story.value.revealId||'':'';
  const room=session.room?.code||'';
  if(revealState.id===id&&revealState.room===room)return;
  for(const timer of revealTimers)clearTimeout(timer);revealTimers=[];bookCheer.follow(null);
  revealState={id,room,phase:id?'drawing':'complete'};session.watchReveal(id);
  if(id&&!room){
    const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(bookIsOpening()&&!calm)bookCheer.follow({id,startedAt:Date.now()});
    const timing=sceneRevealTiming(storySceneFor(story.value)?.caption||'',calm);
    revealTimers=bookIsOpening()?[setTimeout(()=>setRevealPhase({id,phase:'caption'}),calm?600:BOOK_REVEAL_CONGRATS_AT),setTimeout(()=>setRevealPhase({id,phase:'complete'}),calm?BOOK_REVEAL_CALM_DURATION:BOOK_REVEAL_DURATION)]:[setTimeout(()=>setRevealPhase({id,phase:'caption'}),timing.caption),setTimeout(()=>setRevealPhase({id,phase:'complete'}),timing.complete)];
  }
}
function canAdvanceStory(){return !story.value.book&&getStoryStep(state.screen)?.kind!=='choice'&&storyPresentation().canAdvance;}
function advance(event){
  if(['draw','drawn'].includes(state.screen)){transformDrawing(event);return;}
  if(getStoryStep(state.screen)){story.next();return;}
  if(state.screen==='send'){if(state.phase==='arrived')go('story-choice');return;}
  if(state.screen==='name'){if(!state.name.trim())return;state.name=state.name.trim();save();}
  const index=frames.findIndex(f=>f[0]===state.screen);if(index<frames.length-1)go(frames[index+1][0]);
}
function openSettings(){
  const fields=$('#settings-fields');fields.replaceChildren();$('#settings-feedback').textContent='';
  for(const [id,name]of featureNames){
    const config=settings[id]||blankSettings()[id];const row=el('div','setting-row');const title=el('div','setting-title',name);title.append(el('span','',config.mode==='live'?'Live selected · not connected':'Demo fallback ready'));row.append(title);
    if(id==='speech'){title.querySelector('span').textContent='Live voice · scripted completion';row.append(el('p','', 'English · live words appear while speaking. Finishing replaces them with the current Wizard of Oz preset answer.'));fields.append(row);continue;}
    if(id==='voice'){title.querySelector('span').textContent='Saved ElevenLabs voiceovers';row.append(el('p','', 'Curio plays prepared recordings. Use Curio voice and Replay in Demo controls.'));fields.append(row);continue;}
    const modeLabel=el('label','','Mode');const mode=el('select');mode.name=`${id}-mode`;for(const [value,label]of [['demo','Demo fallback'],['live','Live API (later)']]){const o=el('option','',label);o.value=value;mode.append(o);}mode.value=config.mode;modeLabel.append(mode);row.append(modeLabel);
    for(const key of ['provider','model']){const label=el('label','',key==='provider'?'Provider':'Model');const input=el('input');input.name=`${id}-${key}`;input.value=config[key]||'';input.placeholder=key==='provider'?'Provider name':'Model ID';input.maxLength=100;label.append(input);row.append(label);}
    mode.addEventListener('change',()=>{title.querySelector('span').textContent=mode.value==='live'?'Live selected · not connected':'Demo fallback ready';});fields.append(row);
  }
  $('#ai-settings').showModal();
}
$('#settings-form').addEventListener('submit',e=>{
  e.preventDefault();const data=new FormData(e.currentTarget);settings=Object.fromEntries(featureNames.map(([id])=>[id,id==='voice'?{mode:'recorded',provider:'ElevenLabs',model:voiceoverAssets.model}:id==='speech'?{mode:'browser',provider:'Browser speech recognition',model:'en-US'}:{mode:data.get(`${id}-mode`),provider:data.get(`${id}-provider`).trim(),model:data.get(`${id}-model`).trim()}]));
  try{localStorage.setItem('curio-ai-settings',JSON.stringify(settings));$('#ai-settings').close();announce('AI settings saved on this device.');}catch{$('#settings-feedback').textContent='Settings applied for this visit. This browser could not save them for later.';}
});
$('.dialog-close').addEventListener('click',()=>$('#ai-settings').close());
$('#demo-all').addEventListener('click',()=>{for(const select of document.querySelectorAll('#settings-fields select')){select.value='demo';select.dispatchEvent(new Event('change'));}$('#settings-feedback').textContent='AI features set to Demo fallback. Speech recognition stays live. Select Save settings to keep this choice.';});
for(const [id,name]of frames){const option=el('option','',name);option.value=id;$('#screen-picker').append(option);}
$('#screen-picker').addEventListener('change',e=>go(e.target.value,{sample:e.target.value==='drawn'}));
$('#previous-screen').addEventListener('click',()=>{const index=frames.findIndex(f=>f[0]===state.screen);if(index>0)go(frames[index-1][0]);});
$('#next-screen').addEventListener('click',advance);
$('#sample-drawing').addEventListener('click',()=>go('drawn',{sample:true}));
$('#start-story').addEventListener('click',()=>{story.restart();go('story-choice');$('#demo-controls').open=false;});
$('#scripted-answer').addEventListener('click',()=>story.fillAnswer());
$('#reveal-scene').addEventListener('click',()=>story.reveal());
$('#sample-artwork').addEventListener('click',()=>{story.setSampleArtwork(!story.value.sampleArtwork);if(!getStoryStep(state.screen))render();});
$('#replay-image').addEventListener('click',()=>story.replayReveal());
$('#preview-book').addEventListener('click',()=>{go('story-ending');story.startBook({preview:true});$('#demo-controls').open=false;});
$('#restart-demo').addEventListener('click',()=>message('Start over?','This clears the current drawing and character name. Your AI settings and TV connection will stay saved.','Start over',()=>{story.restart();Object.assign(state,{name:'',strokes:[],redo:[],sample:false,selected:false,sent:false,photo:null,handoffId:'',phase:'setup'});save();go('demo-home');$('#demo-controls').open=false;}));
window.addEventListener('popstate',()=>{const id=location.hash.slice(1);if(frames.some(f=>f[0]===id))go(id);});
function resize(){const width=window.visualViewport?.width||innerWidth;const height=window.visualViewport?.height||innerHeight;const scale=Math.min(width/1180,height/820);stage.style.transform=`scale(${scale})`;$('#stage-wrap').style.width=`${1180*scale}px`;$('#stage-wrap').style.height=`${820*scale}px`;$('#demo-viewport').style.minHeight=`${height}px`;}
window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);resize();
const session=new DeviceSession('ipad',data=>{if(session.room){for(const timer of revealTimers)clearTimeout(timer);revealTimers=[];narration.setRemote(true);narration.receive(data.voice);watchStoryReveal();setRevealPhase(data.reveal);}},(status,error)=>{const b=$('#tv-status');b.dataset.status=status;b.textContent={connected:'TV connected',waiting:'Waiting for TV',reconnecting:'TV reconnecting…',ended:'TV not connected'}[status]||'TV not connected';if(status==='ended')narration.setRemote(false);if(error)$('#pairing-feedback').textContent=error;});
$('#tv-status').addEventListener('click',pairingDialog);$('#connect-tv').addEventListener('click',pairingDialog);$('#pairing-close').addEventListener('click',()=>$('#tv-pairing').close());
$('#pairing-form').addEventListener('submit',async e=>{e.preventDefault();const submit=e.currentTarget.querySelector('[type="submit"]');submit.disabled=true;$('#pairing-feedback').textContent='Connecting…';try{await session.join($('#pairing-code').value);narration.setRemote(true);$('#tv-pairing').close();watchStoryReveal();syncSoon(true);}catch(error){$('#pairing-feedback').textContent=error.message;}finally{submit.disabled=false;}});
$('#pairing-disconnect').addEventListener('click',async()=>{try{await session.end();$('#tv-pairing').close();}catch(error){$('#pairing-feedback').textContent=error.message;}});
session.restore().then(restored=>{if(restored){narration.setRemote(true);syncSoon(true);}});
window.addEventListener('pagehide',()=>{screen?.storyVoicePrompt?.destroy();screen?.storyControlsEntrance?.destroy();cancelGlow();glowSound.destroy();bookCheer.destroy();storyContinuation.cancel();screen?.bubbleMotion?.destroy();music.destroy();narration.stop();camera.stop();story.leave();});
document.addEventListener('visibilitychange',()=>{glowSound.setVisible(!document.hidden);bookCheer.setVisible(!document.hidden);if(document.hidden&&glowMotion){cancelGlow();render();}music.setVisible(!document.hidden);if(document.hidden)storyContinuation.cancel();else if(getStoryStep(state.screen)&&!story.value.book)refreshStoryControls();if(document.hidden&&!narration.remote)narration.stop();if(document.hidden&&getStoryStep(state.screen)&&story.value.mic!=='idle')story.typeInstead();if(!document.hidden&&!narration.remote&&getStoryStep(state.screen)&&voiceoverEnabled&&(story.value.book?!bookVoiceState().complete:!storyReadGate.complete))narration.replay();});
const voiceToggle=$('#curio-voice-toggle');voiceToggle.textContent=`Curio voice: ${voiceoverEnabled?'On':'Off'}`;voiceToggle.setAttribute('aria-pressed',String(voiceoverEnabled));
voiceToggle.addEventListener('click',()=>setCurioVoice(!voiceoverEnabled));
$('#curio-voice-replay').addEventListener('click',replayCurioVoice);
function unlockLocalAudio(event){
  // A mic tap must not resume media playback while Safari is opening capture.
  if(narration.remote||story.value.mic!=='idle'||event.target.closest?.('.curio-voice-button,.story-keyboard-button'))return;
  glowSound.unlock();bookCheer.unlock();music.unlock();narration.unlock();
}
document.addEventListener('pointerdown',unlockLocalAudio,{capture:true});
document.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')unlockLocalAudio(e);},{capture:true});
if(new URLSearchParams(location.search).has('sampleArt'))story.setSampleArtwork(new URLSearchParams(location.search).get('sampleArt')==='1');
const initial=location.hash.slice(1);go(frames.some(f=>f[0]===initial)?initial:'demo-home',{sample:initial==='drawn',resume:true});
