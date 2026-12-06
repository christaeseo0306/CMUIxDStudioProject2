import test from 'node:test';
import assert from 'node:assert/strict';
import { crayonGrain } from '../src/crayon-brush.js';

test('crayon grain remains identical when a stroke is redrawn or exported',()=>{
  assert.deepEqual(crayonGrain('#b951d4'),crayonGrain('#b951d4'));
});
test('crayon pigment preserves its selected color with both dry gaps and dense wax',()=>{
  const pixels=crayonGrain('#b951d4');let gaps=0,dense=0,soft=0;
  for(let i=0;i<pixels.length;i+=4){assert.deepEqual(Array.from(pixels.slice(i,i+3)),[185,81,212]);if(pixels[i+3]===0)gaps++;else if(pixels[i+3]>190)dense++;else soft++;}
  const count=pixels.length/4;assert.ok(gaps>count*.05&&gaps<count*.15);assert.ok(dense>count*.6);assert.ok(soft>count*.05);
});
