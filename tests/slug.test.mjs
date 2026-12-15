import test from 'node:test';
import assert from 'node:assert/strict';
import {slugifyBusinessName} from '../lib/slug.js';
test('business URLs use readable normalized names',()=>{assert.equal(slugifyBusinessName('Café Rosch & Sons'),'cafe-rosch-sons')});
test('business URLs are short and safe',()=>{assert.equal(slugifyBusinessName('A Very Long Business Name That Keeps Going'),'a-very-long-business-name-th')});
test('empty names use a safe fallback',()=>{assert.equal(slugifyBusinessName('!!!'),'business')});
