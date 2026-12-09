import test from 'node:test';
import assert from 'node:assert/strict';
import {newStory,enterStoryStep,revealStoryScene,storySteps} from '../src/story-flow.js';
import {storyMotionGroup,createStorySceneDriver} from '../src/story-scene-motion.js';
import {pilePose} from '../src/scene-reveal-motion.js';

function fakeMotion(){
 const calls=[];return {calls,calm:false,setQuestionNarration:status=>calls.push(['narration',status]),restoreQuestions:texts=>calls.push(['restore',texts]),async askQuestion(text,{onTextStart}){calls.push(['ask',text]);onTextStart();return true;},async markAnswered(){calls.push(['nod']);return true;},async pause(ms){calls.push(['pause',ms]);return true;},async startDrawing(){calls.push(['drawing']);return true;},async revealImage(src,lines){calls.push(['reveal',src,lines]);return true;},async settleImage(src,lines){calls.push(['settle',src,lines]);return true;},destroy(){calls.push(['destroy']);}};
}
test('each question belongs to its next image; the setback retains its separate narration cards',()=>{
 const groups=storySteps.filter(s=>s.kind==='question').map(s=>storyMotionGroup({step:s.id}).id);
 assert.deepEqual(groups,['story-setting','story-setting','story-attempt','story-attempt','story-reach','story-ending']);
 assert.equal(storyMotionGroup({step:'story-wave'}),null);assert.deepEqual(storyMotionGroup({step:'story-setback'}).questions,[]);
 assert.equal(pilePose(8),pilePose(4));assert.ok(pilePose(4).includes('translate(-136px, -96px)'));
});
test('repeated speech snapshots do not stack cards; a confirmed answer nods before the next question and never becomes TV text',async()=>{
 const motion=fakeMotion(),ready=[];const driver=createStorySceneDriver(motion,{onQuestionReady:id=>ready.push(id)});
 let story=enterStoryStep(newStory(),'story-see');driver.update(story);driver.update({...story,mic:'listening'});await driver.done;
 assert.equal(motion.calls.filter(c=>c[0]==='ask').length,1);
 story=enterStoryStep({...story,answers:{'story-see':'PRIVATE CHILD ANSWER'}},'story-why');driver.update(story);await driver.done;
 assert.deepEqual(motion.calls.slice(-3).map(c=>c[0]),['nod','pause','ask']);assert.equal(motion.calls.at(-2)[1],350);
 assert.equal(JSON.stringify(motion.calls).includes('PRIVATE CHILD ANSWER'),false);assert.deepEqual(ready,['story-see','story-why']);
 driver.destroy();
});
test('the last answer starts waiting; only image readiness turns the page, once per reveal',async()=>{
 const motion=fakeMotion(),driver=createStorySceneDriver(motion);let story=enterStoryStep(newStory(),'story-why');driver.update(story);await driver.done;
 story=enterStoryStep({...story,answers:{'story-why':'Rain'}},'story-setting');driver.update(story);await driver.done;
 assert.equal(motion.calls.at(-1)[0],'drawing');assert.equal(motion.calls.some(c=>c[0]==='reveal'),false);
 story=revealStoryScene(story);driver.update(story);driver.update({...story});await driver.done;
 assert.equal(motion.calls.filter(c=>c[0]==='reveal').length,1);assert.ok(motion.calls.at(-1)[1].endsWith('/Kylie1.png'));driver.destroy();
});
test('restoring a completed reveal skips the turn; cancellation discards queued work and stale text-ready callbacks',async()=>{
 const motion=fakeMotion(),ready=[];const driver=createStorySceneDriver(motion,{onQuestionReady:id=>ready.push(id)});
 const story=revealStoryScene(enterStoryStep(newStory(),'story-setting'));driver.update(story,{settled:true});await driver.done;
 assert.equal(motion.calls.some(c=>c[0]==='drawing'||c[0]==='reveal'),false);assert.equal(motion.calls.at(-1)[0],'settle');driver.destroy();
 const other=fakeMotion(),cancelled=createStorySceneDriver(other,{onQuestionReady:id=>ready.push(id)});cancelled.update(enterStoryStep(newStory(),'story-see'));cancelled.destroy();await cancelled.done;
 assert.equal(other.calls.some(c=>c[0]==='ask'),false);assert.deepEqual(ready,[]);
});

test('answer guidance waits for the current question voiceover to end and resets before the next question',async()=>{
 const motion=fakeMotion(),driver=createStorySceneDriver(motion);let story=enterStoryStep(newStory(),'story-see');
 driver.update(story);driver.setNarration('complete');assert.equal(motion.calls.some(c=>c[1]==='complete'),false);await driver.done;
 driver.setNarration('playing');assert.deepEqual(motion.calls.at(-1),['narration','playing']);
 driver.setNarration('complete');assert.deepEqual(motion.calls.at(-1),['narration','complete']);
 story=enterStoryStep({...story,answers:{'story-see':'Water'}},'story-why');driver.update(story);
 assert.deepEqual(motion.calls.at(-1),['narration','loading']);const count=motion.calls.length;driver.setNarration('complete');assert.equal(motion.calls.length,count);
 await driver.done;driver.setNarration('muted');assert.deepEqual(motion.calls.at(-1),['narration','muted']);
 driver.destroy();const ended=motion.calls.length;driver.setNarration('complete');assert.equal(motion.calls.length,ended);
});
