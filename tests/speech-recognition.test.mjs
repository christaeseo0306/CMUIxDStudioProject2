import test from 'node:test';
import assert from 'node:assert/strict';
import { LiveSpeechRecognition } from '../src/speech-recognition.js';
import { StoryController } from '../src/story-controller.js';
import { nextStoryStep, storySteps, storyText } from '../src/story-flow.js';

class Recognition {
  static instances=[];
  constructor(){Recognition.instances.push(this);}
  start(){this.started=true;}
  stop(){this.stopped=true;}
  abort(){this.aborted=true;}
  result(...parts){this.onresult?.({results:parts.map(([transcript,isFinal=false])=>Object.assign([{transcript}],{isFinal}))});}
  end(){this.onend?.();}
  error(error){this.onerror?.({error});}
}
const latest=()=>Recognition.instances.at(-1);
function controller({scriptedSpeech=false,name='Kylie'}={}){
  const saved=new Map(),storage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
  const changes=[],navigation=[];
  const value=new StoryController({storage,scriptedSpeech,name:()=>name,onChange:kind=>changes.push(kind),onNavigate:id=>navigation.push(id),speechFactory:callbacks=>new LiveSpeechRecognition({...callbacks,Recognition})});
  value.enter('story-see');return {value,saved,changes,navigation};
}
test('interim words appear immediately, are replaced by revisions, and combine with final segments without duplication',()=>{
  const updates=[],speech=new LiveSpeechRecognition({Recognition,onTranscript:value=>updates.push(value)});speech.start();const engine=latest();
  assert.equal(engine.lang,'en-US');assert.equal(engine.interimResults,true);assert.equal(engine.continuous,true);
  engine.result(['she']);assert.equal(updates.at(-1).text,'she');
  engine.result(['she was']);assert.equal(updates.at(-1).text,'she was');
  engine.result(['She was playing.',true],['Beside the']);assert.equal(updates.at(-1).text,'She was playing. Beside the');
  engine.result(['She was playing.',true],['Beside the sink.',true]);assert.equal(updates.at(-1).text,'She was playing. Beside the sink.');
  speech.cancel();
});
test('removed interim hypotheses are removed from the live text',()=>{
  let text;const speech=new LiveSpeechRecognition({Recognition,onTranscript:r=>text=r.text});speech.start();
  latest().result(['Hello.',true],['maybe']);latest().result(['Hello.',true]);assert.equal(text,'Hello.');speech.cancel();
});
test('stop keeps listening for the final result and ignores queued callbacks after cancellation',()=>{
  const finished=[],speech=new LiveSpeechRecognition({Recognition,onEnd:text=>finished.push(text)});speech.start();const engine=latest();
  engine.result(['she']);speech.stop();assert.equal(engine.stopped,true);assert.deepEqual(finished,[]);
  engine.result(['She was playing.',true]);const late=engine.onresult;engine.end();assert.deepEqual(finished,['She was playing.']);
  late({results:[Object.assign([{transcript:'wrong'}],{isFinal:true})]});assert.deepEqual(finished,['She was playing.']);
});
test('a browser that omits end still stops after three seconds with its latest interim words',t=>{
  t.mock.timers.enable({apis:['setTimeout']});let text;const speech=new LiveSpeechRecognition({Recognition,onEnd:value=>text=value});speech.start();latest().result(['she']);speech.stop();t.mock.timers.tick(3000);assert.equal(text,'she');assert.equal(latest().aborted,true);
});
test('unsupported browsers, blocked microphones, and startup failures show actionable errors',()=>{
  const errors=[];new LiveSpeechRecognition({Recognition:null,onError:message=>errors.push(message)}).start();assert.match(errors.at(-1),/type your answer/);
  const speech=new LiveSpeechRecognition({Recognition,onError:message=>errors.push(message)});speech.start();latest().error('not-allowed');assert.match(errors.at(-1),/access was blocked/);assert.equal(latest().aborted,true);
  class Broken extends Recognition {start(){throw Error('failed');}}
  new LiveSpeechRecognition({Recognition:Broken,onError:message=>errors.push(message)}).start();assert.match(errors.at(-1),/could not start/);
});
test('actual speech stays independent of the demo answer and persists only when speech finishes',()=>{
  const {value,saved,navigation}=controller();value.listen();latest().result(['she']);
  assert.equal(value.draft,'she');assert.equal(value.value.answers['story-see'],undefined);assert.equal(JSON.parse(saved.get('curio-story-demo')).answers['story-see'],undefined);
  value.next();assert.deepEqual(navigation,[]);latest().result(['she is waving at me',true]);latest().end();
  assert.equal(value.value.answers['story-see'],'she is waving at me');assert.equal(nextStoryStep(value.value),'story-why');assert.equal(value.value.step,'story-see');
});
test('Type instead retains partial words, stops the microphone, and supports an edited answer',()=>{
  const {value}=controller();value.listen();const engine=latest();engine.result(['she']);const late=engine.onresult;
  value.typeInstead();assert.equal(engine.aborted,true);assert.equal(value.value.answers['story-see'],'she');assert.equal(value.value.mic,'idle');
  value.editAnswer('she was on the moon');late({results:[[{transcript:'wrong'}]]});assert.equal(value.value.answers['story-see'],'she was on the moon');
  value.editAnswer('   ');assert.equal(nextStoryStep(value.value),'story-see');
});
test('a second microphone session appends new words, and navigation discards late speech',()=>{
  const {value}=controller();value.listen();latest().result(['she',true]);latest().end();value.listen();latest().result(['was playing']);assert.equal(value.draft,'she was playing');
  const late=latest().onresult;value.enter('story-why');late({results:[[{transcript:'wrong'}]]});assert.equal(value.value.answers['story-why'],undefined);assert.equal(value.draft,null);
});

test('WOZ keeps words literal until completion, then uses the preset for each question and current character name',()=>{
  const {value,saved}=controller({scriptedSpeech:true,name:'Milo'});
  for(const step of storySteps.filter(step=>step.kind==='question')){
    value.enter(step.id);value.listen();const engine=latest();
    engine.result(['she']);assert.equal(value.draft,'she');assert.equal(value.value.answers[step.id],undefined);
    engine.result(['she likes the moon',true]);assert.equal(value.draft,'she likes the moon');
    assert.equal(value.value.answers[step.id],undefined);
    value.listen();assert.equal(value.value.mic,'loading');assert.equal(engine.stopped,true);
    engine.end();
    assert.equal(value.value.mic,'idle');assert.equal(value.draft,null);
    assert.equal(value.value.answers[step.id],storyText(step.answer,'Milo'));
    assert.equal(JSON.parse(saved.get('curio-story-demo')).answers[step.id],storyText(step.answer,'Milo'));
    assert.notEqual(nextStoryStep(value.value),step.id);value.cancel();
  }
});
test('WOZ also maps a natural speech stop, and rerecording starts with fresh live words',()=>{
  const {value}=controller({scriptedSpeech:true});value.enter('story-why');value.listen();latest().result(['she']);latest().end();
  assert.equal(value.value.answers['story-why'],'The rain was pouring so much');
  value.listen();assert.equal(value.draft,'');latest().result(['she is here']);assert.equal(value.draft,'she is here');latest().end();
  assert.equal(value.value.answers['story-why'],'The rain was pouring so much');
});
test('WOZ silence and microphone errors never fill a preset answer',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {value}=controller({scriptedSpeech:true});value.listen();latest().end();assert.equal(value.value.mic,'listening');t.mock.timers.tick(250);latest().end();
  assert.equal(value.value.answers['story-see'],'');assert.match(value.speechMessage,/didn’t hear/);assert.equal(nextStoryStep(value.value),'story-see');
  value.listen();latest().error('not-allowed');assert.equal(value.value.answers['story-see'],'');assert.match(value.speechMessage,/blocked/);
  value.listen();latest().result(['partial words']);latest().error('network');assert.equal(value.value.answers['story-see'],'partial words');assert.match(value.speechMessage,/connection/);
  value.editAnswer('Keep this answer');value.listen();latest().end();t.mock.timers.tick(250);latest().end();assert.equal(value.value.answers['story-see'],'Keep this answer');
});
test('WOZ Type instead preserves the live draft and typing stays editable; canceled speech cannot fill another question',()=>{
  const {value}=controller({scriptedSpeech:true});value.listen();const engine=latest();engine.result(['she']);const late=engine.onend;
  value.typeInstead();value.editAnswer('My own typed answer');late();
  assert.equal(value.value.answers['story-see'],'My own typed answer');
  value.listen();latest().result(['unrelated']);const afterNavigation=latest().onend;
  value.enter('story-why');afterNavigation();assert.equal(value.value.answers['story-why'],undefined);assert.equal(value.value.answers['story-see'],'My own typed answer');
});

test('an empty service end during startup gets one bounded retry, without ending the child’s turn or accepting stale callbacks',t=>{
 t.mock.timers.enable({apis:['setTimeout']});const ends=[],updates=[];const speech=new LiveSpeechRecognition({Recognition,onEnd:text=>ends.push(text),onTranscript:r=>updates.push(r.text)});speech.start();const first=latest(),staleResult=first.onresult,staleEnd=first.onend;first.end();
 assert.deepEqual(ends,[]);t.mock.timers.tick(249);assert.equal(latest(),first);t.mock.timers.tick(1);const second=latest();assert.notEqual(second,first);assert.equal(second.started,true);
 staleResult({results:[Object.assign([{transcript:'wrong'}],{isFinal:true})]});staleEnd();assert.deepEqual(updates,[]);assert.deepEqual(ends,[]);
 second.result(['she is floating',true]);second.end();assert.deepEqual(ends,['she is floating']);assert.equal(second.aborted,undefined);speech.cancel();
});
test('empty startup retry never loops and permission failures are not retried',t=>{
 t.mock.timers.enable({apis:['setTimeout']});const ends=[],errors=[];const speech=new LiveSpeechRecognition({Recognition,onEnd:text=>ends.push(text),onError:error=>errors.push(error)});speech.start();latest().end();t.mock.timers.tick(250);latest().end();const count=Recognition.instances.length;t.mock.timers.tick(5000);assert.equal(Recognition.instances.length,count);assert.deepEqual(ends,['']);
 speech.start();latest().error('not-allowed');const afterError=Recognition.instances.length;t.mock.timers.tick(5000);assert.equal(Recognition.instances.length,afterError);assert.match(errors.at(-1),/blocked/);speech.cancel();
});
test('stop, navigation and hiding the app cancel a queued startup retry; normal silence is not restarted',t=>{
 t.mock.timers.enable({apis:['setTimeout']});let visible=true,now=0;const ends=[];const speech=new LiveSpeechRecognition({Recognition,onEnd:text=>ends.push(text),isVisible:()=>visible,now:()=>now});
 speech.start();latest().end();speech.stop();let count=Recognition.instances.length;t.mock.timers.tick(1000);assert.equal(Recognition.instances.length,count);assert.deepEqual(ends,['']);
 speech.start();latest().end();speech.cancel();count=Recognition.instances.length;t.mock.timers.tick(1000);assert.equal(Recognition.instances.length,count);
 speech.start();latest().end();visible=false;count=Recognition.instances.length;t.mock.timers.tick(1000);assert.equal(Recognition.instances.length,count);
 visible=true;speech.start();now=2000;latest().end();count=Recognition.instances.length;t.mock.timers.tick(1000);assert.equal(Recognition.instances.length,count);assert.deepEqual(ends,['','']);speech.cancel();
});

 test('a successful final spoken answer proceeds automatically; silence, errors and earlier questions do not',()=>{
  const {value,navigation}=controller();value.enter('story-result');value.listen();latest().result(['She jumps for joy',true]);latest().end();assert.deepEqual(navigation,['story-ending']);
  const bad=controller();bad.value.enter('story-result');bad.value.listen();latest().error('network');assert.deepEqual(bad.navigation,[]);
  bad.value.listen();bad.value.listen();latest().end();assert.deepEqual(bad.navigation,[]);
  bad.value.enter('story-boat');bad.value.listen();latest().result(['To the top',true]);latest().end();assert.deepEqual(bad.navigation,[]);
  bad.value.enter('story-result');bad.value.editAnswer('She jumps');assert.deepEqual(bad.navigation,[]);bad.value.commitAnswer();assert.deepEqual(bad.navigation,['story-ending']);value.leave();bad.value.leave();
 });
