import test from 'node:test';
import assert from 'node:assert/strict';
import {hasExplicitBookingConfirmation,validateAssistantAction} from '../lib/ai-guardrails.js';
const services=[{id:'svc-1'}],base={type:'book',serviceId:'svc-1',date:'2026-12-20',time:'10:00',name:'Alex',phone:'670000000'};
test('AI cannot book without explicit customer confirmation',()=>{
  assert.equal(validateAssistantAction(base,services,[],'I need a haircut next Sunday at 10.'),false);
  assert.equal(validateAssistantAction(base,services,[],'Please book it.'),true);
  assert.equal(validateAssistantAction(base,services,[],"No, don't book it."),false);
  assert.equal(validateAssistantAction(base,services,[],'I do not confirm.'),false);
});
test('short yes is accepted only after an assistant booking confirmation question',()=>{
  const history=[{from:'ai',text:'Would you like me to book that appointment?'}];
  assert.equal(hasExplicitBookingConfirmation(history,'Yes please'),true);
  assert.equal(hasExplicitBookingConfirmation([],'Yes please'),false);
});
test('AI actions must reference a real service and valid booking details',()=>{
  assert.equal(validateAssistantAction({...base,serviceId:'missing'},services,[],'Book it'),false);
  assert.equal(validateAssistantAction({...base,time:'29:99'},services,[],'Book it'),false);
  assert.equal(validateAssistantAction({...base,name:''},services,[],'Book it'),false);
  assert.equal(validateAssistantAction({...base,email:'not-an-email'},services,[],'Book it'),false);
  assert.equal(validateAssistantAction({...base,email:'alex@example.com'},services,[],'Book it'),true);
  assert.equal(validateAssistantAction({type:'check',serviceId:'svc-1',date:'2026-12-20'},services,[],'availability?'),true);
});
