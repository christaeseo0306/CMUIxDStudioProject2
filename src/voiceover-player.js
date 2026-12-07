import { voiceoverAssets } from './voiceover-assets.js';

export class SavedVoiceover {
  constructor({assets=voiceoverAssets,enabled=true,fetchAudio=(...args)=>globalThis.fetch(...args),createContext=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)(),onStatus=()=>{},onComplete=()=>{}}={}){
    Object.assign(this,{assets,enabled,fetchAudio,createContext,onStatus,onComplete});this.cache=new Map();this.generation=0;this.key='';this.cue=null;this.pending=null;this.unlocked=false;
  }
  follow(cue){
    const key=cue?.key||'';if(key===this.key)return;
    this.key=key;this.cue=cue;this.stop();this.queue();
  }
  queue(){
    if(!this.cue)return;
    if(!this.enabled){this.onStatus('muted');return;}
    if(!this.assets.clips[this.cue.id]){this.onStatus('missing');return;}
    this.pending=this.cue;
    if(this.unlocked)this.playPending();else this.onStatus('blocked');
  }
  async unlock(){
    if(!this.enabled)return;
    try{
      this.context ||= this.createContext();
      await this.context.resume();this.unlocked=true;
      if(this.pending)this.playPending();
    }catch{this.unlocked=false;this.onStatus('blocked');}
  }
  async playPending(){
    const cue=this.pending;if(!cue)return;this.pending=null;
    const generation=this.generation,clip=this.assets.clips[cue.id];this.onStatus('loading');
    try{
      let audio=this.cache.get(clip.file);
      if(!audio){
        audio=(async()=>{const response=await this.fetchAudio(new URL(`../assets/voiceover/${clip.file}`,import.meta.url).href);if(!response.ok)throw Error('Missing recording');return this.context.decodeAudioData(await response.arrayBuffer());})();
        this.cache.set(clip.file,audio);audio.catch(()=>this.cache.delete(clip.file));
      }
      const buffer=await audio;
      if(generation!==this.generation||!this.enabled)return;
      if(this.context.state!=='running'){this.pending=cue;this.unlocked=false;this.onStatus('blocked');return;}
      const source=this.context.createBufferSource();source.buffer=buffer;source.connect(this.context.destination);
      source.onended=()=>{if(generation===this.generation&&this.source===source){this.source=null;this.onStatus('ready');this.onComplete(cue);}};
      this.source=source;source.start();this.onStatus('playing');
    }catch{if(generation===this.generation)this.onStatus('error');}
  }
  stop(){
    ++this.generation;this.pending=null;
    if(this.source){this.source.onended=null;try{this.source.stop();}catch{}this.source=null;}
    this.onStatus(this.enabled?'ready':'muted');
  }
  replay(){this.stop();this.queue();if(!this.unlocked)this.unlock();}
  setEnabled(enabled){this.enabled=enabled;this.stop();if(enabled){this.queue();if(!this.unlocked)this.unlock();}}
}
