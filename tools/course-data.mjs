// بيطلّع بيانات صفحات المواد (data/courses.json) من ملفات المواد المبنية في F:\دراسة، وصور الملاعب (img/labs/).
//   node tools/course-data.mjs                    ← البيانات بس، لكل المواد
//   node tools/course-data.mjs --shots            ← والصور كمان (فاتح وغامق، webp)
//   node tools/course-data.mjs physics [cs ...]   ← (2026-12-18) المواد دي بس: الباقي بيتاخد من data/courses.json زي ما هو بالظبط
// بيفتح كل ملف مادة بكروم من غير واجهة (tools/cdp.mjs) ويقرا منه: المحاضرات والدروس والملاعب وعدد الأسئلة.
// الكلام المكتوب بإيد لكل ملعب (الاسم والوصف) في tools/labs-text.mjs، واللي مالوش كلام بياخد عنوانه من الملف.
// شغّلها بعد أي رفع لمادة فيه دروس أو ملاعب جديدة (بتقرا build/<المادة>/config.json و changelog.json بس، مابتعدّلش فيهم).
// (2026-12-18) ship.mjs كان بيشغّلها على الـ 9 مواد كل مرة (أكتر من 5 دقايق). دلوقتي:
//   - بياخد المواد اللي اترفعت بس، والمادة اللي مالهاش بيانات في data/courses.json بتتقري لوحدها.
//   - كل ملعب ليه «بصمة» (هاش للملعب في الملف قبل الـ JavaScript + كل الكود والستايل، من غير window.BUILD وكروت أنكي)
//     محفوظة في img/labs/_cache.json مع عنوانه ووصفه. لو البصمة زي ما هي: مابيفتحش الملعب، ومع --shots مابيصوّرهوش تاني
//     لو صورتين الفاتح والغامق موجودين. أي تعديل في كود المادة أو الستايل بيصوّر ملاعب المادة دي كلها تاني (احتياط).
//   - --all-shots: يصوّر كل الملاعب غصب (لو الصور القديمة باظت).
import fs from "fs"; import path from "path"; import crypto from "crypto"; import { fileURLToPath } from "url";
import { open } from "./cdp.mjs";
import TEXT from "./labs-text.mjs";
const HUB = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const BUILD = "F:/آخر/Claude/study/build";
const ARGS = process.argv.slice(2);
const SHOTS = ARGS.includes("--shots") || ARGS.includes("--all-shots"), ALLSHOTS = ARGS.includes("--all-shots");
const COURSES = ["physics", "cs", "calc", "linalg", "elec", "english", "cs50", "icpc", "eng"];
const WANT = ARGS.filter((a) => !a.startsWith("--"));
for (const w of WANT) if (!COURSES.includes(w)) { console.error("✗ مفيش مادة اسمها " + w + " (المواد: " + COURSES.join("، ") + ")"); process.exit(1); }
const CFG = Object.fromEntries(COURSES.map((c) => [c, JSON.parse(fs.readFileSync(`${BUILD}/${c}/config.json`, "utf8"))]));
const OUTF = path.join(HUB, "data", "courses.json");
let prev = { courses: {} }; try { prev = JSON.parse(fs.readFileSync(OUTF, "utf8")); } catch {}
// المواد اللي هتتقري: المطلوبة (أو كلها من غير مواد)، وأي مادة مالهاش بيانات قديمة
const TODO = COURSES.filter((c) => !WANT.length || WANT.includes(c) || !prev.courses[CFG[c].base]);
const shotsDir = path.join(HUB, "img", "labs"), CACHEF = path.join(shotsDir, "_cache.json");
let cache = {}; try { cache = JSON.parse(fs.readFileSync(CACHEF, "utf8")); } catch {}
const B = await open();

// بيتنفّذ جوّه ملف المادة
const READ = `(function(){
  // PGMK-…-PGMK: علامة أرقام صفحات الطباعة، مخفية في الصفحة بس textContent بيقراها (كانت بتظهر في اسم الملعب)
  var T=function(e){return e?e.textContent.replace(/PGMK-[\\w.-]+-PGMK/g,"").replace(/\\s+/g," ").trim():""};
  // اسم الدرس من data-title. ولو ناقص كلامه الإنجليزي («أشكال التوصيل: و و و») بناخد العنوان الظاهر جوّه الدرس
  var TI=function(s){var t=s.dataset.title||"",h=T(s.querySelector("h2")),n=function(x){return (x.match(/[A-Za-z][\\w.+-]*/g)||[]).length};return n(h)>n(t)&&/(^|\\s)(و|الـ|والـ|بالـ|للـ|:)\\s*($|\\s(و|والـ)|:|؟|،)/.test(t)?h:t};
  var secs=[].slice.call(document.querySelectorAll("section.lesson[data-key]"));
  var labs=[];
  secs.forEach(function(s){
    [].slice.call(s.querySelectorAll("[data-lab], .pg[id]")).forEach(function(el){
      var hs=[].slice.call(s.querySelectorAll("h2,h3,h4,h5")).filter(function(h){return h.compareDocumentPosition(el)&4});
      var lid=el.getAttribute("data-lab")||el.id, n=labs.filter(function(x){return x.raw===lid}).length;
      labs.push({raw:lid,id:lid+(n?n+1:""),key:s.dataset.key,lec:s.dataset.lec,lesson:TI(s),head:T(hs[hs.length-1]).slice(0,140),txt:T(el).slice(0,260)});
    });
  });
  var C=window.COURSE||{}, L=C.lectures||{}, Q=window.QS||[];
  return {lede:T(document.querySelector(".lede")), h1:T(document.querySelector(".titles h1")), en:T(document.querySelector(".h1en")),
    lectures:Object.keys(L).map(function(k){return {n:k,t:L[k].title,short:L[k].short,en:L[k].en,lessons:secs.filter(function(s){return s.dataset.lec===k}).map(TI)}}),
    lessons:secs.length, src:C.sources||{}, srcG:C.srcGroups||{}, srcN:C.srcNames||{}, q:Q.length, mcq:Q.filter(function(q){return q.o}).length, plots:document.querySelectorAll("[data-plot]").length, labs:labs};
})()`;

// (2026-12-18) بصمة كل ملعب من الملف نفسه قبل ما الـ JavaScript يشتغل: الكود والستايل كله (من غير window.BUILD اللي فيه رقم الإصدار والتاريخ،
// ومن غير كروت أنكي)، والملعب نفسه في الـ HTML. بيرجّع {code, labs: {"<key>|<lab>|<n>": hash}, plots: {key: hash}}
const SIGS = `(async function(){
  var raw=await (await fetch(location.href)).text(), doc=new DOMParser().parseFromString(raw,"text/html");
  var H=async function(s){var b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return [].map.call(new Uint8Array(b).slice(0,12),function(x){return (x<16?"0":"")+x.toString(16)}).join("")};
  var code=[].map.call(doc.querySelectorAll("script,style"),function(e){return e.textContent}).filter(function(t){var h=t.trimStart();return !/^window\\.BUILD\\s*=/.test(h)&&!/^\\[\\{"id"/.test(h)}).join("\\u0000");
  var out={code:await H(code),labs:{},plots:{}}, cnt={};
  var secs=[].slice.call(doc.querySelectorAll("section.lesson[data-key]"));
  for(var i=0;i<secs.length;i++){var s=secs[i], els=[].slice.call(s.querySelectorAll("[data-lab], .pg[id]"));
    for(var j=0;j<els.length;j++){var lid=els[j].getAttribute("data-lab")||els[j].id, k=s.dataset.key+"|"+lid; cnt[k]=(cnt[k]||0)+1; out.labs[k+"|"+cnt[k]]=await H(els[j].outerHTML);}
    var p=s.querySelector("[data-plot]"); if(p) out.plots[s.dataset.key]=await H(p.outerHTML);}
  return out;
})()`;

// بيفتح درس الملعب، ويستنى، ويرجّع مكانه وعنوانه ووصفه
// nth: ترتيب الملعب بين الملاعب اللي بنفس الاسم في نفس الدرس (درس فيه pytrace مرتين)
const PLACE = (key, sel, th, nth) => `(async function(){
        document.documentElement.setAttribute("data-theme","${th}");
        var a=document.createElement("a"); a.setAttribute("data-go","${key}"); a.href="#"; document.body.appendChild(a); a.click(); a.remove();
        await new Promise(function(r){setTimeout(r,900)});
        var el=[].slice.call(document.querySelectorAll(${JSON.stringify(sel)})).filter(function(x){return x.getBoundingClientRect().height>0})[${nth || 0}];
        if(!el) return null; el.scrollIntoView({block:"start"});
        await new Promise(function(r){setTimeout(r,1400)});
        // (2026-12-24) الشريط اللي تحت، ورسالة «لقيت حاجة غلط»، و«ارجع لمكانك»، وأي حاجة عايمة: كانت بتطلع في الصورة فوق الرسمة
        [].forEach.call(document.body.querySelectorAll("*"),function(x){if(x.contains(el)||el.contains(x))return;var p=getComputedStyle(x).position;if(p==="fixed"||p==="sticky")x.style.setProperty("visibility","hidden","important")});
        // القص على أكبر رسمة جوّه الملعب (البندول، الدايرة...) مش على الأزرار اللي فوقها
        var b=el.getBoundingClientRect(), top=b.top, bot=Math.min(b.bottom, b.top+640);
        var big=function(s){return [].slice.call(el.querySelectorAll(s)).map(function(v){return [v,v.getBoundingClientRect()]}).filter(function(p){return p[1].width>120&&p[1].height>90}).sort(function(p,q){return q[1].width*q[1].height-p[1].width*p[1].height})[0]};
        var vis=big("svg,canvas"), foc=vis||big("img,table,pre");
        if(vis&&vis[1].bottom>bot){var v=vis[1]; bot=Math.min(b.bottom,v.bottom+24); top=Math.max(b.top,Math.min(v.top-60,bot-640));}
        // عنوان الملعب ووصفه: .labh (المحرّك: <b> العنوان و <span> الوصف)، أو أول عنوان وأول فقرة
        var T=function(e){return e?e.textContent.replace(/\\s+/g," ").trim():""}, hh=el.querySelector(".labh>b,h2,h3,h4,h5"), pp=el.querySelector(".labh>span")||(hh&&hh.nextElementSibling&&hh.nextElementSibling.tagName==="P"?hh.nextElementSibling:null);
        // fy: مكان الرسمة في الصورة (0 فوق، 100 تحت) لكارت 4:3، عشان الكارت يقص على الرسمة نفسها (object-position في course.js). 6 = الهامش في shot()
        var iw=b.width+12, ih=bot-top+12, wh=iw*3/4, fy=null;
        if(foc&&ih>wh+4){var f=foc[1], ft=f.top-top+6, fh=Math.min(f.height,b.bottom-f.top), y0=fh+16<=wh?ft+fh/2-wh/2:ft-8; fy=Math.round(100*Math.max(0,Math.min(1,y0/(ih-wh))));}
        return {x:b.left+scrollX,y:top+scrollY,w:b.width,h:bot-top,fy:fy,t:T(hh).slice(0,90),s:T(pp).slice(0,160)};
      })()`;
// أي تغيير في طريقة التصوير (PLACE أو cdp.mjs) بيغيّر البصمة، فالصور كلها بتتصوّر تاني
const RECIPE = crypto.createHash("sha256").update(PLACE("", "", "") + fs.readFileSync(path.join(HUB, "tools", "cdp.mjs"), "utf8")).digest("hex").slice(0, 12);

// (طلب نوح 2026-11-28، بند 27) سطرين في كارت المادة: آخر محاضرة اتضافت، وآخر شيت أو Assignment.
// آخر محاضرة: آخر محاضرة مرقّمة فيها دروس. والشيت: أكبر رقم شيت وأكبر رقم Assignment في مصادر البنك (نفس تقسيم المحرّك للمصادر).
// المادة اللي مصادرها مافيهاش شيتات بأرقام: تقدر تكتبها بإيدها في tools/labs-text.mjs (_sheets: ["..."]).
function latest(d, tx) {
  const num = d.lectures.filter((l) => /^\d+$/.test(l.n) && l.lessons.length);
  const L = num.length ? num.reduce((a, b) => (+b.n > +a.n ? b : a)) : null;
  let sh = null, as = null, m;
  for (const k of Object.keys(d.src)) {
    const n = String(d.srcN[k] || d.src[k] || "") + " " + k, g = d.srcG[k];
    if (g && g !== "sheet") continue;
    if ((m = /assignment\s*#?\s*(\d+)/i.exec(n))) { if (!as || +m[1] > as) as = +m[1]; continue; }
    if ((m = /sheet[\s_#-]*(\d+)|شيت\s*(\d+)/i.exec(n))) { const v = +(m[1] || m[2]); if (sh == null || v > sh) sh = v; }
  }
  const sheets = tx._sheets || [sh != null ? "الشيت " + sh : "", as ? "Assignment " + as : ""].filter(Boolean);
  return { lec: L ? { n: L.n, t: L.t } : null, sheets };
}
const fresh = {}, T0 = Date.now(); let opened = 0, shot = 0, reused = 0;
if (SHOTS) fs.mkdirSync(shotsDir, { recursive: true });
for (const c of TODO) {
  const cfg = CFG[c], t0 = Date.now();
  let cl = []; try { cl = JSON.parse(fs.readFileSync(`${BUILD}/${c}/changelog.json`, "utf8")); } catch {}
  const file = cfg.htmlOut;
  await B.go(file);
  const d = await B.ev(READ), sg = await B.ev(SIGS);
  const tx = TEXT[cfg.base] || {};
  if (process.env.DUMP) fs.appendFileSync(process.env.DUMP, d.labs.map((l) => cfg.base + " | " + l.id + " | " + l.lesson + " | " + l.head + " || " + l.txt).join("\n") + "\n");
  const labs = d.labs.map((l) => ({ id: l.id, raw: l.raw, lec: l.lec, key: l.key, lesson: l.lesson, t: (tx[l.id] || [])[0] || l.head.replace(/^➕\s*/, "").replace(/^جرّب بإيدك:\s*/, "") || l.lesson, d: (tx[l.id] || [])[1] || "", star: !!(tx[l.id] || [])[2] }));
  // التفاضل مفيهوش ملاعب: بنعرض رسومات منه بدلها (tx._plots)
  const extra = (tx._plots || []).map((p) => ({ id: "plot-" + p[0], key: p[0], t: p[1], d: p[2], plot: true }));
  const old = cache[cfg.base] || {}, now = {}, seen = {};
  // كل ملعب بيتفتح (عشان اسمه ووصفه من الملعب نفسه)، والصورة بتتاخد مع --shots بس. والملعب اللي بصمته زي ما هي مابيتفتحش.
  for (const l of labs.concat(extra)) {
    const sel = l.plot ? `[data-key="${l.key}"] [data-plot]` : `section[data-key="${l.key}"] [data-lab="${l.raw}"], section[data-key="${l.key}"] .pg#${l.raw}`;
    const sk = l.key + "|" + l.raw; seen[sk] = (seen[sk] || 0) + 1;
    const sig = RECIPE + sg.code + (l.plot ? sg.plots[l.key] || "-" : sg.labs[sk + "|" + seen[sk]] || "-");
    const o = old[l.id] && old[l.id].sig === sig ? old[l.id] : null;
    const img = (th) => path.join(shotsDir, `${cfg.base}-${l.id}-${th[0]}.webp`);
    const needShot = SHOTS && (ALLSHOTS || !old[l.id] || old[l.id].shot !== sig || !fs.existsSync(img("light")) || !fs.existsSync(img("dark")));
    let r = o ? { t: o.t, s: o.s, fy: o.fy } : null, shotSig = old[l.id] ? old[l.id].shot || null : null;
    if (o && !needShot) reused++;
    else {
      opened++;
      for (const th of needShot ? ["light", "dark"] : ["light"]) {
        const rr = await B.ev(PLACE(l.key, sel, th, seen[sk] - 1));
        if (!rr) { r = null; break; }
        if (th === "light") r = rr;
        if (needShot) { await B.shot(rr, img(th)); shot++; }
      }
      if (!r) { console.log("✗ صورة", cfg.base, l.id); continue; }
      if (needShot) shotSig = sig;
    }
    if (!l.plot) { if (r.t && !(tx[l.id] || [])[0]) l.t = r.t.replace(/^(ملعب|➕|🧪)\s*:?\s*/u, ""); if (r.s && !(tx[l.id] || [])[1]) l.d = r.s; }
    if (r.fy != null) l.fy = r.fy;
    now[l.id] = { sig, t: r.t || "", s: r.s || "", shot: shotSig, fy: r.fy == null ? null : r.fy };
  }
  cache[cfg.base] = now;
  for (const l of labs.concat(extra)) l.img = fs.existsSync(path.join(shotsDir, `${cfg.base}-${l.id}-l.webp`));
  fresh[cfg.base] = {
    code: cfg.code, key: cfg.key, ar: d.h1, en: d.en, lede: d.lede, ver: cl[0] ? { v: cl[0].v, date: cl[0].date } : null,
    counts: { lessons: d.lessons, q: d.q, mcq: d.mcq, labs: labs.length, plots: d.plots },
    lectures: d.lectures, labs, plots: extra,
    draft: (cfg.draft || []).map(String),
    latest: latest(d, tx),
    // كارت «جديد» في الرئيسية (جلسة الدمج 2026-11-09): البنود العلمية (type مش sys) من آخر 14 يوم، 4 بالكتير
    news: cl.filter((e) => Date.now() - Date.parse(e.date) < 14 * 864e5).flatMap((e) => e.items.filter((x) => x && typeof x === "object" && x.type !== "sys").map((x) => ({ t: String(x.t || "").replace(/<[^>]+>/g, ""), date: e.date, lec: x.lec || "", key: x.key || "" }))).slice(0, 4),
  };
  console.log("✓", cfg.base, "دروس", d.lessons, "أسئلة", d.q, "ملاعب", labs.length, "(" + Math.round((Date.now() - t0) / 1000) + "ث)");
}
// نفس ترتيب المواد، والمادة اللي ماتقرتش بتتاخد من الملف القديم زي ما هي
const out = { gen: new Date().toISOString().slice(0, 10), courses: {} };
for (const c of COURSES) out.courses[CFG[c].base] = fresh[CFG[c].base] || prev.courses[CFG[c].base];
for (const k of Object.keys(prev.courses)) if (!(k in out.courses)) out.courses[k] = prev.courses[k];
fs.writeFileSync(OUTF, JSON.stringify(out));
if (Object.keys(fresh).length) { fs.mkdirSync(shotsDir, { recursive: true }); fs.writeFileSync(CACHEF, JSON.stringify(cache, null, 1) + "\n"); }
const skipped = COURSES.filter((c) => !TODO.includes(c)).length;
console.log("→ data/courses.json", Math.round(fs.statSync(OUTF).size / 1024) + " KB · اتقرا " + TODO.length + " مادة" + (skipped ? " (و" + skipped + " زي ما هي)" : "") + " · ملاعب: اتفتح " + opened + "، من الذاكرة " + reused + (SHOTS ? "، صور " + shot : "") + " · ⏱ " + Math.round((Date.now() - T0) / 1000) + "ث");
B.close();
