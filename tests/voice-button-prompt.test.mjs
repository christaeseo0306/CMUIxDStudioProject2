import test from 'node:test';
import assert from 'node:assert/strict';
import {createVoicePromptIdle} from '../src/voice-button-prompt.js';
import {keepTVSetupWaiting} from '../src/tv-setup-state.js';

test('the mic waits for narration eligibility and 3 seconds of idle; repeated snapshots never postpone it',t=>{
 t.mock.timers.enable({apis:['setTimeout']});const states=[],idle=createVoicePromptIdle({onPrompt:value=>states.push(value)});
 t.mock.timers.tick(9000);assert.equal(idle.prompting,false);idle.setEligible(true);
 t.mock.timers.tick(2000);idle.setEligible(true);t.mock.timers.tick(999);assert.equal(idle.prompting,false);
 t.mock.timers.tick(1);assert.deepEqual(states,[true]);t.mock.timers.tick(9000);assert.deepEqual(states,[true]);idle.destroy();
});
test('touch snaps the mic back to rest and restarts the idle delay; recording or overlays cancel it',t=>{
 t.mock.timers.enable({apis:['setTimeout']});const states=[],idle=createVoicePromptIdle({onPrompt:value=>states.push(value)});
 idle.setEligible(true);t.mock.timers.tick(3000);idle.interact();assert.deepEqual(states,[true,false]);
 t.mock.timers.tick(2999);assert.equal(idle.prompting,false);t.mock.timers.tick(1);assert.equal(idle.prompting,true);
 idle.setEligible(false);assert.equal(idle.prompting,false);t.mock.timers.tick(9000);assert.equal(idle.prompting,false);
 idle.setEligible(true);t.mock.timers.tick(3000);assert.equal(idle.prompting,true);idle.destroy();
});
test('backgrounding and removal stop the prompt; returning requires a fresh idle period',t=>{
 t.mock.timers.enable({apis:['setTimeout']});const idle=createVoicePromptIdle();idle.setEligible(true);t.mock.timers.tick(3000);
 idle.setVisible(false);assert.equal(idle.prompting,false);t.mock.timers.tick(9000);idle.setVisible(true);t.mock.timers.tick(2999);assert.equal(idle.prompting,false);
 t.mock.timers.tick(1);assert.equal(idle.prompting,true);idle.destroy();idle.interact();idle.setEligible(true);t.mock.timers.tick(9000);assert.equal(idle.prompting,false);
});
test('TV retains one setup screen from start through drawing, naming and departure; only arrival releases it',()=>{
 for(const screen of ['demo-home','home','onboarding-find','onboarding-book','intro','camera','detected','cutout','draw','drawn','reveal','name','name-filled','send'])assert.equal(keepTVSetupWaiting({screen}),true,screen);
 assert.equal(keepTVSetupWaiting({screen:'send',phase:'departing'}),true);
 assert.equal(keepTVSetupWaiting({screen:'send',phase:'arrived'}),false);
 for(const screen of ['story-choice','story-see','story-ending'])assert.equal(keepTVSetupWaiting({screen}),false);
});
