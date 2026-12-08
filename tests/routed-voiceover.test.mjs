import test from 'node:test';import assert from 'node:assert/strict';import {RoutedVoiceover} from '../src/routed-voiceover.js';
function setup(){const calls=[],statuses=[],completed=[];let local;
 const routed=new RoutedVoiceover({onStatus:s=>statuses.push(s),onComplete:cue=>completed.push(cue),createPlayer:options=>(local={enabled:true,key:'',options,follow(cue){this.cue=cue;this.key=cue?.key||'';calls.push(['follow',cue]);},stop(){calls.push(['stop']);},unlock(){calls.push(['unlock']);},replay(){calls.push(['replay']);},setEnabled(value){this.enabled=value;calls.push(['enabled',value]);}})});return {routed,calls,statuses,completed,get local(){return local;}};}
const cue={key:'book:turn1',id:'scene-3'};
test('pairing moves narration to TV; gestures never start a second local voice; disconnect restores local playback',()=>{
 const s=setup();s.routed.follow(cue);assert.equal(s.calls.at(-1)[0],'follow');s.routed.setRemote(true);const request=s.routed.command;assert.deepEqual(request.cue,cue);assert.equal(s.calls.at(-1)[0],'stop');const count=s.calls.length;s.routed.unlock();assert.equal(s.calls.length,count);
 s.local.options.onComplete(cue);assert.equal(s.completed.length,0);
 s.routed.receive({requestId:request.requestId,status:'playing'});assert.equal(s.statuses.at(-1),'playing');s.routed.receive({requestId:request.requestId,status:'complete'});s.routed.receive({requestId:request.requestId,status:'complete'});assert.deepEqual(s.completed,[cue]);
 s.routed.setRemote(false);assert.deepEqual(s.calls.at(-1),['follow',cue]);assert.equal(s.routed.command,null);
});
test('replay gets a new request and only matching actual TV completion unlocks it; stop cancels the remote cue',()=>{
 const s=setup();s.routed.setRemote(true);s.routed.follow(cue);const old=s.routed.command;s.routed.follow(cue);assert.equal(s.routed.command,old);s.routed.replay();const fresh=s.routed.command;assert.notEqual(fresh.requestId,old.requestId);
 s.routed.receive({requestId:old.requestId,status:'complete'});s.routed.receive({requestId:fresh.requestId,status:'error'});assert.equal(s.completed.length,0);s.routed.receive({requestId:fresh.requestId,status:'complete'});assert.equal(s.completed.length,1);s.routed.stop();assert.equal(s.routed.command.cue,null);
 s.routed.setEnabled(false);assert.equal(s.routed.command.enabled,false);s.routed.setRemote(false);assert.equal(s.local.enabled,false);
});
