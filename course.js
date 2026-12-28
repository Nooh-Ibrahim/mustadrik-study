// صفحة المادة (m.html?s=<اسم الملف>): بطل كحلي (الاسم وزرار «افتح المادة» والأرقام وصورة من ملعب)، ثم فهرس واحد (2026-12-28):
// كل محاضرة سطر فيه دروسها وملاعبها وملف طباعتها. واللي مالوش محاضرة (ملف طباعة أو ملعب أو رسم) بياخد قسمه تحت الفهرس. وطريقة الشرح.
// المعلومات من data/courses.json (بتطلّعه tools/course-data.mjs من ملفات المواد المبنية)، وملفات الطباعة وأحجامها
// من لستة السيرفر اللي الرئيسية بتحفظها (mst-subjects). المادة الخاصة (بكود) مالهاش معلومات، فبيظهر الفتح والطباعة بس.
(function () {
  "use strict";
  var U = window.MSTU, EP = U.EP, CONTENT = U.CONTENT, get = U.get, set = U.set, $ = U.$, esc = U.esc, ar = U.ar;
  function mb(b) { return b ? (b / 1048576).toFixed(1) + " MB" : ""; }
  var MON = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function date(d) { var p = String(d || "").split("-"); return p.length === 3 ? +p[2] + " " + MON[+p[1] - 1] : ""; }
  var getJ = U.getJ;

  var base = (/[?&]s=([A-Za-z0-9]+_[A-Za-z0-9_]+)/.exec(location.search) || [])[1];
  if (!base) { location.replace("./"); return; }
  var subj = (getJ("mst-subjects") || []).filter(function (x) { return x.base === base; })[0] || null;
  var info = null;

  // الاسم تحت رقم كبير: الرقم 2 بياخد المفرد («2 محاضرة») مش المثنى، زي MSTU.tu
  function tn(n, k) { return U.noun(n === 2 ? 1 : n, k); }
  function lecName(c, n) { var L = (c && c.lectures || []).filter(function (l) { return l.n === n; })[0]; return L ? (L.short || L.t) : ""; }

  function draw() {
    var c = info && info.courses && info.courses[base];
    var name = (c && c.ar) || (subj && subj.name) || base.replace(/_/g, " ");
    var code = (c && c.code) || (subj && subj.code) || "";
    document.title = name + " · مُستدرِك";
    $("crumb-name").textContent = name;
    $("c-code").textContent = code; $("c-code").hidden = !code || (subj && subj.grp);
    $("c-name").textContent = name;
    $("c-en").textContent = (c && c.en) || ""; $("c-en").hidden = !(c && c.en);
    $("c-ver").innerHTML = c && c.ver ? "آخر تحديث: الإصدار " + c.ver.v + "، " + esc(date(c.ver.date)) : ""; $("c-ver").hidden = !(c && c.ver);
    $("c-open").href = "c.html?s=" + encodeURIComponent(base);
    var closed = subj && subj.state !== "open";
    $("c-open").hidden = !!closed; $("c-soon").hidden = !closed;

    // الأرقام
    var t = [];
    if (c) {
      var nl = c.lectures.filter(function (l) { return /^[1-9]\d*$/.test(l.n); }).length; // 0 = «ليلة الميدترم»، مش محاضرة
      if (nl) t.push([nl, tn(nl, "lec")]);
      t.push([c.counts.lessons, tn(c.counts.lessons, "lesson")], [c.counts.q, tn(c.counts.q, "q") + " مع الحل"]);
      if (c.counts.labs) t.push([c.counts.labs, tn(c.counts.labs, "lab")]); else if (c.counts.plots) t.push([c.counts.plots, tn(c.counts.plots, "plot")]);
    }
    $("c-tiles").innerHTML = t.map(function (x) { return '<div class="stile"><b>' + x[0] + "</b><span>" + x[1] + "</span></div>"; }).join("");
    $("c-tiles").hidden = !t.length;

    index(c);
    ways(c);
    saved();
  }

  // ---------- الفهرس: المحاضرات بدروسها وملاعبها وملف طباعتها ----------
  var DL = '<svg class="dl" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CHEV = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function pdfBtn(file, label, size, full) {
    return '<button type="button" class="pdfb' + (full ? " full" : "") + '" data-pdf="' + esc(file) + '" aria-label="نزّل ملف الطباعة: ' + esc(label) + '"><span data-pl>' + (full === undefined ? "PDF" : esc(label)) + '</span><bdi dir="ltr">' + mb(size) + "</bdi>" + DL + "</button>";
  }
  // l.fy: مكان الرسمة في الصورة (tools/course-data.mjs)، عشان الصورة تتقص عليها
  function imgs(l) {
    var p = "img/labs/" + base + "-" + l.id, st = l.fy == null ? "" : ' style="object-position:50% ' + +l.fy + '%"';
    return '<img class="th-l" src="' + p + '-l.webp" alt="" loading="lazy" decoding="async"' + st + '><img class="th-d" src="' + p + '-d.webp" alt="" loading="lazy" decoding="async"' + st + ">";
  }
  // لينك يفتح الملعب نفسه جوّه ملف المادة (المحرّك بيفهم #go=<الدرس>&lab=<الملعب>&n=<الكام>، جلسة الدمج 6)
  function labLink(l) {
    if (!l.key || ($("c-open") && $("c-open").hidden)) return "";
    var h = "#go=" + encodeURIComponent(l.key);
    if (!l.plot && l.raw) { var n = l.id.slice(l.raw.length); h += "&lab=" + encodeURIComponent(l.raw) + (/^\d+$/.test(n) ? "&n=" + n : ""); }
    return '<a class="labgo" href="c.html?s=' + encodeURIComponent(base) + h + '">' + (l.plot ? "افتح الرسم في المادة ←" : "افتح الملعب ←") + "</a>";
  }
  function thumb(l) {
    return '<figure class="thumb">' + (l.img ? '<button type="button" class="shot" data-zoom="' + esc(l.id) + '" aria-label="كبّر صورة ' + esc(l.t) + '">' + imgs(l) + "</button>" : "") + "<figcaption><b>" + ar(l.t) + "</b>" + labLink(l) + "</figcaption></figure>";
  }
  var ALL = [];
  function index(c) {
    var P = (subj && subj.lec_pdfs || []).slice(), usedP = {}, usedL = {};
    var L = c ? (c.labs.length ? c.labs : c.plots || []) : [], isPlots = !!c && !c.labs.length;
    ALL = L;
    function pdfFor(l) { // ملف المحاضرة: L3 = المحاضرة 3
      for (var i = 0; i < P.length; i++) { var n = String(P[i].n).replace(/^L(?=\d)/i, ""); if (n === l.n || n.toLowerCase() === l.n) { usedP[i] = 1; return P[i]; } }
      return null;
    }
    // ----- صورة البطل: أول ملعب مميّز له صورة (أو أول صورة) -----
    var hero = L.filter(function (l) { return l.img && l.star; })[0] || L.filter(function (l) { return l.img; })[0];
    $("c-phone").hidden = !hero;
    if (hero) $("c-phone-img").innerHTML = '<img class="th-l" src="img/labs/' + base + "-" + hero.id + '-l.webp" alt=""><img class="th-d" src="img/labs/' + base + "-" + hero.id + '-d.webp" alt="">';
    // ----- سطور المحاضرات -----
    var lecs = c ? c.lectures.filter(function (l) { return l.lessons.length; }) : [], anyPdf = false, anyLab = false;
    var withLab = {}; if (c) c.labs.forEach(function (l) { withLab[l.lesson] = (withLab[l.lesson] || 0) + 1; });
    $("c-lecs").innerHTML = lecs.map(function (l, k) {
      var ho = /^Handout (\d+)/.exec(l.short || ""), num = /^[1-9]\d*$/.test(l.n) ? l.n : /^lab/.test(l.n) || l.short === "العملي" ? "ع" : ho ? "H" + ho[1] : "•";
      var i = l.t.indexOf(":"), title = i > 0 ? l.t.slice(i + 1).replace(/^\s+/, "") : (l.short || l.t), pre = i > 0 ? l.t.slice(0, i) : (l.short && l.short !== l.t ? l.t : "");
      if (pre === title) pre = "";
      var mine = L.filter(function (x) { return !x.plot && x.lec === l.n; }), pdf = pdfFor(l);
      mine.forEach(function (x) { usedL[x.id] = 1; }); if (pdf) anyPdf = true; if (mine.length) anyLab = true;
      return '<div class="lrow"><button type="button" class="lt" aria-expanded="false" aria-controls="lb-' + k + '"><span class="ln">' + esc(num) + '</span><span class="lh"><b>' + ar(title) + "</b>" + (pre ? "<small>" + ar(pre) + "</small>" : "") + (l.en ? '<small class="en">' + esc(l.en) + "</small>" : "") + '</span><span class="lc"><span>' + U.cnt(l.lessons.length, "lesson") + "</span>" + (mine.length ? "<span>·</span><i>" + U.cnt(mine.length, "lab") + "</i>" : "") + CHEV + "</span></button>" +
        (pdf ? pdfBtn(base + "_" + pdf.n, l.short || title, pdf.size) : "") +
        '<div class="lbody" id="lb-' + k + '" hidden><ol>' + l.lessons.map(function (s) { return "<li>" + ar(s) + (withLab[s] ? '<span class="lb">ملعب</span>' : "") + "</li>"; }).join("") + "</ol>" +
        (mine.length ? '<div class="thumbs">' + mine.map(thumb).join("") + "</div>" : "") + "</div></div>";
    }).join("");
    $("lec-sec").hidden = !lecs.length;
    $("lec-lead").textContent = "كل محاضرة في سطر: دروسها" + (anyLab ? "، وملاعبها" : "") + (anyPdf ? "، وملف طباعتها" : "") + ". اضغط السطر لترى الدروس" + (anyLab ? " وصور الملاعب" : "") + ".";
    // ----- ملفات الطباعة اللي مالهاش محاضرة (والمادة كلها لو متاحة، والمادة الخاصة اللي مالهاش معلومات) -----
    // (قرار نوح 2026-11-29) الـ PDF الكامل متوقف: السيرفر بيفضّي pdf_size (build/settings.json في study)، فالزرار والجملة بيتبعوه
    var out = [];
    if (subj && subj.pdf_size) out.push(pdfBtn(base, "المادة كلها", subj.pdf_size, true));
    P.forEach(function (x, i) { if (!usedP[i]) out.push(pdfBtn(base + "_" + x.n, x.t || String(x.n), x.size, false)); });
    $("c-pdfs").innerHTML = out.join("");
    $("pdf-sec").hidden = !out.length;
    $("pdf-h").textContent = anyPdf ? "ملفات طباعة أخرى (PDF)" : "ملفات الطباعة (PDF)";
    $("pdf-lead").textContent = subj && subj.pdf_size ? "ملف للمادة كلها، وملف لكل محاضرة وحدها إن أردت طباعة جزء فقط. وبعد تنزيل الملف يبقى على جهازك." : anyPdf ? "ملفات لا تتبع محاضرة واحدة. ويبقى الملف على جهازك بعد تنزيله." : "المحاضرات الجاهزة للطباعة حتى الآن، كل منها في ملف مستقل. ويبقى الملف على جهازك بعد تنزيله.";
    $("c-pdf-top").hidden = !(subj && subj.pdf_size);
    if (subj && subj.pdf_size) $("c-pdf-top").setAttribute("data-pdf", base);
    // ----- الملاعب اللي مالهاش محاضرة في الفهرس، أو رسومات المادة اللي مافيهاش ملاعب -----
    var rest = L.filter(function (l) { return !usedL[l.id]; });
    $("lab-sec").hidden = !rest.length;
    if (rest.length) {
      $("lab-h").textContent = isPlots ? "رسومات من المادة" : anyLab ? "ملاعب أخرى" : "ملاعب المادة";
      $("lab-lead").innerHTML = isPlots ? "لا توجد ملاعب في هذه المادة بعد، لكن فيها " + U.cnt(c.counts.plots, "plot") + " بأرقام حقيقية على المحاور. وهذه عيّنة منها:" :
        "الملعب جزء داخل الدرس <b>تجرّب فيه بيدك</b>: تغيّر رقمًا أو تضغط زرًا، فترى النتيجة تتغيّر أمامك.";
      var first = rest.slice(0, 8), more = rest.slice(8);
      $("labs-star").innerHTML = first.map(thumb).join("");
      $("labs-rest").innerHTML = more.map(thumb).join("");
      $("lab-more").hidden = !more.length;
      $("lab-more-n").textContent = more.length;
    }
  }
  // فتح وقفل سطر المحاضرة
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".lrow .lt"); if (!b) return;
    var on = b.getAttribute("aria-expanded") !== "true", body = document.getElementById(b.getAttribute("aria-controls"));
    b.setAttribute("aria-expanded", String(on)); if (body) body.hidden = !on;
  });
  // الصورة الكبيرة
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-zoom]"); if (!b) return;
    var l = ALL.filter(function (x) { return x.id === b.getAttribute("data-zoom"); })[0]; if (!l) return;
    var d = $("lbox"), p = "img/labs/" + base + "-" + l.id;
    d.querySelector("figure").innerHTML = '<img class="th-l" src="' + p + '-l.webp" alt=""><img class="th-d" src="' + p + '-d.webp" alt=""><figcaption><b>' + ar(l.t) + "</b>" + (l.d ? "<span>" + ar(l.d) + "</span>" : "") + "</figcaption>";
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  });
  $("lbox").addEventListener("click", function (e) { if (e.target === this || e.target.closest(".x")) this.close(); });

  // ---------- طريقة الشرح ----------
  var IC = {
    talk: '<path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 9.5h8M8 12.5h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    src: '<path d="M6 3.5h9l3 3v14H6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 10h6M9 13.5h6M9 17h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    en: '<path d="M4 6h8M8 4v2M5.5 6c.6 3 2.6 5.4 5.5 6.5M10.5 6c-.6 3-2.8 5.6-6 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M13 20l3.5-9 3.5 9M14.2 17h4.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    lab: '<path d="M9 3.5h6M10 3.5v6l-5 9a1.5 1.5 0 0 0 1.3 2.2h11.4A1.5 1.5 0 0 0 19 18.5l-5-9v-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M7.5 14.5h9" stroke="currentColor" stroke-width="1.8"/>',
    bank: '<rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 9l1.5 1.5L12 8M8 15l1.5 1.5L12 14M14 9.5h3M14 15.5h3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    drill: '<path d="M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M18 3v4h-4M6 21v-4h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  function way(ic, t, p) { return '<div class="way"><svg viewBox="0 0 24 24" aria-hidden="true">' + IC[ic] + "</svg><div><b>" + t + "</b><p>" + p + "</p></div></div>"; }
  function ways(c) {
    $("way-sec").hidden = !c;
    if (!c) return;
    $("c-lede").innerHTML = c.lede ? ar(c.lede) : ""; $("c-lede").hidden = !c.lede;
    var labsTxt = c.counts.labs ? "تجرّب بيدك في " + (c.counts.labs === 1 ? "ملعب واحد" : U.cnt(c.counts.labs, "lab", true)) + "، ومعها رسوم بيانية بأرقام حقيقية." : "رسوم بيانية بأرقام حقيقية على المحاور (" + U.cnt(c.counts.plots, "plot") + ")، لا صور منقولة.";
    // CS50x مالهوش شرايح ولا امتحان كلية، و ICPC تدريب: كلام «المصدر» و«الإنجليزية» بيختلف فيهم
    var cs50 = c.code === "CS50x", track = cs50 || c.code === "ICPC";
    $("c-ways").innerHTML = [
      way("talk", "شرح من الصفر، خطوة بخطوة", "يبدأ كل درس بالمشكلة التي يحلّها، وكل خطوة في الحل مكتوبة، والمهم بخط عريض، مع جمل تساعدك على الحفظ."),
      way("src", "كل معلومة بمصدرها", cs50 ? "كل درس من الملاحظات الرسمية للمقرّر، ومعه توقيته في فيديو المحاضرة. وما أُضيف إليها عليه «➕ إضافة من مُستدرِك»." : "رقم الشريحة أو الصفحة بجانب كل معلومة. وما ليس في ملفات " + (track ? "المقرّر" : "الدكتور") + " عليه «➕ إضافة من مُستدرِك»، والخطأ في الملفات عليه «⚠» والصواب بجانبه."),
      track ? way("en", "المصطلحات بالإنجليزية", "المصطلحات والكود بالإنجليزية كما في المقرّر، وشرحها بالعربية.") :
      way("en", "الإنجليزية كما في الامتحان", "جمل الشرائح المهمة بالإنجليزية كما هي، وتحتها الترجمة، والمصطلحات بالإنجليزية كما ستأتي في الامتحان."),
      way("lab", c.counts.labs ? "ملاعب ورسومات" : "رسومات", labsTxt),
      way("bank", "بنك أسئلة بحلول كاملة", U.cnt(c.counts.q, "q") + "، منها " + c.counts.mcq + " من نوع الاختيار من متعدد، والباقي مسائل. كل سؤال بحلّه، ومع كل اختيار سبب صحته أو خطئه."),
      way("drill", "تدريب وامتحان محاكاة", "«درّبني» في آخر كل درس، وما تخطئ فيه يعود إليك حتى يثبت. وقبل الامتحان: امتحان محاكاة بأسئلة عشوائية.")
    ].join("");
  }

  // المادة محفوظة على الجهاز؟
  function saved() {
    var el = $("c-saved"); if (!window.caches || !el) return;
    caches.open(CONTENT).then(function (cc) { return cc.match(EP + "/file/" + base + ".html"); }).then(function (r) {
      el.textContent = r ? "✓ محفوظة على جهازك، وتفتح دون إنترنت" : "أول فتح لها يحتاج إلى الإنترنت، وبعده تفتح دون إنترنت.";
      el.classList.toggle("on", !!r);
    }).catch(function () {});
  }

  info = getJ("mst-cinfo");
  draw();
  fetch("data/courses.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (j) {
    var t = JSON.stringify(j); if (t !== get("mst-cinfo")) { set("mst-cinfo", t); info = j; draw(); }
  }).catch(function () {});
  // لستة المواد (أحجام الطباعة وملف كل محاضرة)، لو الصفحة اتفتحت من لينك على طول من غير الرئيسية
  var tok = get("mst-tok");
  fetch(EP + "/subjects", { cache: "no-store", headers: tok ? { "X-Tok": tok } : {} }).then(function (r) { return r.json(); }).then(function (j) {
    if (!j.list || !j.list.length) return;
    var s = JSON.stringify(j.list); if (s !== get("mst-subjects")) set("mst-subjects", s);
    if (j.groups) set("mst-groups", JSON.stringify(j.groups));
    var n = j.list.filter(function (x) { return x.base === base; })[0] || null;
    if (JSON.stringify(n) !== JSON.stringify(subj)) { subj = n; draw(); }
  }).catch(function () {});
})();
