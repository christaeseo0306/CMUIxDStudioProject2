import { storySteps, storyScenes } from './story-flow.js';
import { bookPages } from './book-flow.js';

export const bookVoiceoverIds=['book-cover','scene-0','scene-1','book-setback','scene-2','scene-3','book-end'];

// Only Curio's lines: never narrate the participant's answers.
const setup = {
  'onboarding-find': 'Find something in your room. A toy, a sock, a spoon. Anything!',
  'onboarding-draw': 'Bring it to life. Add eyes, a smile, a hat.',
  'onboarding-story': 'Answer questions, build its story. Say anything, your story grows.',
  'onboarding-book': 'Watch it become a book! Turn the pages and watch it move.',
  intro: 'Every story needs a hero! Look around. Who could be the main character of your story?',
  camera: 'Find your main character!',
  cutout: 'Shall we bring it to life?',
  draw: 'Add eyes, a smile, a hat.',
  reveal: 'Say hi to your hero!',
  name: 'Let’s give it a name!',
  'name-filled': 'What a nice name, Kylie! Is that right?',
  send: 'Swipe Kylie up to the TV screen.',
  'story-choice': 'Kylie is ready. How do you want to start your story?',
  'book-celebration': 'Congratulations! You’ve made it! You’ve made Kylie’s story!',
  'look-tv': 'Look at your TV!'
};
export const voiceoverLines = [
  ...Object.entries(setup).map(([id,text])=>({id,text})),
  ...storySteps.filter(step=>step.prompt).map(step=>({id:step.id,text:step.prompt.replaceAll('\n',' ')})),
  ...storyScenes.map((scene,index)=>({id:`scene-${index}`,text:scene.caption.replaceAll('\n',' ')})),
  {id:'book-cover',text:"Kylie and the Kitchen Sea"},
  {id:'book-setback',text:bookPages[2].caption},
  {id:'book-end',text:'The End.'}
];
export const neutralVoiceoverText = text => text.replaceAll('Kylie’s','your hero’s').replaceAll("Kylie's","your hero's").replaceAll('Kylie','your hero');
export function voiceoverVariants(){
  return voiceoverLines.flatMap(line=>line.text.includes('Kylie')?[line,{id:`${line.id}-neutral`,text:line.id==='name-filled'?'What a nice name! Is that right?':neutralVoiceoverText(line.text)}]:[line]);
}
export function voiceoverCue({screen,name='',story}){
  if(screen==='detected')return {key:'camera',id:'camera'};
  if(screen==='drawn')screen='draw';
  const step=storySteps.find(step=>step.id===screen);
  const book=step?.id==='story-ending'?story?.book:null;
  const id=book?bookVoiceoverIds[book.page]:step?.kind==='reveal'?(story?.tvMode==='scene'?(step.voice||`scene-${step.scene}`):'look-tv'):screen;
  const line=voiceoverLines.find(line=>line.id===id);
  if(!line)return null;
  const neutral=line.text.includes('Kylie')&&name.trim().toLowerCase()!=='kylie';
  return {key:`${screen}:${id}:${neutral}${book?`:${book.turnId}`:''}`,id:`${id}${neutral?'-neutral':''}`};
}
