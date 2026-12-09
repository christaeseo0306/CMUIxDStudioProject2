import {storySteps,getStoryStep,storyText,storySceneFor,storySceneImage} from './story-flow.js';
export function storyMotionGroup(story){
  const index=storySteps.findIndex(step=>step.id===story.step),step=storySteps[index];
  if(!step||!['question','reveal'].includes(step.kind))return null;
  const end=step.kind==='reveal'?index:storySteps.findIndex((item,i)=>i>index&&item.kind==='reveal');
  const start=storySteps.slice(0,end).findLastIndex(item=>item.kind==='reveal')+1;
  return {id:storySteps[end].id,questions:storySteps.slice(start,end).filter(item=>item.kind==='question')};
}

// Keep one visual controller alive through every question and the matching image.
// Snapshots may repeat while recording/playing; only confirmed step changes nod or stack.
export function createStorySceneDriver(motion,{name='Kylie',onQuestionReady=()=>{},onError=()=>{}}={}){
  let previous=null,sequence=Promise.resolve(),disposed=false,revealed='',initialized=false,readyQuestion='';
  const enqueue=task=>{sequence=sequence.then(()=>disposed?false:task()).catch(error=>{if(!disposed)onError(error);return false;});};
  function update(story,{settled=false}={}){
    const step=getStoryStep(story.step),group=storyMotionGroup(story);if(!group||disposed)return;
    const old=previous;previous=story;
    if(!initialized){
      const before=step.kind==='question'?group.questions.slice(0,group.questions.findIndex(item=>item.id===step.id)):group.questions;
      motion.restoreQuestions(before.map(item=>storyText(item.prompt,name)));initialized=true;
    }
    if(old?.step!==story.step){
      readyQuestion='';motion.setQuestionNarration('loading');
      const answered=getStoryStep(old?.step)?.kind==='question'&&!!story.answers[old.step]?.trim();
      if(answered)enqueue(async()=>{if(!await motion.markAnswered()||disposed)return false;return motion.calm?true:motion.pause(350);});
      if(step.kind==='question')enqueue(()=>motion.askQuestion(storyText(step.prompt,name),{onTextStart:()=>{if(!disposed&&previous.step===step.id){readyQuestion=step.id;onQuestionReady(step.id);}}}));
      else if(!settled)enqueue(()=>motion.startDrawing());
    }
    if(step.kind==='reveal'&&story.tvMode==='scene'&&story.revealId!==revealed){
      revealed=story.revealId;
      const scene=storySceneFor(story),file=storySceneImage(scene,story),src=file?new URL(`../assets/figma/${file}`,import.meta.url).href:null;
      // An unavailable illustration remains a waiting page, never a broken page turn.
      if(!src){onError(Error('Story illustration is unavailable.'));return;}
      enqueue(()=>settled?motion.settleImage(src,storyText(scene.caption,name).split('\n')):motion.revealImage(src,storyText(scene.caption,name).split('\n')));
    }
  }
  return {update,setNarration(status){if(!disposed&&readyQuestion===previous?.step&&getStoryStep(previous?.step)?.kind==='question')motion.setQuestionNarration(status);},get done(){return sequence;},destroy(){disposed=true;motion.destroy();}};
}
