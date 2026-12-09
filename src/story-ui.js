import {attachVoiceControlsEntrance} from './voice-controls-entrance.js';
import {attachVoiceButtonPrompt} from './voice-button-prompt.js';
import { animateNewBubbles } from './bubble-motion.js';
import { attachStoryReveal } from './story-reveal.js';
import { createStoryProgress } from './story-progress.js';
import { createCuriousBubble, createVoiceButton, createNextButton, createDownArrow, imageAsset } from './components.js';
import { getStoryStep, storySceneFor, storySceneImage, storyProgressStage, storyText } from './story-flow.js';
import { renderBookIPad } from './book-ui.js';

const node=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;};
function art(file,w,h,cls){return imageAsset(file,w,h,cls);}
function waitingIllustration(target,kind){
  const animation={question:'curio-tv-question',image:'curio-tv-image'}[kind]||'';
  // Session/narration updates must not restart a GIF that is already playing.
  if(target.dataset.animation===animation)return;
  target.dataset.animation=animation;
  if(!animation){target.replaceChildren(art('c2129.png',1179,2556,'story-monitor-art'));return;}
  const picture=node('picture'),still=document.createElement('source'),image=document.createElement('img');
  still.media='(prefers-reduced-motion: reduce)';still.srcset=new URL(`../assets/animations/${animation}-still.png`,import.meta.url).href;
  image.src=new URL(`../assets/animations/${animation}.gif`,import.meta.url).href;image.className='story-monitor-animation';image.alt='';image.draggable=false;image.width=360;image.height=360;
  picture.append(still,image);target.replaceChildren(picture);
}
function paper(text,{white=false,top=187,intro=false}={}){
  const wrap=node('div','story-prompt'+(intro?' story-prompt-intro':''));wrap.style.top=`${top}px`;
  wrap.append(art(white?'c0caf.png':'48953.png',769,307,'story-prompt-paper'),node('p','',text));return wrap;
}
function overlay(text,{tv=false,onClose}={}){
  const cover=node('div','story-overlay'+(tv?' story-tv-overlay':''));
  const sheet=node(onClose?'button':'div','story-overlay-sheet');if(onClose){sheet.type='button';sheet.setAttribute('aria-label','Dismiss message');sheet.onclick=onClose;}
  const cloud=createCuriousBubble({lines:text.split('\n'),asset:'03db7.svg'});cloud.classList.add('curio-cloud');
  sheet.append(cloud);cover.append(sheet);queueMicrotask(()=>{if(cover.isConnected&&!cloud.bubbleMotion)animateNewBubbles(cover);});return cover;
}
export function renderStoryIPad(target,story,name,actions){
  const step=getStoryStep(story.step);target.classList.add('story-ipad');target.dataset.nodeId=step.node;
  const border=art('c6841.png',1180,885,'story-ipad-crayon-border');border.alt='';border.setAttribute('aria-hidden','true');target.append(border);
  if(story.book){renderBookIPad(target,story,name,actions.book);return;}
  if(step.kind==='choice'){
    const bubble=createCuriousBubble({variant:'long',lines:[storyText('Kylie is ready, how do you want to start your story?',name)]});bubble.classList.add('story-choice-bubble');target.append(bubble);
    const cards=node('div','story-paths');
    for(const [title,description,illustration,action]of [['Give me an idea!',"We'll give you an idea (What if question) to begin with.",'curio-question-book',actions.start],['I have my own idea!','Start with your very own idea.','curio-sailboat-cloud',()=>{target.append(overlay('Oops Sorry,\nwe don’t offer this option yet..',{onClose:()=>actions.refresh()}));}]]){
      const b=node('button','story-path');b.type='button';
      const picture=node('picture','story-path-illustration'),still=document.createElement('source'),image=document.createElement('img');
      picture.setAttribute('aria-hidden','true');still.media='(prefers-reduced-motion: reduce)';still.srcset=new URL(`../assets/animations/${illustration}-still.png`,import.meta.url).href;
      image.src=new URL(`../assets/animations/${illustration}.gif`,import.meta.url).href;image.alt='';image.draggable=false;image.width=336;image.height=288;
      picture.append(still,image);b.append(picture,node('strong','',title),node('span','',description));b.onclick=action;cards.append(b);
    }target.append(cards);return;
  }
  target.classList.add('story-building-ipad');
  const progress=createStoryProgress({stage:storyProgressStage(story),motion:true,compact:true});target.storyProgress=progress;target.append(progress.element);
  const question=step.kind==='question'?step:actions.previousQuestion?.();
  const transcript=node('p','story-answer');transcript.setAttribute('aria-label','Live transcript');transcript.setAttribute('aria-live','off');
  const input=node('textarea','story-answer story-answer-input');input.hidden=true;input.maxLength=300;input.rows=3;input.placeholder='Type your answer…';input.setAttribute('aria-label','Your answer');input.enterKeyHint='done';input.addEventListener('input',()=>actions.editAnswer(input.value));
  input.addEventListener('blur',()=>actions.commitAnswer?.());
  input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();input.blur();}});
  target.append(transcript,input);target.dataset.questionId=question?.id||'';
  const waiting=node('div','story-tv-status'),illustration=node('div','story-monitor-illustration');waiting.dataset.nodeId='660:6156';
  illustration.setAttribute('aria-hidden','true');
  waiting.append(illustration,node('p','','Your question is coming to the TV...'));target.append(waiting);
  const status=node('p','story-speech-status');status.setAttribute('role','status');target.append(status);
  const area=node('div','story-answer-controls'),voice=createVoiceButton({onClick:actions.voice});target.storyVoice=voice;
  const next=createNextButton({onClick:actions.next});next.setAttribute('aria-label',step.id==='story-ending'?'Open finished storybook':step.kind==='question'?'Confirm answer and continue':'Continue story');
  area.append(voice.element,next);target.append(area);
  if(step.kind==='question'){
    target.classList.add('story-question-ipad');
    area.append(node('p','story-mic-label','Tap to Speak'));
    const type=node('button','story-type-instead story-keyboard-button');type.type='button';type.setAttribute('aria-label','Type your answer');type.title='Type your answer';
    const keyboard=node('img');keyboard.src=new URL('../assets/icons/keyboard.svg',import.meta.url).href;keyboard.width=32;keyboard.height=32;keyboard.alt='';keyboard.setAttribute('aria-hidden','true');type.append(keyboard);
    type.onclick=()=>{if(!target.storyPresentation?.micEnabled)return;actions.typeInstead();input.hidden=false;transcript.hidden=true;input.focus();};target.append(type);
  }
  const replay=node('button','story-voice-retry','Play voiceover');replay.type='button';replay.onclick=()=>target.storyPresentation?.status==='generation-error'?actions.retryScene?.():actions.replayVoice();target.append(replay);
  target.storyVoicePrompt=attachVoiceButtonPrompt(target,voice);
  if(step.kind==='question')target.storyControlsEntrance=attachVoiceControlsEntrance(target,voice,next,target.querySelector('.story-mic-label'));
  target.storyActions=actions;updateStorySpeech(target,story,actions.speechState?.()||{});updateStoryPresentation(target,story,actions.presentation?.()||{});
}

export function updateStoryPresentation(target,story,presentation={}){
  const voice=target.storyVoice;if(!voice)return;target.storyPresentation=presentation;
  const step=getStoryStep(story.step),busy=presentation.busy!==false;
  target.dataset.readState=presentation.readComplete?'complete':'waiting';target.setAttribute('aria-busy',String(busy));
  target.dataset.waiting=String(busy);
  const waiting=target.querySelector('.story-tv-status');waiting.hidden=!busy;
  waitingIllustration(waiting.querySelector('.story-monitor-illustration'),busy?presentation.waitingKind:null);
  const waitingText={question:'Your question is coming to the TV...',image:'Your image is coming to the TV…',story:'Your story is coming to the TV...'};
  const label=waiting.querySelector('p'),message=waitingText[presentation.waitingKind]||waitingText.question;
  if(label.textContent!==message)label.textContent=message;
  target.querySelector('.story-answer-controls').hidden=busy;
  target.storyControlsEntrance?.update(!busy);
  const transcript=target.querySelector('.story-answer:not(textarea)'),input=target.querySelector('.story-answer-input');
  if(busy){transcript.hidden=true;input.hidden=true;}else if(input.hidden)transcript.hidden=false;
  voice.button.disabled=!presentation.micEnabled;
  target.storyVoicePrompt?.update(step.kind==='question'&&presentation.micEnabled&&presentation.readComplete&&story.mic==='idle');
  const next=target.querySelector('.story-answer-controls .curio-next');next.hidden=!presentation.showArrow;next.disabled=!presentation.canAdvance;
  const type=target.querySelector('.story-type-instead');if(type){type.hidden=busy;type.disabled=!presentation.micEnabled;}
  const status=target.querySelector('.story-speech-status'),retry=target.querySelector('.story-voice-retry');
  const problem=['blocked','error','missing','muted','generation-error'].includes(presentation.status)&&!presentation.readComplete;
  if(problem)status.textContent=presentation.status==='generation-error'?'Let’s try again.':presentation.status==='blocked'?'Enable TV sound on the laptop, or tap Play voiceover.':presentation.status==='muted'?'Turn Curio’s voice on to continue.':'The voiceover could not play. Try again.';
  else if(busy)status.textContent='';
  retry.hidden=!problem;
  retry.textContent=presentation.status==='generation-error'?'Try again':'Play voiceover';
  input.readOnly=!presentation.micEnabled;
  if(step.id==='story-ending')target.storyProgress.setComplete(!!presentation.canAdvance);
}

export function updateStorySpeech(target,story,{draft=null,message=''}={}){
  const transcript=target.querySelector('.story-answer:not(textarea)'),input=target.querySelector('.story-answer-input');if(!input)return;
  const text=draft??story.answers[target.dataset.questionId]??'';
  if(input.value!==text)input.value=text;transcript.textContent=text?`“${text}”`:'';
  for(const field of [input,transcript])field.style.fontSize=text.length>180?'40px':text.length>90?'48px':'56px';
  target.querySelector('.story-speech-status').textContent=message;
  const reveal=getStoryStep(story.step)?.kind==='reveal',voice=target.storyVoice;
  voice.setState(reveal?'idle':story.mic);voice.button.setAttribute('aria-label',story.mic==='listening'?'Stop listening':'Press to speak');
  const type=target.querySelector('.story-type-instead');if(type){const label=input.hidden?'Type your answer':'Edit your answer';type.setAttribute('aria-label',label);type.title=label;}
  const micLabel=target.querySelector('.story-mic-label');if(micLabel)micLabel.textContent=story.mic==='listening'?'Tap to finish':story.mic==='loading'?'Finishing…':'Tap to Speak';
  if(target.storyActions)updateStoryPresentation(target,story,target.storyActions.presentation());
}

export function renderTVHandoffWaiting(name){
  const frame=node('div','story-tv tv-handoff-waiting');frame.dataset.state='handoff-waiting';
  frame.append(node('p','',`Waiting for ${name||'your character'} to come up`));
  return frame;
}
// First touchdown is the 72% squash of tv-character-enter (1,050 ms).
export const HANDOFF_LANDING_MS=756;
export function renderTVHandoffArrival(name,{animate=true,onArrivalStart}={}){
  const frame=node('div','story-tv tv-handoff-arrival');frame.dataset.nodeId='548:6038';frame.dataset.state='handoff-arrived';
  const burst=node('img','tv-handoff-burst'),still=new URL('../assets/animations/curio-draw-on-burst-with-pop-still.png',import.meta.url).href;
  const moving=animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches;let timer;
  burst.alt='';burst.setAttribute('aria-hidden','true');burst.width=1919;burst.height=1080;
  if(moving)burst.onload=()=>{burst.onload=null;timer=setTimeout(()=>{burst.src=still;},1650);};
  burst.src=moving?new URL('../assets/animations/curio-draw-on-burst-with-pop.gif',import.meta.url).href:still;
  frame.handoffBurst={destroy(){clearTimeout(timer);burst.onload=null;}};frame.append(burst);
  const hero=node('div',`tv-handoff-character${animate?' tv-arriving':''}`);
  if(moving&&onArrivalStart){
    const started=event=>{if(event.target!==hero||event.animationName!=='tv-character-enter')return;hero.removeEventListener('animationstart',started);onArrivalStart();};
    hero.addEventListener('animationstart',started);
  }
  const image=art('ca973.png',593.534,545.044,'tv-handoff-art');image.alt=name||'Your character';hero.append(image);frame.append(hero);
  const heading=node('div','tv-handoff-heading');heading.append(art('0c4d1.svg',1027.78,301.889,'tv-handoff-bubble'),node('h1','',`${name||'Your hero'} is ready for an adventure!`));
  frame.append(heading);return frame;
}
export function renderTVSetupWaiting(){
  const frame=node('div','story-tv');frame.dataset.nodeId='456:8571';frame.dataset.state='character-setup-waiting';
  frame.append(art('c6841.png',2053,1540,'story-tv-start-background'),overlay('Look at your iPad!',{tv:true}));
  return frame;
}
export function renderStoryTV(story,name,character,{imageReveal=false,onRevealPhase}={}){
  const step=getStoryStep(story.step),scene=storySceneFor(story);
  if(step?.kind==='choice'){
    const choice=renderTVHandoffArrival(name,{animate:false});choice.classList.add('tv-story-choice');choice.dataset.state='story-choice';choice.dataset.storyStep=story.step;
    const hint=node('div','tv-choice-ipad-hint');hint.append(node('p','','Look at your iPad'),createDownArrow());choice.append(hint);return choice;
  }
  const frame=node('div','story-tv story-building-tv');frame.dataset.storyStep=story.step;
  if(step?.prompt){
    frame.append(art('970b4.png',1920,1081,'story-tv-scene-background'));
    const panel=node('div','tv-question-panel');
    const card=paper(storyText(step.prompt,name),{white:step.kind==='intro',intro:step.kind==='intro'});card.className='tv-question-card';card.style.removeProperty('top');panel.append(card);
    const hint=node('div','tv-answer-hint');hint.hidden=true;hint.append(node('p','','please answer using mic'),createDownArrow());panel.append(hint);frame.append(panel);frame.dataset.nodeId='109:1984';
    frame.dataset.question=String(step.kind==='question');return frame;
  }
  if(scene&&step?.kind==='reveal'){
    const imageFile=storySceneImage(scene,story);frame.dataset.nodeId='109:1953';
    frame.append(art('970b4.png',1920,1081,'story-tv-scene-background'));
    const content=node('div','tv-scene-content');frame.append(content);
    const page=node('div','story-scene-page'),holes=node('div','story-scene-holes');for(let i=0;i<16;i++)holes.append(node('i'));page.append(holes);
    let image=null;
    if(imageFile){image=imageReveal?node('div','story-scene-image'):art(imageFile,1626.48,894.5,'story-scene-image');image.setAttribute('role','img');image.setAttribute('aria-label',storyText(scene.caption,name));if(image.tagName==='IMG')image.alt='Story illustration';page.append(image);}
    content.append(page);for(const side of ['left','right','top','bottom'])content.append(node('div',`story-scene-fade story-fade-${side}`));
    const caption=node('div','story-scene-caption');caption.append(node('p','',storyText(scene.caption,name)));content.append(caption);
    if(imageReveal)frame.storyReveal=attachStoryReveal(frame,image,caption,{imageUrl:imageFile?new URL(`../assets/figma/${imageFile}`,import.meta.url).href:null,onPhase:onRevealPhase});
  }else{
    frame.append(art('c6841.png',2053,1540,'story-tv-start-background'));
    if(character){const hero=node('img','story-tv-character');hero.src=character;hero.alt=name||'Your character';frame.append(hero);}
    frame.append(overlay('Look at your iPad!',{tv:true}));
  }
  return frame;
}
export function updateTVQuestionNarration(frame,status){
  if(!frame)return;
  frame.sceneDriver?.setNarration(status);
  frame.dataset.narration=status;
  const hint=frame.querySelector('.tv-answer-hint');
  if(hint)hint.hidden=frame.dataset.question!=='true'||!['complete','muted'].includes(status);
}
export function animateStoryQuestionTransition(previous,next){
  const panel=next.querySelector('.tv-question-panel');if(!panel)return {destroy(){}};
  let outgoing,timer;
  const previousContent=previous?.querySelector('.tv-scene-content,.tv-question-panel');
  if(previousContent){outgoing=previousContent.cloneNode(true);outgoing.classList.add('story-question-outgoing');outgoing.setAttribute('aria-hidden','true');next.insertBefore(outgoing,panel);}
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)next.classList.add('story-question-entering');
  const cleanup=()=>{clearTimeout(timer);outgoing?.remove();next.classList.remove('story-question-entering');};timer=setTimeout(cleanup,750);
  return {destroy:cleanup};
}
