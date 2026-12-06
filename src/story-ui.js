import { createCuriousBubble, createVoiceButton, createNextButton, imageAsset } from './components.js';
import { getStoryStep, storyScenes, storyText, nextStoryStep } from './story-flow.js';

const node=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;};
function art(file,w,h,cls){return imageAsset(file,w,h,cls);}
function paper(text,{white=false,top=187,intro=false}={}){
  const wrap=node('div','story-prompt'+(intro?' story-prompt-intro':''));wrap.style.top=`${top}px`;
  wrap.append(art(white?'c0caf.png':'48953.png',769,307,'story-prompt-paper'),node('p','',text));return wrap;
}
function overlay(text,{tv=false,onClose}={}){
  const cover=node('div','story-overlay'+(tv?' story-tv-overlay':''));
  const sheet=node(onClose?'button':'div','story-overlay-sheet');if(onClose){sheet.type='button';sheet.setAttribute('aria-label','Dismiss message');sheet.onclick=onClose;}
  sheet.append(art(tv?'f1d7c.svg':'0ca29.svg',tv?1220:824,521,'story-overlay-paper'),node('p','',text));cover.append(sheet);return cover;
}
export function renderStoryIPad(target,story,name,actions){
  const step=getStoryStep(story.step);target.classList.add('story-ipad');target.dataset.nodeId=step.node;
  if(step.kind==='choice'){
    const bubble=createCuriousBubble({variant:'long',lines:[storyText('Kylie is ready, how do you want to start your story?',name)]});bubble.classList.add('story-choice-bubble');target.append(bubble);
    const cards=node('div','story-paths');
    for(const [title,description,action]of [['Give me an idea!',"We'll give you an idea (What if question) to begin with.",actions.start],['I have my own idea!','Start with your very own idea.',()=>{target.append(overlay('Oops Sorry,\nwe don’t offer this option yet..',{onClose:()=>actions.refresh()}));}]]){
      const b=node('button','story-path');b.type='button';b.append(node('strong','',title),node('span','',description));b.onclick=action;cards.append(b);
    }target.append(cards);return;
  }
  const reveal=step.kind==='reveal';
  // Reuse the actual last question beneath the loading overlay, rather than the copied placeholder in Figma.
  const setback=step.id==='story-setback';
  const question=setback?getStoryStep('story-wave'):reveal?actions.previousQuestion():step;
  const top=step.kind==='intro'?222:(step.advanced&&step.kind==='narration')||setback?266:['story-see','story-why'].includes(question?.id)?222:187;
  if(step.advanced||setback)target.append(node('p','story-advanced','Advance Question'));
  if(question?.prompt)target.append(paper(storyText(question.prompt,name),{top,intro:step.kind==='intro',white:step.kind==='intro'}));
  if(question?.kind==='question'){
    const answer=story.answers[question.id];
    if(answer)target.dataset.nodeId=question.answerNode||question.node;
    const transcript=node('p','story-answer');transcript.setAttribute('aria-label','Live transcript');transcript.setAttribute('aria-live','off');
    const input=node('textarea','story-answer story-answer-input');input.hidden=true;input.maxLength=300;input.rows=2;input.placeholder='Type your answer…';input.setAttribute('aria-label','Your answer');input.addEventListener('input',()=>actions.editAnswer(input.value));
    const status=node('p','story-speech-status');status.setAttribute('role','status');
    target.append(transcript,input,status);target.dataset.questionId=question.id;
    const area=node('div','story-answer-controls');
    const spacer=node('span','story-control-spacer');spacer.setAttribute('aria-hidden','true');
    const voice=createVoiceButton({state:reveal?'loading':story.mic,onClick:actions.voice});
    target.storyVoice=voice;
    voice.button.setAttribute('aria-label',story.mic==='listening'?'Stop listening':'Start listening');
    voice.button.disabled=reveal||story.mic==='loading';
    const next=createNextButton({disabled:reveal||!answer||story.mic!=='idle',onClick:actions.next});next.setAttribute('aria-label','Confirm answer and continue');
    area.append(spacer,voice.element,next);target.append(area);
    if(!reveal){const type=node('button','story-type-instead','Type instead');type.type='button';type.onclick=()=>{actions.typeInstead();input.hidden=false;transcript.hidden=true;input.focus();};target.append(type);}
    updateStorySpeech(target,story,actions.speechState());
  }else if(!reveal){
    const next=createNextButton({onClick:actions.next});next.classList.add('story-card-next');next.setAttribute('aria-label','Continue story');target.append(next);
  }
  if(setback){if(story.tvMode==='scene'){const next=createNextButton({onClick:actions.next});next.classList.add('story-card-next');next.setAttribute('aria-label','Continue story');target.append(next);}return;}
  if(reveal){
    const ready=story.tvMode==='scene';
    const cover=overlay(ready?'Look at your TV!':'Look at your TV!\nWe’re creating image for you.');
    cover.setAttribute('aria-busy',String(!ready));
    if(!ready){const loading=createVoiceButton({state:'loading'});loading.element.classList.add('story-loading-dots');cover.querySelector('.story-overlay-sheet').append(loading.element);}
    if(ready&&nextStoryStep(story)!==story.step){const next=createNextButton({onClick:actions.next});next.classList.add('story-reveal-next');next.setAttribute('aria-label','Continue on iPad');cover.append(next);}
    if(ready&&step.id==='story-ending')cover.querySelector('p').textContent='Your story is ready!\nLook at your TV!';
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

function progress(stage){
  const path=node('ol','story-path-progress');path.setAttribute('aria-label','Story progress');
  const track=node('div','story-progress-track'),fill=node('div','story-progress-fill');fill.style.width=`${stage*165}px`;fill.append(art('8d312.png',660,20,''));path.append(track,fill);
  const inactive=['','77288.svg','dc389.svg','9ad17.svg','2adf7.svg'];
  const icons=['f061a.svg','b84a9.svg','d87d0.svg'];
  ['What if','Try','What happened','The end','My book'].forEach((label,i)=>{
    const item=node('li','story-progress-step');item.style.left=`${16+i*165}px`;item.dataset.status=i<stage?'complete':i===stage?'active':'future';
    if(i===stage)item.setAttribute('aria-current','step');
    if(i>stage)item.append(art(inactive[i],i===4?124:108,i===4?124:108,'story-progress-inactive'));
    else{
      if(i===3&&i===stage)item.append(art('9ad17.svg',108,108,'story-progress-inactive'));
      else item.append(art(i<stage?'19728.png':'91cff.png',84,84,'story-progress-circle'),art(i<stage?'3d49a.svg':icons[i]||'d87d0.svg',30,30,'story-progress-icon'));
      if(i===stage)for(const [x,y,file]of [[0,10,'cae3c.svg'],[86,2,'e8d62.svg'],[4,84,'e8d62.svg'],[84,82,'cae3c.svg']]){const star=art(file,22,22,'story-progress-star');star.style.left=`${x}px`;star.style.top=`${y}px`;item.append(star);}
    }
    item.append(node('span','',label));path.append(item);
  });return path;
}
export function renderStoryTV(story,name,character){
  const frame=node('div','story-tv');frame.dataset.storyStep=story.step;
  const scene=storyScenes[story.tvScene];
  if(scene){
    frame.dataset.nodeId=scene.node;frame.append(progress(scene.stage));
    const page=node('div','story-scene-page'),holes=node('div','story-scene-holes');for(let i=0;i<14;i++)holes.append(node('i'));
    const image=art(scene.image,1360,680,'story-scene-image');image.alt=`Story scene: ${storyText(scene.caption,name).replaceAll('\n',' ')}`;if(scene.faded)image.style.opacity='.2';
    page.append(holes,image);frame.append(page);
    for(const side of ['left','right','top','bottom'])frame.append(node('div',`story-scene-fade story-fade-${side}`));
    const long=story.tvScene===0;const caption=node('div','story-scene-caption'+(long?' story-caption-long':''));caption.append(art(long?'04c6b.svg':'99403.svg',1220,long?202:116,'story-caption-paper'),node('p','',storyText(scene.caption,name)));frame.append(caption);
  }else{
    const bg=art('c6841.png',2053,1540,'story-tv-start-background');frame.append(bg);
    if(character){const hero=node('img','story-tv-character');hero.src=character;hero.alt=name||'Your character';frame.append(hero);}
    else{const hero=art('ca973.png',500,459,'story-tv-sample-character');hero.alt=name||'Kylie';frame.append(hero);}
  }
  if(story.tvMode==='question'||story.tvMode==='ipad')frame.append(overlay(scene?'Answer questions on your iPad!':'Look at your iPad!',{tv:true}));
  // During generation hold the last approved image. Only scene-ready switches the image and caption.
  return frame;
}
