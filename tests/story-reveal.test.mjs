import test from 'node:test';
import assert from 'node:assert/strict';
import { createCaptionReveal } from '../src/story-reveal.js';
import { bookPages } from '../src/book-flow.js';
import { storyScenes,storySceneFor } from '../src/story-flow.js';

test('blank story pages retain the caption/completion timeline and settle cancelled playback',async t=>{
  const frames=new Map();let id=0;
  const previous=[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame];
  globalThis.requestAnimationFrame=fn=>{frames.set(++id,fn);return id;};
  globalThis.cancelAnimationFrame=id=>frames.delete(id);
  t.after(()=>{for(const [index,key] of ['requestAnimationFrame','cancelAnimationFrame'].entries()){if(previous[index])globalThis[key]=previous[index];else delete globalThis[key];}});
  const values=[];const reveal=createCaptionReveal(value=>values.push(value));
  const cancelled=reveal.play();reveal.seek(2600);assert.equal(await cancelled,false);assert.equal(values.at(-1),2600);
  const complete=reveal.play(2600);const [key,tick]=[...frames.entries()][0];frames.delete(key);tick(performance.now()+1000);
  assert.equal(await complete,true);assert.equal(values.at(-1),3200);
  const destroyed=reveal.play();reveal.destroy();assert.equal(await destroyed,false);assert.equal(frames.size,0);
  assert.equal(await reveal.play(),false);
});
test('approved artwork follows the five book pages and the matching TV story stages',()=>{
  assert.deepEqual(storyScenes.map(scene=>scene.image),['Kylie1.png','Kylie2.png','Kylie4.png','Kylie5.png']);
  assert.deepEqual(bookPages.map(page=>page.image),['Kylie1.png','Kylie2.png','Kylie3png.png','Kylie4.png','Kylie5.png']);
  assert.equal(storySceneFor({step:'story-wave',tvScene:1}).image,'Kylie3png.png');
  assert.equal(storySceneFor({step:'story-retry',tvScene:1}).image,'Kylie3png.png');
  assert.deepEqual(storyScenes.map(scene=>scene.stage),[0,1,2,3]);
});
