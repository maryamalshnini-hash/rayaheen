// تعاهُد: يُنزَّل كل ما يلزم مرة واحدة عند أول فتح، ثم يعمل التطبيق من الجهاز دون إنترنت،
// ولا يحتاج الشبكة بعدها إلا لتنزيل التحديثات (يتغير VER مع كل إصدار فيُنزَّل الجديد وحده).
const VER='144';
const C='taahud-app-'+VER,CS='taahud-static',CX='taahud-asr';
// ما يلزم للتشغيل: التطبيق نفسه (فيه نص المصحف وخطه والتفسير والغريب وأسباب النزول) والأيقونات
const CORE=['app.html','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png'];
// خطوط الواجهة والبطاقات، ومكتبة رمز QR
const FONTCSS=['https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;700&display=swap','https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Aref+Ruqaa:wght@700&display=swap','https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap'];
const LIBS=['https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'];
const isOld=k=>/^taahud-(v\d|app-)/.test(k)&&k!==C;
async function putFresh(c,u){try{const r=await fetch(new Request(u,{cache:'reload'}));if(r.ok){await c.put(u,r);return true}}catch(e){}return false}
async function cacheFonts(s){for(const u of FONTCSS){try{let r=await s.match(u);if(!r){const n=await fetch(u);if(!n.ok)continue;await s.put(u,n.clone());r=n}
 const t=await r.text();const fs=[...t.matchAll(/url\((https:[^)]+)\)/g)].map(m=>m[1]);
 await Promise.all(fs.map(f=>s.match(f).then(h=>h||fetch(f,{mode:'cors'}).then(x=>{if(x.ok)return s.put(f,x)})).catch(()=>{})))}catch(e){}}}
self.addEventListener('install',e=>{e.waitUntil((async()=>{
 const c=await caches.open(C);
 for(const u of CORE)await putFresh(c,u);
 // ما كان محفوظًا من الإصدار السابق (ملفات اللغة والمعاني والصفحات) يُحدَّث معه
 for(const k of (await caches.keys()).filter(isOld)){const oc=await caches.open(k);for(const rq of await oc.keys()){const u=new URL(rq.url);
  if(u.origin!==location.origin||u.pathname.includes('/models/')||u.pathname.includes('/lib/ort/')||CORE.some(x=>u.pathname.endsWith('/'+x)))continue;if(await c.match(rq))continue;
  if(!(await putFresh(c,rq.url))){const old=await oc.match(rq);if(old)await c.put(rq,old)}}}
 const s=await caches.open(CS);await cacheFonts(s);for(const u of LIBS){if(!(await s.match(u)))await putFresh(s,u)}
 // أول تثبيت يعمل فورًا؛ أما التحديث فينتظر أمر التطبيق (زر «حدّث الآن») أو إغلاق التطبيق وفتحه
 if(!self.registration.active)self.skipWaiting();
})())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(isOld).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{const d=e.data;if(d==='skip'){self.skipWaiting();return}
 if(d&&d.warm){e.waitUntil((async()=>{const c=await caches.open(C);let n=0;for(const u of d.warm){if(await c.match(u,{ignoreSearch:true}))continue;if(await putFresh(c,u))n++}
  const s=await caches.open(CS);await cacheFonts(s);if(e.source)e.source.postMessage({warmed:n,ver:VER})})())}});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 // مكتبة نماذج التلاوة: من المحفوظ أولًا
 if(u.host==='cdn.jsdelivr.net'&&/@huggingface\/transformers|onnxruntime-web/.test(u.pathname)){e.respondWith(caches.open(CX).then(c=>c.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));return}
 // الخطوط والمكتبات الثابتة: من المحفوظ أولًا
 if(u.host==='fonts.googleapis.com'||u.host==='fonts.gstatic.com'||u.host==='cdn.jsdelivr.net'){e.respondWith(caches.open(CS).then(c=>c.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}))));return}
 if(u.origin!==location.origin)return;
 // مقاطع «شرح التطبيق بالفيديو» تُشغَّل من الشبكة مباشرة (طلبات جزئية)، فلا تُحفظ
 if(u.pathname.includes('/video/')&&/\.mp4$/.test(u.pathname))return;
 // مكتبة تشغيل نموذج quran-asr (محفوظة مع التطبيق): من المحفوظ أولًا
 if(u.pathname.includes('/lib/ort/')){e.respondWith(caches.open(CX).then(c=>c.match(r,{ignoreSearch:true}).then(m=>m||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));return}
 // ملف نموذج quran-asr يحفظه التطبيق بنفسه
 if(u.pathname.includes('/models/'))return;
 // رقم الإصدار يُسأل عنه من الشبكة دائمًا لمعرفة التحديثات
 if(u.pathname.endsWith('version.json'))return;
 // كل ما سواه: من الجهاز أولًا، ثم الشبكة لما لم يُحفظ بعد
 e.respondWith(caches.open(C).then(async c=>{const m=await c.match(r,{ignoreSearch:true});if(m)return m;
  try{const res=await fetch(r);if(res.ok)c.put(r,res.clone());return res}
  catch(err){return (r.mode==='navigate'&&((await c.match('app.html'))||(await c.match('index.html'))))||Response.error()}}))});
