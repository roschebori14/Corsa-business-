import test from 'node:test';
import assert from 'node:assert/strict';
import {hashAccessToken,isValidBookingId,verifyAccessToken} from '../lib/customer-access.js';

test('booking access tokens are stored as one-way SHA-256 hashes',()=>{
  const token='a'.repeat(64);
  const hash=hashAccessToken(token);
  assert.match(hash,/^[a-f0-9]{64}$/);
  assert.notEqual(hash,token);
  assert.equal(verifyAccessToken(token,hash),true);
  assert.equal(verifyAccessToken('b'.repeat(64),hash),false);
});

test('booking identifiers reject path and traversal characters',()=>{
  assert.equal(isValidBookingId('-Abc_123'),true);
  assert.equal(isValidBookingId('../other'),false);
  assert.equal(isValidBookingId(''),false);
  assert.equal(isValidBookingId('a'.repeat(61)),false);
});
