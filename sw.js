self.addEventListener("install",()=>self.skipWaiting());
// One grouped notification; the status bar icon shows how many are waiting.
self.addEventListener("push",e=>{const d=e.data?.json()||{};e.waitUntil((async()=>{
 const tag=d.critical?"lifelink-sos":"lifelink",old=await self.registration.getNotifications({tag}),n=(old[0]?.data?.n||0)+1;
 await self.registration.showNotification(d.title||"LifeLink BD",{body:d.body,icon:"icon-192.png",badge:`badge-${Math.min(n,10)}.png`,tag,renotify:true,requireInteraction:!!d.critical,...(d.critical?{vibrate:[300,120,300,120,600]}:{}),data:{n,url:d.url||"activity.html"}});
 await self.navigator.setAppBadge?.(n)?.catch(()=>{});
 (await clients.matchAll({type:"window"})).forEach(c=>c.postMessage("push"))})())});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(clients.openWindow(e.notification.data?.url||"activity.html"))});
