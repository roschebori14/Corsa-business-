import test from 'node:test';
import assert from 'node:assert/strict';
import {dayOf,validClock,validWeekly} from '../lib/staff.js';
test('staff calendar maps dates to stable UTC weekdays',()=>{assert.equal(dayOf('2026-12-14'),'mon');assert.equal(dayOf('2026-12-15'),'tue')});
test('staff hours validate strict 24-hour times',()=>{assert.equal(validClock('09:30'),true);assert.equal(validClock('25:00'),false);assert.equal(validClock('9:30'),false)});
test('weekly availability rejects malformed and inverted hours',()=>{assert.equal(validWeekly({mon:{open:'09:00',close:'17:00'}}),true);assert.equal(validWeekly({mon:{open:'17:00',close:'09:00'}}),false);assert.equal(validWeekly({monday:{open:'09:00',close:'17:00'}}),false)});
