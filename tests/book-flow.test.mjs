import test from 'node:test';
import assert from 'node:assert/strict';
import { createBook,turnBook,reopenBook,isBook,BOOK_END,bookPages } from '../src/book-flow.js';
import { newStory,enterStoryStep,revealStoryScene,isStory } from '../src/story-flow.js';
import { StoryController } from '../src/story-controller.js';

test('a finished book runs cover to five pages to The End and back, retaining its creation date',()=>{
  let book=createBook();const date=book.createdAt,ids=new Set([book.turnId]);
  assert.equal(turnBook(book,-1),book);assert.equal(bookPages.length,5);
  for(let page=1;page<=BOOK_END;page++){book=turnBook(book,1);assert.equal(book.page,page);assert.ok(isBook(book));assert.equal(book.createdAt,date);assert.ok(!ids.has(book.turnId));ids.add(book.turnId);}
  assert.equal(turnBook(book,1),book);
  book=turnBook(book,-1);assert.equal(book.page,5);
  book=reopenBook(book);assert.equal(book.page,0);assert.equal(book.createdAt,date);
});
test('book cursor validation rejects invalid or misplaced paired state',()=>{
  const story={...revealStoryScene(enterStoryStep(newStory(),'story-ending')),book:createBook()};assert.ok(isStory(story));
  for(const bad of [{page:-1},{page:BOOK_END+1},{direction:0},{turnId:''},{createdAt:'no-date'}])assert.equal(isStory({...story,book:{...story.book,...bad}}),false);
  assert.equal(isStory({...story,step:'story-see'}),false);assert.equal(isStory({...story,tvMode:'loading'}),false);
});
test('opening waits for the last TV reveal and reload resumes the current book page',()=>{
  const values=new Map(),storage={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
  let ready=false;const options={storage,name:()=> 'Kylie',onChange:()=>{},onNavigate:()=>{},canProceed:()=>ready};
  const controller=new StoryController(options);controller.enter('story-ending');controller.reveal();
  controller.next();assert.equal(controller.value.book,null);
  ready=true;controller.next();assert.equal(controller.value.book.page,0);
  controller.turnBook(1);controller.turnBook(1);assert.equal(controller.value.book.page,2);
  const restored=new StoryController(options);restored.enter('story-ending',{resume:true});assert.equal(restored.value.book.page,2);
  restored.next();assert.equal(restored.value.book.page,2);
  restored.enter('story-result');assert.equal(restored.value.book,null);controller.leave();restored.leave();
});

test('forward book turns and reading again wait for narration, while back remains available',()=>{
  let finished=false;
  const controller=new StoryController({storage:{getItem:()=>null,setItem:()=>{}},name:()=> 'Kylie',onChange:()=>{},onNavigate:()=>{},canAdvanceBook:()=>finished});
  controller.enter('story-ending');controller.startBook({preview:true});
  controller.turnBook(1);assert.equal(controller.value.book.page,0);
  finished=true;controller.turnBook(1);assert.equal(controller.value.book.page,1);
  finished=false;controller.turnBook(1);assert.equal(controller.value.book.page,1);
  controller.reopenBook();assert.equal(controller.value.book.page,1);
  controller.turnBook(-1);assert.equal(controller.value.book.page,0);controller.leave();
});
