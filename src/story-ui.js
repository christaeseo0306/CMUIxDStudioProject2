import { animateNewBubbles } from './bubble-motion.js';
import { attachStoryReveal } from './story-reveal.js';
import { createStoryProgress } from './story-progress.js';
import { createCuriousBubble, createVoiceButton, createNextButton, imageAsset } from './components.js';
import { getStoryStep, storyScenes, storySceneFor, storySceneImage, storyProgressStage, storyText, nextStoryStep } from './story-flow.js';
import { renderBookIPad } from './book-ui.js';

const node=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;};
function art(file,w,h,cls){return imageAsset(file,w,h,cls);}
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
  const reveal=step.kind==='reveal';
  // Reuse the actual last question beneath the loading overlay, rather than the copied placeholder in Figma.
  const question=reveal?actions.previousQuestion():step;
  const top=step.kind==='intro'?222:(step.advanced&&step.kind==='narration')?266:['story-see','story-why'].includes(question?.id)?222:187;
  if(step.advanced)target.append(node('p','story-advanced','Advance Question'));
  if(question?.prompt)target.append(paper(storyText(question.prompt,name),{top,intro:step.kind==='intro',white:step.kind==='intro'}));
  if(question?.kind==='question'){
    const answer=story.answers[question.id];
    if(answer)target.dataset.nodeId=question.answerNode||question.node;
    const transcript=node('p','story-answer');transcript.setAttribute('aria-label','Live transcript');transcript.setAttribute('aria-live','off');
    const input=node('textarea','story-answer story-answer-input');input.hidden=true;input.maxLength=300;input.rows=2;input.placeholder='Type your answer…';input.setAttribute('aria-label','Your answer');input.addEventListener('input',()=>actions.editAnswer(input.value));
    const status=node('p','story-speech-status');status.setAttribute('role','status');
    target.append(transcript,input,status);target.dataset.questionId=question.id;
    const area=node('div','story-answer-controls');area.hidden=reveal;
    const spacer=node('span','story-control-spacer');spacer.setAttribute('aria-hidden','true');
    const voice=createVoiceButton({state:reveal?'loading':story.mic,onClick:actions.voice});
    target.storyVoice=voice;
    voice.button.setAttribute('aria-label',story.mic==='listening'?'Stop listening':'Start listening');
    voice.button.disabled=reveal||story.mic==='loading';
    const next=createNextButton({disabled:reveal||!answer||story.mic!=='idle',onClick:actions.next});next.setAttribute('aria-label','Confirm answer and continue');
    area.append(spacer,voice.element,next);target.append(area);
    if(!reveal){const type=node('button','story-type-instead','Type instead');type.type='button';type.onclick=()=>{actions.typeInstead();input.hidden=false;transcript.hidden=true;input.focus();};area.prepend(type);}
    updateStorySpeech(target,story,actions.speechState());
  }else if(!reveal){
    const next=createNextButton({onClick:actions.next});next.classList.add('story-card-next');next.setAttribute('aria-label','Continue story');target.append(next);
  }
  if(reveal){
    const ready=story.tvMode==='scene';
    const message=ready?(step.id==='story-ending'?'Your story is ready!\nLook at your TV!':'Look at your TV!'):'Look at your TV!\nWe’re creating image for you.';
    const cover=overlay(message);
    cover.setAttribute('aria-busy',String(!ready||actions.canContinueReveal?.()===false));
    if(ready&&(nextStoryStep(story)!==story.step||step.id==='story-ending')){const next=createNextButton({disabled:actions.canContinueReveal?.()===false,onClick:actions.next});next.classList.add('story-reveal-next');next.setAttribute('aria-label',step.id==='story-ending'?'Open finished storybook':'Continue on iPad');cover.append(next);}
    target.append(cover);
  }
}

export function updateStorySpeech(target,story,{draft=null,message=''}={}){
  const transcript=target.querySelector('.story-answer:not(textarea)'),input=target.querySelector('.story-answer-input');if(!input)return;
  const text=draft??story.answers[target.dataset.questionId]??'';
  if(input.value!==text)input.value=text;
  transcript.textContent=text?`“${text}”`:'';
  for(const field of [input,transcript])field.style.fontSize=text.length>180?'26px':text.length>90?'36px':'48px';
  input.readOnly=story.mic!=='idle'||getStoryStep(story.step)?.kind==='reveal';
  target.querySelector('.story-speech-status').textContent=message||(getStoryStep(story.step)?.kind==='question'&&!text?'Tap the microphone and start speaking.':'');
  const voice=target.storyVoice;const reveal=getStoryStep(story.step)?.kind==='reveal';
  voice.setState(reveal?'loading':story.mic);voice.button.disabled=reveal||story.mic==='loading';
  voice.button.setAttribute('aria-label',story.mic==='listening'?'Stop listening':'Start listening');
  target.querySelector('.story-answer-controls .curio-next').disabled=reveal||!text.trim()||story.mic!=='idle';
  const type=target.querySelector('.story-type-instead');if(type)type.textContent=input.hidden?'Type instead':'Edit your answer';
}

export function renderTVHandoffWaiting(name){
  const frame=node('div','story-tv tv-handoff-waiting');frame.dataset.state='handoff-waiting';
  frame.append(node('p','',`Waiting for ${name||'your character'} to come up`));
  return frame;
}
export function renderTVHandoffArrival(name,{animate=true}={}){
  const frame=node('div','story-tv tv-handoff-arrival');frame.dataset.nodeId='548:6038';frame.dataset.state='handoff-arrived';
  const burst=node('img','tv-handoff-burst'),still=new URL('../assets/animations/curio-draw-on-burst-with-pop-still.png',import.meta.url).href;
  const moving=animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches;let timer;
  burst.alt='';burst.setAttribute('aria-hidden','true');burst.width=1919;burst.height=1080;
  if(moving)burst.onload=()=>{burst.onload=null;timer=setTimeout(()=>{burst.src=still;},1650);};
  burst.src=moving?new URL('../assets/animations/curio-draw-on-burst-with-pop.gif',import.meta.url).href:still;
  frame.handoffBurst={destroy(){clearTimeout(timer);burst.onload=null;}};frame.append(burst);
  const hero=node('div',`tv-handoff-character${animate?' tv-arriving':''}`);
  const image=art('ca973.png',593.534,545.044,'tv-handoff-art');image.alt=name||'Your character';hero.append(image);frame.append(hero);
  const heading=node('div','tv-handoff-heading');heading.append(art('0c4d1.svg',1027.78,301.889,'tv-handoff-bubble'),node('h1','',`${name||'Your hero'} is ready for an adventure!`));
  frame.append(heading);return frame;
}
export function renderTVSetupWaiting(){
  const frame=node('div','story-tv');frame.dataset.nodeId='456:8571';frame.dataset.state='character-setup-waiting';
  frame.append(art('c6841.png',2053,1540,'story-tv-start-background'),overlay('Look at your iPad!',{tv:true}));
  return frame;
}
export function renderStoryTV(story,name,character,{progressStage,progressMotion=false,progressComplete=false,imageReveal=false,onRevealPhase}={}){
  const frame=node('div','story-tv');frame.dataset.storyStep=story.step;
  const scene=storySceneFor(story);
  const progress=createStoryProgress({stage:progressStage??storyProgressStage(story),motion:progressMotion,complete:progressComplete});frame.storyProgress=progress;frame.append(progress.element);
  if(scene){
    const imageFile=storySceneImage(scene,story);
    frame.dataset.nodeId=scene.node;frame.dataset.layoutNodeId='88:2685';frame.append(imageAsset('970b4.png',1920,1081,'story-tv-scene-background'));
    const page=node('div','story-scene-page'),holes=node('div','story-scene-holes');for(let i=0;i<15;i++)holes.append(node('i'));
    let image=null;page.append(holes);
    if(imageFile){image=imageReveal?node('div','story-scene-image'):art(imageFile,1287.037,723.958,'story-scene-image');image.style.objectFit='contain';image.setAttribute('role','img');image.setAttribute('aria-label',storyText(scene.caption,name));image.alt=`Story scene: ${storyText(scene.caption,name).replaceAll('\n',' ')}`;if(scene.faded)image.style.opacity='.2';page.append(image);}
    frame.append(page);
    if(imageFile&&!scene.image)frame.append(node('p','story-sample-label','Sample artwork · animation preview'));
    for(const side of ['left','right','top','bottom'])frame.append(node('div',`story-scene-fade story-fade-${side}`));
    const caption=node('div','story-scene-caption');caption.append(art('1e332.svg',1220,180,'story-caption-paper'),node('p','',storyText(scene.caption,name)));frame.append(caption);
    if(imageReveal)frame.storyReveal=attachStoryReveal(frame,image,caption,{imageUrl:imageFile?new URL(`../assets/figma/${imageFile}`,import.meta.url).href:null,onPhase:onRevealPhase});
  }else{
    const bg=art('c6841.png',2053,1540,'story-tv-start-background');frame.append(bg);
    if(character){const hero=node('img','story-tv-character');hero.src=character;hero.alt=name||'Your character';frame.append(hero);}
    else{const hero=art('ca973.png',500,459,'story-tv-sample-character');hero.alt=name||'Kylie';frame.append(hero);}
  }
  frame.append(progress.element);
  if((story.tvMode==='question'||story.tvMode==='ipad')&&story.step!=='story-wave')frame.append(overlay(scene?'Answer questions on your iPad!':'Look at your iPad!',{tv:true}));
  // During generation hold the last approved image. Only scene-ready switches the image and caption.
  return frame;
}
