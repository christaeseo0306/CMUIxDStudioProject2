const STORY_STAGES=['story-choice','story-intro','story-see','story-why','story-setting','story-action','story-boat','story-attempt','story-uh-oh','story-wave','story-setback','story-retry','story-reach','story-result','story-ending'];
const STORY_QUESTIONS=['story-see','story-why','story-action','story-boat','story-retry','story-result'];
function isStory(value){
  return value&&(value.revealId===undefined||(typeof value.revealId==='string'&&value.revealId.length<=64))&&STORY_STAGES.includes(value.step)&&['idle','listening','loading'].includes(value.mic)&&['ipad','question','loading','scene'].includes(value.tvMode)&&Number.isInteger(value.tvScene)&&value.tvScene>=-1&&value.tvScene<5&&value.answers&&typeof value.answers==='object'&&!Array.isArray(value.answers)&&Object.entries(value.answers).every(([id,text])=>STORY_QUESTIONS.includes(id)&&typeof text==='string'&&text.length<=300);
}
const FRONTEND = 'https://curio-design-system.zippycup4096.chatgpt.site';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TTL = 2 * 60 * 60 * 1000;
const MAX_BODY = 850000;
const token = () => [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2,'0')).join('');
const hash = async value => [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const key = code => `rooms/${code}/meta`;
function cors(request) {
  const origin = request.headers.get('Origin');
  const allowed = origin === FRONTEND || /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin||'');
  return {'Cache-Control':'no-store','Vary':'Origin',...(allowed?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET,POST,PUT,DELETE,OPTIONS','Access-Control-Allow-Headers':'Content-Type,Authorization'}:{})};
}
function response(request,body,status=200) { return new Response(body===null?null:JSON.stringify(body),{status,headers:{...cors(request),'Content-Type':'application/json'}}); }
async function body(request) {
  if(Number(request.headers.get('Content-Length'))>MAX_BODY)throw Object.assign(Error('Character image is too large.'),{status:413});
  const text=await request.text();if(new TextEncoder().encode(text).length>MAX_BODY)throw Object.assign(Error('Character image is too large.'),{status:413});
  try{return JSON.parse(text);}catch{throw Object.assign(Error('Invalid request.'),{status:400});}
}
async function readRoom(bucket,code) {
  const object=await bucket.get(key(code));if(!object)return null;
  const room=await object.json();
  if(room.expires<Date.now()){await bucket.delete([key(code),`rooms/${code}/snapshot`,`rooms/${code}/presence`]);return null;}
  return {room,etag:object.etag};
}
async function authorized(request,room,writer=false) {
  const supplied=request.headers.get('Authorization')?.replace(/^Bearer /,'')||'';
  if(!supplied)return false;
  const digest=await hash(supplied);return writer?digest===room.writerHash:digest===room.writerHash||digest===room.readerHash;
}
function isVoiceCommand(voice){
  return voice===null||voice&&typeof voice.requestId==='string'&&voice.requestId.length>0&&voice.requestId.length<=64&&typeof voice.enabled==='boolean'&&(voice.cue===null||voice.cue&&typeof voice.cue.key==='string'&&voice.cue.key.length<=256&&typeof voice.cue.id==='string'&&/^[a-z0-9-]{1,80}$/.test(voice.cue.id));
}
function validateSnapshot(value) {
  const stages=['demo-home','home','onboarding-find','onboarding-draw','onboarding-story','onboarding-book','intro','camera','detected','cutout','draw','drawn','reveal','name','name-filled','send',...STORY_STAGES];
  if(!value||!stages.includes(value.screen)||typeof value.name!=='string'||value.name.length>24||!['setup','departing','arrived'].includes(value.phase))return false;
  if(value.character!==null&&value.character!==undefined&&(!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(value.character)||value.character.length>800000))return false;
  if(value.screen.startsWith('story-')&&(!isStory(value.story)||value.story.step!==value.screen))return false;
  if(!value.screen.startsWith('story-')&&value.story!==undefined)return false;
  if(value.voice!==undefined&&!isVoiceCommand(value.voice))return false;
  return typeof value.handoffId==='string'&&value.handoffId.length<=64;
}
async function readPresence(bucket,code){
  const object=await bucket.get(`rooms/${code}/presence`);if(!object)return {seen:0,reveal:null,etag:null};
  try{const value=JSON.parse(await object.text());return typeof value==='number'?{seen:value,reveal:null,etag:object.etag}:{...value,etag:object.etag};}catch{return {seen:0,reveal:null,etag:object.etag};}
}
async function recordPresence(bucket,code,reveal,voice){
  const ranks={error:-1,drawing:0,caption:1,complete:2};
  for(let i=0;i<4;i++){
    const previous=await readPresence(bucket,code);
    const latest=reveal&&!(previous.reveal?.id===reveal.id&&ranks[previous.reveal.phase]>ranks[reveal.phase])?reveal:previous.reveal;
    const latestVoice=voice&&!(previous.voice?.requestId===voice.requestId&&previous.voice.status==='complete')?voice:previous.voice||null;
    const result=await bucket.put(`rooms/${code}/presence`,JSON.stringify({seen:Date.now(),reveal:latest,voice:latestVoice}),{onlyIf:previous.etag?{etagMatches:previous.etag}:{etagDoesNotMatch:'*'}});
    if(result)return true;
  }
  return false;
}
export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors(request)});
    if(request.method!=='GET'&&request.headers.get('Origin')&&!cors(request)['Access-Control-Allow-Origin'])return response(request,{error:'Origin is not allowed.'},403);
    if(url.pathname==='/'||url.pathname==='/health')return response(request,{service:'Curio device sync',ready:!!env.SESSIONS});
    if(!env.SESSIONS)return response(request,{error:'Device sync storage is not configured.'},503);
    try {
      if(url.pathname==='/api/rooms'&&request.method==='POST'){
        for(let attempt=0;attempt<5;attempt++){
          const bytes=crypto.getRandomValues(new Uint8Array(8));const code=[...bytes].map(b=>ALPHABET[b%ALPHABET.length]).join('');
          const readToken=token();const room={code,readerHash:await hash(readToken),writerHash:null,expires:Date.now()+TTL};
          const created=await env.SESSIONS.put(key(code),JSON.stringify(room),{onlyIf:{etagDoesNotMatch:'*'}});
          if(created)return response(request,{code,readToken,expires:room.expires},201);
        }
        return response(request,{error:'Please try creating a session again.'},503);
      }
      const match=url.pathname.match(/^\/api\/rooms\/([A-Z2-9]{8})(?:\/(join|snapshot|presence))?$/);
      if(!match)return response(request,{error:'Not found.'},404);
      const [,code,route]=match;const record=await readRoom(env.SESSIONS,code);
      if(!record)return response(request,{error:'This TV code is not available. Create a new session on the TV.'},404);
      const {room,etag}=record;
      if(route==='join'&&request.method==='POST'){
        if(room.writerHash)return response(request,{error:'This TV is already paired. End its session to pair a different iPad.'},409);
        const writeToken=token();room.writerHash=await hash(writeToken);
        const result=await env.SESSIONS.put(key(code),JSON.stringify(room),{onlyIf:{etagMatches:etag}});
        if(!result)return response(request,{error:'Another device just paired. Create a new TV session.'},409);
        return response(request,{code,writeToken,expires:room.expires});
      }
      if(!await authorized(request,room))return response(request,{error:'Session access was lost. Pair the devices again.'},401);
      if(!route&&request.method==='DELETE'){
        await env.SESSIONS.delete([key(code),`rooms/${code}/snapshot`,`rooms/${code}/presence`]);return response(request,{ended:true});
      }
      if(route==='presence'&&request.method==='POST'){
        const digest=await hash(request.headers.get('Authorization').replace(/^Bearer /,''));
        if(digest!==room.readerHash)return response(request,{error:'TV access required.'},403);
        const update=request.body?await body(request):{};
        const reveal=update.reveal;
        if(reveal!==undefined){
          if(!reveal||typeof reveal.id!=='string'||!reveal.id||reveal.id.length>64||!['drawing','caption','complete','error'].includes(reveal.phase))return response(request,{error:'Invalid reveal update.'},400);
          const snapshot=await env.SESSIONS.get(`rooms/${code}/snapshot`);const value=snapshot?await snapshot.json():null;
          if(value?.snapshot?.story?.revealId!==reveal.id||value.snapshot.story.tvMode!=='scene')return response(request,{error:'This reveal is no longer active.'},409);
        }
        const voice=update.voice;
        if(voice!==undefined){
          if(!voice||typeof voice.requestId!=='string'||voice.requestId.length>64||!['ready','loading','playing','blocked','muted','missing','error','complete'].includes(voice.status))return response(request,{error:'Invalid voice update.'},400);
          const snapshot=await env.SESSIONS.get(`rooms/${code}/snapshot`),value=snapshot?await snapshot.json():null;
          if(value?.snapshot?.voice?.requestId!==voice.requestId)return response(request,{error:'This voice cue is no longer active.'},409);
        }
        if(!await recordPresence(env.SESSIONS,code,reveal,voice))return response(request,{error:'Please retry the TV update.'},503);
        return response(request,{paired:!!room.writerHash});
      }
      if(!route&&request.method==='GET'){
        const presence=await readPresence(env.SESSIONS,code);
        return response(request,{paired:!!room.writerHash,tvOnline:Date.now()-presence.seen<15000,expires:room.expires,reveal:presence.reveal,voice:presence.voice||null});
      }
      if(route==='snapshot'&&request.method==='PUT'){
        if(!await authorized(request,room,true))return response(request,{error:'iPad access required.'},403);
        const value=await body(request);if(!validateSnapshot(value))return response(request,{error:'Invalid character update.'},400);
        const revision=crypto.randomUUID();await env.SESSIONS.put(`rooms/${code}/snapshot`,JSON.stringify({revision,snapshot:value}));return response(request,{revision});
      }
      if(route==='snapshot'&&request.method==='GET'){
        const object=await env.SESSIONS.get(`rooms/${code}/snapshot`);if(!object)return response(request,{paired:!!room.writerHash,snapshot:null,revision:null});
        if(url.searchParams.get('after')===object.etag)return response(request,null,204);
        const snapshot=await object.json();return response(request,{...snapshot,revision:object.etag,paired:!!room.writerHash});
      }
      return response(request,{error:'Method not allowed.'},405);
    }catch(error){return response(request,{error:error.status?error.message:'Device sync is temporarily unavailable. Please retry.'},error.status||503);}
  }
};
