import {HANDOFF_LANDING_MS,renderTVHandoffArrival} from '../src/story-ui.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGlowUpTimeline} from '../src/glow-up-spin.js';
import {GlowUpSound} from '../src/glow-up-sound.js';

test('one tap produces one swap, touchdown and pop at the specified beats; input unlocks at 2680 ms',t=>{
 t.mock.timers.enable({apis:['setTimeout']});const beats=[];let complete=0;
 const timeline=createGlowUpTimeline({onBeat:beat=>beats.push(beat),onComplete:()=>complete++});
 assert.equal(timeline.play(),true);assert.equal(timeline.play(),false);
 t.mock.timers.tick(1339);assert.equal(beats.includes('swap'),false);
 t.mock.timers.tick(1);assert.equal(beats.filter(b=>b==='swap').length,1);
 t.mock.timers.tick(462);assert.equal(beats.at(-1),'touchdown');
 t.mock.timers.tick(32);assert.equal(beats.includes('pop'),false);
 t.mock.timers.tick(1);assert.equal(beats.at(-1),'pop');
 t.mock.timers.tick(844);assert.equal(complete,0);assert.equal(timeline.active,true);
 t.mock.timers.tick(1);assert.equal(complete,1);assert.equal(timeline.active,false);
 t.mock.timers.tick(5000);assert.equal(complete,1);
});
test('leaving during glow cancels all later swap, sound and navigation callbacks',t=>{
 t.mock.timers.enable({apis:['setTimeout']});const beats=[];let complete=0;
 const timeline=createGlowUpTimeline({onBeat:beat=>beats.push(beat),onComplete:()=>complete++});timeline.play();t.mock.timers.tick(500);timeline.cancel();t.mock.timers.tick(5000);
 assert.equal(beats.includes('glow'),true);assert.equal(beats.includes('swap'),false);assert.equal(beats.includes('pop'),false);assert.equal(complete,0);
});
function soundSetup(options={}){
 let now=1000;const sources=[];
 const context={currentTime:10,state:'suspended',destination:{},resume:async()=>{context.state='running';},decodeAudioData:async()=>({duration:1}),createGain:()=>({gain:{value:1},connect(){},disconnect(){}}),createBufferSource(){const source={connect(){},disconnect(){},start(at){this.at=at;},stop(){this.stopped=true;}};sources.push(source);return source;},close(){this.state='closed';}};
 const sound=new GlowUpSound({createContext:()=>context,fetchAudio:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}),now:()=>now,...options});
 return {sound,sources,context,setNow:value=>{now=value;}};
}
test('the supplied pop is scheduled on the audio clock at tap + 1835 ms, with no duplicate on repeated snapshots',async()=>{
 const {sound,sources}=soundSetup();await sound.unlock();await sound.follow({id:'tap-1',startedAt:1000});
 assert.equal(sources[0].at,11.835);assert.equal(sound.gain.gain.value,.5);
 await sound.follow({id:'tap-1',startedAt:1000});assert.equal(sources.length,1);
 sound.setEnabled(false);assert.equal(sources[0].stopped,true);await sound.follow({id:'tap-2',startedAt:1000});assert.equal(sources.length,1);sound.destroy();
});
test('no gesture, a late TV cue or visibility loss cannot produce a delayed surprise sound',async()=>{
 const {sound,sources,setNow}=soundSetup();await sound.follow({id:'before-unlock',startedAt:1000});await sound.unlock();assert.equal(sources.length,0);
 await sound.follow({id:'before-unlock',startedAt:1000});assert.equal(sources.length,0);
 setNow(4000);await sound.follow({id:'late-room-update',startedAt:1000});assert.equal(sources.length,0);
 setNow(1000);await sound.follow({id:'tap-3',startedAt:1000});assert.equal(sources.length,1);
 sound.setVisible(false);assert.equal(sources[0].stopped,true);sound.setVisible(true);await sound.follow({id:'tap-3',startedAt:1000});assert.equal(sources.length,1);sound.destroy();
});
test('cancelling an effect while its audio decodes prevents it starting later',async()=>{
 const setup=soundSetup();let decoded;setup.context.decodeAudioData=()=>new Promise(resolve=>{decoded=resolve;});
 const unlock=setup.sound.unlock();await new Promise(resolve=>setImmediate(resolve));
 const pending=setup.sound.follow({id:'tap',startedAt:1000});setup.sound.cancel();decoded({duration:1});await unlock;await pending;
 assert.equal(setup.sources.length,0);setup.sound.destroy();
});

test('TV arrival schedules the same pop for first touchdown, once per handoff, and respects mute and navigation',async()=>{
 const {sound,sources}=soundSetup({delay:HANDOFF_LANDING_MS});await sound.unlock();await sound.follow({id:'arrival-1',startedAt:1000});assert.equal(sources[0].at,10.756);assert.equal(sound.gain.gain.value,.5);
 await sound.follow({id:'arrival-1',startedAt:1000});assert.equal(sources.length,1);sound.follow(null);assert.equal(sources[0].stopped,true);
 sound.setEnabled(false);await sound.follow({id:'arrival-2',startedAt:1000});assert.equal(sources.length,1);sound.destroy();
});

test('reduced-motion arrival has no flight and plays the pop immediately',async()=>{
 const {sound,sources}=soundSetup({delay:HANDOFF_LANDING_MS});await sound.unlock();await sound.follow({id:'calm-arrival',startedAt:1000-HANDOFF_LANDING_MS});assert.equal(sources[0].at,10);sound.destroy();
});

test('arrival sound is anchored to the actual hero animation start, and the start cue fires once',t=>{
 const before={document:globalThis.document,matchMedia:globalThis.matchMedia};
 t.after(()=>{for(const [key,value]of Object.entries(before))value===undefined?delete globalThis[key]:globalThis[key]=value;});
 globalThis.matchMedia=()=>({matches:false});globalThis.document={createElement:()=>Object.assign(new EventTarget(),{dataset:{},style:{},children:[],setAttribute(){},append(...items){this.children.push(...items);}})};
 let starts=0;const frame=renderTVHandoffArrival('Kylie',{onArrivalStart:()=>starts++});const hero=frame.children.find(child=>child.className?.includes('tv-handoff-character'));
 assert.equal(starts,0);const event=name=>Object.assign(new Event('animationstart'),{animationName:name});hero.dispatchEvent(event('unrelated'));assert.equal(starts,0);
 hero.dispatchEvent(event('tv-character-enter'));hero.dispatchEvent(event('tv-character-enter'));assert.equal(starts,1);
 const still=renderTVHandoffArrival('Kylie',{animate:false,onArrivalStart:()=>starts++});still.children.find(child=>child.className?.includes('tv-handoff-character')).dispatchEvent(event('tv-character-enter'));assert.equal(starts,1);
});

test('book landing uses the supplied cheer asset at the impact, and local playback schedules the same beat',async()=>{
 const requested=[],url='book-landing-yay.mp3';
 const tv=soundSetup({url,delay:0,fetchAudio:async value=>{requested.push(value);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};}});
 await tv.sound.unlock();await tv.sound.follow({id:'book-1',startedAt:1000});assert.deepEqual(requested,[url]);assert.equal(tv.sources[0].at,10);
 await tv.sound.follow({id:'book-1',startedAt:1000});assert.equal(tv.sources.length,1);tv.sound.destroy();
 const local=soundSetup({url,delay:2410});await local.sound.unlock();await local.sound.follow({id:'book-2',startedAt:1000});assert.equal(local.sources[0].at,12.41);local.sound.cancel();assert.equal(local.sources[0].stopped,true);local.sound.destroy();
});
