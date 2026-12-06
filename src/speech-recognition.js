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
  constructor({Recognition=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition,onTranscript=()=>{},onEnd=()=>{},onError=()=>{}}={}){
    this.Recognition=Recognition;this.onTranscript=onTranscript;this.onEnd=onEnd;this.onError=onError;this.run=0;
  }
  start(){
    this.cancel();
    if(!this.Recognition){this.onError('Live speech recognition is unavailable in this browser. Open this page in Safari on iPad or Chrome on your laptop, or type your answer.');return;}
    const run=this.run;let recognition;
    try{recognition=new this.Recognition();}catch{this.onError('Speech recognition could not start. Please try again or type your answer.');return;}
    this.recognition=recognition;this.text='';
    recognition.lang='en-US';recognition.continuous=true;recognition.interimResults=true;recognition.maxAlternatives=1;
    recognition.onresult=event=>{
      if(run!==this.run)return;
      // The result list contains earlier final segments and replaceable interim hypotheses.
      // Rebuild it on every event so “she” -> “she was” never becomes “she she was”.
      const final=[],interim=[];
      for(const result of Array.from(event.results)){const text=result[0]?.transcript?.trim();if(text)(result.isFinal?final:interim).push(text);}
      const finalText=final.join(' '),interimText=interim.join(' ');
      this.text=[finalText,interimText].filter(Boolean).join(' ');
      this.onTranscript({text:this.text,finalText,interimText});
    };
    recognition.onerror=event=>{
      if(run!==this.run)return;
      const text=this.text;this.cancel();
      this.onError(messages[event.error]||'Speech recognition stopped. Tap the microphone to try again.',text);
    };
    recognition.onend=()=>{if(run!==this.run)return;const text=this.text;this.cancel();this.onEnd(text);};
    try{recognition.start();}catch{this.cancel();this.onError('Speech recognition could not start. Check microphone access and try again.');}
  }
  stop(){
    const recognition=this.recognition;if(!recognition)return;
    const run=this.run;
    // Some browsers do not deliver end promptly after stop. Preserve the latest hypothesis.
    this.stopTimer=setTimeout(()=>{if(run!==this.run)return;const text=this.text;this.cancel();this.onEnd(text);},3000);
    try{recognition.stop();}catch{const text=this.text;this.cancel();this.onEnd(text);}
  }
  cancel(){
    ++this.run;clearTimeout(this.stopTimer);
    const recognition=this.recognition;this.recognition=null;
    if(recognition){recognition.onresult=recognition.onerror=recognition.onend=null;try{recognition.abort();}catch{}}
  }
}
