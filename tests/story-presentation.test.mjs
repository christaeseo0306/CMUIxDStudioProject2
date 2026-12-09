import test from 'node:test';import assert from 'node:assert/strict';
import {StoryNarrationGate,StoryContinuation,storyControlState} from '../src/story-presentation.js';
import {newStory,enterStoryStep,revealStoryScene} from '../src/story-flow.js';
import {StoryController} from '../src/story-controller.js';
import {voiceoverCue} from '../src/voiceover-script.js';
test('the microphone and next arrow wait for actual current-question narration; an answer is still required',()=>{
 const story=enterStoryStep(newStory(),'story-see'),gate=new StoryNarrationGate();gate.enter('question-1');gate.request({key:'question-1'});
 let state=storyControlState(story,{readComplete:gate.complete});assert.equal(state.micEnabled,false);assert.equal(state.showArrow,false);
 assert.equal(gate.finish({key:'old-question'}),false);assert.equal(gate.complete,false);
 gate.finish({key:'question-1'});state=storyControlState(story,{readComplete:gate.complete});assert.equal(state.micEnabled,true);assert.equal(state.showArrow,true);assert.equal(state.canAdvance,false);
 story.answers['story-see']='Floating';assert.equal(storyControlState(story,{readComplete:gate.complete}).canAdvance,true);
 gate.status({key:'question-1'},'playing');assert.equal(gate.complete,false);gate.enter('question-2');assert.equal(gate.finish({key:'question-1'}),false);
});
test('the setback retains both narration cards, reveals its illustration, and reads its matching saved caption',()=>{
 let story=enterStoryStep(newStory(),'story-wave');assert.equal(storyControlState(story,{readComplete:true}).autoAdvance,true);
 story=revealStoryScene(enterStoryStep(story,'story-setback'));
 assert.equal(story.tvScene,4);assert.equal(voiceoverCue({screen:story.step,name:'Kylie',story}).id,'book-setback');
 assert.equal(storyControlState(story,{readComplete:true,revealComplete:false}).autoAdvance,false);
 assert.equal(storyControlState(story,{readComplete:true,revealComplete:true}).autoAdvance,true);
});
test('continuation pauses after actual completion, never queues twice, and cancels on replay or navigation',()=>{
 const timers=new Map();let id=0,advances=0;const continuation=new StoryContinuation({setTimer:(fn,ms)=>{timers.set(++id,{fn,ms});return id;},clearTimer:id=>timers.delete(id)});
 continuation.update('scene-a',false,()=>advances++);assert.equal(timers.size,0);
 continuation.update('scene-a',true,()=>advances++);continuation.update('scene-a',true,()=>advances++);assert.equal(timers.size,1);assert.equal(timers.get(id).ms,800);
 continuation.update('scene-a',false,()=>advances++);assert.equal(timers.size,0);assert.equal(advances,0);
 continuation.update('scene-b',true,()=>advances++);const pending=timers.get(id);timers.delete(id);pending.fn();assert.equal(advances,1);
 continuation.update('scene-c',true,()=>advances++);continuation.cancel();assert.equal(timers.size,0);
});
test('scene continuation requires both image completion and narration; the final scene automatically creates the book',()=>{
 const story=revealStoryScene(enterStoryStep(newStory(),'story-setting'));
 const generating=storyControlState(story,{imageGenerating:true});assert.equal(generating.busy,true);assert.equal(generating.micEnabled,false);assert.equal(generating.showArrow,false);
 assert.equal(storyControlState(story,{readComplete:true,revealComplete:false}).autoAdvance,false);
 assert.equal(storyControlState(story,{readComplete:false,revealComplete:true}).autoAdvance,false);
 assert.equal(storyControlState(story,{readComplete:true,revealComplete:true}).autoAdvance,true);
 const end=revealStoryScene(enterStoryStep(story,'story-ending'));const state=storyControlState(end,{readComplete:true,revealComplete:true});assert.equal(state.autoAdvance,true);assert.equal(state.canAdvance,true);assert.equal(state.showArrow,false);
});
test('controller cannot start speech or fill a scripted answer before the narration gate opens',()=>{
 let ready=false,starts=0;const controller=new StoryController({storage:{getItem:()=>null,setItem(){}},name:()=> 'Kylie',onChange(){},onNavigate(){},canListen:()=>ready,speechFactory:()=>({start(){starts++;},stop(){},cancel(){}})});
 controller.enter('story-see');controller.listen();controller.fillAnswer();assert.equal(starts,0);assert.equal(controller.value.mic,'idle');
 ready=true;controller.listen();assert.equal(starts,1);assert.equal(controller.value.mic,'listening');controller.leave();
});

test('waiting screen covers question narration and image generation, then returns to the appropriate controls',()=>{
 const question=enterStoryStep(newStory(),'story-see');
 const speaking=storyControlState(question,{readComplete:false,status:'playing'});assert.equal(speaking.busy,true);assert.equal(speaking.waitingKind,'question');assert.equal(speaking.micEnabled,false);
 const ready=storyControlState(question,{readComplete:true});assert.equal(ready.busy,false);assert.equal(ready.micEnabled,true);assert.equal(ready.showArrow,true);assert.equal(ready.canAdvance,false);
 const scene=enterStoryStep(question,'story-setting');const drawing=storyControlState(scene,{imageGenerating:true,readComplete:true,revealComplete:true});assert.equal(drawing.busy,true);assert.equal(drawing.waitingKind,'image');assert.equal(drawing.micEnabled,false);assert.equal(drawing.showArrow,false);assert.equal(drawing.autoAdvance,false);
 const caption=storyControlState(scene,{readComplete:false,revealComplete:true});assert.equal(caption.busy,true);assert.equal(caption.waitingKind,'story');
 const end=enterStoryStep(question,'story-ending');const finished=storyControlState(end,{readComplete:true,revealComplete:true});assert.equal(finished.busy,true);assert.equal(finished.canAdvance,true);assert.equal(finished.showArrow,false);
});

test('a completed image can continue automatically while the iPad keeps its waiting artwork on screen',()=>{
 let flags={readComplete:false,revealComplete:false};const destinations=[];
 const controller=new StoryController({storage:{getItem:()=>null,setItem(){}},name:()=> 'Kylie',onChange(){},onNavigate:id=>destinations.push(id),canProceed:()=>storyControlState(controller.value,flags).canAdvance,speechFactory:()=>({cancel(){}})});
 controller.value=revealStoryScene(enterStoryStep(newStory(),'story-setting'));controller.next();assert.deepEqual(destinations,[]);
 flags={readComplete:true,revealComplete:false};controller.next();assert.deepEqual(destinations,[]);
 flags={readComplete:true,revealComplete:true};assert.equal(storyControlState(controller.value,flags).busy,true);controller.next();assert.deepEqual(destinations,['story-action']);controller.leave();
});

test('adventure introduction advances to the first question only after actual narration and an 800 ms delay',t=>{
 t.mock.timers.enable({apis:['setTimeout']});const gate=new StoryNarrationGate(),destinations=[];gate.enter('intro');gate.request({key:'intro-voice'});
 const controller=new StoryController({storage:{getItem:()=>null,setItem(){}},name:()=> 'Kylie',onChange(){},onNavigate:id=>destinations.push(id),canProceed:()=>storyControlState(controller.value,{readComplete:gate.complete}).canAdvance,speechFactory:()=>({cancel(){}})});
 controller.enter('story-intro');const continuation=new StoryContinuation();const update=()=>continuation.update('intro',storyControlState(controller.value,{readComplete:gate.complete}).autoAdvance,()=>controller.next());
 update();t.mock.timers.tick(10000);assert.deepEqual(destinations,[]);assert.equal(gate.finish({key:'old-voice'}),false);update();t.mock.timers.tick(1000);assert.deepEqual(destinations,[]);
 gate.finish({key:'intro-voice'});const state=storyControlState(controller.value,{readComplete:gate.complete});assert.equal(state.showArrow,false);assert.equal(state.micEnabled,false);assert.equal(state.busy,true);update();update();
 t.mock.timers.tick(799);assert.deepEqual(destinations,[]);t.mock.timers.tick(1);assert.deepEqual(destinations,['story-see']);t.mock.timers.tick(3000);assert.equal(destinations.length,1);continuation.cancel();controller.leave();
});

test('the final scene automatically creates exactly one book after both narration and image finish',t=>{
 t.mock.timers.enable({apis:['setTimeout']});let flags={readComplete:false,revealComplete:false};
 const controller=new StoryController({storage:{getItem:()=>null,setItem(){}},name:()=> 'Kylie',onChange(){},onNavigate(){},canProceed:()=>storyControlState(controller.value,flags).canAdvance});
 controller.enter('story-ending');controller.reveal();const continuation=new StoryContinuation();
 const update=()=>continuation.update('ending',!controller.value.book&&storyControlState(controller.value,flags).autoAdvance,()=>controller.next());
 update();t.mock.timers.tick(1000);assert.equal(controller.value.book,null);
 flags.readComplete=true;update();t.mock.timers.tick(1000);assert.equal(controller.value.book,null);
 flags.revealComplete=true;update();update();t.mock.timers.tick(799);assert.equal(controller.value.book,null);t.mock.timers.tick(1);
 const book=controller.value.book;assert.equal(book.page,0);update();t.mock.timers.tick(2000);assert.equal(controller.value.book,book);controller.leave();
});
