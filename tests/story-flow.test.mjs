import test from 'node:test';
import assert from 'node:assert/strict';
import { newStory, enterStoryStep, getStoryStep, nextStoryStep, revealStoryScene, storyText, isStory, storySteps } from '../src/story-flow.js';
import { StoryController } from '../src/story-controller.js';

test('the full Figma story waits for each answer and each TV reveal, including the retry loop',()=>{
  let story=newStory();
  assert.equal(nextStoryStep(story),'story-choice');
  story=enterStoryStep(story,'story-intro');
  const visited=[];
  for(let n=0;n<30;n++){
    const step=getStoryStep(story.step);visited.push(step.id);
    if(step.kind==='question'){
      assert.equal(nextStoryStep(story),step.id);
      story.answers[step.id]=storyText(step.answer,'Milo');
    }
    if(step.kind==='reveal'){
      const previous=story.tvScene;
      assert.equal(nextStoryStep(story),step.id);
      assert.notEqual(previous,step.scene);
      story=revealStoryScene(story);
      assert.equal(story.tvScene,step.scene);assert.equal(story.tvMode,'scene');
    }
    assert.ok(isStory(story));
    const next=nextStoryStep(story);if(next===story.step)break;
    story=enterStoryStep(story,next);
  }
  assert.deepEqual(visited,storySteps.slice(1).map(step=>step.id));
  assert.equal(story.tvScene,3);assert.equal(Object.keys(story.answers).length,6);
  assert.ok(Object.values(story.answers).every(text=>!text.includes('Kylie')));
});
test('back navigation removes future TV scenes and keeps confirmed answers',()=>{
  let story=enterStoryStep(newStory(),'story-ending');story=revealStoryScene(story);
  story.answers['story-see']='A friend';story=enterStoryStep(story,'story-why');
  assert.equal(story.tvScene,-1);assert.equal(story.tvMode,'ipad');assert.equal(story.answers['story-see'],'A friend');
  story=enterStoryStep(story,'story-retry');assert.equal(story.tvScene,1);assert.equal(story.tvMode,'question');
});
test('leaving a question cancels a late scripted answer; reload resumes the revealed scene',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const saved=new Map(),storage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
  let changes=0;const options={storage,name:()=> 'Kylie',onChange:()=>changes++,onNavigate:()=>{}};
  const controller=new StoryController(options);controller.enter('story-see');controller.fillAnswer();
  controller.enter('story-why');t.mock.timers.tick(3000);
  assert.equal(controller.value.answers['story-see'],undefined);assert.equal(changes,1);
  controller.enter('story-setting');t.mock.timers.tick(2000);assert.equal(controller.value.tvScene,0);
  const restored=new StoryController(options);restored.enter('story-setting',{resume:true});
  assert.equal(restored.value.tvMode,'scene');assert.equal(restored.value.tvScene,0);
});

test('a reveal has a unique stable ID and the next question waits for the TV completion gate',()=>{
  let story=revealStoryScene(enterStoryStep(newStory(),'story-setting'));
  const id=story.revealId;assert.ok(id);assert.equal(revealStoryScene(story).revealId,id);
  story=revealStoryScene(enterStoryStep(story,'story-setting'));assert.notEqual(story.revealId,id);
  let ready=false;const navigation=[];
  const controller=new StoryController({name:()=> 'Kylie',storage:{getItem:()=>null,setItem:()=>{}},onChange:()=>{},onNavigate:id=>navigation.push(id),canProceed:()=>ready});
  controller.enter('story-setting');controller.reveal();controller.next();assert.deepEqual(navigation,[]);
  ready=true;controller.next();assert.deepEqual(navigation,['story-action']);controller.leave();
});

test('a previous storyline is discarded while the current revision resumes',()=>{
  const old={...newStory(),revision:'rescue-v1',step:'story-why',answers:{'story-see':'She saw her friend'}};
  const options={name:()=> 'Kylie',onChange:()=>{},onNavigate:()=>{},storage:{getItem:()=>JSON.stringify(old),setItem:()=>{}}};
  const fresh=new StoryController(options);assert.equal(fresh.value.step,'story-choice');assert.deepEqual(fresh.value.answers,{});
  delete old.revision;assert.equal(new StoryController(options).value.step,'story-choice');
  old.revision=newStory().revision;assert.equal(new StoryController(options).value.step,'story-why');
});
