// Wizard of Oz story script from Figma section 85:1684; voice input is live.
export const storySteps = [
  {id:'story-choice',label:'Story · Choose a path',node:'85:1690',kind:'choice'},
  {id:'story-intro',label:'Story · Adventure introduction',node:'85:1686',kind:'intro',prompt:'Great!\nKylie is ready for an adventure!\nLet’s say...'},
  {id:'story-see',label:'What if · What does Kylie see?',node:'85:1705',answerNode:'85:1710',kind:'question',prompt:'What if Kylie sees the whole kitchen sink flood with water? What does Kylie see?',answer:'Kylie sees her friend in the flood'},
  {id:'story-why',label:'What if · Why is her friend there?',node:'85:1716',kind:'question',prompt:'Why is Kylie’s friend in the flood?',answer:'She was playing around next to the flood'},
  {id:'story-setting',label:'TV reveal · What if',node:'85:1722',kind:'reveal',scene:0},
  {id:'story-action',label:'Try · What does Kylie do?',node:'85:1782',kind:'question',prompt:'What does Kylie do when she sees her friend in the water?',answer:'Kylie will float like a boat to save her!'},
  {id:'story-boat',label:'Try · How does she travel?',node:'85:1775',kind:'question',prompt:'How does Kylie travel through the water?',answer:'She jumps on a sponge and uses it like a boat'},
  {id:'story-attempt',label:'TV reveal · Sponge boat',node:'85:1865',kind:'reveal',scene:1},
  {id:'story-uh-oh',label:'What happened · Uh-oh',node:'85:1880',kind:'narration',advanced:true,prompt:'Uh-oh, something happened to Kylie'},
  {id:'story-wave',label:'What happened · A big wave',node:'85:1874',kind:'narration',advanced:true,prompt:'Let’s say Kylie failed because the wave was too big'},
  {id:'story-setback',label:'TV reveal · First try',node:'85:1874',kind:'reveal',scene:2},
  {id:'story-retry',label:'Try again · Reach for her friend',node:'85:2004',answerNode:'85:2011',kind:'question',advanced:true,prompt:'What would Kylie do differently to save her friend?',answer:'Kylie reached her hand to her friend as much as she can'},
  {id:'story-reach',label:'TV reveal · Reach out',node:'85:2056',kind:'reveal',scene:3},
  {id:'story-result',label:'The end · What happens next?',node:'85:2065',kind:'question',prompt:'What happens after saving her?',answer:'Kylie and her friend go back home safely'},
  {id:'story-ending',label:'TV reveal · Home safely',node:'85:2065',kind:'reveal',scene:4}
];
export const storyScenes = [
  {node:'85:1731',stage:0,image:'52892.png',caption:'Kylie spotted her friend in the flooded kitchen sink.\nHer friend had been playing nearby!',questions:['story-see','story-why']},
  {node:'85:1788',stage:2,image:'52892.png',caption:'Kylie hopped onto a sponge and used it as a boat to reach her friend.',questions:['story-action','story-boat']},
  {node:'85:1886',stage:1,image:'52892.png',faded:true,caption:'But Kylie’s first try didn’t work.',questions:[]},
  {node:'85:2019',stage:2,image:'52892.png',caption:'Kylie stretched out her hand as far as she could to reach her friend.',questions:['story-retry']},
  {node:'85:2072',stage:3,image:'52892.png',caption:'After the rescue, Kylie and her friend went home safely.',questions:['story-result']}
];
export const storyText = (text,name='Kylie') => text.replaceAll('Kylie',name.trim()||'Kylie');
export const getStoryStep = id => storySteps.find(step=>step.id===id);
export const newStory = () => ({step:'story-choice',mic:'idle',answers:{},tvScene:-1,tvMode:'ipad',revealId:''});
export function isStory(value){
  if(!value||!getStoryStep(value.step)||!['idle','listening','loading'].includes(value.mic)||!['ipad','question','loading','scene'].includes(value.tvMode)||!Number.isInteger(value.tvScene)||value.tvScene < -1||value.tvScene>=storyScenes.length)return false;
  if(value.revealId!==undefined&&(typeof value.revealId!=='string'||value.revealId.length>64))return false;
  if(!value.answers||Array.isArray(value.answers)||typeof value.answers!=='object')return false;
  return Object.entries(value.answers).every(([id,answer])=>getStoryStep(id)?.kind==='question'&&typeof answer==='string'&&answer.length<=300);
}
export function enterStoryStep(story,id){
  const step=getStoryStep(id);if(!step)return story;
  const index=storySteps.indexOf(step);
  // Reconstruct the previous reveal when jumping or navigating back; never show a future scene.
  const previous=storySteps.slice(0,index).filter(s=>s.kind==='reveal').at(-1);
  return {...story,step:id,mic:'idle',revealId:'',tvScene:previous?.scene??-1,tvMode:step.kind==='reveal'?'loading':previous?'question':'ipad'};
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
