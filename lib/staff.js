export const dayOf=date=>['sun','mon','tue','wed','thu','fri','sat'][new Date(String(date)+'T00:00:00Z').getUTCDay()];
export const validClock=value=>typeof value==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value);
export const validWeekly=value=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([day,hours])=>['mon','tue','wed','thu','fri','sat','sun'].includes(day)&&hours&&typeof hours==='object'&&(hours.closed===true||(validClock(hours.open)&&validClock(hours.close)&&hours.open<hours.close)));
