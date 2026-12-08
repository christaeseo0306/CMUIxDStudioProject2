import {SavedVoiceover} from './voiceover-player.js';
// One owner per session: the paired TV plays; an unpaired iPad plays locally.
export class RoutedVoiceover {
  constructor({onCommand=()=>{},onStatus=()=>{},onComplete=()=>{},createPlayer=options=>new SavedVoiceover(options),...options}={}){
    Object.assign(this,{onCommand,onStatus,onComplete,remote:false,enabled:options.enabled!==false,key:'',cue:null,command:null});
    this.local=createPlayer({...options,onStatus:status=>{if(!this.remote)this.onStatus(status);},onComplete:cue=>{if(!this.remote)this.onComplete(cue);}});
  }
  setRemote(remote){
    if(this.remote===remote)return;this.remote=remote;this.local.stop();
    if(remote)this.send(this.cue);else{this.command=null;this.local.enabled=this.enabled;this.local.key='';this.local.follow(this.cue);this.onCommand();}
  }
  send(cue){
    this.command={requestId:crypto.randomUUID(),enabled:this.enabled,cue:cue?{key:cue.key,id:cue.id}:null};this.completed='';
    this.onStatus(!this.enabled?'muted':cue?'loading':'ready');this.onCommand();
  }
  follow(cue){const key=cue?.key||'';if(key===this.key)return;this.key=key;this.cue=cue;if(this.remote)this.send(cue);else this.local.follow(cue);}
  stop(){if(this.remote){if(this.command?.cue)this.send(null);}else this.local.stop();}
  unlock(){if(!this.remote)return this.local.unlock();}
  replay(){if(this.remote)this.send(this.cue);else this.local.replay();}
  setEnabled(enabled){this.enabled=enabled;this.local.setEnabled(this.remote?false:enabled);if(this.remote)this.send(this.cue);}
  receive(update){
    if(!this.remote||!update||update.requestId!==this.command?.requestId)return;
    if(this.completed===update.requestId)return;
    if(update.status==='complete'){this.completed=update.requestId;this.onStatus('ready');if(this.command.cue)this.onComplete(this.command.cue);}
    else this.onStatus(update.status);
  }
}
