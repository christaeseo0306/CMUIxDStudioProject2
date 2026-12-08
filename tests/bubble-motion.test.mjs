import test from 'node:test';
import assert from 'node:assert/strict';
import {boilFrame} from '../src/bubble-motion.js';
test('cloud boil settles from 28 to 3 over 1200ms after the 120ms delay and retains its 8fps six-frame cycle',()=>{
 assert.equal(boilFrame(0).strength,28);assert.equal(boilFrame(120).strength,28);
 assert.equal(boilFrame(720).strength,6.125);assert.equal(boilFrame(1320).strength,3);assert.equal(boilFrame(10000).strength,3);
 assert.equal(boilFrame(124).seed,1);assert.equal(boilFrame(125).seed,2);assert.equal(boilFrame(749).seed,6);assert.equal(boilFrame(750).seed,1);
});
