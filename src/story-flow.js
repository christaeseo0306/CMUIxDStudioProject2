import { isBook } from './book-flow.js';
// Revised Wizard of Oz storyline from Figma section 94:1396.
export const STORY_REVISION = 'rain-sponge-spoon-v2';
export const STORY_ARTWORK_REVISION = 2;
export const storySteps = [
  {id:'story-choice',stage:0,label:'Story · Choose a path',node:'94:1402',kind:'choice'},
  {id:'story-intro',stage:0,label:'Story · Adventure introduction',node:'94:1398',kind:'intro',prompt:'Great!\nKylie is ready for an adventure!'},
  {id:'story-see',stage:0,label:'The beginning · Kylie in the flood',node:'94:1417',answerNode:'94:1422',kind:'question',prompt:'Let’s say… Kylie’s kitchen suddenly floods with water.\nWhat happens to Kylie?',answer:'Kylie is floating in the kitchen'},
  {id:'story-why',stage:0,label:'The beginning · Why the kitchen flooded',node:'94:1428',kind:'question',prompt:'Why would a flood happen in the first place?',answer:'The rain was pouring so much'},
  {id:'story-setting',stage:0,label:'TV reveal · The flooded kitchen',node:'94:1434',kind:'reveal',scene:0},
  {id:'story-action',stage:1,label:'First try · A sponge boat',node:'94:1487',kind:'question',prompt:'What does Kylie use to float?',answer:'She climbs onto a sponge and uses it like a boat'},
  {id:'story-boat',stage:1,label:'First try · Where Kylie wants to go',node:'94:1480',kind:'question',prompt:'Where does Kylie want to go?',answer:'She wants to reach the top of the kitchen'},
  {id:'story-attempt',stage:1,label:'TV reveal · Sponge boat',node:'94:1563',kind:'reveal',scene:1},
  {id:'story-uh-oh',stage:2,label:'Try again · Uh-oh',node:'94:1578',kind:'narration',advanced:true,prompt:'Uh-oh, something happened to Kylie'},
  {id:'story-wave',stage:2,label:'Try again · Another big wave',node:'94:1572',kind:'narration',advanced:true,prompt:'Let’s say… another big wave pushes Kylie’s sponge away!'},
  {id:'story-setback',stage:2,label:'TV reveal · The big wave',node:'94:1572',kind:'reveal',scene:4,voice:'book-setback'},
  {id:'story-retry',stage:2,label:'Try again · Paddle toward safety',node:'94:1702',answerNode:'94:1709',kind:'question',advanced:true,prompt:'What could Kylie do differently to get to safety?',answer:'She grabs a floating spoon and uses it to paddle'},
  {id:'story-reach',stage:2,label:'TV reveal · The floating spoon',node:'94:1747',kind:'reveal',scene:2},
  {id:'story-result',stage:3,label:'The end · Kylie celebrates',node:'94:1756',kind:'question',prompt:'What happens after Kylie reaches safety?',answer:'Kylie jumps for joy and cheers, “I did it!”'},
  {id:'story-ending',stage:3,label:'TV reveal · Kylie celebrates',node:'94:1756',kind:'reveal',scene:3}
];
// Supplied illustrations: the setback image is also used between the first try and retry.
export const storyScenes = [
  {node:'94:1443',stage:0,image:'Kylie1.png',caption:'The rain poured and poured, flooding the kitchen.\nSoon, Kylie was floating in the water!',questions:['story-see','story-why']},
  {node:'94:1493',stage:1,image:'Kylie2.png',caption:'Kylie climbed onto a sponge and used it like a boat,\nhoping to reach the top of the kitchen.',questions:['story-action','story-boat']},
  {node:'94:1717',stage:2,image:'Kylie4.png',caption:'Another big wave swept Kylie’s sponge away!\nShe grabbed a floating spoon and paddled toward safety.',questions:['story-retry']},
  {node:'94:1763',stage:3,image:'Kylie5.png',caption:'Safe at last, Kylie jumped for joy.\n“I did it!” she cheered.',questions:['story-result']}
];
export const setbackScene={node:'94:1572',stage:2,image:'Kylie3png.png',caption:'But Kylie’s first try didn’t work.',questions:[]};
export const storySceneFor=story=>story.tvScene===4||['story-wave','story-setback','story-retry'].includes(story.step)?setbackScene:storyScenes[story.tvScene];
// Keep the sample visible for new and older paired sessions until final artwork is supplied.
export const sampleStoryImage = '52892.png';
export const storySceneImage = (scene,story={}) => scene.image || (story.artworkRevision!==STORY_ARTWORK_REVISION||story.sampleArtwork!==false?sampleStoryImage:null);
export const storyText = (text,name='Kylie') => text.replaceAll('Kylie',name.trim()||'Kylie');
export const getStoryStep = id => storySteps.find(step=>step.id===id);
export const storyProgressStage = story => getStoryStep(story.step)?.stage??0;
export const newStory = () => ({revision:STORY_REVISION,artworkRevision:STORY_ARTWORK_REVISION,sampleArtwork:true,step:'story-choice',mic:'idle',answers:{},tvScene:-1,tvMode:'ipad',revealId:''});
export function isStory(value){
  if(!value||!getStoryStep(value.step)||!['idle','listening','loading'].includes(value.mic)||!['ipad','question','loading','scene'].includes(value.tvMode)||!Number.isInteger(value.tvScene)||value.tvScene < -1||value.tvScene>storyScenes.length)return false;
  if(value.book!==undefined&&value.book!==null&&(!isBook(value.book)||value.step!=='story-ending'||value.tvMode!=='scene'))return false;
  if(value.artworkRevision!==undefined&&(!Number.isInteger(value.artworkRevision)||value.artworkRevision<1))return false;
  if(value.sampleArtwork!==undefined&&typeof value.sampleArtwork!=='boolean')return false;
  if(value.revision!==undefined&&(typeof value.revision!=='string'||value.revision.length>80))return false;
  if(value.revealId!==undefined&&(typeof value.revealId!=='string'||value.revealId.length>64))return false;
  if(!value.answers||Array.isArray(value.answers)||typeof value.answers!=='object')return false;
  return Object.entries(value.answers).every(([id,answer])=>getStoryStep(id)?.kind==='question'&&typeof answer==='string'&&answer.length<=300);
}
export function enterStoryStep(story,id){
  const step=getStoryStep(id);if(!step)return story;
  const index=storySteps.indexOf(step);
  // Reconstruct the previous reveal when jumping or navigating back; never show a future scene.
  const previous=storySteps.slice(0,index).filter(s=>s.kind==='reveal').at(-1);
  return {...story,book:null,step:id,mic:'idle',revealId:'',tvScene:previous?.scene??-1,tvMode:step.kind==='reveal'?'loading':previous?'question':'ipad'};
}
export function nextStoryStep(story){
  const step=getStoryStep(story.step);
  if(!step||story.mic!=='idle'||step.kind==='choice'||(step.kind==='question'&&!story.answers[step.id]?.trim())||(step.kind==='reveal'&&story.tvMode!=='scene'))return story.step;
  return storySteps[storySteps.indexOf(step)+1]?.id??story.step;
}
export function revealStoryScene(story){
  const step=getStoryStep(story.step);
  if(step?.kind!=='reveal'||story.tvMode==='scene')return story;
  return {...story,mic:'idle',tvScene:step.scene,tvMode:'scene',revealId:crypto.randomUUID()};
}
