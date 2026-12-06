import { newStory, isStory, getStoryStep, storySteps, storyText, enterStoryStep, nextStoryStep, revealStoryScene } from './story-flow.js';

export class StoryController {
  constructor({onChange,onNavigate,name,storage=globalThis.sessionStorage}){
    this.onChange=onChange;this.onNavigate=onNavigate;this.name=name;this.storage=storage;this.value=newStory();
    try{const saved=JSON.parse(storage.getItem('curio-story-demo'));if(isStory(saved))this.value={...saved,mic:'idle'};}catch{}
  }
  cancel(){clearTimeout(this.timer);this.generation=(this.generation||0)+1;}
  save(){try{this.storage.setItem('curio-story-demo',JSON.stringify(this.value));}catch{}}
  changed(){this.save();this.onChange();}
  schedule(fn,delay){const generation=this.generation;this.timer=setTimeout(()=>{if(generation===this.generation)fn();},delay);}
  enter(id,{resume=false}={}){
    this.cancel();
    if(!(resume&&id===this.value.step))this.value=enterStoryStep(this.value,id);
    this.save();
    if(getStoryStep(id)?.kind==='reveal'&&this.value.tvMode!=='scene')this.schedule(()=>this.reveal(),2000);
  }
  leave(){this.cancel();this.value.mic='idle';this.save();}
  restart(){this.cancel();this.value=newStory();this.save();}
  next(){const id=nextStoryStep(this.value);if(id!==this.value.step)this.onNavigate(id);}
  listen(){
    if(getStoryStep(this.value.step)?.kind!=='question'||this.value.mic==='loading')return;
    if(this.value.mic==='listening'){this.fillAnswer();return;}
    this.cancel();this.value.mic='listening';this.changed();this.schedule(()=>this.fillAnswer(),1800);
  }
  fillAnswer(){
    const step=getStoryStep(this.value.step);if(step?.kind!=='question')return;
    this.cancel();this.value.mic='loading';this.changed();
    this.schedule(()=>{this.value.answers[step.id]=storyText(step.answer,this.name());this.value.mic='idle';this.changed();},450);
  }
  reveal(){this.cancel();this.value=revealStoryScene(this.value);this.changed();}
  previousQuestion(){const index=storySteps.findIndex(s=>s.id===this.value.step);return storySteps.slice(0,index).filter(s=>s.kind==='question').at(-1);}
}
