// A fixed paper grain makes redraws, undo/redo, and exported character artwork identical.
const tiles=new Map(),patterns=new WeakMap();
function noise(x,y,seed){let n=Math.imul(x+1,374761393)^Math.imul(y+1,668265263)^seed;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
export function crayonGrain(color,size=128){
  const value=parseInt(color.replace('#',''),16),data=new Uint8ClampedArray(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4,fine=noise(x,y,value),coarse=noise(x>>1,y>>1,value+73);
    data[i]=(value>>16)&255;data[i+1]=(value>>8)&255;data[i+2]=value&255;
    data[i+3]=fine<.09?0:fine<.24?Math.round(30+coarse*65):Math.round(175+fine*80);
  }
  return data;
}
function texture(ctx,color){
  let cache=patterns.get(ctx);if(!cache){cache=new Map();patterns.set(ctx,cache);}if(cache.has(color))return cache.get(color);
  let tile=tiles.get(color);
  if(!tile){tile=document.createElement('canvas');tile.width=tile.height=128;const context=tile.getContext('2d');const pixels=context.createImageData(128,128);pixels.data.set(crayonGrain(color));context.putImageData(pixels,0,0);tiles.set(color,tile);}
  const pattern=ctx.createPattern(tile,'repeat');cache.set(color,pattern);return pattern;
}
export function createDrawingStroke(tool,color,point){
  const erase=tool==='pencil';
  return {color:erase?'#000000':color,brush:erase?'eraser':'crayon',erase,width:erase?28:8,points:[point]};
}
export function paintDrawing(canvas,strokes,extra,base){
  const ctx=canvas.getContext('2d');ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,1010,515);ctx.globalCompositeOperation='source-over';
  if(base)ctx.drawImage(base,0,0,1010,515);
  for(const stroke of [...strokes,...(extra?[extra]:[])]){
    if(!stroke.points?.length)continue;
    const crayon=!stroke.erase&&(stroke.brush==='crayon'||!stroke.brush&&stroke.width>4);
    const ink=crayon?texture(ctx,stroke.color):stroke.color;
    ctx.globalCompositeOperation=stroke.erase?'destination-out':'source-over';ctx.strokeStyle=ctx.fillStyle=ink;ctx.lineWidth=stroke.width;ctx.lineCap='round';ctx.lineJoin='round';
    if(stroke.points.length===1){ctx.beginPath();ctx.arc(stroke.points[0].x,stroke.points[0].y,stroke.width/2,0,Math.PI*2);ctx.fill();continue;}
    ctx.beginPath();stroke.points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();
  }
  ctx.globalCompositeOperation='source-over';
}
