self.addEventListener("install",()=>self.skipWaiting());
// One grouped notification; the status bar icon shows how many are waiting.
self.addEventListener("push",e=>{const d=e.data?.json()||{};e.waitUntil((async()=>{
 const old=await self.registration.getNotifications({tag:"lifelink"}),n=(old[0]?.data?.n||0)+1;
 await self.registration.showNotification(d.title||"LifeLink BD",{body:d.body,icon:"icon-192.png",badge:`badge-${Math.min(n,10)}.png`,tag:"lifelink",renotify:true,data:{n}});
 await self.navigator.setAppBadge?.(n)?.catch(()=>{})})())});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(clients.openWindow("activity.html"))});
