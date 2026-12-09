export const MUSIC_LEVEL=.15, MUSIC_DUCK_LEVEL=.03;
export const musicTrackFor=(screen,story)=>screen==='story-ending'||story?.book?null:screen.startsWith('story-')?'story':'intro';
export const musicActiveFor=(screen,story)=>musicTrackFor(screen,story)!==null;
export class BackgroundMusic {
  constructor({url=new URL('../assets/music/curio-story-playground.mp3',import.meta.url).href,id='curio-background-music',createAudio=()=>new Audio(url),createContext=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)(),schedule=(fn,delay)=>setTimeout(fn,delay),cancel=id=>clearTimeout(id)}={}){
    Object.assign(this,{createContext,schedule,cancel,active:false,outputEnabled:true,captureActive:false,visible:true,unlocked:false,destroyed:false,ducks:new Set()});
    this.audio=createAudio();this.audio.loop=true;this.audio.preload='metadata';this.audio.volume=1;
    this.audio.id=id;this.audio.hidden=true;this.audio.setAttribute('aria-hidden','true');this.audio.dataset.state='waiting';
  }
  get shouldPlay(){return this.active&&this.outputEnabled&&!this.captureActive&&this.visible&&!this.destroyed;}
  get level(){return this.shouldPlay?(this.ducks.size?MUSIC_DUCK_LEVEL:MUSIC_LEVEL):0;}
  fade(level,seconds){
    this.audio.dataset.level=String(level);if(!this.gain)return;
    const param=this.gain.gain,now=this.context.currentTime;
    if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(now);else{param.cancelScheduledValues(now);param.setValueAtTime(param.value,now);}
    param.linearRampToValueAtTime(level,now+seconds);
  }
  async unlock(){
    if(this.destroyed||!this.outputEnabled||this.captureActive)return;
    if(this.unlocked){if(this.context.state!=='running')await this.context.resume().catch(()=>{});this.sync();return;}
    try{
      if(!this.context){this.context=this.createContext();this.gain=this.context.createGain();this.gain.gain.value=0;this.source=this.context.createMediaElementSource(this.audio);this.source.connect(this.gain);this.gain.connect(this.context.destination);}
      // Both operations begin in the originating tap, including Safari's media unlock.
      const resume=this.context.resume(),play=this.audio.play();
      await Promise.all([resume,play]);if(this.destroyed){this.audio.pause();return;}
      this.unlocked=true;this.sync(!this.shouldPlay);
    }catch{this.audio.dataset.state='blocked';}
  }
  setActive(active){if(this.active===active)return;this.active=active;this.sync();}
  setCaptureActive(active){if(this.captureActive===active)return;this.captureActive=active;this.sync(true);}
  setOutputEnabled(enabled){if(this.outputEnabled===enabled)return;this.outputEnabled=enabled;this.sync(!enabled);}
  setVisible(visible){if(this.visible===visible)return;this.visible=visible;this.sync(!visible);}
  setDucking(reason,enabled){const before=this.ducks.size;enabled?this.ducks.add(reason):this.ducks.delete(reason);if(before!==this.ducks.size)this.fade(this.level,enabled ? .15 : .75);}
  sync(immediate=false){
    this.cancel(this.pauseTimer);this.pauseTimer=null;
    if(!this.shouldPlay){
      this.fade(0,immediate?0:1);
      const pause=()=>{if(!this.shouldPlay){this.audio.pause();this.audio.dataset.state='paused';}};
      if(immediate||!this.unlocked)pause();else this.pauseTimer=this.schedule(pause,1000);
      return;
    }
    if(!this.unlocked)return;
    this.audio.dataset.state='playing';this.fade(this.level,.75);
    if(this.audio.paused)this.audio.play().catch(()=>{if(this.shouldPlay)this.audio.dataset.state='blocked';});
  }
  destroy(){this.destroyed=true;this.cancel(this.pauseTimer);this.audio.pause();this.audio.dataset.state='paused';this.source?.disconnect();this.gain?.disconnect();this.context?.close();}
}

// Prime both tracks in the same user gesture, then crossfade at the story choice.
export class StoryMusic {
  constructor({createPlayer=options=>new BackgroundMusic(options)}={}){
    this.tracks={intro:createPlayer({id:'curio-music-intro'}),story:createPlayer({id:'curio-music-story',url:new URL('../assets/music/curio-story-option-2.mp3',import.meta.url).href})};
  }
  get elements(){return Object.values(this.tracks).map(player=>player.audio);}
  get unlocked(){return Object.values(this.tracks).every(player=>player.unlocked);}
  setMicrophoneActive(active){Object.values(this.tracks).forEach(player=>player.setCaptureActive(active));}
  setTrack(track){for(const [name,player] of Object.entries(this.tracks))player.setActive(name===track);}
  unlock(){return Promise.all(Object.values(this.tracks).map(player=>player.unlock()));}
  setOutputEnabled(value){Object.values(this.tracks).forEach(player=>player.setOutputEnabled(value));}
  setVisible(value){Object.values(this.tracks).forEach(player=>player.setVisible(value));}
  setDucking(reason,value){Object.values(this.tracks).forEach(player=>player.setDucking(reason,value));}
  destroy(){Object.values(this.tracks).forEach(player=>player.destroy());}
}
