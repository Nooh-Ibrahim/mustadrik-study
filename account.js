// صفحة «حسابك» (account.html): البطل (ما استدركته وما بقي)، وأرقامك، وجدول موادك، والجلسات، والأسئلة التي أخطأت فيها، والأجهزة.
// التقدّم بيتقري من الجهاز (<مفتاح المادة>-track و -marks، ونتايج المحاكاة من -exams و -sims)، فبيظهر من غير نت.
// والباقي من السيرفر: POST /me بالتصريح (الشكل في mustadrak-stats/API_حسابك.md). الطلب مرة واحدة لما الصفحة تفتح (السيرفر عليه حد للطلبات).
// «وقت مذاكرتك» وبطاقة «أسبوعك» في mytime.js.
(function () {
  "use strict";
  var U = window.MSTU, EP = U.EP, get = U.get, getJ = U.getJ, $ = U.$, esc = U.esc, fmt = U.fmt, sfmt = U.sfmt, pc = U.pc, ar = U.ar; // المشترك في shared.js
  var CAIRO = "Africa/Cairo";
  function dt(sec, o) { try { return new Intl.DateTimeFormat("ar-EG-u-nu-latn", Object.assign({ timeZone: CAIRO }, o)).format(new Date(sec * 1000)); } catch (e) { return ""; } }
  var CHK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var PHONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.5 18.5h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var PC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 20h7M12 16.5V20" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

  var name = get("mst-name");
  // «65 خطأً» و«5 أخطاء» و«خطأين» و«خطأً واحدًا» (مفعول به)، و«47 خطأً» و«خطآن» و«خطأ واحد» (فاعل)
  function errs(n, obj) { return n === 1 ? (obj ? "خطأً واحدًا" : "خطأ واحد") : U.cnt(n, "err", obj); }
  function link(s, hash) { return "c.html?s=" + encodeURIComponent(s.base) + (hash || ""); }
  var DRILL = "#drill=wrong"; // المحرّك بيفتح «مراجعة الغلطات» على طول (deepLink في engine.js)

  // ---------- التقدّم في كل مادة (من الجهاز) ----------
  function subjects() {
    var l = getJ("mst-subjects") || [], info = (getJ("mst-cinfo") || {}).courses || {};
    if (!l.length) l = Object.keys(info).map(function (b) { var c = info[b]; return { base: b, code: c.code, name: c.ar, skey: c.key, state: "open" }; });
    return l.filter(function (s) { return s.state !== "hidden"; }).map(function (s) { var c = info[s.base]; return { base: s.base, code: s.code, name: s.name, skey: s.skey, open: s.state === "open", total: c && c.counts ? c.counts.q || 0 : 0 }; });
  }
  // آخر نتيجة محاكاة على الجهاز ده: امتحان بوقت (-exams) أو محاكاة عادية (-sims)، الأحدث فيهم
  function lastSim(k) {
    var best = null;
    [getJ(k + "-exams") || [], getJ(k + "-sims") || []].forEach(function (l) { if (Array.isArray(l)) l.forEach(function (x) { if (x && x.n > 0 && (!best || (x.t || 0) > (best.t || 0))) best = x; }); });
    return best;
  }
  function read() {
    var L = getJ("mst-last") || {}, wk = Date.now() - 7 * 864e5;
    var T = { a: 0, ok: 0, no: 0, ever: 0, mk: 0, mkc: 0, total: 0, week: 0 };
    var S = subjects().map(function (s) {
      var tr = getJ(s.skey + "-track") || {}, mk = getJ(s.skey + "-marks") || {}, l = L[s.skey] || null;
      s.a = 0; s.ok = 0; s.no = 0; s.ever = 0; s.week = 0; s.at = (l && +l.at) || 0; s.last = l; s.sim = lastSim(s.skey);
      Object.keys(tr).forEach(function (id) {
        var r = tr[id]; if (!r || r.last === undefined) return;
        s.a++; if (r.last) s.ok++; else s.no++;
        // «سجل غلطاتي» زي المحرّك (everWrong): غلط ولو مرة ومااتشالش بإيده. والسجل القديم (قبل wat): المحاولات أكتر من الصح. واللي لسه غلط محسوب أكيد
        if (!r.last || (r.wat && !((r.clr || 0) >= r.wat)) || (!r.wat && (r.n || 0) > (r.ok || 0))) s.ever++;
        if ((r.at || 0) > s.at) s.at = r.at;
        if ((r.at || 0) >= wk) s.week++;
      });
      s.mk = Object.keys(mk).length;
      s.total = Math.max(s.total, s.a);
      T.a += s.a; T.ok += s.ok; T.no += s.no; T.ever += s.ever; T.mk += s.mk; if (s.mk) T.mkc++; T.total += s.total; T.week += s.week;
      return s;
    });
    T.fixed = T.ever - T.no;
    return { S: S, T: T };
  }

  // مسار الاستدراك: حركة العلامة نفسها (خط يمشي ثم يعود وينتهي بعلامة الصح). الجزء المرسوم منه = ما استدركته
  function track(W, r, bot, sw, cls, fixed, ever) {
    var x1 = W - sw, x0 = r + sw, yT = sw + 3, yB = yT + 2 * r, H = yB + sw + 3;
    var topL = x1 - x0, arc = Math.PI * r, total = topL + arc + bot, done = total * (ever ? fixed / ever : 0), mx, my, a;
    if (done <= topL) { mx = x1 - done; my = yT; } else if (done <= topL + arc) { a = (done - topL) / r; mx = x0 - r * Math.sin(a); my = yT + r - r * Math.cos(a); } else { mx = x0 + (done - topL - arc); my = yB; }
    var d = "M" + x1 + " " + yT + "H" + x0 + "a" + r + " " + r + " 0 0 0 0 " + 2 * r + "h" + bot, ex = x0 + bot, k = r * 0.9;
    return '<svg class="ac-trk ' + cls + '" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true">' +
      '<path class="base" d="' + d + '" stroke-width="' + sw + '"/><path class="done" d="' + d + '" stroke-width="' + sw + '" stroke-dasharray="' + done.toFixed(1) + " " + (total * 2).toFixed(0) + '"/>' +
      '<path class="ck" d="M' + (ex - k * 0.34).toFixed(1) + " " + (yB - k * 0.34).toFixed(1) + "L" + ex + " " + yB + "L" + (ex + k * 0.72).toFixed(1) + " " + (yB - k * 0.86).toFixed(1) + '" stroke-width="' + (sw + 1.5) + '"/>' +
      (fixed < ever ? '<circle class="dot" cx="' + mx.toFixed(1) + '" cy="' + my.toFixed(1) + '" r="' + (sw * 1.45) + '"/>' : "") + "</svg>";
  }

  var local = null; // آخر قراءة من الجهاز (قسم الأخطاء بيحتاجها لما رد السيرفر ييجي)
  function progress() {
    var d = (local = read()), S = d.S, T = d.T;
    var started = S.filter(function (s) { return s.a || s.mk || s.last; }).sort(function (a, b) { return b.at - a.at; });
    var rest = S.filter(function (s) { return started.indexOf(s) < 0; });
    var recent = started.filter(function (s) { return s.open; })[0] || null;
    var worst = S.filter(function (s) { return s.no && s.open; }).sort(function (a, b) { return b.no - a.no; })[0] || null;
    // البطل
    var h1, sub = "";
    if (!name) { h1 = "لم تسجّل بعد."; sub = "سجّل اسمك ورقمك من الصفحة الرئيسية أولًا، وبعدها تجد هنا وقت مذاكرتك وتقدّمك في كل مادة."; }
    else if (!T.a) { h1 = "لم تبدأ بعد."; sub = "افتح أي مادة وأجب عن أسئلتها، وسيظهر هنا ما أخطأت فيه وما استدركته."; }
    else if (!T.ever) { h1 = "لا أخطاء حتى الآن."; sub = "أجبت عن " + U.cnt(T.a, "q", true) + "، وكانت آخر إجابة لك صحيحة فيها كلها."; }
    else if (!T.no) h1 = "استدركت كل أخطائك.";
    else if (!T.fixed) h1 = "بقي " + errs(T.no) + " دون استدراك.";
    else h1 = "استدركت " + errs(T.fixed, true) + "،<br> وبقي " + T.no + ".";
    $("p-h1").innerHTML = h1;
    $("p-sub").hidden = !sub; $("p-sub").textContent = sub;
    var hasE = !!name && T.ever > 0;
    $("p-trk").innerHTML = hasE ? track(560, 36, 290, 8, "wide", T.fixed, T.ever) + track(340, 24, 150, 6, "tall", T.fixed, T.ever) : "";
    $("p-st").hidden = !hasE;
    $("p-st").innerHTML = hasE ? "<div><b>" + T.ever + "</b><span>أخطأت فيها</span></div><div><b>" + T.fixed + "</b><span><i></i>صحّحتها</span></div><div><b>" + T.no + "</b><span><i class=\"f\"></i>باقية</span></div>" : "";
    var cta = [];
    if (!name) cta.push('<a class="btn" href="./#who">سجّل الآن</a>');
    else {
      if (worst) cta.push('<a class="btn" href="' + link(worst, DRILL) + '">استدرك أخطاء ' + ar(worst.name) + " (" + worst.no + ")</a>");
      if (recent) cta.push('<a class="btn' + (worst ? " quiet" : "") + '" href="' + link(recent, recent.last && recent.last.L ? "#lec=" + encodeURIComponent(recent.last.L) : "") + '">أكمل ' + ar(recent.name) + "</a>");
      if (!cta.length) cta.push('<a class="btn" href="./#subjects">اختر مادة</a>');
    }
    $("p-cta").innerHTML = cta.join("");
    if (!name) return;
    // أرقامك
    var acc = T.a ? Math.round(T.ok / T.a * 100) : 0, cov = T.total ? Math.round(T.a / T.total * 100) : 0;
    $("p-nums").parentNode.parentNode.hidden = !T.a; // لم يبدأ: شريط كله أصفار لا يفيد
    $("p-nums").innerHTML = [
      [T.a, "أسئلة أجبت عنها", T.total ? pc(cov) + " من أسئلة موادك (" + T.total + ")" : ""],
      [T.a ? acc + "<small>%</small>" : "—", "دقة إجاباتك", T.a ? T.ok + " صحيحة من " + T.a : "تظهر بعد أول إجابة"],
      [T.week, U.noun(T.week, "q") + " في آخر 7 أيام", T.week ? "نحو " + U.cnt(Math.max(1, Math.round(T.week / 7)), "q") + " في اليوم" : "لم تُجب عن أسئلة هذا الأسبوع"]
    ].map(function (x) { return '<div class="ac-n"><b>' + x[0] + "</b><span>" + x[1] + "</span>" + (x[2] ? "<em>" + x[2] + "</em>" : "") + "</div>"; }).join("");
    // موادك (2026-12-27): اللي بدأتها صفوف، الأكثر أخطاءً أولًا (وأولها بطاقة: «ابدأ من هنا»)، واللي لم تبدأها شريط في الآخر
    $("p-csub").textContent = !started.length ? "لم تبدأ أي مادة بعد." : U.cnt(started.length, "subj") + " " + (started.length === 2 ? "بدأتهما" : "بدأتها") + "، مرتّبة بما بقي فيها من أخطاء" + (rest.length ? ". و" + U.cnt(rest.length, "subj") + " لم تبدأ" + (rest.length === 2 ? "هما" : "ها") + " بعد." : ".");
    function row(s, i) {
      var tot = s.total || 1, g = Math.min(100, s.ok / tot * 100), r = s.no ? Math.min(100 - g, Math.max(1.2, s.no / tot * 100)) : 0, at = g + r;
      var p = s.total ? Math.round(s.a / s.total * 100) : 0, ac = s.a ? Math.round(s.ok / s.a * 100) : 0, sm = [];
      if (s.last && s.last.t) sm.push("آخر درس فتحته: " + ar(s.last.t));
      if (s.sim) sm.push("آخر محاكاة: " + s.sim.ok + " من " + s.sim.n + " (" + pc(Math.round(s.sim.ok / s.sim.n * 100)) + ")");
      var n = s.no ? (s.open ? '<a class="ac-prn" href="' + link(s, DRILL) + '" aria-label="استدرك ' + errs(s.no, true) + " في " + esc(s.name) + '">' : '<span class="ac-prn">') + "<b>" + s.no + "</b><span>للاستدراك</span>" + (s.open ? "</a>" : "</span>")
        : s.a ? '<span class="ac-prn z"><b>' + CHK + "</b><span>لا أخطاء</span></span>" : '<span class="ac-prn n"><b>—</b><span>لم تُجب</span></span>';
      var go = [];
      if (s.open) {
        if (!i && s.no) go.push('<a class="btn" href="' + link(s, DRILL) + '" aria-label="استدرك أخطاء ' + esc(s.name) + '">استدرك الآن</a>');
        go.push('<a class="btn' + (!i && !s.no ? "" : " quiet") + '" href="' + link(s, s.last && s.last.L ? "#lec=" + encodeURIComponent(s.last.L) : "") + '" aria-label="أكمل ' + esc(s.name) + '">أكمل</a>');
      } else go.push('<span class="soon">قريبًا</span>');
      return '<div class="ac-pr' + (i ? "" : " top") + '">' + n + '<div class="ac-prb"><h3><a href="m.html?s=' + encodeURIComponent(s.base) + '">' + ar(s.name) + '</a><span class="code">' + esc(s.code) + "</span></h3>" +
        (sm.length ? '<p class="sm">' + sm.join(" · ") + "</p>" : "") +
        '<div class="ac-tk"><span class="t" role="img" aria-label="' + s.ok + " صحيحة و" + s.no + " تحتاج إلى استدراك من " + s.total + '"><i class="ln"></i><i class="dn" style="width:' + g.toFixed(2) + '%"></i>' + (r ? '<i class="er" style="inset-inline-start:' + g.toFixed(2) + "%;width:" + r.toFixed(2) + '%"></i>' : "") + '<i class="kn' + (at < 0.5 ? " z" : "") + '" style="inset-inline-start:' + at.toFixed(2) + '%">' + CHK + "</i></span><b>" + p + "%</b></div>" +
        '<p class="mt"><span>أجبت <b dir="ltr">' + s.a + "/" + s.total + "</b></span>" + (s.a ? "<span>الدقة <b>" + pc(ac) + "</b></span>" : "") + "</p></div>" +
        '<div class="ac-prg">' + go.join("") + "</div></div>";
    }
    function chip(s) {
      return '<span class="ac-ch"><span><a class="nm" href="m.html?s=' + encodeURIComponent(s.base) + '">' + ar(s.name) + "</a>" + (s.total ? "<i>" + U.cnt(s.total, "q") + "</i>" : "") + "</span>" +
        (s.open ? '<a class="go" href="' + link(s, "") + '" aria-label="ابدأ ' + esc(s.name) + '">ابدأ</a>' : '<span class="go">قريبًا</span>') + "</span>";
    }
    var byErr = started.slice().sort(function (a, b) { return b.no - a.no || b.at - a.at; });
    $("p-courses").innerHTML = S.length ? byErr.map(row).join("") + (rest.length ? '<div class="ac-off">' + (started.length ? "<b>لم تبدأها بعد</b>" : "") + rest.map(chip).join("") + "</div>" : "") : '<p class="ac-none">تظهر موادك هنا بعد فتح الصفحة الرئيسية مرة واحدة.</p>';
    wrong();
  }

  // نص السؤال جاي من المادة بالكود: نشيل صندوق «المطلوب» ونحوّل الرياضة لنص عادي
  function qclean(t) {
    t = String(t || "").replace(/اضغط تشوف المطلوب بالعربي[؀-ۿ\s()،:.«»\-]*/g, " ");
    for (var i = 0; i < 4; i++) t = t.replace(/~f\{([^{}]*)\}\{([^{}]*)\}/g, function (m, a, b) { var w = function (x) { return /[\s+\-−×·\/]/.test(x) ? "(" + x + ")" : x; }; return w(a) + "/" + w(b); })
      .replace(/~n\{([^{}]*)\}\{([^{}]*)\}/g, "$1√($2)").replace(/~r\{([^{}]*)\}/g, "√($1)").replace(/~[ud]\{([^{}]*)\}/g, "$1")
      .replace(/\^\{([^{}]*)\}/g, "^$1").replace(/_\{([^{}]*)\}/g, "_$1");
    return t.replace(/\$/g, "").replace(/\\([A-Za-z]+)/g, "$1").replace(/\^\{?T\}?(?![A-Za-z0-9])/g, "ᵀ").replace(/\s+/g, " ").replace(/\s+([.,:;])/g, "$1").trim();
  }

  // ---------- الأسئلة التي تحتاج إلى استدراك: الأرقام من الجهاز، والنصوص من السيرفر ----------
  // (2026-12-27) الباقي مقسّم على المواد (عددها من الجهاز، ونصوصها من الخادم)، وبجانب كل مادة زر استدراكها. وما صُحّح قائمة هادئة في الآخر.
  var accSeen = false, W = null, SN = null, wsort = "new", wall = false, WG = 2, WOK = 4;
  function wq(q) { return q.txt ? '<span class="q" lang="en" dir="ltr">' + esc(qclean(q.txt)) + "</span>" : '<span class="q nt">سؤال لم يُحفظ نصّه بعد.</span>'; }
  function wrong() {
    if (!local) return;
    var T = local.T, S = local.S, list = W ? W.slice() : [];
    $("w-sec").hidden = !T.ever && !list.length;
    if ($("w-sec").hidden) return;
    if (wsort === "top") list.sort(function (a, b) { return (b.w || 0) - (a.w || 0); });
    $("w-seg").hidden = list.length < 2;
    var open = list.filter(function (q) { return !q.fixed; }), done = list.filter(function (q) { return q.fixed; }), left = T.no || open.length, more = 0;
    $("w-sub").textContent = !W && T.no ? "نصوص الأسئلة تظهر هنا عند الاتصال بالإنترنت. ويمكنك استدراكها الآن من زر كل مادة." : "";
    function nm(q) { return SN ? SN(q.page) : q.page; }
    var G = S.filter(function (s) { return s.no; }).sort(function (a, b) { return b.no - a.no; }).map(function (s) { return { s: s, name: s.name, n: s.no, items: [] }; });
    open.forEach(function (q) {
      var k = String(q.page || "").split("-")[0].toLowerCase(), n = nm(q), g = null;
      G.forEach(function (x) { if (!g && (x.s ? String(x.s.code).toLowerCase() === k || x.s.skey === k || x.name === n : x.name === n)) g = x; });
      if (!g) { var s = S.filter(function (x) { return String(x.code).toLowerCase() === k || x.skey === k || x.name === n; })[0] || null; G.push(g = { s: s, name: s ? s.name : n, n: 0, items: [] }); }
      g.items.push(q);
    });
    var h = left ? '<p class="ac-wtop"><b>' + left + "</b><span>" + (left === 1 ? "باقٍ" : "باقية") + "</span><small>مقسّمة على موادك، وبجانب كل مادة زر استدراكها.</small></p>" : '<p class="ac-wtop">' + CHK + "<span>صحّحت كل ما أخطأت فيه.</span></p>";
    h += '<div class="ac-wgs">' + G.map(function (g) {
      var it = wall ? g.items : g.items.slice(0, WG); more += g.items.length - it.length;
      return '<div class="ac-wg"><div class="h"><h3>' + ar(g.name) + "</h3>" + (g.n ? "<em>" + g.n + " " + (g.n === 1 ? "باقٍ" : "باقية") + "</em>" : "") +
        (g.s && g.s.open ? '<a class="btn" href="' + link(g.s, DRILL) + '" aria-label="استدرك أخطاء ' + esc(g.name) + '">استدرك</a>' : "") + "</div>" +
        it.map(function (q) { return '<div class="ac-wi"><span class="x" title="أخطأت فيه ' + U.cnt(q.w || 1, "time", true) + '"><b>×' + (q.w || 1) + "</b>خطأ</span>" + wq(q) + '<span class="m">' + (q.lt ? ar(q.lt) : esc(g.name)) + "</span></div>"; }).join("") +
        (!g.items.length && W ? '<p class="n">أسئلتها تظهر كلها عند الضغط على «استدرك».</p>' : "") + "</div>";
    }).join("") + "</div>";
    var dn = wall ? done : done.slice(0, WOK), fx = T.fixed || done.length; more += done.length - dn.length;
    if (fx && left) h += '<div class="ac-wok"><p class="h"><b>' + fx + "</b><span>" + (fx === 1 ? "استدركته" : "استدركتها") + "</span>" + (dn.length ? "<small>صحّحتها بعد الخطأ، وهذه آخرها.</small>" : "") + "</p>" + okl(dn) + "</div>";
    else if (dn.length) h += '<div class="ac-wok">' + okl(dn) + "</div>";
    function okl(l) { return l.length ? '<div class="ac-wokl">' + l.map(function (q) { return "<div>" + CHK + wq(q) + '<span class="m">' + esc(nm(q)) + (q.lt ? "، " + ar(q.lt) : "") + "</span></div>"; }).join("") + "</div>" : ""; }
    $("w-list").innerHTML = h;
    $("w-act").innerHTML = more || wall ? '<button type="button" class="linkbtn" id="w-more" aria-expanded="' + wall + '">' + (wall ? "اعرض أقل" : "اعرض كل الأسئلة (" + list.length + ")") + "</button>" : "";
    [].forEach.call(document.querySelectorAll("[data-sort]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-sort") === wsort)); });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-sort]"); if (b) { wsort = b.getAttribute("data-sort"); wrong(); return; }
    if (e.target.closest("#w-more")) { wall = !wall; wrong(); var m = $("w-more"); if (m) try { m.focus({ preventScroll: true }); } catch (x) {} }
  });

  function profile(n, phone, reg) {
    n = n || name || "";
    $("p-name").textContent = n; $("p-name").parentNode.hidden = !n;
    $("p-id").innerHTML = n ? esc(n) + (phone ? '، رقمك <bdi dir="ltr">' + esc(phone) + "</bdi>" : "") + (reg ? "، مسجَّل منذ " + dt(reg, { day: "numeric", month: "long", year: "numeric" }) : "") + "." : ""; // رابط التعديل موجود فوق بجانب الاسم (#p-edit)
  }
  if (!name) { $("p-body").hidden = true; $("p-edit").hidden = true; $("wk").hidden = true; document.documentElement.classList.add("ac-gate"); }
  profile(name, get("mst-phone"), 0);
  progress();
  addEventListener("mst-sync", progress);
  addEventListener("pageshow", function (e) { if (e.persisted) progress(); });

  // ---------- من السيرفر (/me) ----------
  function server(j) {
    profile(j.name, j.phone, j.reg);
    var S = j.subjects || {}, sn = (SN = function (k) { return S[k] || (k === "home" ? "الصفحة الرئيسية" : k === "guide" ? "دليل الموقع" : k); });
    // الأجهزة. السيرفر بيبعت «موبايل» أو «كمبيوتر» لو مش عارف نوع الجهاز
    var DV = { "موبايل": "هاتف", "كمبيوتر": "حاسوب" };
    $("d-list").innerHTML = (j.devices || []).map(function (d) {
      var nm = DV[d.dv] || d.dv || "جهاز " + d.n;
      return "<li>" + (/حاسوب|كمبيوتر|ويندوز|ماك|لينكس/i.test(d.dv || "") ? PC : PHONE) + "<b>" + esc(nm) + (d.this ? " (هذا الجهاز)" : "") + '</b><small title="آخر استخدام">' + (d.this ? "الآن" : dt(d.last, { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })) + "</small></li>";
    }).join("") || "<li>" + PHONE + "<b>هذا الجهاز فقط</b></li>";
    // الجلسات: آخر 8 جوّه المواد
    var ss = (j.sessions || []).filter(function (s) { return !/^(home|guide|course|account|key)$/.test(s.subj) && s.secs >= 60; }).slice(0, 8);
    $("s-sec").hidden = !ss.length;
    if (ss.length) $("s-last").textContent = "آخرها: " + sn(ss[0].subj) + "، " + dt(ss[0].start, { weekday: "long", day: "numeric", month: "long" }) + "، " + sfmt(ss[0].secs);
    $("s-list").innerHTML = ss.map(function (s) {
      var x = s.ans ? " أجبت عن " + (s.ans === 1 ? "سؤال واحد" : U.cnt(s.ans, "q", true)) + (s.wrong ? "، وأخطأت في " + s.wrong : "") + "." : "";
      return '<div class="ac-ses"><b>' + ar(sn(s.subj)) + '</b><span title="' + esc(fmt(s.secs)) + '">' + sfmt(s.secs) + "</span><small>" + dt(s.start, { weekday: "long", day: "numeric", month: "long" }) + "، " + dt(s.start, { hour: "numeric", minute: "2-digit" }) + " حتى " + dt(s.end, { hour: "numeric", minute: "2-digit" }) + "." + x + "</small></div>";
    }).join("");
    W = j.wrong || []; wrong();
    if (location.hash === "#acc" && !accSeen) { accSeen = true; try { $("acc").scrollIntoView({ block: "start" }); } catch (e) {} }
  }
  function msg(t, bad) { var m = $("srv"); m.textContent = t || ""; m.className = "ac-srv" + (bad ? " bad" : ""); }
  function pull(again) {
    var A = window.MSTA; if (!A || !A.on || !name) { if (name) msg("الأجهزة والجلسات تظهر على الموقع الحقيقي فقط."); return; }
    if (navigator.onLine === false) { msg("لا يوجد إنترنت: هذا تقدّمك على هذا الجهاز فقط."); return; }
    A.ensure().then(function (tok) {
      return fetch(EP + "/me", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ tok: tok }) });
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; }); }).then(function (j) {
      if (j.ok) { msg(""); server(j); return; }
      if (j.status === 401 && !again) { try { localStorage.removeItem("mst-tok"); } catch (e) {} return pull(true); }
      if (j.status === 403) return msg(U.BLOCKED, true);
      if (j.status === 429) return msg("طلبات كثيرة. افتح الصفحة مرة أخرى بعد دقيقة.");
      msg("تعذّر جلب بياناتك من الخادم الآن. هذا تقدّمك على هذا الجهاز.");
    }, function (e) { msg(e && e.message === "blocked" ? U.BLOCKED : "تعذّر الاتصال بالخادم. هذا تقدّمك على هذا الجهاز.", e && e.message === "blocked"); });
  }
  // acct.js بيتحمّل defer قبل الملف ده، فـ MSTA جاهز
  if (name) { $("d-list").innerHTML = "<li>" + PHONE + "<b>هذا الجهاز</b></li>"; pull(false); }
})();
