import test from 'node:test';
import assert from 'node:assert/strict';
import { createOnboardingVideo, ONBOARDING_VIDEO_INTERVAL } from '../src/onboarding-video.js';

function fixture() {
  const visibility = new EventTarget();visibility.hidden = false;
  const video = new EventTarget();video.paused = true;video.currentTime = 0;video.calls = 0;
  video.pause = () => { video.paused = true; };
  video.play = () => { video.calls++;video.paused = false;video.dispatchEvent(new Event('playing'));return Promise.resolve(); };
  let now = 0, id = 0;const tasks = new Map(),shown = [];
  const clock = { setTimeout(fn,delay) { tasks.set(++id,{fn,time:now+delay});return id; }, clearTimeout(id) { tasks.delete(id); } };
  const advance = ms => { now+=ms;for(const [id,task] of [...tasks]) if(task.time<=now) { tasks.delete(id);task.fn(); } };
  const controller=createOnboardingVideo(video,{showVideo:value=>shown.push(value),clock,visibility});
  return { video,visibility,advance,shown,tasks,controller };
}

test('TV keeps its logo for five minutes, plays once, and restores the logo after the clip',()=>{
  const f=fixture();assert.equal(ONBOARDING_VIDEO_INTERVAL,300000);
  f.advance(299999);assert.equal(f.video.calls,0);assert.deepEqual(f.shown,[false]);
  f.advance(1);assert.equal(f.video.calls,1);assert.equal(f.shown.at(-1),true);
  f.video.currentTime=3;f.video.dispatchEvent(new Event('ended'));
  assert.equal(f.shown.at(-1),false);assert.equal(f.video.currentTime,0);
  f.advance(300000);assert.equal(f.video.calls,2);
  f.controller.destroy();assert.equal(f.tasks.size,0);assert.equal(f.video.paused,true);
  f.advance(300000);assert.equal(f.video.calls,2);
});

test('overlapping playback, hidden TV tabs, and leaving onboarding cannot keep the clip running',()=>{
  const f=fixture();f.advance(300000);f.advance(300000);assert.equal(f.video.calls,1);
  f.visibility.hidden=true;f.visibility.dispatchEvent(new Event('visibilitychange'));
  assert.equal(f.video.paused,true);assert.equal(f.shown.at(-1),false);assert.equal(f.tasks.size,0);
  f.advance(300000);assert.equal(f.video.calls,1);
  f.visibility.hidden=false;f.visibility.dispatchEvent(new Event('visibilitychange'));
  f.advance(299999);assert.equal(f.video.calls,1);f.advance(1);assert.equal(f.video.calls,2);
  f.controller.destroy();f.video.dispatchEvent(new Event('playing'));assert.equal(f.shown.at(-1),false);
});

test('failed playback falls back to the logo and late rejection cannot change a removed scene',async()=>{
  const f=fixture();let reject;
  f.video.play=()=>{f.video.calls++;return new Promise((_,no)=>{reject=no;});};
  f.advance(300000);reject(Error('Blocked'));await Promise.resolve();assert.equal(f.shown.at(-1),false);
  f.advance(300000);assert.equal(f.video.calls,2);f.controller.destroy();const calls=f.shown.length;
  reject(Error('Removed'));await Promise.resolve();assert.equal(f.shown.length,calls);assert.equal(f.tasks.size,0);
});
