// The provided one-second cue is decoded once and scheduled on the audio clock.
// No sound is queued for a later unlock: reloading or enabling audio must not replay it.
export class GlowUpSound {
  constructor({url=new URL('../assets/sounds/confetti-pop.wav',import.meta.url).href,createContext=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)(),fetchAudio=(...args)=>fetch(...args),now=()=>Date.now(),level=.5,delay=1835}={}){Object.assign(this,{url,createContext,fetchAudio,now,level,delay,enabled:true,visible:true,key:'',generation:0});}
  prepare(){
    this.bytes ||= this.fetchAudio(this.url).then(response=>{if(!response.ok)throw Error('Missing sound cue');return response.arrayBuffer();});
    this.bytes.catch(()=>{this.bytes=null;});return this.bytes;
  }
  async unlock(){
    if(this.destroyed||!this.enabled)return;
    try{this.context ||= this.createContext();const resume=this.context.resume();this.buffer ||= this.prepare().then(bytes=>this.context.decodeAudioData(bytes.slice(0)));await resume;this.unlocked=this.context.state==='running';await this.buffer;}catch{this.unlocked=false;this.buffer=null;}
  }
  setEnabled(enabled){this.enabled=enabled;if(!enabled)this.cancel();}
  setVisible(visible){this.visible=visible;if(!visible)this.cancel();}
  async follow(cue){
    if(!cue){this.cancel();this.key='';return;}
    if(cue.id===this.key)return;
    this.cancel();this.key=cue.id;
    if(!this.enabled||!this.visible||!this.unlocked||this.destroyed||!Number.isFinite(cue.startedAt))return;
    const generation=this.generation,due=cue.startedAt+this.delay;
    if(this.now()-due>150)return;
    try{
      const buffer=await this.buffer;
      if(generation!==this.generation||!this.enabled||!this.visible||!buffer||this.context.state!=='running'||this.now()-due>150)return;
      const gain=this.context.createGain();gain.gain.value=this.level;gain.connect(this.context.destination);
      const source=this.context.createBufferSource();source.buffer=buffer;source.connect(gain);this.source=source;this.gain=gain;
      source.onended=()=>{if(this.source===source){this.source=null;gain.disconnect();}};
      source.start(this.context.currentTime+Math.max(0,due-this.now())/1000);
    }catch{/* A blocked or unavailable effect never blocks the visual transition. */}
  }
  cancel(){++this.generation;if(this.source){this.source.onended=null;try{this.source.stop();}catch{}this.source.disconnect();this.source=null;}this.gain?.disconnect();this.gain=null;}
  destroy(){this.destroyed=true;this.cancel();this.context?.close();}
}
