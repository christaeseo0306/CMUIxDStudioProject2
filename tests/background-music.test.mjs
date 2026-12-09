import test from 'node:test';import assert from 'node:assert/strict';
import {BackgroundMusic,MUSIC_LEVEL,MUSIC_DUCK_LEVEL,musicActiveFor,musicTrackFor,StoryMusic} from '../src/background-music.js';
function setup(){
 const fades=[],timers=new Map();let timer=0;
 const audio={paused:true,dataset:{},setAttribute(){},play(){this.paused=false;this.plays=(this.plays||0)+1;return Promise.resolve();},pause(){this.paused=true;}};
 const gain={gain:{value:0,cancelAndHoldAtTime(){},linearRampToValueAtTime(level,time){this.value=level;fades.push([level,time]);}},connect(){},disconnect(){}};
 const context={state:'running',currentTime:0,destination:{},resume:()=>Promise.resolve(),createGain:()=>gain,createMediaElementSource:()=>({connect(){},disconnect(){}}),close(){}};
 const music=new BackgroundMusic({createAudio:()=>audio,createContext:()=>context,schedule:fn=>{timers.set(++timer,fn);return timer;},cancel:id=>timers.delete(id)});
 return {music,audio,gain,fades,timers,context};
}
test('music waits for a gesture, loops quietly, ducks for narration and restores smoothly',async()=>{
 const {music,audio,gain}=setup();music.setActive(true);assert.equal(audio.plays,undefined);await music.unlock();assert.equal(audio.loop,true);assert.equal(audio.paused,false);assert.equal(gain.gain.value,MUSIC_LEVEL);
 music.setDucking('voice',true);assert.equal(gain.gain.value,MUSIC_DUCK_LEVEL);
 music.setDucking('microphone',true);music.setDucking('voice',false);assert.equal(gain.gain.value,MUSIC_DUCK_LEVEL);
 music.setDucking('microphone',false);assert.equal(gain.gain.value,MUSIC_LEVEL);
});
test('routing and hidden pages immediately silence this device; the last answer fades music out before the book',async()=>{
 const {music,audio,gain,timers}=setup();music.setActive(true);await music.unlock();music.setOutputEnabled(false);assert.equal(audio.paused,true);assert.equal(gain.gain.value,0);
 await music.unlock();assert.equal(audio.paused,true);music.setOutputEnabled(true);assert.equal(audio.paused,false);
 music.setVisible(false);assert.equal(audio.paused,true);music.setVisible(true);assert.equal(audio.paused,false);
 music.setActive(false);assert.equal(gain.gain.value,0);assert.equal(audio.paused,false);[...timers.values()].forEach(fn=>fn());assert.equal(audio.paused,true);
 assert.equal(musicActiveFor('demo-home'),true);assert.equal(musicActiveFor('story-result',{book:null}),true);assert.equal(musicActiveFor('story-ending',{book:null}),false);assert.equal(musicActiveFor('story-ending',{book:{page:0}}),false);
});
test('a late play promise cannot restart music after disposal',async()=>{
 const {music,audio}=setup();let resolve;audio.play=()=>new Promise(r=>resolve=r);music.setActive(true);const pending=music.unlock();music.destroy();resolve();await pending;assert.equal(audio.paused,true);assert.equal(music.unlocked,false);
});

test('the story choice crossfades to option 2, keeps voice ducking, and stops both tracks at the ending',async()=>{
 const players=[];const music=new StoryMusic({createPlayer:()=>{const s=setup();players.push(s);return s.music;}});
 music.setTrack(musicTrackFor('home'));await music.unlock();assert.equal(players[0].audio.paused,false);assert.equal(players[1].audio.paused,true);
 music.setDucking('voice',true);music.setTrack(musicTrackFor('story-choice'));assert.equal(players[0].gain.gain.value,0);assert.equal(players[1].gain.gain.value,MUSIC_DUCK_LEVEL);assert.equal(players[1].audio.paused,false);
 music.setDucking('voice',false);assert.equal(players[1].gain.gain.value,MUSIC_LEVEL);
 music.setTrack(musicTrackFor('story-ending'));for(const p of players){assert.equal(p.gain.gain.value,0);[...p.timers.values()].forEach(fn=>fn());assert.equal(p.audio.paused,true);}
});

test('opening the microphone pauses local media immediately, and input gestures cannot restart it until capture ends',async()=>{
 const {music,audio,gain}=setup();music.setActive(true);await music.unlock();const plays=audio.plays;music.setCaptureActive(true);assert.equal(audio.paused,true);assert.equal(gain.gain.value,0);
 await music.unlock();music.setDucking('microphone',true);assert.equal(audio.plays,plays);assert.equal(audio.paused,true);music.setCaptureActive(false);assert.equal(audio.paused,false);music.destroy();
 const paired=setup();paired.music.setOutputEnabled(false);await paired.music.unlock();assert.equal(paired.audio.plays,undefined);assert.equal(paired.music.context,undefined);paired.music.destroy();
});
