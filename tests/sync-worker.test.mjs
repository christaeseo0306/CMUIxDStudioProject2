import { createBook,turnBook,BOOK_END } from '../src/book-flow.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../sync-server/worker/index.js';
import { storySteps, newStory, enterStoryStep, revealStoryScene } from '../src/story-flow.js';

class Bucket {
  values=new Map();version=0;
  async put(key,value,options={}){const old=this.values.get(key),condition=options.onlyIf||{};if(condition.etagMatches&&old?.etag!==condition.etagMatches)return null;if(condition.etagDoesNotMatch==='*'&&old)return null;const entry={text:String(value),etag:String(++this.version)};this.values.set(key,entry);return {etag:entry.etag};}
  async get(key){const entry=this.values.get(key);return entry?{etag:entry.etag,json:async()=>JSON.parse(entry.text),text:async()=>entry.text}:null;}
  async delete(keys){for(const key of Array.isArray(keys)?keys:[keys])this.values.delete(key);}
}
function client(){const bucket=new Bucket();return {bucket,call:(path,method='GET',token,body)=>worker.fetch(new Request(`https://sync.test${path}`,{method,headers:{Origin:'https://curio-design-system.zippycup4096.chatgpt.site',...(token?{Authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})}),{SESSIONS:bucket})};}
async function pair(c){const tv=await(await c.call('/api/rooms','POST')).json();const ipad=await(await c.call(`/api/rooms/${tv.code}/join`,'POST')).json();return {tv,ipad};}
test('only the paired iPad can publish; TV can read; anonymous users cannot read even with a known code',async()=>{
  const c=client(),{tv,ipad}=await pair(c);const path=`/api/rooms/${tv.code}/snapshot`;
  const value={screen:'name',name:'Coco',phase:'setup',handoffId:'',character:null};
  assert.equal((await c.call(path)).status,401);
  assert.equal((await c.call(path,'GET','wrong-token')).status,401);
  assert.equal((await c.call(path,'PUT',tv.readToken,value)).status,403);
  assert.equal((await c.call(path,'PUT',ipad.writeToken,value)).status,200);
  const read=await(await c.call(path,'GET',tv.readToken)).json();assert.deepEqual(read.snapshot,value);
  assert.equal((await c.call(`${path}?after=${read.revision}`,'GET',tv.readToken)).status,204);
});
test('pairing is exclusive and ending a session removes its shared data',async()=>{
  const c=client(),{tv,ipad}=await pair(c);const path=`/api/rooms/${tv.code}`;
  assert.equal((await c.call(`${path}/join`,'POST')).status,409);
  assert.equal((await c.call(`${path}/presence`,'POST',ipad.writeToken)).status,403);
  assert.equal((await c.call(`${path}/presence`,'POST',tv.readToken)).status,200);
  assert.equal((await(await c.call(path,'GET',ipad.writeToken)).json()).tvOnline,true);
  assert.equal((await c.call(path,'DELETE',tv.readToken)).status,200);
  assert.equal(c.bucket.values.size,0);
  assert.equal((await c.call(path,'GET',ipad.writeToken)).status,404);
});
test('expired sessions become inaccessible and are removed on access',async()=>{
  const c=client(),{tv}=await pair(c);const k=`rooms/${tv.code}/meta`;const entry=c.bucket.values.get(k);const room=JSON.parse(entry.text);room.expires=Date.now()-1;entry.text=JSON.stringify(room);
  assert.equal((await c.call(`/api/rooms/${tv.code}`,'GET',tv.readToken)).status,404);assert.equal(c.bucket.values.size,0);
});
test('invalid stage data, oversized payloads, and foreign browser origins are rejected',async()=>{
  const c=client(),{tv,ipad}=await pair(c);const path=`/api/rooms/${tv.code}/snapshot`;
  assert.equal((await c.call(path,'PUT',ipad.writeToken,{screen:'invented'})).status,400);
  assert.equal((await c.call(path,'PUT',ipad.writeToken,{name:'x'.repeat(900000)})).status,413);
  const request=new Request('https://sync.test/api/rooms',{method:'POST',headers:{Origin:'https://unrelated.test'}});
  assert.equal((await worker.fetch(request,{SESSIONS:c.bucket})).status,403);
});
test('every story step reaches the paired TV, while invalid story payloads are rejected',async()=>{
  const c=client(),{tv,ipad}=await pair(c),path=`/api/rooms/${tv.code}/snapshot`;
  for(const step of storySteps){
    let story=enterStoryStep(newStory(),step.id);if(step.kind==='reveal')story=revealStoryScene(story);
    const value={screen:step.id,name:'Kylie',phase:'setup',handoffId:'',character:null,story};
    assert.equal((await c.call(path,'PUT',ipad.writeToken,value)).status,200,step.id);
    assert.deepEqual((await(await c.call(path,'GET',tv.readToken)).json()).snapshot,value);
  }
  const value={screen:'story-see',name:'Kylie',phase:'setup',handoffId:'',character:null,story:enterStoryStep(newStory(),'story-see')};
  for(const change of [{tvScene:9},{answers:{'invented':'hello'}},{mic:'recording'},{step:'story-result'}]){
    assert.equal((await c.call(path,'PUT',ipad.writeToken,{...value,story:{...value.story,...change}})).status,400);
  }
});

test('only the TV can report the current reveal, and late phases cannot undo completion',async()=>{
  const c=client(),{tv,ipad}=await pair(c),room=`/api/rooms/${tv.code}`;
  const story=revealStoryScene(enterStoryStep({...newStory(),sampleArtwork:true},'story-setting'));
  const value={screen:story.step,name:'Kylie',phase:'setup',handoffId:'',character:null,story};
  await c.call(`${room}/snapshot`,'PUT',ipad.writeToken,value);
  assert.equal((await(await c.call(`${room}/snapshot`,'GET',tv.readToken)).json()).snapshot.story.sampleArtwork,true);
  const update={reveal:{id:story.revealId,phase:'drawing'}};
  assert.equal((await c.call(`${room}/presence`,'POST',ipad.writeToken,update)).status,403);
  assert.equal((await c.call(`${room}/presence`,'POST',tv.readToken,{reveal:{id:'stale',phase:'complete'}})).status,409);
  assert.equal((await c.call(`${room}/presence`,'POST',tv.readToken,update)).status,200);
  for(const phase of ['complete','caption'])assert.equal((await c.call(`${room}/presence`,'POST',tv.readToken,{reveal:{id:story.revealId,phase}})).status,200);
  const status=await(await c.call(room,'GET',ipad.writeToken)).json();assert.equal(status.reveal.phase,'complete');assert.equal(status.reveal.id,story.revealId);assert.equal(status.tvOnline,true);
  await c.call(`${room}/presence`,'POST',tv.readToken);assert.equal((await(await c.call(room,'GET',ipad.writeToken)).json()).reveal.phase,'complete');
  const next=revealStoryScene(enterStoryStep(story,'story-attempt'));await c.call(`${room}/snapshot`,'PUT',ipad.writeToken,{...value,screen:next.step,story:next});
  assert.equal((await c.call(`${room}/presence`,'POST',tv.readToken,update)).status,409);
  assert.equal((await c.call(`${room}/presence`,'POST',tv.readToken,{reveal:{id:next.revealId,phase:'invalid'}})).status,400);
});

test('the paired iPad sends every completed book page through the existing protected relay',async()=>{
  const c=client(),{tv,ipad}=await pair(c),path=`/api/rooms/${tv.code}/snapshot`;
  const story={...revealStoryScene(enterStoryStep(newStory(),'story-ending')),book:createBook()};
  for(let page=0;page<=BOOK_END;page++){
    if(page)story.book=turnBook(story.book,1);
    const value={screen:'story-ending',name:'Kylie',phase:'setup',handoffId:'',character:null,story};
    assert.equal((await c.call(path,'PUT',ipad.writeToken,value)).status,200);
    const received=(await(await c.call(path,'GET',tv.readToken)).json()).snapshot;
    assert.equal(received.story.book.page,page);assert.equal(received.story.book.turnId,story.book.turnId);
  }
});

test('only the TV can report the active voice request; stale audio cannot unlock a new book turn',async()=>{
 const c=client(),{tv,ipad}=await pair(c),room=`/api/rooms/${tv.code}`;
 const voice={requestId:'turn-1',enabled:true,cue:{key:'book:turn1',id:'scene-3'}};
 const value={screen:'name',name:'Kylie',phase:'setup',handoffId:'',character:null,voice};
 assert.equal((await c.call(`${room}/snapshot`,'PUT',ipad.writeToken,value)).status,200);
 const update={voice:{requestId:'turn-1',status:'complete'}};
 assert.equal((await c.call(`${room}/presence`,'POST',ipad.writeToken,update)).status,403);
 assert.equal((await c.call(`${room}/presence`,'POST',tv.readToken,update)).status,200);
 await c.call(`${room}/presence`,'POST',tv.readToken,{voice:{requestId:'turn-1',status:'playing'}});
 assert.equal((await(await c.call(room,'GET',ipad.writeToken)).json()).voice.status,'complete');
 value.voice={...voice,requestId:'turn-2'};await c.call(`${room}/snapshot`,'PUT',ipad.writeToken,value);
 assert.equal((await c.call(`${room}/presence`,'POST',tv.readToken,update)).status,409);
 assert.equal((await c.call(`${room}/presence`,'POST',tv.readToken,{voice:{requestId:'turn-2',status:'invented'}})).status,400);
 assert.equal((await c.call(`${room}/snapshot`,'PUT',ipad.writeToken,{...value,voice:{...voice,cue:{key:'x',id:'https://other.test/audio'}}})).status,400);
});
