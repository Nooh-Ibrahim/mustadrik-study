// الصفحة الرئيسية (فابل 2، 2026-11-16): «أكمل من حيث توقفت»، وجدول المواد (من السيرفر، عشان أي مادة نوح يضيفها من صفحة الإدارة تظهر لوحدها).
// (2026-12-23) التسجيل إجباري: قبل التسجيل الصفوف مقفولة والضغط عليها بيفتح بطاقة التسجيل (me.js). وكود المادة الخاصة في صفحة «حسابك» (gcode.js).
// (2026-12-24، الهوية الجديدة) المواد صفوف كالفهرس (مش كروت)، ولوحة «موادك» في البطل مكان بطاقة التسجيل بعد التسجيل،
// والأرقام (المواد والمحاضرات والدروس والأسئلة والملاعب) بتتحسب من data/courses.json، وزر «استدرك الآن» بينزل بنعومة لقسم المواد.
// لستة المواد بتتحفظ في localStorage (mst-subjects)، فالجدول بيظهر من غير نت.
(function () {
  "use strict";
  var U = window.MSTU, EP = U.EP, get = U.get, set = U.set, getJ = U.getJ, esc = U.esc;
  // العنصر الناقص بياخد بديل فاضي: على نت بطيء أول فتحة بعد التحديث، الصفحة ممكن تيجي من المحفوظ (الإصدار القديم) والسكربت جديد، فمايقفش بخطأ
  var $ = function (id) { return U.$(id) || document.createElement("i"); };
  var A = window.MSTA;

  // ---------- المواد ----------
  var DEFAULT = [
    { code: "BAS114", name: "الفيزياء", base: "BAS114_Physics", skey: "bas114", state: "open" },
    { code: "CSC115", name: "مقدمة في نظم الحاسب", base: "CSC115_ComputerSystems", skey: "cis1ch1", state: "open" },
    { code: "BAS112", name: "التفاضل والتكامل", base: "BAS112_Calculus", skey: "calc1w1", state: "open" },
    { code: "BAS113", name: "الجبر الخطي", base: "BAS113_LinearAlgebra", skey: "linalg1w1", state: "open" },
    { code: "BAS116", name: "أساسيات الكهرباء والإلكترونيات", base: "BAS116_Electronics", skey: "bas116", state: "open" },
    { code: "GEN002", name: "اللغة الإنجليزية 1", base: "GEN002_English", skey: "gen002", state: "open" },
    { code: "CS50x", name: "CS50x", base: "CS50x_IntroCS", skey: "cs50x", state: "open" },
    { code: "ICPC", name: "ICPC Delta Community", base: "ICPC_Training", skey: "icpc", state: "open" }
  ];
  // سطر صغير تحت اسم المقرّرين الإضافيين
  var SUB = { CS50x: "مقرّر هارفارد، دراسة ذاتية أسبوعًا بأسبوع", ICPC: "مجتمع الجامعة، المستوى الأول بلغة C++" };
  var LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  function list() { var l = getJ("mst-subjects"); return l && l.length ? l : DEFAULT; }
  // معلومات صفحات المواد (data/courses.json: عدد الدروس والأسئلة، والمحاضرات). بتتحفظ في mst-cinfo عشان تظهر من غير نت.
  function cinfo(s) { var j = getJ("mst-cinfo") || {}; return (j.courses || {})[s.base] || null; }
  function link(s) { return "c.html?s=" + encodeURIComponent(s.base); }
  function reg() { return !!get("mst-name"); }
  // التقدّم من الجهاز نفسه (<مفتاح المادة>-track): عدد الأسئلة اللي اتحلّت، وآخر مرة
  function prog(s) {
    var tr = getJ(s.skey + "-track") || {}, a = 0, at = 0, id, r, c = cinfo(s), q = c && c.counts ? c.counts.q : 0;
    for (id in tr) { r = tr[id]; if (r && r.n > 0) { a++; if (r.at > at) at = r.at; } }
    return { a: a, at: at, pct: a && q ? Math.max(1, Math.min(100, Math.round(a * 100 / q))) : 0 };
  }
  function started(s, p) { return p.a > 0 || !!(getJ("mst-last") || {})[s.skey]; }
  // مدخل المادة في قسم «المواد» (2026-12-28: مدخل مش صف جدول): الاسم والرمز بجانبه (ولو الرمز هو الاسم نفسه زي CS50x مايتكررش)، وسطر «آخر إصدار»، والدروس والأسئلة، والحالة (قفل قبل التسجيل، وتقدّم وزر بعده)
  function row(s) {
    var c = s.code.toLowerCase(), ci = cinfo(s), p = prog(s), cnt = ci && ci.counts, sub = SUB[s.code] || "";
    var code = s.grp || String(s.code).toLowerCase() === String(s.name).toLowerCase() ? "" : ' <span class="code">' + esc(s.code) + "</span>";
    var head = '<span class="name"><span id="c-' + c + '">' + esc(s.name) + "</span>" + code + (sub ? "<small>" + U.ar(sub) + "</small>" : "") + "</span>" + last(ci) +
      (cnt ? '<span class="n l">' + cnt.lessons + " <i>" + U.noun(cnt.lessons, "lesson") + '<span class="mob">، ' + U.cnt(cnt.q, "q") + "</span></i></span>" + '<span class="n q">' + cnt.q + " <i>" + U.noun(cnt.q, "q") + "</i></span>"
        : '<span class="n l"></span><span class="n q"></span>');
    if (s.state !== "open") return '<div class="srow soon" data-base="' + esc(s.base) + '">' + head + '<span class="state"><span class="cst">قريبًا</span></span></div>';
    var st = !reg() ? '<span class="lock">' + LOCK + "تُفتح بعد التسجيل</span>"
      : started(s, p) ? '<span class="cbar" aria-hidden="true"><i style="width:' + Math.max(3, p.pct) + '%"></i></span><span class="cst">' + (p.pct ? p.pct + "%" : "") + '</span><span class="cgo">أكمل</span>'
      : '<span class="cgo">ابدأ</span>';
    return '<a class="srow course" href="' + link(s) + '" aria-labelledby="c-' + c + " s-" + c + '" data-base="' + esc(s.base) + '">' + head + '<span class="state" id="s-' + c + '">' + st + "</span></a>";
  }
  // صف في لوحة «موادك» (البطل، بعد التسجيل): الاسم والرمز، وشريط التقدّم، وزر أكمل/ابدأ
  function mrow(s) {
    var p = prog(s), on = started(s, p), ci = cinfo(s);
    return '<a class="mrow" href="' + link(s) + '" data-base="' + esc(s.base) + '"><span class="name"><span>' + esc(s.name) + '</span><span class="code">' + esc(s.code) + '</span></span>' +
      '<span class="bar"><i><b style="width:' + (on ? Math.max(2, p.pct) : 0) + '%"></b></i><span class="pct">' + (ci && ci.counts ? p.pct + "%" : "") + '</span></span><span class="btn">' + (on ? "أكمل" : "ابدأ") + "</span></a>";
  }
  // (طلب نوح 2026-11-28، بند 27) سطر «آخر إصدار» تحت اسم المادة: آخر محاضرة اتضافت، وآخر شيت أو Assignment.
  // «آخر إصدار»: آخر محاضرة نزلت (وآخر شيتات). الاسم كامل، ولو أطول من السطر الـ CSS بيقصّه عند الحافة
  function last(ci) {
    var L = ci && ci.latest, p = [], m, t; if (!L) return "";
    if (L.lec) {
      m = /^(Week|Session)/i.exec(L.lec.t); t = String(L.lec.t).replace(/^[^:]*:\s*/, "");
      p.push("<i>" + (m ? (/^w/i.test(m[1]) ? "أسبوع" : "جلسة") : "محاضرة") + " " + esc(L.lec.n) + ":</i> " + U.ar(t));
    }
    if (L.sheets && L.sheets.length) p.push(L.sheets.map(esc).join(" · "));
    return p.length ? '<span class="last"><span class="clast"' + (t ? ' title="' + esc(t) + '"' : "") + '><b class="clh">آخر إصدار:</b> ' + p.join('</span><span class="clast">') + "</span></span>" : "";
  }
  // المقرّرات اللي برّه مواد الكلية (CS50x و ICPC): في آخر الجدول نفسه بسطر صغير تحت الاسم. السيرفر لسه مابيبعتش kind، فأي مقرّر جديد زيهم رمزه يتكتب هنا
  var TRACKS = { CS50x: 1, ICPC: 1 };
  function isTrack(s) { return s.kind === "course" || !!TRACKS[s.code]; }
  // (طلب نوح 2026-11-28، بند 28) مقررات كلية الهندسة: ظاهرة للكل، في الآخر، ومطوية بالسهم كل مرة الصفحة تفتح.
  var ENG = { ENGIT: 1 };
  function isEng(s) { return s.kind === "eng" || s.grp === "eng" || !!ENG[s.code]; }
  var engOpen = false;
  function paintEng() { $("eng-f").setAttribute("aria-expanded", String(engOpen)); $("eng").hidden = $("eng-p").hidden = !engOpen; }
  $("eng-f").addEventListener("click", function () { engOpen = !engOpen; paintEng(); });
  // المواد الخاصة (s.grp، بكود): كل مجموعة تحت عنوانها
  function groups() { var g = getJ("mst-groups"); return g && g.length ? g.filter(function (x) { return x.grp !== "eng"; }) : []; }
  function core() { return list().filter(function (s) { return !s.grp && !isEng(s) && !isTrack(s); }); }
  // الكتابة بس لو الكلام اتغيّر: الجدول بيترسم بعد كل مزامنة وكل ما الطالب يرجع للصفحة، وكان بيضيّع مكانه لو ماشي بالكيبورد
  function put(el, html) {
    if (el.__h === html) return;
    var a = document.activeElement, b = a && el.contains(a) ? a.getAttribute("data-base") : null;
    el.innerHTML = el.__h = html;
    var n = b && [].filter.call(el.querySelectorAll("a[data-base]"), function (x) { return x.getAttribute("data-base") === b; })[0]; if (n) n.focus({ preventScroll: true });
  }
  function draw() {
    var l = list(), G = groups().filter(function (g) { return l.some(function (s) { return s.grp === g.grp; }); });
    var T = l.filter(function (s) { return !s.grp && !isEng(s) && isTrack(s); }), E = l.filter(isEng);
    put($("courses"), core().concat(T).map(row).join(""));
    put($("eng"), E.map(row).join(""));
    $("eng-wrap").hidden = !E.length;
    paintEng();
    put($("gcourses"), G.map(function (g) {
      return '<div class="subgroup"><h2 class="sec plain">' + esc(g.name) + '</h2><div class="table">' + l.filter(function (s) { return s.grp === g.grp && !isEng(s); }).map(row).join("") + "</div></div>";
    }).join(""));
    var C = l.filter(function (s) { return !s.grp && !isEng(s) && !isTrack(s); }), X = l.filter(function (s) { return C.indexOf(s) < 0 && started(s, prog(s)); }); // (2026-12-28) + أي مقرّر تاني بدأه
    put($("mine-rows"), reg() ? C.concat(X).filter(function (s) { return s.state === "open"; }).map(mrow).join("") : "");
    resume(); numbers();
  }

  // ---------- أكمل من حيث توقفت (في لوحة «موادك») ----------
  // آخر مادة اتذاكرت: من آخر إجابة (track)، أو من آخر درس اتفتح (mst-last: المحرّك بيكتبه، وفيه عنوان الدرس)
  function resume() {
    var box = $("resume"), L = getJ("mst-last") || {}, best = null;
    list().forEach(function (s) {
      if (s.state !== "open") return;
      var l = L[s.skey], at = Math.max(prog(s).at, (l && +l.at) || 0);
      if (at && (!best || at > best.at)) best = { s: s, at: at, l: l };
    });
    box.hidden = !best || !reg(); if (!best) return;
    var l = best.l || {}, ci = cinfo(best.s), lec = null, p = prog(best.s);
    if (l.L && ci && ci.lectures) lec = ci.lectures.filter(function (x) { return String(x.n) === String(l.L); })[0] || null;
    box.href = link(best.s) + (l.L ? "#lec=" + encodeURIComponent(l.L) : "");
    box.innerHTML = '<span class="rk">أكمل من حيث توقفت</span><b class="rn">' + esc(best.s.name) + "</b>" +
      (l.t ? '<span class="rl">' + (lec ? U.ar(lec.short || lec.t) + " · " : "") + U.ar(l.t) + "</span>" : "") +
      (p.pct ? '<span class="rbar"><span class="cbar" aria-hidden="true"><i style="width:' + Math.max(3, p.pct) + '%"></i></span><small>حللت ' + U.pc(p.pct) + " من أسئلة المادة</small></span>" : "") +
      '<span class="rgo">أكمل</span>';
  }

  // ---------- الأرقام (شريط الأرقام): من data/courses.json كله، بنفس حساب tools/pages.mjs (الرقم المكتوب في الصفحة وقت البناء) ----------
  function numbers() {
    var n = { subjects: 0, lectures: 0, lessons: 0, q: 0, labs: 0 }, all = (getJ("mst-cinfo") || {}).courses || {};
    Object.keys(all).forEach(function (k) {
      var c = all[k]; if (!c || !c.counts) return;
      n.subjects++; n.lessons += c.counts.lessons || 0; n.q += c.counts.q || 0; n.labs += c.counts.labs || 0;
      n.lectures += (c.lectures || []).filter(function (l) { return /^[1-9]\d*$/.test(String(l.n)); }).length; // 0 = «ليلة الميدترم» أو Mission 0، مش محاضرة
    });
    if (!n.subjects) return;
    var LAB = { subjects: "subj", lectures: "lec", lessons: "lesson", q: "qs", labs: "lab" };
    Object.keys(n).forEach(function (k) {
      var el = document.querySelector('[data-num="' + k + '"]'); if (!el || !n[k]) return;
      el.textContent = String(n[k]);
      if (el.nextElementSibling) el.nextElementSibling.textContent = U.noun(n[k], LAB[k]) + (k === "labs" ? " ومحاكاة" : "");
    });
  }

  // ---------- «استدرك الآن»: نزول سلس لقسم المواد ----------
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("a.go"); if (!el) return;
    e.preventDefault();
    $("subjects").scrollIntoView({ behavior: U.smooth(), block: "start" });
    setTimeout(function () { try { $("courses-h").focus({ preventScroll: true }); } catch (er) {} }, 600);
  });

  draw();
  // بالتصريح لو موجود، عشان المواد الخاصة اللي الحساب دخل كودها تيجي معاها
  function pullSubjects() {
    var tok = get("mst-tok"), h = tok ? { "X-Tok": tok } : {};
    return fetch(EP + "/subjects", { cache: "no-store", headers: h }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.list || !j.list.length) return;
      var s = JSON.stringify(j.list), g = j.groups ? JSON.stringify(j.groups) : get("mst-groups") || "[]"; // من غير groups = قاعدة بيانات السيرفر واقعة: سيب المحفوظ
      if (s === get("mst-subjects") && g === (get("mst-groups") || "[]")) return;
      set("mst-subjects", s); set("mst-groups", g); draw();
    }).then(netOk, netFail);
  }
  // (2026-12-24) السيرفر مش بيوصل مع إن النت شغّال (الشبكة مانعة workers.dev، بيحصل مع بعض شركات النت في مصر):
  // الجدول بيظهر من اللستة المحفوظة فالطالب مابيحسّش، ويسجّل، ويفتح مادة ويلاقيها «ماتحفظتش». فبنقوله هنا، بعد ما نجرّب تاني بعد 5 ثواني.
  // الفحص بـ no-cors: بينجح لو الجهاز وصل للسيرفر أصلاً (حتى لو السيرفر نفسه عنده مشكلة؛ دي c.html بتقولها)، وبيفشل لو الشبكة مانعة أو مفيش رد في 8 ثواني.
  var netTimer = 0, netGen = 0;
  function netOk() { netGen++; clearTimeout(netTimer); $("netwarn").hidden = true; }
  function netFail() {
    if (navigator.onLine === false) return;
    var g = ++netGen; clearTimeout(netTimer);
    netTimer = setTimeout(function () {
      var dead = new Promise(function (ok) { setTimeout(function () { ok(false); }, 8000); });
      Promise.race([fetch(EP + "/subjects", { cache: "no-store", mode: "no-cors" }).then(function () { return true; }, function () { return false; }), dead])
        .then(function (ok) { return ok || U.net().then(function (on) { return on ? false : null; }); }) // null: مفيش نت أصلاً، فمش مشكلة الشبكة
        .then(function (ok) { if (g !== netGen || ok === null) return; if (ok) netOk(); else $("netwarn").hidden = false; });
    }, 5000);
  }
  pullSubjects();
  addEventListener("online", pullSubjects);
  fetch("data/courses.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (j) {
    var t = JSON.stringify(j); if (t !== get("mst-cinfo")) { set("mst-cinfo", t); draw(); }
  }).catch(function () {});

  // ---------- قبل التسجيل (2026-12-23، طلب نوح: التسجيل إجباري) ----------
  // الصفوف ظاهرة بس مقفولة. الضغط على مادة بيفتح بطاقة التسجيل، وبعد التسجيل المادة دي بتتفتح على طول (mst-next).
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("a.course");
    if (!el || reg()) return;
    e.preventDefault();
    try { sessionStorage.setItem("mst-next", el.getAttribute("href")); } catch (er) {}
    if (window.MSTWho) window.MSTWho.open("lock");
  });

  // كود المادة الخاصة اتنقل لصفحة «حسابك» (gcode.js، طلب نوح 2026-11-28، بند 31). بعد ما الكود يفتح مادة: الجدول يترسم تاني.
  addEventListener("mst-subjects", draw);

  // ---------- «لديّ حساب على جهاز آخر» (من بطاقة التسجيل) ----------
  $("join-open").addEventListener("click", function () { $("join").hidden = false; $("join-code").focus(); });
  $("join-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var m = $("join-err"), btn = e.target.querySelector("button[type=submit]");
    m.hidden = true; btn.disabled = true;
    A.join($("join-code").value).then(function (r) {
      try { window.dispatchEvent(new CustomEvent("mst-time")); } catch (er) {}
      btn.disabled = false; $("join").hidden = true;
      if (window.MSTWho) window.MSTWho.close();
      if (window.MSTHello) window.MSTHello();
      var go = window.MSTWho && window.MSTWho.next(); if (go) { location.href = go; return; } // كان ضاغط مادة قبل ما يربط: تتفتحله
      if (window.MSTWho) window.MSTWho.land();
      $("home-msg").textContent = "✓ رُبط هذا الجهاز بحسابك" + (r.changed && r.changed.length ? "، ووصل تقدّمك في " + U.cnt(r.changed.length, "subj", true) + "." : ".");
      draw(); pullSubjects();
    }, function (er) {
      btn.disabled = false; m.hidden = false;
      m.textContent = er.message === "many" ? "محاولات خاطئة كثيرة. انتظر ساعة ثم حاول مرة أخرى." : er.message === "blocked" ? U.BLOCKED : er.message === "code" ? "الكود غير صحيح أو انتهت صلاحيته. أنشئ كودًا جديدًا من الجهاز الآخر." : U.netErr();
    });
  });

  // أول ما الصفحة تفتح (ولما ترجعلها): مزامنة كل المواد، وبعدها التقدّم في الجدول واللوحة يتحدّث
  function auto() { if (A && reg() && navigator.onLine !== false) A.sync(list().map(function (s) { return s.skey; })).then(function () { if (window.MSTNote) window.MSTNote(); draw(); }, function (er) { if (er && er.message === "blocked" && window.MSTNote) window.MSTNote(); }); }
  setTimeout(auto, 800);
  window.addEventListener("mst-sync", draw);
  window.addEventListener("mst-who", draw);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") { draw(); if (A && Date.now() - A.lastSync() > 60000) auto(); } });
  window.addEventListener("pageshow", function (e) { if (e.persisted) draw(); });
})();
