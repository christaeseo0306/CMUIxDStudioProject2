import test from 'node:test';
import assert from 'node:assert/strict';
import { SavedVoiceover } from '../src/voiceover-player.js';
import { voiceoverCue, voiceoverVariants } from '../src/voiceover-script.js';
import { storySteps } from '../src/story-flow.js';
import { voiceoverAssets } from '../src/voiceover-assets.js';
import { stat } from 'node:fs/promises';

const tick=()=>new Promise(resolve=>setImmediate(resolve));
const cue=id=>({key:id,id});
function setup(fetchAudio){
  const sources=[],requests=[],statuses=[];
  const context={state:'suspended',destination:{},resume:async()=>{context.state='running';},decodeAudioData:async()=>({duration:1}),createBufferSource:()=>{const s={connect(){},start(){s.started=true;},stop(){s.stopped=true;}};sources.push(s);return s;}};
  const player=new SavedVoiceover({assets:{clips:{a:{file:'a.mp3'},b:{file:'b.mp3'}}},createContext:()=>context,fetchAudio:fetchAudio|| (async url=>{requests.push(url);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};}),onStatus:s=>statuses.push(s)});
  return {player,context,sources,requests,statuses};
}
test('recordings cover every Curio line with non-empty files and named/neutral cues, without recording audience answers',async()=>{
  for(const line of voiceoverVariants()){
    const clip=voiceoverAssets.clips[line.id];assert.equal(clip.text,line.text);
    assert.ok((await stat(new URL(`../assets/voiceover/${clip.file}`,import.meta.url))).size>512);
  }
  for(const step of storySteps.filter(step=>step.kind==='question')){
    assert.notEqual(voiceoverAssets.clips[step.id].text,step.answer);
    assert.equal(voiceoverCue({screen:step.id,name:'Kylie'}).id,step.id);
    const alternative=voiceoverCue({screen:step.id,name:'Milo'});
    assert.ok(!voiceoverAssets.clips[alternative.id].text.includes('Kylie'));
  }
  assert.equal(voiceoverCue({screen:'story-attempt',name:'Kylie',story:{tvMode:'loading'}}).id,'look-tv');
  assert.equal(voiceoverCue({screen:'story-attempt',name:'Kylie',story:{tvMode:'scene'}}).id,'scene-1');
});
test('playback waits for user activation, avoids repeats on re-render, and reuses decoded audio on replay',async()=>{
  const {player,sources,requests}=setup();player.follow(cue('a'));assert.equal(requests.length,0);
  await player.unlock();await tick();assert.equal(sources[0].started,true);
  player.follow(cue('a'));await tick();assert.equal(sources.length,1);
  player.replay();await tick();assert.equal(sources[0].stopped,true);assert.equal(sources[1].started,true);assert.equal(requests.length,1);
});
test('stopping for an answer or navigating prevents an in-flight clip from starting late',async()=>{
  const pending=[];const {player,sources}=setup(()=>new Promise(resolve=>pending.push(resolve)));
  player.follow(cue('a'));await player.unlock();player.stop();
  pending[0]({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});await tick();assert.equal(sources.length,0);
  player.follow(cue('b'));pending[1]({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});await tick();assert.equal(sources[0].started,true);
  player.follow(null);assert.equal(sources[0].stopped,true);
});
test('mute stops playback and later user gestures do not restart it',async()=>{
  const {player,sources,requests}=setup();player.follow(cue('a'));await player.unlock();await tick();
  player.setEnabled(false);assert.equal(sources[0].stopped,true);await player.unlock();player.replay();await tick();assert.equal(sources.length,1);
  player.setEnabled(true);await tick();assert.equal(sources[1].started,true);assert.equal(requests.length,1);
});
test('blocked audio and missing files fail quietly without falling back to a live API',async()=>{
  const {player,context,statuses,requests}=setup();context.resume=async()=>{throw Error('Not allowed');};
  player.follow(cue('a'));await player.unlock();assert.equal(statuses.at(-1),'blocked');assert.equal(requests.length,0);
  const failed=setup(async()=>({ok:false}));failed.player.follow(cue('a'));await failed.player.unlock();await tick();assert.equal(failed.statuses.at(-1),'error');assert.equal(failed.sources.length,0);
});
