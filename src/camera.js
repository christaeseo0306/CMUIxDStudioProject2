export function coverCrop(videoWidth,videoHeight,viewWidth,viewHeight,rect){
  const scale=Math.max(viewWidth/videoWidth,viewHeight/videoHeight);
  const offsetX=(videoWidth*scale-viewWidth)/2,offsetY=(videoHeight*scale-viewHeight)/2;
  return {x:(rect.x+offsetX)/scale,y:(rect.y+offsetY)/scale,width:rect.width/scale,height:rect.height/scale};
}
export class CameraController {
  constructor(mediaDevices=globalThis.navigator?.mediaDevices){this.mediaDevices=mediaDevices;this.stream=null;this.generation=0;}
  async start(video){
    const generation=++this.generation;
    if(!this.mediaDevices?.getUserMedia)throw Error('This browser cannot open the camera. Open the HTTPS demo in Safari, or use the demo image.');
    let stream=this.stream;
    if(!stream){stream=await this.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});}
    if(generation!==this.generation){stream.getTracks().forEach(t=>t.stop());return false;}
    this.stream=stream;video.muted=true;video.autoplay=true;video.playsInline=true;video.srcObject=stream;await video.play();
    return generation===this.generation;
  }
  capture(video,rect){
    if(!video.videoWidth||!video.videoHeight)throw Error('The camera is still opening. Try again in a moment.');
    const crop=coverCrop(video.videoWidth,video.videoHeight,1180,820,rect);
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=Math.round(640*rect.height/rect.width);
    canvas.getContext('2d').drawImage(video,crop.x,crop.y,crop.width,crop.height,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/jpeg',.85);
  }
  stop(){this.generation++;this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;}
}
