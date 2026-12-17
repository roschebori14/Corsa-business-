import {describe,it,expect,beforeEach} from 'vitest';
import {getAnalytics,recordVisit} from '../lib/analytics.js';
import {reset} from './fake-db.js';
beforeEach(()=>reset());
describe('getAnalytics',()=>{
  it('returns a full empty series when there is no data',async()=>{
    const r=await getAnalytics({id:'b1'},30,60);
    expect(r.series).toHaveLength(30);expect(r.totals.views).toBe(0);
  });
  it('survives a non-numeric timezone offset instead of throwing',async()=>{
    const r=await getAnalytics({id:'b1'},7,'abc');
    expect(r.series).toHaveLength(7);
  });
  it('counts recorded visits',async()=>{
    const day=new Date().toISOString().slice(0,10);
    await recordVisit({id:'b1'},day,{session:'session-abcdefgh',source:'https://www.google.com/',device:'mobile',ownHost:'corsa.test'});
    const r=await getAnalytics({id:'b1'},7,0);
    expect(r.totals.views).toBe(1);expect(r.totals.unique).toBe(1);
  });
});
