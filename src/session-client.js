import { syncServiceURL } from './runtime-config.js';
export class DeviceSession {
  constructor(role,onUpdate,onStatus=()=>{},{createChannel=name=>typeof BroadcastChannel==='function'?new BroadcastChannel(name):null}={}) { this.role=role;this.onUpdate=onUpdate;this.onStatus=onStatus;this.createChannel=createChannel;this.room=null;this.revision=null;this.stopped=false;this.pending=null;this.writing=false; }
  async request(path,options={}) {
    const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),10000);
    try {
      const response=await fetch(`${syncServiceURL}${path}`,{...options,signal:controller.signal,headers:{...(options.body?{'Content-Type':'application/json'}:{}),...(this.room?{'Authorization':`Bearer ${this.room.token}`} :{}),...options.headers}});
      if(response.status===204)return null;
      const data=await response.json();if(!response.ok)throw Object.assign(Error(data.error||'Connection failed.'),{status:response.status});return data;
    } finally { clearTimeout(timeout); }
  }
  remember(){try{sessionStorage.setItem(`curio-session-${this.role}`,JSON.stringify(this.room));}catch{}}
  async create(){const data=await this.request('/api/rooms',{method:'POST'});this.room={code:data.code,token:data.readToken};this.remember();this.start();return data;}
  async join(code){const cleaned=code.replace(/[^A-Z2-9]/gi,'').toUpperCase();if(cleaned.length!==8)throw Error('Enter the eight-character code shown on the TV.');const data=await this.request(`/api/rooms/${cleaned}/join`,{method:'POST'});this.room={code:data.code,token:data.writeToken};this.remember();this.start();return data;}
  async restore(){try{this.room=JSON.parse(sessionStorage.getItem(`curio-session-${this.role}`)||'null');}catch{}if(!this.room)return false;try{const data=await this.request(`/api/rooms/${this.room.code}`);if(this.role==='tv')this.revealState=data.reveal||null;this.start();return true;}catch{this.room=null;this.remember();return false;}}
  start(){this.stopped=false;clearTimeout(this.timer);clearTimeout(this.heartbeatTimer);this.openChannel();if(this.role==='tv'){this.poll();this.heartbeat();}else this.status();}
  openChannel(){
    this.channel?.close();this.channel=null;if(!this.room)return;
    // Same-browser previews can deliver actual TV completion without an HTTP round trip.
    // Only a matching active narration request is accepted; separate devices use the relay.
    try{this.channel=this.createChannel(`curio-voice-${this.room.code}`);if(this.channel)this.channel.onmessage=({data})=>{
      if(this.stopped||this.role!=='ipad'||data?.voice?.requestId!==this.expectedVoice)return;
      if(!['loading','playing','blocked','muted','missing','error','complete'].includes(data.voice.status))return;
      this.receiveVoice(data.voice);this.onUpdate({voice:data.voice});
    };}catch{}
  }
  watchVoice(id){
    if(this.role!=='ipad'||this.expectedVoice===id)return;
    this.expectedVoice=id;this.completedVoice='';this.voicePending=!!id;clearTimeout(this.timer);if(!this.statusBusy)this.status();
  }
  receiveVoice(voice){
    if(voice?.requestId!==this.expectedVoice)return;
    if(voice.status==='complete')this.completedVoice=voice.requestId;
    this.voicePending=this.completedVoice!==voice.requestId&&['loading','playing'].includes(voice.status);
  }
  async heartbeat(){if(this.stopped||!this.room)return;try{await this.request(`/api/rooms/${this.room.code}/presence`,{method:'POST',body:JSON.stringify({...(this.revealState?{reveal:this.revealState}:{}),...(this.voiceState?{voice:this.voiceState}:{})})});}catch{}this.heartbeatTimer=setTimeout(()=>this.heartbeat(),5000);}
  async poll(){if(this.stopped||!this.room)return;try{const data=await this.request(`/api/rooms/${this.room.code}/snapshot${this.revision?`?after=${encodeURIComponent(this.revision)}`:''}`);if(data){this.revision=data.revision;this.onUpdate(data);}this.onStatus('connected');}catch(error){this.onStatus('reconnecting',error.message);if(error.status===401||error.status===404){this.stop();this.room=null;this.remember();this.onStatus('ended',error.message);return;}}this.timer=setTimeout(()=>this.poll(),550);}
  reportReveal(id,phase){
    if(this.role!=='tv'||!this.room||this.stopped)return;
    this.revealState={id,phase};
    this.request(`/api/rooms/${this.room.code}/presence`,{method:'POST',body:JSON.stringify({reveal:this.revealState})}).catch(()=>{});
  }
  reportVoice(voice){
    if(this.role!=='tv'||!this.room||this.stopped)return;
    try{this.channel?.postMessage({voice});}catch{}
    this.voiceState=voice;this.request(`/api/rooms/${this.room.code}/presence`,{method:'POST',body:JSON.stringify({voice})}).catch(()=>{});
  }
  watchReveal(id){
    if(this.role!=='ipad'||this.expectedReveal===id)return;
    this.expectedReveal=id;clearTimeout(this.timer);if(!this.statusBusy)this.status();
  }
  async status(){
    if(this.stopped||!this.room||this.statusBusy)return;this.statusBusy=true;
    try{const data=await this.request(`/api/rooms/${this.room.code}`);this.receiveVoice(data.voice);this.onUpdate(data);this.onStatus(data.tvOnline?'connected':'waiting');}
    catch(error){this.onStatus('reconnecting',error.message);if(error.status===401||error.status===404){this.stop();this.room=null;this.remember();this.onStatus('ended',error.message);}}
    finally{this.statusBusy=false;}
    if(!this.stopped&&this.room)this.timer=setTimeout(()=>this.status(),this.voicePending?100:550);
  }
  publish(snapshot){if(!this.room)return;this.pending=snapshot;if(!this.writing)this.flush();}
  async flush(){if(!this.pending||!this.room||this.stopped)return;this.writing=true;const value=this.pending;this.pending=null;try{await this.request(`/api/rooms/${this.room.code}/snapshot`,{method:'PUT',body:JSON.stringify(value)});}catch(error){if(!this.pending)this.pending=value;this.onStatus('reconnecting',error.message);this.writing=false;clearTimeout(this.retryTimer);this.retryTimer=setTimeout(()=>this.flush(),1800);return;}this.writing=false;if(this.pending)this.flush();}
  stop(){this.stopped=true;clearTimeout(this.timer);clearTimeout(this.heartbeatTimer);clearTimeout(this.retryTimer);this.pending=null;this.expectedVoice='';this.voicePending=false;this.channel?.close();this.channel=null;}
  async end(){if(this.room)await this.request(`/api/rooms/${this.room.code}`,{method:'DELETE'});this.stop();this.room=null;this.remember();this.onStatus('ended');}
}
