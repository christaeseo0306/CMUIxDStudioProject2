import test from 'node:test';
import assert from 'node:assert/strict';
import { newStory, enterStoryStep, getStoryStep, nextStoryStep, revealStoryScene, storyText, isStory, storySteps, storyScenes, storySceneImage, sampleStoryImage, storyProgressStage } from '../src/story-flow.js';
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
  story=enterStoryStep(story,'story-retry');assert.equal(story.tvScene,4);assert.equal(story.tvMode,'question');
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

test('sample artwork is visible by default, preserves final artwork, and follows the session through replay and restart',()=>{
  const saved=new Map(),storage={getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)};
  const options={storage,name:()=> 'Kylie',onChange:()=>{},onNavigate:()=>{}};
  const controller=new StoryController(options);
  assert.equal(storySceneImage({image:null},controller.value),sampleStoryImage);
  controller.enter('story-setting');controller.reveal();
  const first=controller.value.revealId;
  assert.equal(storySceneImage({image:null},controller.value),sampleStoryImage);
  assert.equal(storySceneImage({image:'final.png'},controller.value),'final.png');
  controller.replayReveal();assert.notEqual(controller.value.revealId,first);
  const replay=controller.value.revealId;controller.setSampleArtwork(false);
  assert.notEqual(controller.value.revealId,replay);assert.equal(storySceneImage({image:null},controller.value),null);
  controller.setSampleArtwork(true);controller.restart();assert.equal(controller.value.sampleArtwork,true);
  assert.equal(new StoryController(options).value.sampleArtwork,true);
  assert.equal(isStory({...newStory(),sampleArtwork:'yes'}),false);
  assert.ok(storyScenes.every(scene=>typeof scene.image==='string'));controller.leave();
});

test('old blank-image sessions gain the sample and a fresh reveal without losing story progress',()=>{
  const old=revealStoryScene(enterStoryStep(newStory(),'story-setting'));
  old.sampleArtwork=false;delete old.artworkRevision;old.answers['story-why']='The rain was pouring so much';
  let saved=JSON.stringify(old);
  const options={storage:{getItem:()=>saved,setItem:(_,value)=>{saved=value;}},name:()=> 'Kylie',onChange:()=>{},onNavigate:()=>{}};
  const controller=new StoryController(options);
  assert.equal(controller.value.step,old.step);assert.deepEqual(controller.value.answers,old.answers);
  assert.equal(controller.value.sampleArtwork,true);assert.notEqual(controller.value.revealId,old.revealId);
  assert.equal(storySceneImage(storyScenes[0],old),'Kylie1.png');
  controller.setSampleArtwork(false);
  assert.equal(new StoryController(options).value.sampleArtwork,false);
  controller.leave();
});

test('question groups and TV reveals use the same four story stages, ending before Book Preview',()=>{
  const groups=[['story-see','story-why','story-setting'],['story-action','story-boat','story-attempt'],['story-uh-oh','story-wave','story-setback','story-retry','story-reach'],['story-result','story-ending']];
  for(const [stage,ids] of groups.entries())for(const step of ids)assert.equal(storyProgressStage({step}),stage,step);
  assert.deepEqual(storyScenes.map(scene=>scene.stage),[0,1,2,3]);
});
