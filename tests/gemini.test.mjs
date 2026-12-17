import test from 'node:test';
import assert from 'node:assert/strict';
import {callGemini,normalizeContents,extractJson,modelList} from '../lib/gemini.js';
const ok=text=>({ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text}]}}]})});
const fail=(status,body='x')=>({ok:false,status,text:async()=>body});
const base={system:'s',contents:[{role:'user',parts:[{text:'hi'}]}],apiKey:'k',retryDelayMs:1};
test('normalizeContents drops leading model turns and merges same-role turns',()=>{
  const out=normalizeContents([{role:'model',parts:[{text:'old'}]},{role:'user',parts:[{text:'a'}]},{role:'user',parts:[{text:'b'}]},{role:'model',parts:[{text:'c'}]}]);
  assert.deepEqual(out.map(x=>x.role),['user','model']);assert.equal(out[0].parts[0].text,'a\nb');
});
test('extractJson handles fences and surrounding prose',()=>{
  assert.deepEqual(extractJson('```json\n{"reply":"x"}\n```'),{reply:'x'});
  assert.deepEqual(extractJson('Sure! {"reply":"y","action":null} done'),{reply:'y',action:null});
  assert.equal(extractJson('not json'),null);
});
test('falls back to the next model on quota errors',async()=>{
  const seen=[];
  const f=async url=>{seen.push(url.match(/models\/([^:]+)/)[1]);return seen.length<=2?fail(429):ok('{"reply":"hello"}')};
  const r=await callGemini({...base,models:['a','b'],fetchImpl:f});
  assert.equal(r.model,'b');assert.deepEqual(r.json,{reply:'hello'});assert.deepEqual(seen,['a','a','b']);
});
test('falls back when a model does not exist',async()=>{
  const f=async url=>url.includes('/bad:')?fail(404):ok('{"reply":"ok"}');
  assert.equal((await callGemini({...base,models:['bad','good'],fetchImpl:f})).model,'good');
});
test('stops immediately on key problems and reports status',async()=>{
  let calls=0;
  await assert.rejects(()=>callGemini({...base,models:['a','b'],fetchImpl:async()=>{calls++;return fail(403,'API key not valid')}}),e=>e.status===403&&/API key/.test(e.message));
  assert.equal(calls,1);
});
test('ignores thought parts and sends the api key as a header',async()=>{
  let headers;
  const f=async(u,o)=>{headers=o.headers;return {ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:'thinking',thought:true},{text:'{"reply":"final"}'}]}}]})}};
  const r=await callGemini({...base,models:['a'],fetchImpl:f});
  assert.deepEqual(r.json,{reply:'final'});assert.equal(headers['x-goog-api-key'],'k');
});
test('uses supported stable defaults and ignores retired or latest model overrides',()=>{
  assert.deepEqual(modelList('gemini-2.0-flash'),['gemini-3.5-flash-lite','gemini-3.8-flash']);
  assert.deepEqual(modelList('gemini-2.5-flash'),['gemini-3.5-flash-lite','gemini-3.8-flash']);
  assert.deepEqual(modelList('gemini-flash-latest'),['gemini-3.5-flash-lite','gemini-3.8-flash']);
  assert.deepEqual(modelList('gemini-custom-stable'),['gemini-custom-stable','gemini-3.5-flash-lite','gemini-3.8-flash']);
  assert.equal(new Set(modelList('gemini-custom-stable')).size,3);
});

test('tries the next Gemini model after a generic invalid-argument 400',async()=>{
  const seen=[];
  const fetchImpl=async url=>{
    const model=url.match(/models\\/([^:]+)/)[1];seen.push(model);
    return model==='first'?fail(400,'Request contains an invalid argument.'):ok('{"reply":"working"}');
  };
  const result=await callGemini({...base,models:['first','second'],fetchImpl});
  assert.equal(result.model,'second');
  assert.deepEqual(result.json,{reply:'working'});
  assert.deepEqual(seen,['first','second']);
});
test('does not send unsupported thinking configuration by default',async()=>{
  let payload;
  await callGemini({...base,models:['supported'],fetchImpl:async(_url,opts)=>{payload=JSON.parse(opts.body);return ok('{"reply":"ok"}')}});
  assert.equal('thinkingConfig' in payload.generationConfig,false);
});
