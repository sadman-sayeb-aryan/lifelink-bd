self.addEventListener("push",e=>{const d=e.data?.json()||{};e.waitUntil(self.registration.showNotification(d.title||"LifeLink BD",{body:d.body,icon:"icon-192.png",badge:"icon-192.png"}))});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(clients.openWindow("activity.html"))});
