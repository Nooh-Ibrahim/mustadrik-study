// الشغل من غير نت. أي تعديل في الموقع: زوّد VERSION بواحد، وشغّل node tools/pages.mjs (بيكتب ?v=الإصدار جنب كل ملف CSS و JS في الصفحات).
// - أول فتحة: بيحفظ الصفحة الرئيسية والأيقونات والخط بس (SHELL).
// - كل مادة (وملف الطباعة بتاعها) بتتحفظ أول ما تتفتح بالنت، في حفظ ثابت (CONTENT) مابيتمسحش مع الإصدارات،
//   عشان محدش ينزّل كل المواد مرة واحدة، وعشان التحديث مايمسحش المواد المحفوظة.
// - صفحات الـ HTML: من النت الأول (عشان التحديث يوصل)، ولو مفيش نت من المحفوظ.
// - الباقي (PDF، وأيقونات، وخطوط، وصور الملاعب ودليل الرموز img/): من المحفوظ الأول، وبيتحفظ أول ما يتفتح.
// - من الإصدار 5 المواد مابقتش على GitHub: c.html بيجيبها من السيرفر بالتصريح وبيحفظها في CONTENT بنفسه
//   (باسم السيرفر). النسخ القديمة (courses/) بتفضل لحد ما الجديدة تتحفظ، وبعدها c.html بيمسحها.
// - مابيلمسش localStorage خالص، فالتقدّم بتاع المواد بيفضل زي ما هو.
// الأسامي فيها mustadrak-study لأن كل مواقع nooh-ibrahim.github.io بتتشارك نفس المخزن.
// (الموقع اتنقل لـ /mustadrik-study/ في الإصدار 6، والأسامي فضلت زي ما هي عشان المواد المحفوظة على الأجهزة تفضل.)
const VERSION = 30;
const PREFIX = "mustadrak-study-";
const SHELL = PREFIX + "v" + VERSION;
const CONTENT = PREFIX + "content";
const FILES = [
  "./",
  "index.html",
  "site.css",
  "shared.js",
  "stats.js",
  "me.js",
  "acct.js",
  "home.js",
  "c.html",
  "m.html",
  "key.html",
  "account.html",
  "ui.js",
  "pdf.js",
  "gcode.js",
  "course.js",
  "account.js",
  "link.js",
  "mytime.js",
  "data/courses.json",
  "img/home/bank-card-l.webp",
  "img/home/bank-card-d.webp",
  "img/labs/BAS114_Physics-motion-l.webp",
  "img/labs/BAS114_Physics-motion-d.webp",
  "img/labs/BAS116_Electronics-bbsim-l.webp",
  "img/labs/BAS116_Electronics-bbsim-d.webp",
  "guide.html",
  "manifest.webmanifest",
  "icons/icon-32.png",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/seal.svg",
  "fonts/almarai-ar-400.woff2",
  "fonts/elmessiri-ar-700.woff2",
  "fonts/almarai-ar-700.woff2",
  "fonts/inter-lat.woff2",
  "fonts/plex-ar-400.woff2",
  "fonts/reemkufi-ar-700.woff2"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(SHELL)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

// المواد المحفوظة في الإصدارات القديمة بتتنقل لـ CONTENT قبل ما الإصدار القديم يتمسح.
async function cleanup() {
  const content = await caches.open(CONTENT);
  for (const k of await caches.keys()) {
    if (k.startsWith("hub-")) { await caches.delete(k); continue; } // من اللينكات القديمة
    if (!k.startsWith(PREFIX + "v") || k === SHELL) continue;
    const old = await caches.open(k);
    for (const req of await old.keys()) {
      if (/\/(courses|pdfs)\//.test(req.url) && !(await content.match(req))) await content.put(req, await old.match(req));
    }
    await caches.delete(k);
  }
}

self.addEventListener("activate", (e) => {
  e.waitUntil(cleanup().then(() => self.clients.claim()));
});

// الصفحات وملفات الـ JS والـ CSS والـ JSON (data/courses.json) من النت الأول (عشان أي تعديل يوصل)، والباقي من المحفوظ الأول.
function isPage(req) {
  return req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html") || /\.(js|css|json)$/.test(new URL(req.url).pathname);
}
function cacheFor(url) {
  return caches.open(/\/(courses|pdfs)\//.test(url) ? CONTENT : SHELL);
}

// من النت الأول. لو فيه نسخة محفوظة والنت بطيء (أكتر من 6 ثواني)، نفتح المحفوظ والنت يكمّل يحدّثها في الخلفية.
async function networkFirst(e) {
  const req = e.request, url = req.url.split(/[?#]/)[0];
  const cache = await cacheFor(url);
  const cached = await caches.match(req, { ignoreSearch: true });
  // no-cache: يسأل السيرفر كل مرة لو الملف اتغيّر (GitHub Pages بيخلّي المتصفح يحتفظ بالنسخة 10 دقايق)
  const net = fetch(url, { cache: "no-cache", credentials: "same-origin" }).then((res) => {
    // courses/ بقت تحويل لـ c.html: ماتكتبش التحويل فوق النسخة القديمة المحفوظة (بتفتح من غير نت لحد ما الجديدة تتحفظ)
    if (res.ok && res.type === "basic" && !/\/(courses|pdfs)\//.test(url)) {
      const copy = res.clone();
      e.waitUntil(cache.put(url, copy));
    }
    return res;
  });
  // لينك قديم لمادة (courses/X.html) من غير نت ومن غير نسخة قديمة: يروح لـ c.html (محفوظة، وهي بتفتح المادة من المحفوظ)
  const old = /\/courses\/([A-Za-z0-9]+_[A-Za-z0-9_]+)\.html$/.exec(url);
  if (!cached && old) return net.catch(() => Response.redirect(new URL("../c.html?s=" + old[1], url).href, 302));
  if (!cached) return net.catch(notSaved);
  // الصفحة طالبة ملف إصدار غير اللي محفوظ هنا (?v= من tools/pages.mjs): ماينفعش نديها القديم عشان النت بطيء (تصميم جديد بستايل قديم). القديم بس لو مفيش نت
  const v = new URL(req.url).searchParams.get("v");
  if (/\.(js|css)$/.test(url) && v && v !== String(VERSION)) return net.catch(() => cached);
  const slow = new Promise((ok) => setTimeout(() => ok(cached), 6000));
  return Promise.race([net.catch(() => cached), slow]);
}

// صفحة لسه ماتحفظتش ومفيش نت: رسالة بسيطة، ولينك للصفحة الرئيسية.
function notSaved() {
  const home = self.registration.scope;
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>لا يوجد إنترنت</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F4EEE1;color:#0F1930;font:19px/1.8 "Almarai",Tahoma,sans-serif;text-align:center;padding:16px}
@media (prefers-color-scheme:dark){body{background:#0C1428;color:#EEE8D8}}a{display:inline-block;margin-top:1rem;padding:.6rem 1.4rem;border-radius:.6rem;background:#0B5E58;color:#fff;font-weight:700;text-decoration:none}</style></head>
<body><div><h1 style="font-size:1.5rem;margin:0">هذه الصفحة لم تُحفظ على جهازك بعد</h1><p>افتحها مرة والإنترنت متصل، وبعدها تُفتح دون إنترنت.</p><a href="${home}">ارجع إلى الصفحة الرئيسية</a></div></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

async function cacheFirst(req) {
  const cached = await caches.match(req, { ignoreSearch: true });
  if (cached) return cached;
  const res = await fetch(req);
  if (res.ok && res.type === "basic") {
    const cache = await cacheFor(req.url);
    cache.put(req.url.split(/[?#]/)[0], res.clone());
  }
  return res;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.headers.has("range")) return; // عارض الـ PDF ساعات بيطلب أجزاء: سيبه للنت
  e.respondWith(isPage(req) ? networkFirst(e) : cacheFirst(req));
});
