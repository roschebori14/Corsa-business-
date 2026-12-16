import test from 'node:test';
import assert from 'node:assert/strict';
import {renderReceipt,receiptNumber,textWidth,clean,_widthTables} from '../lib/receipt.js';
import {normalizeSource,normalizeDevice} from '../lib/analytics-utils.js';
import {receiptToken,verifyReceiptToken} from '../lib/customer-access.js';

const biz={name:'Salon Élégance',address:'Akwa, Douala',phone:'+237 690 000 000',email:'a@b.cm'};
const booking={id:'-Nabc123xyz987',serviceName:'Coupe & brushing',price:15000,duration:60,date:'2026-12-20',time:'14:30',customerName:'Marie Ngo',phone:'+237 677',email:'m@x.cm',status:'confirmed',paymentStatus:'paid'};

test('font width tables cover printable ASCII',()=>{
  assert.equal(_widthTables.W_REG.length,95);assert.equal(_widthTables.W_BOLD.length,95);
});
test('receipt is a well-formed single-page PDF',()=>{
  const pdf=renderReceipt({biz,booking,lang:'fr'});
  const text=pdf.toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4'));assert.ok(text.trimEnd().endsWith('%%EOF'));
  assert.match(text,/\/Count 1/);assert.match(text,/15 000 XAF/);
  const xref=Number(text.match(/startxref\n(\d+)/)[1]);
  assert.equal(text.slice(xref,xref+4),'xref');
});
test('receipt survives hostile text',()=>{
  const pdf=renderReceipt({biz:{name:'A (b) \\ c'},booking:{...booking,customerName:'x'.repeat(400),notes:'😀 emoji ) ( \\',serviceName:'y'.repeat(300)}});
  assert.ok(pdf.length>1000);
});
test('helpers',()=>{
  assert.equal(receiptNumber('-Nabc123xyz987'),'RC-XYZ987');
  assert.equal(clean('“x” – y…'),'"x" - y...');
  assert.ok(textWidth('Hello',10,true)>textWidth('Hello',10,false));
});
test('traffic sources are bucketed',()=>{
  assert.equal(normalizeSource(''),'direct');assert.equal(normalizeSource('direct'),'direct');
  assert.equal(normalizeSource('https://www.google.com/search?q=x'),'google');
  assert.equal(normalizeSource('https://l.facebook.com/l.php'),'facebook');
  assert.equal(normalizeSource('https://corsa.app/','corsa.app'),'corsa_directory');
  assert.equal(normalizeSource('https://example.org/x'),'other');
  assert.equal(normalizeSource('not a url'),'other');
  assert.equal(normalizeDevice('mobile'),'mobile');assert.equal(normalizeDevice('<script>'),'desktop');
});
test('receipt tokens are signed per booking',()=>{
  process.env.JWT_SECRET='x'.repeat(40);
  const t=receiptToken('biz1','b1');
  assert.ok(verifyReceiptToken(t,'biz1','b1'));
  assert.ok(!verifyReceiptToken(t,'biz1','b2'));assert.ok(!verifyReceiptToken('abc','biz1','b1'));
});
