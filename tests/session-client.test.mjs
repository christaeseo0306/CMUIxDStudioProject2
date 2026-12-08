import test from 'node:test';
import assert from 'node:assert/strict';
import {DeviceSession} from '../src/session-client.js';
import {RoutedVoiceover} from '../src/routed-voiceover.js';

function channels(){
  const peers=new Set();
  return name=>{const channel={name,postMessage(data){for(const peer of peers)if(peer!==channel&&peer.name===name)peer.onmessage?.({data});},close(){peers.delete(channel);}};peers.add(channel);return channel;};
}

test('same-browser actual TV completion unlocks the matching cue before any relay response; stale cues and other rooms cannot unlock it',()=>{
  const complete=[],createChannel=channels();
  const local={stop(){},follow(){}};
  const voice=new RoutedVoiceover({createPlayer:()=>local,onComplete:cue=>complete.push(cue.key)});
  voice.setRemote(true);voice.follow({key:'question',id:'story-boat'});
  const pad=new DeviceSession('ipad',data=>voice.receive(data.voice),()=>{},{createChannel});
  const tv=new DeviceSession('tv',()=>{},()=>{},{createChannel});
  const foreign=new DeviceSession('tv',()=>{},()=>{},{createChannel});
  pad.room=tv.room={code:'ROOM2345'};foreign.room={code:'OTHER234'};
  pad.statusBusy=true;pad.watchVoice(voice.command.requestId);
  pad.openChannel();tv.openChannel();foreign.openChannel();
  let relayWrites=0;tv.request=foreign.request=()=>{relayWrites++;return new Promise(()=>{});};
  foreign.reportVoice({requestId:voice.command.requestId,status:'complete'});
  tv.reportVoice({requestId:'old-cue',status:'complete'});assert.deepEqual(complete,[]);
  tv.reportVoice({requestId:voice.command.requestId,status:'playing'});assert.deepEqual(complete,[]);
  tv.reportVoice({requestId:voice.command.requestId,status:'complete'});
  assert.deepEqual(complete,['question']);assert.equal(relayWrites,4);assert.equal(pad.voicePending,false);
  pad.receiveVoice({requestId:voice.command.requestId,status:'playing'});assert.equal(pad.voicePending,false);
  // The later HTTP completion cannot complete the same narration twice.
  voice.receive({requestId:voice.command.requestId,status:'complete'});assert.deepEqual(complete,['question']);
  pad.stop();tv.stop();foreign.stop();assert.equal(pad.channel,null);
});

test('separate devices check active narration every 100 ms and return to normal polling after completion',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  let reads=0,status='playing';const updates=[];
  const pad=new DeviceSession('ipad',data=>updates.push(data.voice.status),()=>{},{createChannel:()=>null});
  pad.room={code:'ROOM2345'};pad.expectedVoice='current';pad.voicePending=true;
  pad.request=async()=>{reads++;return {tvOnline:true,voice:{requestId:'current',status}};};
  t.after(()=>pad.stop());await pad.status();assert.equal(reads,1);
  t.mock.timers.tick(99);assert.equal(reads,1);
  status='complete';t.mock.timers.tick(1);await Promise.resolve();assert.equal(reads,2);assert.equal(pad.voicePending,false);assert.deepEqual(updates,['playing','complete']);
  t.mock.timers.tick(549);assert.equal(reads,2);
  t.mock.timers.tick(1);await Promise.resolve();assert.equal(reads,3);
});

test('missing local channel support retains the relay, and stopping a session cancels narration checks',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});let reads=0;
  const pad=new DeviceSession('ipad',()=>{},()=>{},{createChannel:()=>{throw Error('Unavailable');}});
  pad.room={code:'ROOM2345'};pad.openChannel();assert.equal(pad.channel,null);
  pad.request=async()=>{reads++;return {tvOnline:true,voice:null};};
  pad.watchVoice('current');await Promise.resolve();assert.equal(reads,1);
  pad.stop();t.mock.timers.tick(1000);assert.equal(reads,1);
});
