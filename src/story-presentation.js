import {getStoryStep} from './story-flow.js';
// Gate against the current scene and cue, never an elapsed-time estimate.
export class StoryNarrationGate {
  enter(context){if(this.context===context)return;this.context=context;this.key='';this.complete=false;}
  request(cue){if(!cue)return;if(cue.key!==this.key){this.key=cue.key;this.complete=false;}}
  status(cue,status){if(cue?.key===this.key&&['loading','playing'].includes(status))this.complete=false;}
  finish(cue){if(!cue||cue.key!==this.key)return false;this.complete=true;return true;}
}
export function storyControlState(story,{readComplete=false,revealComplete=false,imageGenerating=false,status='ready'}={}){
  const step=getStoryStep(story.step),question=step?.kind==='question',reveal=step?.kind==='reveal';
  const automatic=step?.kind==='intro'||step?.kind==='narration'||reveal&&story.step!=='story-ending';
  const busy=step?.kind==='intro'||imageGenerating||!readComplete||reveal&&!(story.step==='story-ending'&&revealComplete);
  const waitingKind=imageGenerating?'image':question?'question':'story';
  return {status,readComplete,busy,waitingKind,micEnabled:!busy&&question&&readComplete&&story.mic!=='loading',showArrow:!busy&&readComplete&&!automatic&&(!reveal||revealComplete),canAdvance:!imageGenerating&&readComplete&&(question?!!story.answers[step.id]?.trim()&&story.mic==='idle':reveal?revealComplete:step?.kind!=='choice'),autoAdvance:!imageGenerating&&automatic&&readComplete&&(!reveal||revealComplete)};
}

// Leave a short reading pause after actual narration, and cancel stale navigation.
export class StoryContinuation {
  constructor({delay=800,setTimer=(fn,ms)=>setTimeout(fn,ms),clearTimer=id=>clearTimeout(id)}={}){Object.assign(this,{delay,setTimer,clearTimer});}
  update(context,ready,advance){
    if(!ready){this.cancel();return;}
    if(this.context===context)return;
    this.cancel();this.context=context;
    this.timer=this.setTimer(()=>{this.timer=null;advance();},this.delay);
  }
  cancel(){this.clearTimer(this.timer);this.timer=null;this.context='';}
}
