// «وقتك» في صفحة «حسابك»: بطاقة «أسبوعك» في البطل (اليوم، وآخر 7 أيام، ومنذ البداية، والأيام المتتالية، والمقارنة بالأسبوع الماضي، والهدف الأسبوعي)،
// وقسم «وقت مذاكرتك» (متوسط اليوم، وأفضل يوم، وأطول سلسلة أيام، ورسم كل يوم، ووقت كل مادة) لأسبوع أو لشهر.
// بيقرا السجل من localStorage (mst-log) اللي stats.js بيكتبه، فبيشتغل من غير نت، وبيزوّد عليه وقت باقي أجهزة الحساب من /mytime (mst-tlog).
// الهدف الأسبوعي (mst-goal: عدد ساعات) محفوظ على الجهاز ده بس. ?demo=1 بيعرض أرقام تجريبية (من غير ما يحفظ حاجة).
(function () {
  "use strict";
  var COURSES = [["bas114", "الفيزياء"], ["csc115", "مقدمة في نظم الحاسب"], ["bas112", "التفاضل والتكامل"], ["bas113", "الجبر الخطي"], ["bas116", "أساسيات الكهرباء والإلكترونيات"], ["gen002", "اللغة الإنجليزية 1"], ["cs50x", "CS50x"], ["icpc", "ICPC Delta Community"]];
  // المواد الجديدة اللي نوح بيضيفها من صفحة الإدارة (home.js بيحفظ اللستة في mst-subjects)
  try { var SL = JSON.parse(localStorage.getItem("mst-subjects")); if (SL && SL.length) COURSES = SL.filter(function (s) { return s.state !== "hidden"; }).map(function (s) { return [s.code.toLowerCase(), s.name]; }); } catch (e) {}
  var DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  var U = window.MSTU, $ = U.$, get = U.get, set = U.set, del = U.del, esc = U.esc, fmt = U.fmt, sfmt = U.sfmt, hm = U.hm, tshort = U.tshort, tbig = U.tbig, pc = U.pc;
  if (!$("wk")) return;
  var CAIRO = (function () { try { return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }); } catch (e) { return null; } })();
  function day(t) { if (CAIRO) try { var o = {}; CAIRO.formatToParts(new Date(t)).forEach(function (x) { o[x.type] = x.value; }); if (o.year && o.month && o.day) return o.year + "-" + o.month + "-" + o.day; } catch (e) {} return new Date(t + 2 * 3600e3).toISOString().slice(0, 10); } // بتوقيت القاهرة (صيفي وشتوي)، زي السيرفر
  // اليوم اللي قبله من التاريخ نفسه (مش «الآن ناقص 24 ساعة»)، فتغيير التوقيت الصيفي مايكررش يوم ولا ينطّه
  function noon(d) { return Date.parse(d + "T12:00:00Z"); }
  function prevDay(d) { return new Date(noon(d) - 864e5).toISOString().slice(0, 10); }
  function lastDays(n) { var out = [], d = day(Date.now()); for (var i = 0; i < n; i++) { out.unshift(d); d = prevDay(d); } return out; }
  function dname(d) { return DAYS[new Date(noon(d)).getUTCDay()]; }
  function ddate(d) { try { return new Intl.DateTimeFormat("ar-EG-u-nu-latn", { timeZone: "UTC", day: "numeric", month: "long" }).format(new Date(noon(d))); } catch (e) { return d; } }
  var DEMO = /demo=1/.test(location.search);
  var CHK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V6M6.5 11.5 12 6l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v13M6.5 12.5 12 18l5.5-5.5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // «7 أيام متتالية» و«يومان متتاليان» و«12 يومًا متتاليًا»
  function streakTxt(n) { var r = n % 100; return n === 2 ? "يومان متتاليان" : r >= 3 && r <= 10 ? n + " أيام متتالية" : r >= 11 ? n + " يومًا متتاليًا" : n + " يوم متتالٍ"; }
  function demoLog() {
    var L = {}, d = day(Date.now());
    for (var i = 0; i < 30; i++) {
      var e = (L[d] = {}); d = prevDay(d);
      COURSES.forEach(function (c, j) { if (Math.random() < 0.5) e[c[0]] = [Math.round(Math.random() * 3600 * (j % 2 ? 1 : 1.6)), 1]; });
    }
    return L;
  }
  var log = DEMO ? demoLog() : (function () { try { return JSON.parse(get("mst-log")) || {}; } catch (e) { return {}; } })();
  var range = 30;
  // وقت باقي أجهزة الحساب من السيرفر (/mytime): o = الجهاز ده، و x = الأجهزة التانية المربوطة.
  // الوقت = أكبر (المحلي، o) + x، فالجهاز اللي سجلّه اتمسح بياخد وقته من السيرفر، ومفيش حاجة بتتحسب مرتين.
  function getJ(k) { return U.getJ(k, {}) || {}; }
  var TL = DEMO ? {} : getJ("mst-tlog");
  function one(d, c) {
    var e = log[d], l = e && e[c] ? e[c][0] : 0, o = TL.o && TL.o[d] && TL.o[d][c] || 0, x = TL.x && TL.x[d] && TL.x[d][c] || 0;
    return Math.max(l, o) + x;
  }
  function secsOf(d, c) { if (c) return one(d, c); return COURSES.reduce(function (s, k) { return s + one(d, k[0]); }, 0); }
  function allDays() { var D = {}; [log, TL.o || {}, TL.x || {}].forEach(function (m) { Object.keys(m).forEach(function (d) { if (/^\d{4}-\d\d-\d\d$/.test(d)) D[d] = 1; }); }); return Object.keys(D); }
  var EP = U.EP, tAt = 0;
  function pull() {
    var tok = get("mst-tok"); if (DEMO || !tok || navigator.onLine === false || Date.now() - tAt < 20000) return;
    tAt = Date.now();
    fetch(EP + "/mytime", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ tok: tok }) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (!j || !j.ok) return; TL = { o: j.o || {}, x: j.x || {}, at: Date.now() }; set("mst-tlog", JSON.stringify(TL)); draw(); })
      .catch(function () {});
  }

  // ---------- الهدف الأسبوعي ----------
  var GK = "mst-goal", gEdit = false, wsNow = 0;
  function goalH() { var g = Math.round(+get(GK)); return g >= 1 && g <= 100 ? g : 0; }
  function goal() {
    var box = $("goal"), g = goalH(); if (!box || gEdit) return;
    if (!g) { box.innerHTML = '<button type="button" class="linkbtn" data-goal="edit">حدّد هدفًا أسبوعيًا</button>'; return; }
    var p = Math.min(100, Math.round(wsNow / (g * 3600) * 100)), left = g * 3600 - wsNow;
    box.innerHTML = '<p class="gl"><span>هدفك: <b>' + U.cnt(g, "hour") + '</b> في الأسبوع</span><button type="button" class="linkbtn" data-goal="edit">تعديل</button></p>' +
      '<span class="gbar" role="img" aria-label="بلغت ' + p + ' في المئة من هدفك"><i style="width:' + p + '%"></i></span>' +
      '<p class="gs' + (left <= 0 ? " ok" : "") + '">' + (left <= 0 ? CHK + "<span>بلغت هدفك في آخر 7 أيام.</span>" : "<span>بلغت " + pc(p) + "، وبقي " + sfmt(left) + ".</span>") + "</p>";
  }
  function goalForm() {
    gEdit = true; var g = goalH();
    $("goal").innerHTML = '<form class="gf" id="goal-f" novalidate><label for="goal-h">كم ساعة تريد أن تذاكر في الأسبوع؟</label>' +
      '<div class="gr"><button type="button" class="gstep" data-goal="-" aria-label="ساعة أقل">−</button><input id="goal-h" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" dir="ltr" lang="en" autocomplete="off" value="' + (g || 7) + '"><button type="button" class="gstep" data-goal="+" aria-label="ساعة أكثر">+</button><button type="submit" class="btn">احفظ</button></div>' +
      '<p class="gx"><button type="button" class="linkbtn" data-goal="x">إلغاء</button>' + (g ? '<button type="button" class="linkbtn" data-goal="del">احذف الهدف</button>' : "") + '</p><p class="fine bad" id="goal-msg" aria-live="polite"></p></form>';
    try { $("goal-h").focus({ preventScroll: true }); $("goal-h").select(); } catch (e) {}
  }
  function goalDone(focus) { gEdit = false; goal(); if (focus) { var b = $("goal").querySelector("[data-goal]"); if (b) try { b.focus({ preventScroll: true }); } catch (e) {} } }
  $("goal").addEventListener("click", function (e) {
    var b = e.target.closest("[data-goal]"); if (!b) return;
    var a = b.getAttribute("data-goal"), inp = $("goal-h");
    if (a === "edit") goalForm();
    else if (a === "x") goalDone(true);
    else if (a === "del") { del(GK); goalDone(true); }
    else if (inp) { var v = Math.round(+inp.value) || 0; inp.value = Math.max(1, Math.min(100, v + (a === "+" ? 1 : -1))); }
  });
  $("goal").addEventListener("submit", function (e) {
    e.preventDefault(); var v = Math.round(+$("goal-h").value);
    if (!(v >= 1 && v <= 100)) { $("goal-msg").textContent = "اكتب عددًا من 1 إلى 100."; return; }
    set(GK, String(v)); goalDone(true);
  });

  // ---------- الرسم ----------
  var WK = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
  function wkh(w, now) { return "<em" + (now ? ' class="now"' : "") + '><span class="al">ال</span>' + w.slice(2) + "</em>"; } // في الهاتف «سبت» و«أحد» (site.css)
  // التقويم: كل يوم خانة، ودرجة لونها من وقته (4 درجات من أعلى يوم)، واليوم بلا مذاكرة خانة منقّطة. الشهر صفوف تبدأ بالسبت، والأسبوع صف واحد بترتيب أيامه
  function cal(days, tot, today, mx) {
    var r7 = days.length === 7, h = r7 ? days.map(function (d) { return wkh(dname(d), d === today); }).join("") : WK.map(function (w) { return wkh(w); }).join("");
    if (!r7) for (var i = (new Date(noon(days[0])).getUTCDay() + 1) % 7; i > 0; i--) h += '<div class="ac-cd pad"></div>';
    return h + days.map(function (d, i) {
      var s = tot(d), n = +d.slice(8);
      return '<div class="ac-cd ' + (s >= 60 ? "l" + Math.min(4, Math.max(1, Math.ceil(s / mx * 4))) : "z") + (d === today ? " now" : "") + '" title="' + esc(dname(d) + " " + ddate(d) + ": " + fmt(s)) + '"><i>' + (n === 1 || !i ? n + "/" + +d.slice(5, 7) : n) + "</i><b>" + (s >= 60 ? hm(s) : "") + "</b></div>";
    }).join("");
  }
  function bars(days, tot, today, mx, vals, names) {
    return days.map(function (d) {
      var s = tot(d);
      return '<span class="ac-wd' + (d === today ? " now" : "") + (s ? "" : " z") + '" title="' + esc(dname(d) + " " + ddate(d) + ": " + fmt(s)) + '"><i style="height:' + (s ? Math.max(6, s / mx * 100) : 0) + '%">' + (vals && s >= 60 ? "<b>" + hm(s) + "</b>" : "") + "</i>" + (names ? "<em>" + dname(d) + "</em>" : "") + "</span>";
    }).join("");
  }
  function draw() {
    var today = day(Date.now()), D = allDays(), cache = {}, all = 0;
    function tot(d) { if (cache[d] === undefined) cache[d] = secsOf(d); return cache[d]; }
    function sum(l) { return l.reduce(function (s, d) { return s + tot(d); }, 0); }
    D.forEach(function (d) { all += tot(d); });
    var w14 = lastDays(14), week = w14.slice(7), ws = sum(week), ps = sum(w14.slice(0, 7));
    wsNow = ws;
    // بطاقة «أسبوعك»
    [["t-today", tot(today)], ["t-week", ws], ["t-all", all]].forEach(function (x) { var el = $(x[0]); el.innerHTML = tshort(x[1]); el.title = fmt(x[1]); });
    var wmx = Math.max.apply(null, week.map(tot).concat([60]));
    $("wk-bars").className = "ac-wk" + (ws ? "" : " none");
    $("wk-bars").innerHTML = ws ? bars(week, tot, today, wmx, true, true) : "<p>لم يُسجَّل وقت مذاكرة في آخر 7 أيام.</p>";
    $("wk-bars").setAttribute("aria-label", "وقت المذاكرة في آخر 7 أيام: " + week.map(function (d) { return dname(d) + " " + fmt(tot(d)); }).join("، "));
    // الأيام المتتالية (يوم المذاكرة: دقيقة فأكثر). اليوم لسه ماخلصش، فلو لسه ماذاكرش النهاردة السلسلة بتتحسب لحد امبارح
    function on(d) { return tot(d) >= 60; }
    var cur = 0, c = on(today) ? today : prevDay(today); while (on(c)) { cur++; c = prevDay(c); }
    var best = 0, run = 0, lastD = "";
    D.filter(on).sort().forEach(function (d) { run = lastD && prevDay(d) === lastD ? run + 1 : 1; lastD = d; if (run > best) best = run; });
    var st = $("wk-streak"); st.hidden = cur < 2; st.innerHTML = cur < 2 ? "" : CHK + streakTxt(cur);
    var cmp = $("wk-cmp"), df = ws - ps; cmp.hidden = !ps || Math.abs(df) < 60;
    cmp.className = "ac-cmp" + (df > 0 ? " up" : "");
    cmp.innerHTML = cmp.hidden ? "" : (df > 0 ? UP : DOWN) + "<span>" + (df > 0 ? "أكثر" : "أقل") + " من الأسبوع الماضي بـ <b>" + sfmt(Math.abs(df), true) + "</b></span>";
    goal();
    // قسم «وقت مذاكرتك»
    $("t-has").hidden = !all; $("t-none").hidden = !!all; $("t-seg").hidden = !all;
    if (!all) return;
    var days = range === 7 ? week : lastDays(range), rs = sum(days), first = D.filter(function (d) { return tot(d) > 0; }).sort()[0];
    var span = first ? Math.max(1, Math.min(range, Math.round((noon(today) - noon(first)) / 864e5) + 1)) : range, avg = rs / span;
    var bd = days.reduce(function (m, d) { return tot(d) > tot(m) ? d : m; }, days[0]), rl = range === 7 ? "آخر 7 أيام" : "آخر 30 يومًا";
    var act = days.filter(on).length, bs = best >= 2 ? streakTxt(best).replace(/ متتال.*$/, "") : best === 1 ? "يوم واحد" : "—";
    $("t-lead").innerHTML = "<b>" + act + "</b><span>من " + rl + " ذاكرت " + (act === 1 ? "فيه" : act === 2 ? "فيهما" : "فيها") + "</span>";
    $("t-stats").innerHTML = [
      [tbig(avg), "متوسط اليوم", fmt(avg)],
      tot(bd) ? [esc(range === 7 ? dname(bd) : ddate(bd)), "أفضل يوم: " + sfmt(tot(bd)), dname(bd) + " " + ddate(bd)] : ["—", "أفضل يوم", ""],
      [esc(bs).replace(/^(\d+) (.+)$/, '$1<span class="tu">$2</span>'), "أطول سلسلة أيام متتالية", ""],
      [tbig(rs), "المجموع في " + rl, fmt(rs)]
    ].map(function (x) { return "<div><b" + (x[2] ? ' title="' + esc(x[2]) + '"' : "") + ">" + x[0] + "</b><span>" + esc(x[1]) + "</span></div>"; }).join("");
    var mx = Math.max.apply(null, days.map(tot).concat([60]));
    $("t-ch-h").textContent = "كل يوم في " + rl;
    $("t-cal").innerHTML = '<div class="ac-cal' + (range === 7 ? " w7" : "") + '" role="img" aria-label="وقت المذاكرة كل يوم في ' + rl + ": " + esc(days.filter(on).map(function (d) { return ddate(d) + " " + fmt(tot(d)); }).join("، ") || "لا شيء") + '">' + cal(days, tot, today, mx) + "</div>" +
      '<p class="ac-ckey">أقل<u class="ac-cd l1"></u><u class="ac-cd l2"></u><u class="ac-cd l3"></u><u class="ac-cd l4"></u>أكثر<u class="zz"></u>يوم بلا مذاكرة<small>الوقت بالساعات والدقائق: <bdi dir="ltr">1:20</bdi> = ساعة و20 دقيقة.</small></p>';
    $("t-avg").innerHTML = rs ? "<i></i>المتوسط " + sfmt(avg) + " في اليوم" : "";
    $("t-chart").innerHTML = '<div class="ac-mo' + (range === 7 ? " wide" : "") + '" role="img" aria-label="وقت المذاكرة كل يوم في ' + rl + '"><div class="bars" style="grid-template-columns:repeat(' + range + ',1fr)">' + bars(days, tot, today, mx, range === 7, false) + (rs ? '<u style="bottom:' + (avg / mx * 100) + '%"></u>' : "") + "</div>" +
      '<div class="ax' + (range === 7 ? " d7" : "") + '">' + (range === 7 ? days.map(function (d) { return "<span" + (d === today ? ' class="now"' : "") + ">" + dname(d) + "</span>"; }).join("") : "<span>" + ddate(days[0]) + "</span><span>" + ddate(days[Math.floor(range / 2)]) + "</span><span>اليوم</span>") + "</div></div>";
    var per = COURSES.map(function (k) { return [k[1], days.reduce(function (s, d) { return s + secsOf(d, k[0]); }, 0)]; }).filter(function (p) { return p[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; });
    var pm = Math.max.apply(null, per.map(function (p) { return p[1]; }).concat([1]));
    $("t-per-h").textContent = "كل مادة في " + rl;
    $("t-per").innerHTML = per.map(function (p) {
      return '<div class="ac-pc"><b>' + U.ar(p[0]) + '</b><span title="' + esc(fmt(p[1])) + '">' + hm(p[1]) + '</span><i><u style="width:' + (p[1] / pm * 100) + '%"></u></i></div>';
    }).join("") || '<p class="ac-none">لا وقت مسجَّل في ' + rl + ".</p>";
    [].forEach.call(document.querySelectorAll("[data-range]"), function (b) { b.setAttribute("aria-pressed", String(+b.getAttribute("data-range") === range)); });
    arm();
  }
  // ---------- التقويم والأعمدة يتبادلان (طلب نوح 2026-12-27) ----------
  // يظهر شكل، وبعد 7 ثوانٍ الشكل الآخر. الوقوف بالفأرة (أو التركيز) على الرسم يثبّته، وتركه يعيد التبادل. والزران «تقويم» و«أعمدة» يُظهران الشكل بالوقوف عليهما أو بالضغط.
  // لا تبادل مع إعداد «حركة أقل»، ولا والقسم خارج الشاشة.
  var view = "cal", hold = false, seen = false, vt = 0, TM = $("t-tm"), MAIN = $("t-main"), RM = matchMedia("(prefers-reduced-motion: reduce)");
  function show(v) {
    view = v;
    [$("t-cal"), $("t-bars")].forEach(function (p) { p.classList.toggle("on", p.getAttribute("data-p") === v); });
    [].forEach.call(document.querySelectorAll("[data-view]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-view") === v)); });
  }
  function arm() {
    clearTimeout(vt); TM.classList.remove("run");
    if (hold || !seen || RM.matches || document.hidden || $("t-has").hidden) return;
    void TM.offsetWidth; TM.classList.add("run");
    vt = setTimeout(function () { show(view === "cal" ? "bars" : "cal"); arm(); }, 7000);
  }
  function holdOn() { hold = true; arm(); }
  function holdOff() { hold = false; arm(); }
  MAIN.addEventListener("mouseenter", holdOn); MAIN.addEventListener("mouseleave", holdOff);
  MAIN.addEventListener("focusin", holdOn); MAIN.addEventListener("focusout", holdOff);
  [].forEach.call(document.querySelectorAll("[data-view]"), function (b) {
    var f = function () { show(b.getAttribute("data-view")); };
    b.addEventListener("mouseenter", f); b.addEventListener("focus", f); b.addEventListener("click", f);
  });
  document.addEventListener("visibilitychange", arm);
  if (window.IntersectionObserver) new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; arm(); }, { threshold: 0.25 }).observe(MAIN);
  else seen = true;
  [].forEach.call(document.querySelectorAll("[data-range]"), function (b) {
    b.addEventListener("click", function () { range = +b.getAttribute("data-range"); draw(); });
  });
  draw(); pull();
  addEventListener("pageshow", function () { if (!DEMO) { try { log = JSON.parse(get("mst-log")) || {}; } catch (e) {} draw(); pull(); } });
  addEventListener("mst-sync", function () { tAt = 0; pull(); });
  addEventListener("mst-time", function () { tAt = 0; pull(); }); // «زامن الآن» وبعد الربط
})();
