// صور «دليل الرموز» (key.html): كل رمز بشكله الحقيقي من ملف مادة مبني، فاتح وغامق → img/key/<الاسم>-l.webp و -d.webp
//   node tools/key-shots.mjs            (كلهم)
//   node tools/key-shots.mjs big mn     (دول بس)
// شغّلها لو شكل حاجة في المحرّك اتغيّر (core/). الأسماء هنا هي اللي key.html بيستخدمها.
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
import { open, sleep } from "./cdp.mjs";
const HUB = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const BUILD = "F:/آخر/Claude/study/build";
const OUT = path.join(HUB, "img", "key"); fs.mkdirSync(OUT, { recursive: true });
const file = (c) => JSON.parse(fs.readFileSync(`${BUILD}/${c}/config.json`, "utf8")).htmlOut;
// c المادة، sel العنصر، tab تاب (b الأسئلة، s المحاكاة، p تقدّمي، m المهم)، sib = العنصر واللي بعده، run = كود قبل الصورة (w = استنى، vis = ظاهر، at = افتح درس العنصر ده)، after = كود بعدها
// pad = المسافة حوالين العنصر (0 للشرايط العايمة، عشان كلام الصفحة اللي تحتها مايدخلش الصورة)، end = الصورة تقف عند آخر العنصر ده، dir = فولدر تاني جوّه img، once = الداكن يتصوّر على نفس الحالة من غير ما نضغط تاني
// «صلّح»: القلم، وبعدين جزء قصير مالوش نجمة، فالشريط بيطلع كله. والتاني بيدوس «غلط». والصفحة بترجع لأولها قبل الصورة: الشريط والنافذة ثابتين على الشاشة، ولو الصفحة نازلة الصورة بتطلع لمكان تاني
const FIX = 'var PART=".lesson[data-key=flines] > p:not([data-mk]):not(.h2en)"; await at(PART); var fb=document.getElementById("adm-fab"); if(fb.getAttribute("aria-pressed")!=="true") fb.click(); await w(300); var ps=document.querySelector(PART); ps.scrollIntoView({block:"center"}); await w(300); ps.click(); await w(500); scrollTo({top:0,behavior:"instant"}); await w(300);';
const FIXOFF = 'var n=document.getElementById("mst-note"); if(n) n.remove(); var f=document.getElementById("adm-fab"); if(f&&f.getAttribute("aria-pressed")==="true") f.click(); [].forEach.call(document.querySelectorAll("#adm-bar,#adm-toast"),function(x){x.remove()});';
const ITEMS = [
  { id: "tools", c: "physics", sel: ".mast-top", maxh: 130, pad: 0 },
  { id: "set", c: "physics", run: 'document.getElementById("vset-open").click(); await w(500);', sel: "#mst-set .st-box", end: "#mst-set .st-sec", maxh: 700, pad: 0, after: 'var o=document.getElementById("mst-set"); if(o) o.remove();' },
  { id: "tabs", c: "physics", sel: "#bar", maxh: 200, pad: 0 },
  { id: "legend", c: "physics", run: 'document.querySelector(".legend").style.setProperty("display","flex","important"); await w(200);', sel: ".legend", maxh: 200 }, // على الموبايل السطر ده مخفي، وظاهر على الكمبيوتر
  { id: "eqcnt", c: "physics", sel: ".eq.cnt", sib: true },
  { id: "big", c: "physics", sel: ".big[data-mk]", maxh: 260 },
  { id: "mn", c: "physics", sel: ".mn", maxh: 300 },
  { id: "trap", c: "physics", sel: ".trap", maxh: 300 },
  { id: "ex", c: "physics", sel: ".ex", maxh: 300 },
  { id: "method", c: "linalg", sel: ".method", maxh: 520 },
  { id: "cmap", c: "linalg", sel: ".cmap", maxh: 520 },
  { id: "qt", c: "cs", sel: ".qt", maxh: 260 },
  { id: "lfoot", c: "physics", sel: "[data-drill-topic]", up: 1, maxh: 220 },
  { id: "qc", c: "physics", tab: "b", sel: ".qc:has([data-conf])", maxh: 640 },
  { id: "sim", c: "physics", tab: "s", sel: "#panel-s", maxh: 520 },
  { id: "prog", c: "physics", tab: "p", sel: "#panel-p", maxh: 560 },
  { id: "marks", c: "physics", tab: "m", sel: "#panel-m", maxh: 420 },
  { id: "fix", c: "physics", run: FIX, sel: "#adm-bar", maxh: 300, pad: 0, after: FIXOFF },
  { id: "note", c: "physics", run: FIX + 'document.querySelector("#adm-bar [data-a=wrong]").click(); await w(600);', sel: "#mst-note form", maxh: 900, pad: 0, after: FIXOFF },
  // سؤال بعد الإجابة (الدليل، الخطوة 5): الاختيار الأول غلط. آخر واحدة عشان صورة «تقدّمي» تفضل فاضية
  { id: "ans", once: true, dir: "guide", c: "physics", tab: "b", run: 'var q0=[].filter.call(document.querySelectorAll(".qc:has([data-oi])"),vis)[0]; if(q0){q0.id="ks-ans"; q0.querySelector("[data-oi]").click(); await w(600);}', sel: "#ks-ans", maxh: 690 }
];
const ONLY = process.argv.slice(2);
const B = await open();
// الأول صفحة فاضية على نفس العنوان: طالب مسجّل، والسيرفر عنوان ميت، فمفيش أي طلب للسيرفر الحقيقي من التصوير
await B.go("F:/دراسة/-");
await B.ev(`(function(){var m={"mst-ep":"http://localhost:9","mst-name":"أحمد محمد","mst-phone":"01000000000","mst-fixtip":"1"};for(var k in m)localStorage.setItem(k,m[k]);})()`);
let cur = "";
for (const it of ITEMS) {
  if (ONLY.length && !ONLY.includes(it.id)) continue;
  if (cur !== it.c) { await B.go(file(it.c)); cur = it.c; }
  let done = 0;
  for (const th of ["light", "dark"]) for (let n = 0; n < 2; n++) {
    if (n) await sleep(1500); // الجزء ماظهرش أول مرة: الصفحة كانت لسه بتفتح
    const r = await B.ev(`(async function(){
      var w=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
      document.documentElement.setAttribute("data-theme","${th}");
      var ov=document.querySelector("#ov [data-close]"); if(ov&&!document.getElementById("ov").hidden) ov.click();
      ${it.once && th === "dark" ? "" : it.tab ? `document.getElementById("tab-${it.tab}").click(); await w(700);` : `document.getElementById("tab-l").click(); await w(200);`}
      var vis=function(x){return x.getBoundingClientRect().height>0};
      var el=[].slice.call(document.querySelectorAll(${JSON.stringify(it.sel)})).filter(vis)[0];
      // أول درس فيه الجزء ممكن يكون مخبيه جوّه حاجة مقفولة: نفتح الدروس اللي فيها واحد ورا التاني لحد ما يبان (8 بالكتير)
      var at=async function(q){var S=[]; [].forEach.call(document.querySelectorAll(q),function(e){var s=e.closest("section[data-key]"); if(s&&S.indexOf(s)<0) S.push(s);});
        for(var i=0;i<S.length&&i<8;i++){var a=document.createElement("a");a.setAttribute("data-go",S[i].dataset.key);a.href="#";document.body.appendChild(a);a.click();a.remove();await w(900); if([].some.call(document.querySelectorAll(q),vis)) return;}};
      if(!el && !${!!it.tab}){
        await at(${JSON.stringify(it.sel)});
        el=[].slice.call(document.querySelectorAll(${JSON.stringify(it.sel)})).filter(vis)[0];
      }
      ${it.run && !(it.once && th === "dark") ? `${it.run} el=document.querySelector(${JSON.stringify(it.sel)});` : ""}
      if(!el) return null;
      ${it.up ? "el=el.parentElement;" : ""}
      // شريط تقدّم الدرس والرسايل العايمة مايتصوّروش فوق الكلام (إلا لو هم نفسهم المطلوب)
      if(!document.getElementById("ks-hide")){var hs=document.createElement("style");hs.id="ks-hide";hs.textContent="#secbar,#fix-tip,#saytip,#adm-toast,#backbtn,#adm-fab{display:none!important} .basmala{visibility:hidden!important} #mst-note textarea{height:5rem!important;min-height:0!important}";document.head.appendChild(hs);}
      el.scrollIntoView({block:"center"}); await w(600);
      var b=el.getBoundingClientRect(), x0=b.left, x1=b.right, y0=b.top, y1=b.bottom;
      var st=el.querySelector(":scope > .mkb"); if(st){var q=st.getBoundingClientRect(); if(q.height){x0=Math.min(x0,q.left);x1=Math.max(x1,q.right);y0=Math.min(y0,q.top);y1=Math.max(y1,q.bottom);}} // النجمة في ركن الجزء، ونصها برّه الصندوق
      ${it.sib ? "var n=el.nextElementSibling.getBoundingClientRect(); x0=Math.min(x0,n.left); x1=Math.max(x1,n.right); y1=n.bottom;" : ""}
      ${it.end ? `var en=document.querySelector(${JSON.stringify(it.end)}); if(en) y1=en.getBoundingClientRect().bottom+12;` : ""}
      return {x:x0+scrollX,y:y0+scrollY,w:x1-x0,h:Math.min(y1-y0,${it.maxh || 400})};
    })()`);
    if (!r) continue;
    await B.shot(r, path.join(it.dir ? path.join(HUB, "img", it.dir) : OUT, `${it.id}-${th[0]}.webp`), it.pad ?? 8);
    if (it.after) await B.ev(it.after);
    done++; break;
  }
  console.log(done === 2 ? "✓" : "✗", it.id);
}
B.close();
