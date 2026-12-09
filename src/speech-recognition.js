const messages={
  'not-allowed':'Microphone access was blocked. Allow microphone and speech recognition for this site, then try again.',
  'service-not-allowed':'Speech recognition is unavailable. On iPad, open Safari and check that Siri is enabled.',
  'audio-capture':'No microphone is available. Check your microphone and try again.',
  network:'Speech recognition lost its connection. Check your Wi-Fi and try again.',
  'no-speech':'I didn’t hear any words. Tap the microphone and try again.',
  'language-not-supported':'English speech recognition is unavailable on this device.'
};

// The browser owns microphone permission and its speech service. Curio creates no audio files.
export class LiveSpeechRecognition {
  constructor({Recognition=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition,onTranscript=()=>{},onEnd=()=>{},onError=()=>{},onState=()=>{},clock=globalThis,now=()=>Date.now(),isVisible=()=>!globalThis.document?.hidden,retryEmptyStart=true}={}){
    Object.assign(this,{Recognition,onTranscript,onEnd,onError,onState,clock,now,isVisible,retryEmptyStart,run:0});
  }
  release(){
    const recognition=this.recognition;this.recognition=null;
    if(recognition)recognition.onresult=recognition.onerror=recognition.onend=recognition.onstart=recognition.onaudiostart=null;
    return recognition;
  }
  finish(error,{ended=false}={}){
    const text=this.text||'';
    // Detach naturally ended services without another abort; stale callbacks
    // must never affect the next recognition attempt.
    if(ended)this.release();this.cancel();error?this.onError(error,text):this.onEnd(text);
  }
  start(){
    this.cancel();this.text='';this.stopping=false;this.retries=0;this.startedAt=this.now();
    if(!this.Recognition){this.onError('Live speech recognition is unavailable in this browser. Open this page in Safari on iPad or Chrome on your laptop, or type your answer.');return;}
    this.begin(this.run);
  }
  begin(run){
    if(run!==this.run)return;
    let recognition;
    try{recognition=new this.Recognition();}catch{this.onError('Speech recognition could not start. Please try again or type your answer.');return;}
    this.recognition=recognition;
    const current=()=>run===this.run&&this.recognition===recognition;
    recognition.lang='en-US';recognition.continuous=true;recognition.interimResults=true;recognition.maxAlternatives=1;
    recognition.onstart=recognition.onaudiostart=()=>{if(current())this.onState('listening');};
    recognition.onresult=event=>{
      if(!current())return;
      const final=[],interim=[];
      for(const result of Array.from(event.results)){const text=result[0]?.transcript?.trim();if(text)(result.isFinal?final:interim).push(text);}
      const finalText=final.join(' '),interimText=interim.join(' ');
      this.text=[finalText,interimText].filter(Boolean).join(' ');
      this.onTranscript({text:this.text,finalText,interimText});
    };
    recognition.onerror=event=>{
      if(!current())return;
      const text=this.text;this.cancel();
      this.onError(messages[event.error]||'Speech recognition stopped. Tap the microphone to try again.',text);
    };
    recognition.onend=()=>{
      if(!current())return;
      if(this.retryEmptyStart&&!this.stopping&&!this.text.trim()&&!this.retries&&this.now()-this.startedAt<1500){
        this.release();this.retries++;this.onState('starting');
        this.retryTimer=this.clock.setTimeout(()=>{this.retryTimer=null;if(run!==this.run)return;if(!this.isVisible()){this.cancel();return;}this.begin(run);},250);
        return;
      }
      this.finish(undefined,{ended:true});
    };
    this.onState('starting');
    try{recognition.start();}catch{this.cancel();this.onError('Speech recognition could not start. Check microphone access and try again.');}
  }
  stop(){
    if(this.stopping)return;this.stopping=true;
    this.clock.clearTimeout(this.retryTimer);this.retryTimer=null;
    const recognition=this.recognition;if(!recognition){this.finish();return;}
    const run=this.run;
    this.stopTimer=this.clock.setTimeout(()=>{if(run===this.run)this.finish();},3000);
    try{recognition.stop();}catch{this.finish();}
  }
  cancel(){
    ++this.run;this.clock.clearTimeout(this.stopTimer);this.clock.clearTimeout(this.retryTimer);this.stopTimer=this.retryTimer=null;
    const recognition=this.release();if(recognition)try{recognition.abort();}catch{}
  }
}
