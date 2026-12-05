import test from 'node:test';
import assert from 'node:assert/strict';
import { CameraController, coverCrop } from '../src/camera.js';
test('capture coordinates follow object-fit cover for landscape and portrait cameras',()=>{
  const rect={x:350,y:240,width:480,height:400};
  for(const [w,h]of [[1920,1080],[1080,1920]]){const crop=coverCrop(w,h,1180,820,rect);assert.ok(crop.x>=0&&crop.y>=0);assert.ok(crop.x+crop.width<=w);assert.ok(crop.y+crop.height<=h);assert.ok(Math.abs(crop.width/crop.height-1.2)<.001);}
});
test('camera prefers the rear camera, never requests audio, and stops tracks when leaving',async()=>{
  let constraints,stops=0;const stream={getTracks:()=>[{stop:()=>stops++}]};
  const controller=new CameraController({getUserMedia:async value=>{constraints=value;return stream;}});
  const video={play:async()=>{}};assert.equal(await controller.start(video),true);assert.equal(constraints.audio,false);assert.equal(constraints.video.facingMode.ideal,'environment');assert.equal(video.playsInline,true);assert.equal(video.srcObject,stream);controller.stop();assert.equal(stops,1);
});
test('a late camera permission result is released after navigation instead of reopening capture',async()=>{
  let resolve,stops=0;const controller=new CameraController({getUserMedia:()=>new Promise(r=>{resolve=r;})});const video={play:async()=>{throw Error('Should not start playback');}};
  const pending=controller.start(video);controller.stop();resolve({getTracks:()=>[{stop:()=>stops++}]});assert.equal(await pending,false);assert.equal(stops,1);assert.equal(video.srcObject,undefined);
});
