import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesVerifiedCustomerEmail} from '../lib/customer-accounts.js';
test('customer history matches only the verified email address',()=>{
  assert.equal(matchesVerifiedCustomerEmail({email:'Rosch@example.com',phone:'237600000000'},'rosch@example.com'),true);
  assert.equal(matchesVerifiedCustomerEmail({email:'other@example.com',phone:'237600000000'},'rosch@example.com'),false);
  assert.equal(matchesVerifiedCustomerEmail({phone:'237600000000'},'rosch@example.com'),false);
});
