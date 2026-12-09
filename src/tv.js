import {keepTVSetupWaiting} from './tv-setup-state.js';
import {StoryMusic} from './background-music.js';
import {GlowUpSound} from './glow-up-sound.js';
import {createSceneReveal} from './scene-reveal-motion.js';
import {createStorySceneDriver,storyMotionGroup} from './story-scene-motion.js';
import {SavedVoiceover} from './voiceover-player.js';
import { DeviceSession } from './session-client.js';
import { imageAsset } from './components.js';
import { isStory, getStoryStep } from './story-flow.js';
import { renderStoryTV, renderTVHandoffArrival, HANDOFF_LANDING_MS, updateTVQuestionNarration, animateStoryQuestionTransition } from './story-ui.js';
import { renderBookTV, animateBookTurn } from './book-ui.js';
import { createOnboardingVideo } from './onboarding-video.js';
import { createBookReveal } from './book-reveal.js';
import { storyText } from './story-flow.js';
import { animateNewBubbles } from './bubble-motion.js';
const scene=document.querySelector('#tv-scene'),status=document.querySelector('#tv-connection-status');
const node=(tag,className,text='')=>{const n=document.createElement(tag);n.className=className;n.textContent=text;return n;};
let lastHandoff='',renderVersion=0,stageWidth=1180,stageHeight=820,lastStoryKey='';
let voiceCommand=null,playbackStatus='ready',latestSnapshot=null;
const music=new StoryMusic();document.body.append(...music.elements);
const glowSound=new GlowUpSound();
const handoffSound=new GlowUpSound({delay:HANDOFF_LANDING_MS});
const bookCheer=new GlowUpSound({url:new URL('../assets/sounds/book-landing-yay.mp3',import.meta.url).href,delay:0,level:.5});
const voiceStatus=document.querySelector('#tv-voice-status'),voiceButton=document.querySelector('#tv-voice-enable');
const narration=new SavedVoiceover({onStatus:status=>{
  playbackStatus=status;updateTVQuestionNarration(scene.firstElementChild,status);
  music.setDucking('voice',['loading','playing'].includes(status));
  voiceStatus.textContent={ready:'TV voice ready',loading:'Loading TV voice…',playing:'Curio is speaking on TV',blocked:'Click Enable TV sound',muted:'Voice is off on iPad',missing:'Voice recording unavailable',error:'Voice could not play. Click Enable TV sound.'}[status]||'';
  voiceStatus.dataset.state=status;
  voiceButton.disabled=['loading','playing'].includes(status);
  voiceButton.textContent=['blocked','error','missing'].includes(status)?'Enable TV sound':(narration?.unlocked||music.unlocked)?'TV sound enabled':'Enable TV sound';
  // onComplete reports the end directly; avoid a competing "ready" presence write.
  if(voiceCommand&&status!=='ready')session.reportVoice({requestId:voiceCommand.requestId,status});
},onComplete:()=>{playbackStatus='complete';updateTVQuestionNarration(scene.firstElementChild,'complete');voiceStatus.dataset.state='complete';voiceButton.disabled=true;if(voiceCommand)session.reportVoice({requestId:voiceCommand.requestId,status:'complete'});}});
function followVoice(command){
  if(command?.requestId===voiceCommand?.requestId)return;
  voiceCommand=null;narration.follow(null);session.voiceState=null;voiceCommand=command||null;
  if(!command)return;
  narration.enabled=command.enabled;
  narration.follow(command.cue?{...command.cue,key:command.requestId}:null);
  if(!command.cue)session.reportVoice({requestId:command.requestId,status:'ready'});
}
voiceButton.addEventListener('click',async()=>{const retry=!narration.pending;const musicReady=music.unlock(),effectReady=Promise.all([glowSound.unlock(),handoffSound.unlock(),bookCheer.unlock()]);await narration.unlock();await Promise.all([musicReady,effectReady]);voiceButton.textContent=(narration.unlocked||music.unlocked)?'TV sound enabled':'Enable TV sound';if(retry&&narration.unlocked&&narration.cue&&!narration.source&&!narration.pending)narration.replay();});
function replaceScene(next){animateNewBubbles(next,scene.firstElementChild);scene.firstElementChild?.sceneDriver?.destroy();scene.firstElementChild?.handoffBurst?.destroy();scene.firstElementChild?.bookReveal?.destroy();scene.firstElementChild?.onboardingVideo?.destroy();scene.firstElementChild?.storyReveal?.destroy();scene.firstElementChild?.bookTransition?.destroy();scene.firstElementChild?.storyTransition?.destroy();scene.replaceChildren(...(next?[next]:[]));}
function dimensions(story=false){stageWidth=story?1920:1180;stageHeight=story?1080:820;Object.assign(document.querySelector('#stage').style,{width:`${stageWidth}px`,height:`${stageHeight}px`});resize();}
const session=new DeviceSession('tv',update,(state,error)=>{if(state==='reconnecting')status.textContent='Connection interrupted · reconnecting…';if(state==='ended'){music.setTrack(null);followVoice(null);waiting('Session ended',error||'Create a new session to connect your iPad.',true);status.textContent='Not connected';}});
function waiting(title,text,retry=false){glowSound.follow(null);handoffSound.follow(null);bookCheer.follow(null);dimensions();lastStoryKey='';replaceScene();const wrap=node('div','tv-waiting');wrap.append(imageAsset('36f6f.svg',505,152),node('h1','',title),node('p','',text));if(session.room)wrap.append(node('strong','tv-pair-code',`${session.room.code.slice(0,4)}-${session.room.code.slice(4)}`));if(retry){const b=node('button','','Create new TV session');b.type='button';b.onclick=start;wrap.append(b);}scene.append(wrap);}
async function update(data){
  const version=++renderVersion;
  status.textContent=`TV ${session.room.code.slice(0,4)}-${session.room.code.slice(4)} · ${data.paired?'iPad connected':'waiting for iPad'}`;
  if(!data.snapshot){music.setTrack(null);followVoice(null);waiting('Connect your iPad','Open Curio on the iPad, choose Connect TV, and enter this code.');return;}
  const value=data.snapshot;latestSnapshot=value;glowSound.setEnabled(value.voice?.enabled!==false);handoffSound.setEnabled(value.voice?.enabled!==false);bookCheer.setEnabled(value.voice?.enabled!==false);if(!value.story?.book||value.story.book.page!==0||value.story.book.turnId!==value.story.revealId)bookCheer.follow(null);if(value.screen!=='send'||value.phase!=='arrived')handoffSound.follow(null);glowSound.follow(value.glowUp);music.setTrack(['intro','story'].includes(value.music)?value.music:null);music.setDucking('microphone',!!value.story&&value.story.mic!=='idle');
  // New question narration starts with its first text beat, after the supplied pop delay.
  const question=getStoryStep(value.story?.step)?.kind==='question'&&!value.story?.book;
  if(!question||!value.voice?.cue||scene.firstElementChild?.dataset.questionReady===value.story.step)followVoice(value.voice);
  if(session.revealState?.id!==value.story?.revealId)session.revealState=null;
  if(keepTVSetupWaiting(value)){

    const onboarding=value.screen.startsWith('onboarding-');
    const waitingKey='character-setup-waiting';
    if(lastStoryKey===waitingKey){scene.firstElementChild?.setOnboarding?.(onboarding);return;}
    lastStoryKey=waitingKey;dimensions(true);
    const next=node('div','tv-onboarding-waiting');next.dataset.state=waitingKey;next.dataset.nodeId='653:4331';
    const logo=node('div','tv-onboarding-logo');logo.setAttribute('role','img');logo.setAttribute('aria-label','Curio');
    for(const [file,w,h]of [['ea68b.svg',490.81,137.5],['b7e8f.svg',396.473,86.6872]]){const image=imageAsset(file,w,h);image.removeAttribute('width');image.removeAttribute('height');logo.append(image);}
    const message=node('h1','','Your story is about to start…');
    const video=node('video','tv-onboarding-video');video.src=new URL('../assets/animations/curio-logo.mp4',import.meta.url).href;
    video.muted=true;video.defaultMuted=true;video.playsInline=true;video.preload='auto';video.setAttribute('aria-label','Curio logo animation');
    video.hidden=true;next.append(logo,message,video);
    replaceScene(next);
    next.setOnboarding=enabled=>{
      if(enabled&&!next.onboardingVideo)next.onboardingVideo=createOnboardingVideo(video,{showVideo:playing=>{video.hidden=!playing;logo.hidden=playing;message.hidden=playing;next.dataset.videoPlaying=String(playing);}});
      else if(!enabled&&next.onboardingVideo){next.onboardingVideo.destroy();next.onboardingVideo=null;}
    };
    next.setOnboarding(onboarding);return;
  }
  if(value.screen==='send'&&value.phase==='arrived'){
    const key=JSON.stringify(['handoff-arrived',value.handoffId,value.name]);if(key===lastStoryKey)return;
    lastStoryKey=key;dimensions(true);
    const arriving=value.handoffId!==lastHandoff;
    replaceScene(renderTVHandoffArrival(value.name,{animate:arriving,onArrivalStart:()=>handoffSound.follow({id:value.handoffId,startedAt:Date.now()})}));
    // Reduced motion has no flight or animationstart; arrival is immediate.
    if(arriving&&matchMedia('(prefers-reduced-motion: reduce)').matches)handoffSound.follow({id:value.handoffId,startedAt:Date.now()-HANDOFF_LANDING_MS});
    lastHandoff=value.handoffId;return;
  }
  if(value.screen.startsWith('story-')&&isStory(value.story)){
    if(value.story.book){
      const key=JSON.stringify(['book',value.story.book,value.name,value.story.sampleArtwork]);if(key===lastStoryKey)return;lastStoryKey=key;dimensions(true);
      const previous=scene.firstElementChild,next=renderBookTV(value.story,value.name||'Kylie');
      const opening=value.story.book.page===0&&value.story.book.turnId===value.story.revealId;
      if(opening){
        const lastPage=previous?.querySelector('.story-scene-page')?previous:renderStoryTV({...value.story,book:null,tvMode:'scene',tvScene:3},value.name||'Kylie',value.character,{progressComplete:true});
        next.bookReveal=createBookReveal(next,{previous:lastPage,title:storyText('Kylie and the Kitchen Sea',value.name||'Kylie'),characterName:value.name||'Kylie',onSound:beat=>{if(beat==='fanfare'&&next.isConnected)bookCheer.follow({id:turnId,startedAt:Date.now()});},onCelebrate:()=>{if(next.isConnected)session.reportReveal(value.story.revealId,'caption');},onDone:()=>{if(next.isConnected)session.reportReveal(value.story.revealId,'complete');}});
      }else if(previous?.classList.contains('book-tv')&&previous.dataset.bookPage!==String(value.story.book.page))next.bookTransition=animateBookTurn(previous,next,value.story.book.direction);
      replaceScene(next);
      if(opening){
        if(session.revealState?.id===value.story.revealId&&session.revealState.phase==='complete')next.bookReveal.settle();
        else{session.reportReveal(value.story.revealId,'drawing');next.bookReveal.play();}
      }
      return;
    }
    const group=storyMotionGroup(value.story);
    if(group){
      dimensions(true);lastStoryKey='';let next=scene.firstElementChild;
      const replay=next?.dataset.motionReveal&&value.story.revealId&&next.dataset.motionReveal!==value.story.revealId;
      const backwards=next?.dataset.motionStep&&getStoryStep(next.dataset.motionStep)&&getStoryStep(value.story.step)&&next.dataset.motionStep!==value.story.step&&group.questions.findIndex(item=>item.id===value.story.step)<group.questions.findIndex(item=>item.id===next.dataset.motionStep);
      if(!next?.sceneDriver||next.dataset.motionGroup!==group.id||next.dataset.motionName!==(value.name||'Kylie')||replay||backwards){
        followVoice(null);next=node('div','story-tv story-building-tv');next.dataset.motionGroup=group.id;next.dataset.motionName=value.name||'Kylie';
        const report=phase=>{if(next.isConnected&&next.dataset.motionReveal)session.reportReveal(next.dataset.motionReveal,phase);};
        const motion=createSceneReveal(next,{onPhase:report});
        next.sceneDriver=createStorySceneDriver(motion,{name:value.name||'Kylie',onQuestionReady:id=>{if(!next.isConnected||latestSnapshot?.story?.step!==id)return;next.dataset.questionReady=id;followVoice(latestSnapshot.voice);},onError:()=>report('error')});
        replaceScene(next);
      }else if(next.dataset.motionStep!==value.story.step){next.dataset.questionReady='';followVoice(null);}
      next.dataset.motionStep=value.story.step;next.dataset.storyStep=value.story.step;
      if(value.story.revealId)next.dataset.motionReveal=value.story.revealId;
      const settled=session.revealState?.id===value.story.revealId&&session.revealState.phase==='complete';
      next.sceneDriver.update(value.story,{settled});return;
    }
    const key=JSON.stringify([value.story.step,value.story.tvMode,value.story.tvScene,value.story.revealId,value.story.sampleArtwork,value.name,value.character]);
    if(key===lastStoryKey)return;lastStoryKey=key;dimensions(true);
    const previous=scene.firstElementChild;
    const next=renderStoryTV(value.story,value.name||'Kylie',value.character);
    if(next.querySelector('.tv-question-panel'))next.storyTransition=animateStoryQuestionTransition(previous,next);
    replaceScene(next);updateTVQuestionNarration(next,playbackStatus);
    return;
  }
  lastStoryKey='';dimensions();const title={
    'demo-home':'Your story is about to begin',home:'Ready for a little adventure?',
    'onboarding-find':'Find something in your room','onboarding-draw':'Bring it to life','onboarding-story':'Build its story','onboarding-book':'Watch it become a book!',
    intro:'Every story needs a hero!',camera:'Find your hero on the iPad',detected:'Choose your object on the iPad',cutout:'Shall we bring it to life?',
    draw:'Your hero is coming to life',drawn:'Your hero is coming to life',reveal:'Say hi to your hero!',name:"Let's give it a name!",'name-filled':"Let's give it a name!",send:value.phase==='arrived'?`Hello, ${value.name||'hero'}!`:`Ready, ${value.name||'hero'}?`
  }[value.screen];
  const next=node('div','tv-live-scene');next.dataset.screen=value.screen;next.append(node('h1','tv-title',title));
  const group=node('div','hero-visual');group.style.position='absolute';group.style.inset='0';
  const showCharacter=['draw','drawn','reveal','name','name-filled','send','cutout'].includes(value.screen);
  if(showCharacter){
    if(value.character){const img=node('img','tv-custom-character');img.src=value.character;img.alt=value.name||'Your character';try{await img.decode();}catch{status.textContent='Character image could not load. Retry from the iPad.';return;}if(version!==renderVersion)return;group.append(img);}
    else if(['draw','drawn','cutout'].includes(value.screen)){const image=imageAsset('fd8cb.png',387.672,323.345);image.style.cssText='position:absolute;left:364px;top:284px';group.append(image);}
    else{const outer=node('div','hero-object');const inner=node('div','');inner.append(imageAsset('ca973.png',450.344,413.56));outer.append(inner);group.append(outer);}
    if(value.phase==='departing')group.hidden=true;
    if(value.phase==='arrived'&&value.handoffId!==lastHandoff){group.classList.add('tv-arriving');lastHandoff=value.handoffId;}
    next.append(group);
  }else{const image=imageAsset('c6c19.png',523,282);image.style.cssText='position:absolute;left:328px;top:316px';next.append(image);}
  next.append(node('p','tv-stage-subtitle',value.phase==='arrived'?'Your character made it to the story stage.':value.name?`${value.name} · Keep creating on the iPad`:'Keep creating on the iPad'));
  if(version===renderVersion)replaceScene(next);
}
async function start(){try{followVoice(null);status.textContent='Creating TV session…';if(session.room)await session.end();await session.create();waiting('Connect your iPad','On your iPad, tap Connect TV and enter this code.');}catch(error){waiting('TV connection unavailable',error.message,true);status.textContent='Connection unavailable';}}
document.querySelector('#end-session').addEventListener('click',async()=>{if(!confirm('End this session and remove its shared character data?'))return;try{await session.end();followVoice(null);waiting('Session ended','Create a new session to pair an iPad.',true);}catch(error){status.textContent=error.message;}});
function resize(){const width=visualViewport?.width||innerWidth,height=visualViewport?.height||innerHeight;const scale=Math.min(width/stageWidth,height/stageHeight);document.querySelector('#stage').style.transform=`scale(${scale})`;Object.assign(document.querySelector('#stage-wrap').style,{width:`${stageWidth*scale}px`,height:`${stageHeight*scale}px`});document.querySelector('#demo-viewport').style.minHeight=`${height}px`;}
window.addEventListener('resize',resize);resize();
session.restore().then(restored=>{if(restored)waiting('Reconnecting to your iPad','Keep Curio open on your iPad.');else start();});

window.addEventListener('pagehide',()=>{glowSound.destroy();handoffSound.destroy();bookCheer.destroy();music.destroy();narration.stop();scene.firstElementChild?.bubbleMotion?.destroy();scene.firstElementChild?.sceneDriver?.destroy();scene.firstElementChild?.handoffBurst?.destroy();scene.firstElementChild?.bookReveal?.destroy();scene.firstElementChild?.onboardingVideo?.destroy();scene.firstElementChild?.storyReveal?.destroy();scene.firstElementChild?.bookTransition?.destroy();scene.firstElementChild?.storyTransition?.destroy();});

document.addEventListener('visibilitychange',()=>{glowSound.setVisible(!document.hidden);handoffSound.setVisible(!document.hidden);bookCheer.setVisible(!document.hidden);music.setVisible(!document.hidden);});
