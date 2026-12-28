// المشترك بين سكربتات صفحات الموقع (مش ملفات المواد): بيتحمّل الأول في كل صفحة، قبل أي سكربت تاني.
// (2026-12-23) بدل ما كل ملف يعرّف get/set/getJ/$/esc/EP لنفسه (كانت 11 نسخة من get و9 من EP).
// acct.js و stats.js مش بيستخدموه، ولازم يفضلوا مستقلين: acct.js نفس الملف اللي جوّه ملفات المواد (build/core/acct.js)، و stats.js أخو build/core/stats.js (نفس المنطق، بس لصفحات الموقع).
// (2026-12-28) جيل الملفات: الصفحة (tools/pages.mjs ← GEN) بتقارن بيه. لو الصفحة جديدة وملفاتها جاية قديمة من المحفوظ (أول فتحة بعد ترقية كبيرة)، بتلغي المحفوظ وتحمّل من جديد.
// يتزوّد بس لما صفحات إصدار جديد ماتشتغلش مع سكربتات وستايل الإصدار اللي قبله (زي 28 ← 29)، ومعاه GEN في tools/pages.mjs.
window.MSTV = 29;
(function () {
  "use strict";
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  // getJ(k, d): القيمة من localStorage كـ JSON، أو d (الافتراضي null) لو مش موجودة أو بايظة
  function getJ(k, d) { try { var v = JSON.parse(get(k)); return v == null ? (d === undefined ? null : d) : v; } catch (e) { return d === undefined ? null : d; } }
  // (2026-12-24، الفصحى) العدد والمعدود: [المفرد، المثنى، المثنى بعد حرف جر، من 3 إلى 10، من 11 إلى 99، وبعد المئة (100 و101 و102)]
  var NOUN = {
    lesson: ["درس", "درسان", "درسين", "دروس", "درسًا", "درس"],
    q: ["سؤال", "سؤالان", "سؤالين", "أسئلة", "سؤالًا", "سؤال"],
    qs: ["سؤال محلول", "سؤالان محلولان", "سؤالين محلولين", "أسئلة محلولة", "سؤالًا محلولًا", "سؤال محلول"],
    lab: ["ملعب", "ملعبان", "ملعبين", "ملاعب", "ملعبًا", "ملعب"],
    plot: ["رسم بياني", "رسمان بيانيان", "رسمين بيانيين", "رسوم بيانية", "رسمًا بيانيًا", "رسم بياني"],
    lec: ["محاضرة", "محاضرتان", "محاضرتين", "محاضرات", "محاضرة", "محاضرة"],
    subj: ["مادة", "مادتان", "مادتين", "مواد", "مادة", "مادة"],
    min: ["دقيقة", "دقيقتان", "دقيقتين", "دقائق", "دقيقة", "دقيقة"],
    hour: ["ساعة", "ساعتان", "ساعتين", "ساعات", "ساعة", "ساعة"],
    day: ["يوم", "يومان", "يومين", "أيام", "يومًا", "يوم"],
    time: ["مرة", "مرتان", "مرتين", "مرات", "مرة", "مرة"],
    err: ["خطأ", "خطآن", "خطأين", "أخطاء", "خطأً", "خطأ"]
  };
  // noun(108, "lesson") = «دروس»: الكلمة وحدها، لمّا الرقم مكتوب في عنصر منفصل
  function noun(n, k, gen) { var f = NOUN[k], r = n % 100; return n === 1 ? f[0] : n === 2 ? f[gen ? 2 : 1] : r >= 3 && r <= 10 ? f[3] : r >= 11 ? f[4] : f[5]; }
  // cnt(3, "min") = «3 دقائق»، و cnt(2, "min") = «دقيقتان»، و cnt(1, "min") = «دقيقة»
  function cnt(n, k, gen) { return n === 1 || n === 2 ? noun(n, k, gen) : n + " " + noun(n, k, gen); }
  var AR = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/, CORE = "A-Za-z0-9\\u0370-\\u03FF\\u00B2\\u00B3\\u00B9\\u1D2C-\\u1D6A\\u2070-\\u209F",
    FIRST = new RegExp("[" + CORE + "]"), LAST = new RegExp("[" + CORE + "+)\\]}%#°′]$"), LEAD = /[\[({%<#&*=+\-−√∫∑\\]/;
  function many(s, re) { return (s.match(re) || []).length; }
  function run(s) { // s: حتة مفيهاش عربي، بين كلمتين عربي
    var a = s.search(FIRST), e = s.length, m; if (a < 0) return esc(s);
    while (a && LEAD.test(s.charAt(a - 1))) a--;
    while (!LAST.test(s.slice(a, e))) e--;
    // قوس مفتوح من غير ما يتقفل جوّه الحتة نفسها (أو العكس) = قوس الجملة العربي: يفضل برّه
    while (/^[\[({]/.test(s.slice(a, e)) && many(s.slice(a, e), /[\[({]/g) > many(s.slice(a, e), /[\])}]/g)) a++;
    while (/[\])}]$/.test(s.slice(a, e)) && many(s.slice(a, e), /[\])}]/g) > many(s.slice(a, e), /[\[({]/g)) { e--; while (!LAST.test(s.slice(a, e))) e--; }
    // «المحاضرة 2: Kinematics»: الرقم تابع للكلمة العربي اللي قبله، فيفضل جنبها
    m = /^\d+(\.\d+)*\s*[:·—–]\s+(?=[A-Za-z])/.exec(s.slice(a, e)); if (m) a += m[0].length;
    var w = s.slice(a, e); if (/^\d+([.,:\/]\d+)*$/.test(w)) return esc(s);
    return esc(s.slice(0, a)) + '<bdi class="ent" dir="ltr"' + (/[A-Za-z]/.test(w) ? ' lang="en"' : "") + ">" + esc(w) + "</bdi>" + esc(s.slice(e));
  }
  function ar(s) {
    s = String(s == null ? "" : s);
    if (!AR.test(s)) return /[A-Za-z]/.test(s) ? '<bdi class="ent" dir="ltr" lang="en">' + esc(s) + "</bdi>" : esc(s);
    return s.split(/([\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]+)/).map(function (x) { return AR.test(x) ? esc(x) : run(x); }).join("");
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function hm(s) { var m = Math.round((s || 0) / 60), r = m % 60; return Math.floor(m / 60) + ":" + (r < 10 ? "0" : "") + r; }
  // الكلمة الصغيرة بعد رقم مكتوب: «3 ساعات» و«12 ساعة»، و«2 ساعة» (الرقم ظاهر، فلا مثنّى)
  function tu(n, k) { return '<span class="tu">' + (n === 2 ? NOUN[k][0] : noun(n, k)) + "</span>"; }
  var EP = "https://mustadrak-stats.mustadrak.workers.dev";
  if (location.hostname === "localhost" && get("mst-ep")) EP = get("mst-ep"); // للتجربة على الجهاز
  window.MSTU = {
    EP: EP,
    CONTENT: "mustadrak-study-content", // اسم كاش المواد (sw.js و c.html)
    get: get, set: set, del: del, getJ: getJ,
    $: function (id) { return document.getElementById(id); },
    esc: esc,
    noun: noun, cnt: cnt,
    // ar(نص) = HTML: الإنجليزي والرموز جوّه سطر عربي بيتلفوا في bdi واحد من الشمال لليمين، عشان المتصفح مايقلبش ترتيبهم
    // («A = PDP⁻¹» كانت بتظهر «¹⁻PDP = A»، و«C++» «++C»). والعنوان اللي كله إنجليزي بيتلف كله («Midterm 2: University Vocabulary»)
    ar: ar,
    // الاسم الأول للتحية: «عبد الرحمن محمد» = «عبد الرحمن» (مش «عبد»)، وزيه أبو وأم وابن
    first: function (n) { var w = String(n || "").trim().split(/\s+/); return w[1] && /^(عبد|أبو|ابو|أم|ام|ابن|بنت)$/.test(w[0]) ? w[0] + " " + w[1] : w[0] || ""; },
    // النزول السلس من الـ JS مابيمشيش على إعداد «حركة أقل» لوحده (الـ CSS بس اللي بيمشي عليه)
    smooth: function () { return matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"; },
    // رسائل واحدة في كل الصفحات: الرقم المحظور، وفشل الطلب (النت مقطوع، أو السيرفر نفسه ماردّش)
    BLOCKED: "الوصول مغلق لرقمك. تواصل معنا على واتساب.",
    netErr: function () { return navigator.onLine === false ? "لا يوجد اتصال بالإنترنت. اتصل ثم حاول مرة أخرى." : "تعذّر الاتصال بالخادم. حاول بعد قليل."; },
    // النت شغّال فعلاً؟ navigator.onLine بيقول «متصل» على أي Wi-Fi حتى لو من غير نت (الباقة خلصت مثلاً)، والصفحة نفسها بتفتح من المحفوظ.
    // طلب HEAD مابيعدّيش على الـ Service Worker (بيرد على GET بس)، فبينجح بس لو فيه نت (نفس الفحص في c.html)
    net: function () { return Promise.race([fetch("manifest.webmanifest", { method: "HEAD", cache: "no-store" }).then(function () { return true; }, function () { return false; }), new Promise(function (ok) { setTimeout(function () { ok(false); }, 8000); })]); },
    // (2026-12-27، قرار نوح) شكل كتابة الوقت في «حسابك»، والنص الكامل (fmt) في title:
    // hm: «1:20» للأماكن الضيقة جدًا (خانات التقويم، وفوق الأعمدة، ووقت كل مادة).
    // sfmt: نص قصير «1:20 ساعة» أو «45 دقيقة» (gen: بعد حرف جر، «بدقيقتين»).
    // tshort: مثل sfmt لكن HTML، والوحدة كلمة صغيرة (.tu) بجانب الرقم. tbig: «1 ساعة 20 دقيقة» رقم كبير وكلمة صغيرة.
    hm: hm,
    sfmt: function (s, gen) { var m = Math.round((s || 0) / 60); return m < 60 ? cnt(m, "min", gen) : m >= 6000 ? Math.round(m / 60) + " ساعة" : hm(s) + " ساعة"; },
    tshort: function (s) { var m = Math.round((s || 0) / 60); return m < 60 ? m + tu(m, "min") : m >= 6000 ? Math.round(m / 60) + tu(11, "hour") : hm(s) + tu(1, "hour"); },
    tbig: function (s) { var m = Math.round((s || 0) / 60), h = Math.floor(m / 60); if (h >= 100) return Math.round(m / 60) + tu(11, "hour"); m = m % 60; return (h ? h + tu(h, "hour") : "") + (m || !h ? m + tu(m, "min") : ""); },
    // نسبة مئوية جوّه سطر عربي: من غير bdi العلامة بتتقلب وتيجي قبل الرقم («%97»)
    pc: function (n) { return '<bdi dir="ltr">' + n + "%</bdi>"; },
    // ثواني → «3 دقائق» أو «ساعة و5 دقائق» (وقت المذاكرة في «حسابك»: account.js و mytime.js)
    fmt: function (s) {
      s = Math.round(s || 0); if (s < 60) return s ? "أقل من دقيقة" : "0 دقيقة";
      var m = Math.round(s / 60); if (m < 60) return cnt(m, "min");
      var h = Math.floor(m / 60); m = m % 60; return cnt(h, "hour") + (m ? " و" + cnt(m, "min") : "");
    }
  };
})();
