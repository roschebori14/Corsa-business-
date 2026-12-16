// Date keys represent the business's local calendar day, independent of the viewer's timezone.
export function weekFrom(start) {
  if (!start) return [];
  const first = Date.parse(start+'T00:00:00Z');
  return Array.from({length:7}, (_,index)=>new Date(first+index*86400000).toISOString().slice(0,10));
}

export function bookingSummary(bookings, now) {
  const days = weekFrom(now.date);
  const agenda = bookings
    .filter(b=>days.includes(b.date) && ['confirmed','pending'].includes(b.status))
    .map(({id, date, time, serviceName, customerName, status})=>({id,date,time,serviceName,customerName,status}))
    .sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const count = status => bookings.filter(b=>b.status===status).length;
  const confirmed = bookings.filter(b=>b.status==='confirmed');
  return {
    today:now.date, agenda, bookings:bookings.length, completed:count('completed'),
    cancelled:count('cancelled'), pending:count('pending'),
    upcoming:confirmed.filter(b=>{
      if (b.date!==now.date) return b.date>now.date;
      const [hour,minute] = b.time.split(':').map(Number);
      return hour*60+minute>=now.min;
    }).length,
    revenue:bookings.filter(b=>['confirmed','completed'].includes(b.status))
      .reduce((sum,b)=>sum+(Number(b.price)||0),0),
    aiBookings:bookings.filter(b=>b.source==='ai').length
  };
}
