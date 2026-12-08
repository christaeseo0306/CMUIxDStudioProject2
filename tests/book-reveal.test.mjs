import test from 'node:test';
import assert from 'node:assert/strict';
import { createBookRevealTimeline,BOOK_REVEAL_DURATION,BOOK_REVEAL_CALM_DURATION } from '../src/book-reveal.js';
import { StoryController } from '../src/story-controller.js';

function fixture(calm=false){
  let now=0,id=0,done=0;const tasks=new Map(),events=[];
  const clock={setTimeout(fn,delay){tasks.set(++id,{time:now+delay,fn});return id;},clearTimeout(id){tasks.delete(id);}};
  const advance=time=>{const until=now+time;for(;;){const next=[...tasks.entries()].sort((a,b)=>a[1].time-b[1].time)[0];if(!next||next[1].time>until)break;now=next[1].time;tasks.delete(next[0]);next[1].fn();}now=until;};
  const timeline=createBookRevealTimeline({clock,calm,onBeat:beat=>events.push([now,beat]),onDone:()=>done++});
  return {timeline,advance,tasks,events,get done(){return done;}};
}

test('shadow precedes the fall, one landing leads to title, and completion follows the hint',async()=>{
  const f=fixture(),finished=f.timeline.play();f.advance(1049);assert.deepEqual(f.events,[[0,'start'],[600,'exit']]);
  f.advance(1361);assert.deepEqual(f.events.slice(-3),[[1050,'shadow'],[1950,'drop'],[2410,'landing']]);assert.equal(f.done,0);
  f.advance(BOOK_REVEAL_DURATION-2410);assert.equal(await finished,true);assert.equal(f.done,1);
  assert.deepEqual(f.events.slice(-6),[[3310,'congrats'],[9510,'congrats-out'],[9770,'title'],[10070,'title-burst'],[10570,'hint'],[11070,'done']]);
});
test('replay cancels the old completion and resets all beat delays; cancellation also guards queued callbacks',async()=>{
  const f=fixture(),first=f.timeline.play();f.advance(2000);const stale=[...f.tasks.values()].map(task=>task.fn);
  const second=f.timeline.play();assert.equal(await first,false);assert.equal(f.tasks.size,10);
  f.advance(400);assert.equal(f.done,0);f.timeline.cancel();assert.equal(await second,false);assert.equal(f.tasks.size,0);
  const count=f.events.length;stale.forEach(fn=>fn());f.advance(10000);assert.equal(f.events.length,count);assert.equal(f.done,0);
});
test('reduced motion fades the book and title without any drop, landing, particles, or sound beats',async()=>{
  const f=fixture(true),finished=f.timeline.play();f.advance(BOOK_REVEAL_CALM_DURATION);
  assert.equal(await finished,true);assert.deepEqual(f.events,[[0,'calm-start'],[600,'calm-title'],[1000,'done']]);assert.equal(f.done,1);
});
test('opening a new book creates a fresh paired reveal ID, while page turns retain that completed reveal',()=>{
  let ready=true;const c=new StoryController({storage:{getItem:()=>null,setItem:()=>{}},name:()=> 'Kylie',onChange:()=>{},onNavigate:()=>{},canProceed:()=>ready,canAdvanceBook:()=>ready});
  c.enter('story-ending');c.reveal();const sceneId=c.value.revealId;c.startBook();
  assert.equal(c.value.revealId,c.value.book.turnId);assert.notEqual(c.value.revealId,sceneId);
  const openingId=c.value.revealId;ready=false;c.turnBook(1);assert.equal(c.value.book.page,0);
  ready=true;c.turnBook(1);assert.equal(c.value.book.page,1);assert.equal(c.value.revealId,openingId);assert.notEqual(c.value.book.turnId,openingId);c.leave();
});
