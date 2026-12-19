const C='corsa-v2';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['/offline.html'])))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||e.request.url.includes('/api/'))return;
  if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>caches.match('/offline.html')));
});

self.addEventListener('push',event=>{
  let data={};try{data=event.data?event.data.json():{}}catch{}
  event.waitUntil(self.registration.showNotification(String(data.title||'CORSA Business'),{
    icon:'/icon-192.png',badge:'/icon-192.png',
    body:String(data.body||'You have a new business update.'),data:{url:data.url||'/dashboard'}
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const target=new URL(event.notification.data?.url||'/dashboard',self.location.origin).href;
  event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    for(const client of list){if(client.url===target&&'focus'in client)return client.focus();}
    return clients.openWindow(target);
  }));
});
