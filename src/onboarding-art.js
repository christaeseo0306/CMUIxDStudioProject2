import { imageAsset } from './components.js';
import { figmaAssets } from './figma-assets.js';
const node=(cls='')=>{const n=document.createElement('div');n.className=cls;return n;};
function placed(parent,x,y,w,h,cls=''){const n=node(cls);Object.assign(n.style,{left:`${x}px`,top:`${y}px`,width:`${w}px`,height:`${h}px`,position:'absolute'});parent.append(n);return n;}
function art(parent,file,x,y,w,h){const m=figmaAssets[file],svg=file.endsWith('.svg'),img=imageAsset(file,svg?m.width:w??m.width,svg?m.height:h??m.height,'scene-art');Object.assign(img.style,{left:`${x}px`,top:`${y}px`});parent.append(img);return img;}
function raster(parent,file,x,y,w,h,iw,ih,rotation,flip=false){const outer=placed(parent,x,y,w,h);outer.style.display='grid';outer.style.placeItems='center';const inner=node();Object.assign(inner.style,{width:`${iw}px`,height:`${ih}px`,position:'relative',transform:`rotate(${rotation}deg)${flip?' scaleY(-1)':''}`});outer.append(inner);art(inner,file,0,0,iw,ih);return outer;}
function float(element,index){element.classList.add('onboarding-float');element.style.setProperty('--float-delay',`${-index*.63}s`);element.style.setProperty('--float-duration',`${3.8+index*.33}s`);element.style.setProperty('--float-rise',`${8+index%3*3}px`);return element;}
function animatedPicture(file,still,w,h){const picture=document.createElement('picture'),source=document.createElement('source'),image=document.createElement('img');source.media='(prefers-reduced-motion: reduce)';source.srcset=new URL(still,import.meta.url).href;image.src=new URL(file,import.meta.url).href;image.width=w;image.height=h;image.alt='';image.draggable=false;picture.append(source,image);return picture;}

export function renderOnboardingArtwork(step){
  const root=node('onboarding-artwork');root.setAttribute('aria-hidden','true');
  if(step===0){
    art(root,'462bb.svg',417.1025,299.1025);
    const items=[
      raster(root,'6fab7.png',746,400,182.776,230.496,134.974,202.461,-165,true),
      raster(root,'d1e28.png',207.29,288.61,196.519,178.915,160.092,128.119,157.91,true),
      raster(root,'eb740.png',772.81,300.53,136.925,117.806,121,97,-10.72),
      raster(root,'bde81.png',387,298,381.027,341.003,316.593,252.553,-18.77),
      raster(root,'26448.png',215.27,447.39,178.659,210.839,140.127,183.469,-13.33)
    ];items.forEach(float);
  }else if(step===1){
    const shadow=placed(root,519,559,142,23,'onboarding-walk-shadow');
    const shadowCrop=placed(shadow,0,0,142,23,'onboarding-crop');art(shadowCrop,'fe239.png',.0142,.9062,141.5598,21.5809);
    const pink=placed(root,464.4921875,516.27734375,117.37946,20.26647);pink.style.transform='matrix(-.74548465,-.6665228,.6665228,-.74548465,0,0)';pink.style.transformOrigin='0 0';art(pink,'6bda7.svg',0,0);
    const outer=placed(root,433.597,297.852,342.869,299.297,'onboarding-walker');outer.style.display='grid';outer.style.placeItems='center';
    const walker=node('onboarding-walker-inner');walker.append(animatedPicture('../assets/animations/curio-tape-walk.gif','../assets/figma/446aa.png',334,289));outer.append(walker);
    const yellow=placed(root,707.70654,440,117.37982,20.26653);yellow.style.transform='matrix(.63196188,.77499938,-.77499938,.63196188,0,0)';yellow.style.transformOrigin='0 0';art(yellow,'6c682.svg',0,0);
    const rays=placed(root,673,325,74,46,'onboarding-crop');art(rays,'dd32a.png',.8732,.874,72.4312,44.4038);
  }else if(step===2){
    art(root,'edde5.png',174,261,386,334);
    const white=placed(root,537,350,358,79.556,'onboarding-story-bubble');white.style.setProperty('--bubble-order',0);
    const content=node('onboarding-bubble-enter onboarding-question-bubble');art(content,'59c24.svg',-4.972,-2.763);const text=document.createElement('p');text.textContent='What if tape gets tangled?';content.append(text);white.append(content);
    for(const [i,[file,x,y,flip]] of [['9838c.svg',554.956,466,false],['15ab0.svg',693.5,466,false],['9e0a4.svg',791.5,466,true]].entries()){
      const m=figmaAssets[file],bubble=placed(root,x,y,m.width,m.height,'onboarding-story-bubble');bubble.style.setProperty('--bubble-order',i+1);const inner=node('onboarding-bubble-enter');const image=art(inner,file,0,0);if(flip)image.style.transform='scaleX(-1)';bubble.append(inner);
    }
  }else if(step===3){
    const book=placed(root,365,281,451,301,'onboarding-opening-book');
    for(const side of ['left','right']){const page=placed(book,side==='left'?0:225.5,0,225.5,301,`onboarding-book-half onboarding-book-${side}`);art(page,'cea82.png',side==='left'?0:-225.5,0,451,301);}
    const character=raster(root,'ce9c7.png',257,344.49,364.087,189.839,359.04,179.52,-1.66);character.classList.add('onboarding-book-character');
  }
  return root;
}

export function renderIntroMarch(){
  const root=node('intro-march-artwork');root.setAttribute('aria-hidden','true');
  const viewport=placed(root,312,273,557,349,'intro-march-crop');viewport.append(animatedPicture('../assets/animations/curio-characters-march.gif','../assets/animations/curio-characters-march-still.png',698.7565,349));
  placed(root,233,293,119,277,'intro-march-mask');placed(root,837,293,119,277,'intro-march-mask');return root;
}
