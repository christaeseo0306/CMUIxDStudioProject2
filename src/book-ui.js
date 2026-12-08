import { imageAsset,createCuriousBubble,createButton,createNextButton,createTVAttention } from './components.js';
import { createStoryProgress } from './story-progress.js';
import { bookPages,BOOK_END,bookPosition } from './book-flow.js';
import { storyScenes,storyText,storySceneImage } from './story-flow.js';
const node=(tag,cls,text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;};
function placed(n,x,y){Object.assign(n.style,{left:`${x}px`,top:`${y}px`});return n;}
function asset(file,w,h,cls,x,y){return placed(imageAsset(file,w,h,cls),x,y);}

export function renderBookIPad(target,story,name,actions){
  const book=story.book;target.classList.add('book-ipad');target.setAttribute('aria-label','Finished storybook');target.dataset.bookPage=String(book.page);
  const end=book.page===BOOK_END;
  const prompt=createCuriousBubble({variant:'long',lines:[end?'You made a storybook!':book.page===0?'Your storybook is ready!':'Turn the pages on your TV.']});
  prompt.classList.add('book-ipad-bubble');target.append(prompt);
  const position=node('p','book-ipad-position',bookPosition(book));position.setAttribute('role','status');
  target.append(node('h1','book-ipad-title',storyText("Kylie and the Kitchen Sea",name)),position);
  const controls=node('div','book-ipad-controls');
  const back=createNextButton({disabled:book.page===0,onClick:actions.previous});back.classList.add('book-previous');back.setAttribute('aria-label','Previous book page');
  const next=createButton({label:book.page===0?'Open my book':end?'Read again':'Next page',size:'medium',onClick:end?actions.reopen:actions.next});
  next.classList.add('book-forward');next.setAttribute('aria-describedby','book-narration-status');
  controls.append(back,next);target.append(controls,node('p','book-ipad-hint','Swipe left or right to turn the pages.'));
  const status=node('p','book-narration-status');status.id='book-narration-status';status.setAttribute('role','status');
  const replay=createButton({label:'Play voiceover',size:'small',variant:'secondary',onClick:actions.replayVoice});replay.classList.add('book-voice-replay');
  target.append(status,replay);updateBookNarration(target,actions.narration());
  let start;
  target.addEventListener('pointerdown',event=>{if(event.target.closest('button,a,.tv-attention')||target.classList.contains('book-is-revealing'))return;start={x:event.clientX,y:event.clientY};target.setPointerCapture(event.pointerId);});
  target.addEventListener('pointerup',event=>{if(!start)return;const dx=event.clientX-start.x,dy=Math.abs(event.clientY-start.y);start=null;if(Math.abs(dx)<Math.max(40,target.getBoundingClientRect().width*.08)||Math.abs(dx)<dy*1.3)return;dx<0?actions.next():actions.previous();});
  target.addEventListener('pointercancel',()=>{start=null;});
}

export function updateBookNarration(target,{complete,status}){
  const next=target.querySelector('.book-forward');if(!next)return;next.disabled=!complete;
  const revealing=status==='revealing';target.classList.toggle('book-is-revealing',revealing);
  let attention=target.querySelector('.tv-attention');
  if(revealing&&!attention){attention=createTVAttention();attention.dataset.nodeId='548:6129';target.append(attention);}
  else if(!revealing)attention?.remove();
  for(const child of target.children)if(!child.classList.contains('tv-attention'))child.inert=revealing;
  const messages={revealing:'Look at your TV. Your book is coming!',loading:'Loading Curio’s voice…',playing:'Curio is reading this page…',blocked:'Tap Play voiceover to begin.',muted:'Tap Play voiceover to turn Curio’s voice on.',error:'The voiceover could not play. Tap Play voiceover to try again.',missing:'The voiceover could not load. Tap Play voiceover to try again.',ready:'Tap Play voiceover to read this page.'};
  target.querySelector('.book-narration-status').textContent=complete?'Finished reading. You can turn the page.':messages[status]||messages.ready;
  target.querySelector('.book-voice-replay .curio-button-label').textContent=complete||status==='playing'?'Replay voice':'Play voiceover';
  target.querySelector('.book-voice-replay').disabled=status==='revealing';
  target.querySelector('.book-ipad-hint').textContent=complete?'Swipe left or right to turn the pages.':'Next unlocks when Curio finishes reading.';
}

export function renderBookTV(story,name){
  const book=story.book,cover=book.page===0,end=book.page===BOOK_END,design=bookPages[book.page-1];
  const frame=node('div','story-tv book-tv');frame.dataset.bookPage=String(book.page);frame.dataset.nodeId=cover?'501:3863':end?'501:3850':design.node;
  frame.setAttribute('aria-label',`${storyText("Kylie and the Kitchen Sea",name)} · ${bookPosition(book)}`);
  // The original Figma spine and page stack stay fixed while the right-hand sheet turns.
  if(cover){
    const progress=createStoryProgress({stage:3,complete:true});frame.append(progress.element);
    frame.append(asset('ba0af.svg',55.3705,769.37,'book-page-stack',1611.052,237.338));
    frame.append(placed(node('div','book-cover-spine'),260,243.002),asset('f21b1.png',14.044,755.263,'book-spine-texture',310.86,243.002));
  }else{
    frame.append(placed(node('div','book-left-leaf'),-961,87),asset('db34d.svg',66.4446,923.245,'book-page-stack',1749.862,80.223));
    frame.append(placed(node('div','book-open-spine'),128.6,87),asset('028fc.png',16.853,906.316,'book-spine-texture',189.63,87));
  }
  const sheet=node('div',`book-sheet ${cover?'book-cover-sheet':'book-open-sheet'}${end?' book-end-sheet':''}`);frame.append(sheet);
  if(cover){
    const art=imageAsset('ca848.png',1294.398,914.468,'book-cover-art');art.style.cssText='position:absolute;left:-.09%;top:-21.33%;width:100.06%;height:121.33%';sheet.append(art);
    const title=node('div','book-cover-title'),heading=node('h1','',storyText("Kylie and the Kitchen Sea",name));
    if(heading.textContent.length>27)heading.style.fontSize=`${86*27/heading.textContent.length}px`;
    title.append(asset('6909c.svg',767,200,'book-title-paper',-10,-6),heading);sheet.append(title);
  }else if(end){
    sheet.append(asset('74925.png',1451,816,'book-end-decoration',46.4,47));
    sheet.append(placed(node('h1','book-end-title','The End'),772.4,372));
    const date=new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric'}).format(new Date(book.createdAt));
    sheet.append(placed(node('p','book-created-date',`Created on ${date}`),772.4,470));
  }else{
    const scene=storyScenes[design.scene],file=storySceneImage(scene,story);
    if(file){const image=imageAsset(file,3405.558,1702.827,'book-page-art');image.alt='Story illustration';Object.assign(image.style,{left:`${design.crop[0]}%`,top:`${design.crop[1]}%`});sheet.append(image);}
    sheet.append(node('div','book-gutter-shade'));
    const caption=node('div','book-page-caption');placed(caption,design.captionAt[0]-218.6,design.captionAt[1]-87);
    caption.append(asset('2e2b8.svg',810,245,'book-caption-paper',-10,-6),node('p','',storyText(design.caption||scene.caption,name).replaceAll('\n',' ')));sheet.append(caption);
  }
  return frame;
}

// Fold the departing sheet around its spine, revealing the next page underneath.
export function animateBookTurn(previous,next,direction){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return {destroy(){}};
  const old=previous?.querySelector('.book-reveal-volume')||previous?.querySelector('.book-sheet'),incoming=next.querySelector('.book-sheet');if(!old||!incoming)return {destroy(){}};
  const leaf=old.cloneNode(true);leaf.setAttribute('aria-hidden','true');leaf.classList.add('book-turning-leaf');next.append(leaf);
  next.classList.add(direction===1?'book-turn-forward':'book-turn-back');
  let timer;const cleanup=()=>{clearTimeout(timer);leaf.remove();next.classList.remove('book-turn-forward','book-turn-back');};
  leaf.addEventListener('animationend',cleanup,{once:true});timer=setTimeout(cleanup,850);
  return {destroy:cleanup};
}
