const CACHE="rayaheen-v55";
const SHELL=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./data.js?v=2"];
self.addEventListener("install",e=>{ self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL).catch(()=>{}))); });
self.addEventListener("activate",e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!=="rayaheen-model-v2"&&k!=="rayaheen-media").map(k=>caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch",e=>{ const u=new URL(e.request.url);
  if(u.pathname.includes("/models/")||/jsdelivr\.net/.test(u.host)){ e.respondWith(caches.open("rayaheen-model-v2").then(async c=>{ const h=await c.match(e.request); if(h) return h; const res=await fetch(e.request); if(res.ok) c.put(e.request,res.clone()); return res; })); return; }
  // ملف البيانات (ثابت برقم إصداره): من المحفوظ أولًا، ولا يُحفظ إلا كاملًا
  if(u.origin===location.origin&&/\/data\.js$/.test(u.pathname)){ e.respondWith(caches.open(CACHE).then(async c=>{ const h=await c.match(e.request); if(h) return h; const res=await fetch(e.request); if(res.ok){ const b=await res.clone().text(); if(/const LETTERS=/.test(b)&&/\]\s*;?\s*$/.test(b)) c.put(e.request,res.clone()); } return res; })); return; }
  // الصفحة وحدها هي التي تُستبدل بالصفحة المحفوظة عند انقطاع النت، لا الملفات الأخرى
  if(u.origin===location.origin){ e.respondWith(fetch(e.request).then(res=>{ if(res.ok){ const cp=res.clone(); caches.open(CACHE).then(c=>c.put(e.request,cp)); } return res; }).catch(()=>caches.match(e.request).then(r=>r||(e.request.mode==="navigate"?caches.match("./index.html"):Response.error())))); return; }
  // صوت التلاوة ونص القرآن: الشبكة أولًا مع حفظ نسخة
  if(/everyayah|islamic\.network|alquran\.cloud/.test(u.host)){ e.respondWith(fetch(e.request).then(res=>{ if(res.ok){ const cp=res.clone(); caches.open("rayaheen-media").then(c=>c.put(e.request,cp)); } return res; }).catch(()=>caches.match(e.request))); }
});
// فتح صفحة «لقاءات الحلقة» عند الضغط على تنبيه اللقاء
self.addEventListener("notificationclick",e=>{ e.notification.close(); const go=(e.notification.data&&e.notification.data.go)||"meetings";
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{ for(const c of cs){ if("focus" in c){ try{ c.navigate(c.url.split("#")[0]+"#"+go); }catch(err){} return c.focus(); } } return self.clients.openWindow("./#"+go); })); });
