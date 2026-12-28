// بيولّد صفحات الموقع الأربع (index.html و m.html و account.html و guide.html) من src/:
//   src/partials/head.html و nav.html و chip.svg و footer-full.html و footer-short.html (المشترك، مكتوب مرة واحدة)
//   src/pages/<الصفحة>.html: أول سطر <!--@page {...}--> (العنوان والوصف والإعدادات)، وبعده جسم الصفحة، وبعد <!--@scripts--> سكربتاتها.
// الاستخدام: node tools/pages.mjs            (بيكتب الأربع صفحات في جذر المستودع)
//           node tools/pages.mjs --check    (بيقارن بس من غير كتابة، للفحص قبل الرفع)
// ماتعدّلش الصفحات اللي في الجذر بإيدك: عدّل في src/ وشغّل الأداة.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const rd = (p) => fs.readFileSync(p, "utf8");
const P = (n) => rd(path.join(SRC, "partials", n));
const CHECK = process.argv.includes("--check");

const chip = P("chip.svg").trim();
// {{chip class="..."}} و {{chip class="..." role="img" aria-label="..."}}
function chips(html) {
  return html.replace(/\{\{chip([^}]*)\}\}/g, (_, attrs) => {
    const a = attrs.trim();
    return chip.replace(/^<svg /, "<svg " + (a ? a + " " : "")).replace(/ aria-hidden="true"/, / aria-label=/.test(a) ? "" : ' aria-hidden="true"');
  });
}
function fill(tpl, vars) { return tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => (k in vars ? vars[k] : "")); }
// أرقام شريط الرئيسية ({{n_subjects}} و {{n_lectures}} و {{n_lessons}} و {{n_q}} و {{n_labs}}): من data/courses.json، بنفس حساب numbers() في home.js،
// عشان الرقم المكتوب في الصفحة مايتغيّرش قدام الطالب بعد التحميل. (بعد رفع مادة: home.js بيحدّثها لوحده، والمكتوب بيتحدّث مع أول تشغيل للأداة)
const NUM = { n_subjects: 0, n_lectures: 0, n_lessons: 0, n_q: 0, n_labs: 0 };
for (const c of Object.values(JSON.parse(rd(path.join(ROOT, "data", "courses.json"))).courses || {})) {
  if (!c.counts) continue;
  NUM.n_subjects++; NUM.n_lessons += c.counts.lessons || 0; NUM.n_q += c.counts.q || 0; NUM.n_labs += c.counts.labs || 0;
  NUM.n_lectures += (c.lectures || []).filter((l) => /^[1-9]\d*$/.test(String(l.n))).length; // 0 = «ليلة الميدترم» أو Mission 0، مش محاضرة
}
// والكلمة اللي جنب الرقم ({{l_lessons}}: «درسًا» أو «دروس»...): من جدول العدد والمعدود اللي في shared.js نفسه، زي numbers() في home.js
const MSTU = (() => { const w = {}; new Function("window", "localStorage", "location", "document", rd(path.join(ROOT, "shared.js")))(w, { getItem: () => null }, { hostname: "" }, {}); return w.MSTU; })();
for (const [k, noun] of Object.entries({ subjects: "subj", lectures: "lec", lessons: "lesson", q: "qs", labs: "lab" })) NUM["l_" + k] = MSTU.noun(NUM["n_" + k], noun) + (k === "labs" ? " ومحاكاة" : "");
const nums = (html) => html.replace(/\{\{([nl]_\w+)\}\}/g, (_, k) => { if (!(k in NUM)) throw new Error("رقم مش معروف: " + k); return NUM[k]; });

const BOOT_DEFAULT = `<script>try{var t=localStorage.getItem("hub-theme"),g=!localStorage.getItem("mst-name")}catch(e){}document.documentElement.setAttribute("data-theme",t==="dark"?"dark":"light");
// (2026-12-24) قبل التسجيل html.gate (في الرئيسية: الشاشة الأولى والمواد مقفولة، وفي كل الصفحات زر «سجّل» في الشريط)، وبعده html.reg (زر «استدرك الآن» و«حسابك»). قبل الـ CSS عشان مايحصلش وميض
document.documentElement.classList.add(g?"gate":"reg");</script>`;

// (2026-12-24) ?v=<VERSION من sw.js> جنب كل ملف CSS و JS: GitHub Pages بيخلّي المتصفح يحتفظ بالملف 10 دقايق، فاللي فاتح الموقع لحظة التحديث
// كان بياخد الصفحة الجديدة بشكل وسكربتات قديمة. العنوان الجديد بيخلّيه يجيب الجديد على طول. (الـ Service Worker بيشيل الـ ? وبيحفظ بالاسم الأصلي)
const VER = (/const VERSION = (\d+);/.exec(rd(path.join(ROOT, "sw.js"))) || [])[1]; if (!VER) throw new Error("sw.js: مفيش VERSION");
// (2026-12-28) أول فتحة بعد ترقية كبيرة: الـ Service Worker القديم بيجيب الصفحة من النت (جديدة) والسكربتات والستايل من المحفوظ (قديمة)،
// فالصفحة كانت بتطلع مكسورة ومن غير مواد لحد ما الطالب يحدّث بإيده. السطر ده بعد shared.js على طول: لو جيل الملفات (window.MSTV) أقدم من GEN،
// يلغي تسجيل الـ Service Worker ويحمّل الصفحة تاني مرة واحدة (من النت، وبعدها ui.js يسجّل الجديد). من غير Service Worker (localhost) مابيعملش حاجة.
const GEN = 29;
const GUARD = `<script>(function(){if(window.MSTV>=${GEN})return;var n=navigator.serviceWorker,k="mst-up${GEN}";try{if(!n||!n.controller||sessionStorage.getItem(k))return;sessionStorage.setItem(k,"1")}catch(e){return}document.documentElement.style.visibility="hidden";n.getRegistration().then(function(r){return r&&r.unregister()}).catch(function(){}).then(function(){location.reload()})})();</script>`;
const guard = (html) => html.replace(/(<script src="shared\.js(?:\?v=\d+)?"><\/script>)/, "$1\n" + GUARD);
const vers = (html) => html.replace(/((?:src|href)=")([\w-]+\.(?:js|css))(?:\?v=\d+)?"/g, (_, a, file) => a + file + "?v=" + VER + '"');

let changed = 0;
for (const f of fs.readdirSync(path.join(SRC, "pages")).filter((f) => f.endsWith(".html"))) {
  const src = rd(path.join(SRC, "pages", f));
  const m = /^<!--@page\s*(\{[\s\S]*?\})\s*-->\n?/.exec(src);
  if (!m) throw new Error(f + ": مفيش سطر @page في الأول");
  const cfg = JSON.parse(m[1]);
  const rest = src.slice(m[0].length);
  const si = rest.indexOf("<!--@scripts-->");
  const body = nums((si >= 0 ? rest.slice(0, si) : rest).replace(/\s+$/, ""));
  const scripts = si >= 0 ? rest.slice(si + "<!--@scripts-->".length).replace(/^\s+|\s+$/g, "") : "";
  const boot = cfg.boot ? P(cfg.boot) : BOOT_DEFAULT;
  const head = fill(P("head.html"), { title: cfg.title, desc: cfg.desc || "", head_extra: cfg.head_extra ? P(cfg.head_extra).trim() + "\n" : "", boot, style: cfg.style ? "<style>\n" + P(cfg.style).trim() + "\n</style>\n" : "" });
  const nav = fill(P("nav.html"), { cur_guide: cfg.current === "guide" ? ' aria-current="page"' : "", cur_account: cfg.current === "account" ? ' aria-current="page"' : "" });
  const footer = (cfg.footer === "full" ? P("footer-full.html") : cfg.footer === "short" ? P("footer-short.html") : "").replace(/إصدار الموقع: \d+/, "إصدار الموقع: " + VER); // رقم الإصدار في التذييل من sw.js (كان مكتوب بالإيد وفضل 29 في الإصدار 30)
  // (2026-12-24) الشريط والتذييل بعرض الشاشة، وجسم الصفحة جوّه .wrap، إلا لو الصفحة قالت "wrap": false (الرئيسية: أشرطة بعرض الشاشة وكل قسم فيه .wrap بتاعه)
  const inner = cfg.wrap === false ? body : '<div class="wrap">\n' + body + "\n</div>";
  const out = guard(vers(chips(head + `<body${cfg.body_class ? ' class="' + cfg.body_class + '"' : ""}>\n` + nav + inner + "\n" + (footer ? footer.replace(/\s+$/, "") + "\n" : "") + "\n" + (scripts ? scripts + "\n" : "") + "</body>\n</html>\n")));
  const dest = path.join(ROOT, f);
  const old = fs.existsSync(dest) ? rd(dest) : "";
  if (old !== out) { changed++; if (CHECK) console.log("≠ " + f + " (مش مطابقة لـ src)"); else { fs.writeFileSync(dest, out); console.log("✓ " + f); } }
  else console.log("= " + f);
}
// c.html مكتوبة بالإيد: بنحدّث رقم الإصدار جنب سكربتاتها بس
{ const dest = path.join(ROOT, "c.html"), old = rd(dest), out = vers(old); if (old !== out) { changed++; if (CHECK) console.log("≠ c.html (رقم الإصدار جنب السكربتات)"); else { fs.writeFileSync(dest, out); console.log("✓ c.html (رقم الإصدار)"); } } }
if (CHECK && changed) process.exitCode = 1;
