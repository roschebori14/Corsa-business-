export function matchesVerifiedCustomerEmail(booking,email){
  const verified=String(email||'').trim().toLowerCase();
  return !!verified&&String(booking?.email||'').trim().toLowerCase()===verified;
}
