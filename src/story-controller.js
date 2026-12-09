import { STORY_REVISION, STORY_ARTWORK_REVISION, newStory, isStory, getStoryStep, storySteps, storyText, enterStoryStep, nextStoryStep, revealStoryScene } from './story-flow.js';
import { LiveSpeechRecognition } from './speech-recognition.js';
import { createBook, turnBook, reopenBook } from './book-flow.js';

export class StoryController {
  constructor({onChange,onNavigate,name,scriptedSpeech=false,canProceed=()=>true,canListen=()=>true,canAdvanceBook=()=>true,storage=globalThis.sessionStorage,speechFactory=callbacks=>new LiveSpeechRecognition(callbacks)}){
    this.onChange=onChange;this.onNavigate=onNavigate;this.name=name;this.canProceed=canProceed;this.canListen=canListen;this.canAdvanceBook=canAdvanceBook;this.scriptedSpeech=scriptedSpeech;this.storage=storage;this.value=newStory();
    try{const saved=JSON.parse(storage.getItem('curio-story-demo'));if(isStory(saved)&&saved.revision===STORY_REVISION)this.value={...saved,mic:'idle'};}catch{}
    // Upgrade the former opt-in setting without losing the participant’s story answers.
    if(this.value.artworkRevision!==STORY_ARTWORK_REVISION){
      this.value={...this.value,artworkRevision:STORY_ARTWORK_REVISION,sampleArtwork:true};
      if(getStoryStep(this.value.step)?.kind==='reveal'&&this.value.tvMode==='scene')this.value.revealId=crypto.randomUUID();
    }
    this.draft=null;this.speechMessage='';
    this.speech=speechFactory({onState:state=>{if(this.value.mic==='listening'){this.speechMessage=state==='starting'?'Starting microphone…':'Listening… tap the mic when you’re done.';this.changed('transcript');}},onTranscript:result=>this.transcript(result.text),onEnd:text=>this.finishSpeech(text),onError:(message,text)=>this.finishSpeech(text,message)});
  }
  cancel(){clearTimeout(this.timer);this.generation=(this.generation||0)+1;this.speech.cancel();}
  save(){try{this.storage.setItem('curio-story-demo',JSON.stringify(this.value));}catch{}}
  changed(kind){if(kind!=='transcript')this.save();this.onChange(kind);}
  schedule(fn,delay){const generation=this.generation;this.timer=setTimeout(()=>{if(generation===this.generation)fn();},delay);}
  enter(id,{resume=false}={}){
    this.cancel();
    this.draft=null;this.speechMessage='';
    if(!(resume&&id===this.value.step))this.value=enterStoryStep(this.value,id);
    this.save();
    if(getStoryStep(id)?.kind==='reveal'&&this.value.tvMode!=='scene')this.schedule(()=>this.reveal(),2000);
  }
  leave(){this.cancel();this.draft=null;this.speechMessage='';this.value.mic='idle';this.save();}
  restart(){this.cancel();this.draft=null;this.speechMessage='';this.value={...newStory(),sampleArtwork:this.value.sampleArtwork===true};this.save();}
  setSampleArtwork(enabled){
    if(this.value.mic!=='idle')return;
    const value=enabled===true;if(value===this.value.sampleArtwork)return;
    this.value.sampleArtwork=value;
    if(getStoryStep(this.value.step)?.kind==='reveal'&&this.value.tvMode==='scene')this.value.revealId=crypto.randomUUID();
    this.changed();
  }
  replayReveal(){
    if(getStoryStep(this.value.step)?.kind!=='reveal'||this.value.tvMode!=='scene')return;
    this.value.revealId=crypto.randomUUID();this.changed();
  }
  startBook({preview=false}={}){
    if(this.value.step!=='story-ending'||(!preview&&(this.value.book||!this.canProceed())))return;
    this.cancel();this.value=revealStoryScene(this.value);this.value.book=createBook();this.value.revealId=this.value.book.turnId;this.changed();
  }
  turnBook(direction){if(!this.value.book||(direction===1&&!this.canAdvanceBook()))return;const book=turnBook(this.value.book,direction);if(book===this.value.book)return;this.value.book=book;this.changed();}
  reopenBook(){if(!this.value.book||!this.canAdvanceBook())return;this.value.book=reopenBook(this.value.book);this.changed();}
  next(){if(!this.canProceed())return;if(this.value.step==='story-ending'){this.startBook();return;}const id=nextStoryStep(this.value);if(id!==this.value.step)this.onNavigate(id);}
  listen(){
    if(getStoryStep(this.value.step)?.kind!=='question'||this.value.mic==='loading'||this.value.mic==='idle'&&!this.canListen())return;
    if(this.value.mic==='listening'){this.value.mic='loading';this.speechMessage='Finishing…';this.changed();this.speech.stop();return;}
    this.cancel();this.previousAnswer=(this.value.answers[this.value.step]||'').trim();this.prefix=this.scriptedSpeech?'':this.previousAnswer;this.draft=this.prefix;this.speechMessage='Starting microphone…';this.value.mic='listening';this.changed();this.speech.start();
  }
  transcript(text){
    if(!['listening','loading'].includes(this.value.mic))return;
    this.draft=[this.prefix,text].filter(Boolean).join(' ');
    this.changed('transcript');
    if(this.draft.length>300){this.value.mic='loading';this.speechMessage='Finishing…';this.changed();this.speech.stop();}
  }
  finishSpeech(text='',error=''){
    if(!['listening','loading'].includes(this.value.mic))return;
    const spoken=text.trim(),step=getStoryStep(this.value.step);
    const transcript=[this.prefix,spoken].filter(Boolean).join(' ').trim();
    // Keep interim speech literal; only a successful completion follows the WOZ script.
    const preset=this.scriptedSpeech&&!error&&spoken&&step?.kind==='question'?storyText(step.answer,this.name()):null;
    const answer=preset??(transcript||this.previousAnswer||'');
    this.draft=null;this.value.answers[this.value.step]=answer.slice(0,300);this.value.mic='idle';
    this.speechMessage=error||(!spoken?'I didn’t hear any words. Tap the microphone and try again.':answer.length>300?'Answer limit reached (300 characters). Review or edit your answer.':'Review your answer, then tap Next.');
    this.changed();
    if(!error&&spoken)this.commitAnswer();
  }
  commitAnswer(){
    const lastQuestion=storySteps.findLast(step=>step.kind==='question');
    if(this.value.step===lastQuestion.id&&this.value.mic==='idle'&&this.value.answers[lastQuestion.id]?.trim())this.next();
  }
  editAnswer(text){
    if(this.value.mic!=='idle')return;
    this.value.answers[this.value.step]=text.slice(0,300);this.speechMessage='';this.save();this.changed('transcript');
  }
  typeInstead(){
    const text=this.draft??this.value.answers[this.value.step]??'';
    this.cancel();this.draft=null;this.value.mic='idle';this.value.answers[this.value.step]=text.slice(0,300);this.speechMessage='';this.changed('transcript');this.save();
  }
  fillAnswer(){
    const step=getStoryStep(this.value.step);if(step?.kind!=='question'||!this.canListen())return;
    this.cancel();this.draft=null;this.speechMessage='';this.value.mic='loading';this.changed();
    this.schedule(()=>{this.value.answers[step.id]=storyText(step.answer,this.name());this.value.mic='idle';this.changed();},450);
  }
  reveal(){this.cancel();this.value=revealStoryScene(this.value);this.changed();}
  previousQuestion(){const index=storySteps.findIndex(s=>s.id===this.value.step);return storySteps.slice(0,index).filter(s=>s.kind==='question').at(-1);}
}
