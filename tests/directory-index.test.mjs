import test from 'node:test';
import assert from 'node:assert/strict';
import {directoryTokens,directoryIndexKey,isAfterDirectoryCursor} from '../lib/directory-index.js';
test('directory search tokens normalize accents and index prefixes',()=>{
  assert.deepEqual(directoryTokens('Café Beauty'),['ca','caf','cafe','be','bea','beau','beaut','beauty'].filter((x,i,a)=>a.indexOf(x)===i));
});
test('directory index keys are safe Firebase path segments',()=>{
  assert.equal(directoryIndexKey('Health & Wellness'),'health-wellness');
  assert.equal(directoryIndexKey(''),'other');
});
test('directory cursor orders verified then newest then stable id',()=>{
  const cursor='1~100~z9';
  assert.equal(isAfterDirectoryCursor({verified:true,createdAt:99,id:'a'},cursor),true);
  assert.equal(isAfterDirectoryCursor({verified:false,createdAt:200,id:'b'},cursor),true);
  assert.equal(isAfterDirectoryCursor({verified:true,createdAt:101,id:'a'},cursor),false);
});
