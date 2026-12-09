import test from 'node:test';
import assert from 'node:assert/strict';
import {playVoiceControlsEntrance} from '../src/voice-controls-entrance.js';
import {createVoicePromptIdle} from '../src/voice-button-prompt.js';
function visuals(){
 const calls=[];const make=()=>({animate(frames,options){let resolve,reject,settled=false;const finished=new Promise((ok,no)=>{resolve=ok;reject=no;});const finish=()=>{if(settled)return;settled=true;clearTimeout(timer);resolve();};const timer=setTimeout(finish,options.duration+(options.delay||0));calls.push({frames,options});return {finished,finish,cancel(){if(settled)return;settled=true;clearTimeout(timer);reject(Error('cancelled'));}};}});
 return {voice:make(),arrow:make(),label:make(),calls};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('the idle invitation starts only three seconds after the final entrance label settles',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});const targets=visuals(),idle=createVoicePromptIdle();let done=false;
 const motion=playVoiceControlsEntrance(targets);motion.done.then(ok=>{done=ok;if(ok)idle.setEligible(true);});
 t.mock.timers.tick(939);await flush();assert.equal(done,false);assert.equal(idle.prompting,false);
 t.mock.timers.tick(1);await flush();assert.equal(done,true);
 t.mock.timers.tick(2999);assert.equal(idle.prompting,false);t.mock.timers.tick(1);assert.equal(idle.prompting,true);idle.destroy();motion.destroy();
});
test('a tap finishes all visual animations immediately; leaving cannot produce a late completion',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});const motion=playVoiceControlsEntrance(visuals());motion.finish();assert.equal(await motion.done,true);motion.destroy();
 const cancelled=playVoiceControlsEntrance(visuals());t.mock.timers.tick(200);cancelled.destroy();assert.equal(await cancelled.done,false);t.mock.timers.tick(10000);
});
test('reduced motion fades without travel and settles at 440 ms',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});const targets=visuals();let done=false;const motion=playVoiceControlsEntrance({...targets,calm:true});motion.done.then(ok=>{done=ok;});
 assert.equal(targets.calls.every(c=>c.frames.every(frame=>!frame.transform)),true);
 t.mock.timers.tick(439);await flush();assert.equal(done,false);t.mock.timers.tick(1);await flush();assert.equal(done,true);motion.destroy();
});
