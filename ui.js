// المشترك بين صفحات الموقع (الرئيسية، وصفحة المادة، وحسابك، ودليل الموقع):
// زر الوضع الفاتح والغامق (hub-theme)، والـ Service Worker، وحالة الشريط العلوي (سجّل / استدرك الآن وحسابك)، وختم الدفعة الحي.
(function () {
  "use strict";
  var root = document.documentElement, btn = document.getElementById("theme");
  var get = window.MSTU.get;
  function isDark() {
    var t = root.getAttribute("data-theme");
    return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  }
  // الزر أيقونة (شمس أو قمر) والكلام للقارئ الصوتي
  function label() {
    var d = isDark();
    // لون شريط الموبايل اللي فوق يمشي مع الوضع اللي في الصفحة، مش مع إعداد الجهاز (الموقع بيفتح فاتح أول مرة، 2026-11-26)
    [].forEach.call(document.querySelectorAll('meta[name="theme-color"]'), function (m) { m.removeAttribute("media"); m.setAttribute("content", d ? "#0C1428" : "#F4EEE1"); });
    if (!btn) return;
    btn.setAttribute("aria-label", d ? "الوضع الفاتح" : "الوضع الغامق");
    btn.title = btn.getAttribute("aria-label");
    btn.innerHTML = d
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>';
  }
  if (btn) btn.addEventListener("click", function () {
    var t = isDark() ? "light" : "dark";
    root.setAttribute("data-theme", t);
    try { localStorage.setItem("hub-theme", t); } catch (e) {}
    label();
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", label);
  label();
  // الشريط العلوي: قبل التسجيل زر «سجّل» (html.gate)، وبعده «استدرك الآن» و«حسابك» بالاسم الأول (html.reg). الصنفان بيتحطّوا في head قبل الـ CSS، وهنا بيتأكدوا
  function nav() {
    var n = get("mst-name"), me = document.getElementById("nav-me");
    root.classList.toggle("reg", !!n); root.classList.toggle("gate", !n);
    if (me && n) { var f = window.MSTU.first(n); me.querySelector("span").textContent = f; me.setAttribute("aria-label", "حسابك، " + f); }
  }
  window.MSTNav = nav;
  nav();
  // الطالب ممكن يسجّل في تبويب تاني، أو يرجع للصفحة بزر الرجوع وهي زي ما سابها: الشريط بيتأكد من حالته
  addEventListener("pageshow", function (e) { if (e.persisted) nav(); });
  addEventListener("storage", function (e) { if (e.key === "mst-name" || e.key === null) nav(); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") nav(); });
  // ختم الدفعة: شرطة الفصل الحالي بتزيد مع الأيام. الصورة بتتحط في الصفحة نفسها عشان النسبة تتحسب النهاردة (tools/seal.mjs)
  var seals = document.querySelectorAll("img[src$=\"icons/seal.svg\"]");
  if (seals.length && window.fetch) {
    [].forEach.call(seals, function (im) { im.style.visibility = "hidden"; });
    var show = function () { [].forEach.call(seals, function (im) { im.style.visibility = ""; }); };
    setTimeout(show, 2500);
    fetch("icons/seal.svg").then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
      [].forEach.call(seals, function (im) {
        var box = document.createElement("div"); box.innerHTML = t;
        var svg = box.querySelector("svg"); if (!svg || !im.parentNode) return;
        var g = svg.querySelector("[data-ts]");
        if (g) {
          var ts = g.getAttribute("data-ts").split(","), a = +ts[0], b = +ts[1];
          var p = Math.round(Math.min(1, Math.max(0.03, (Date.now() - a) / (b - a))) * 1000) / 10;
          g.setAttribute("stroke-dasharray", p + " 200");
          var an = g.querySelector("animate"); if (an) an.setAttribute("values", p + ";" + p + ";0");
        }
        svg.setAttribute("class", im.className); svg.setAttribute("width", im.getAttribute("width") || 200); svg.setAttribute("height", im.getAttribute("height") || 200);
        if (im.getAttribute("style")) svg.setAttribute("style", im.getAttribute("style"));
        svg.style.visibility = ""; svg.style.flex = "none"; svg.style.maxWidth = "100%";
        im.parentNode.replaceChild(svg, im);
      });
    }).catch(function () {}).then(show);
  }
  // (2026-12-18) على localhost مافيش Service Worker: كل بورت جديد كان بيعمل precache لـ guide.pdf وبرنامج التنزيل (IDM) عند نوح بيطلّع شباك.
  // واللي اتسجّل قبل كده هناك بيتلغي. على الموقع الحقيقي زي ما هو.
  var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if ("serviceWorker" in navigator) {
    if (local) navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); }).catch(function () {});
    else navigator.serviceWorker.register("sw.js", { scope: "./" }).catch(function (e) { console.warn("sw:", e); });
  }
})();

// فهرس الصفحة العايم (طلب نوح 2026-12-28): شُرَط على حرف الشاشة، واحدة لكل قسم (h2 ظاهر جوّه main) والقسم الحالي ملوّن.
// بالضغط تفتح قايمة الأقسام وتنقلك. الشكل في القسم 12 من site.css. الاسم من data-toc لو موجود، وإلا من كلام العنوان.
(function () {
  var main = document.querySelector("main"), U = window.MSTU; if (!main || !U || !window.requestAnimationFrame) return;
  var nav = document.createElement("nav"); nav.className = "ptoc"; nav.hidden = true; nav.setAttribute("aria-label", "أقسام الصفحة");
  nav.innerHTML = '<button type="button" class="ptoc-b" aria-expanded="false" aria-controls="ptoc-l" title="أقسام الصفحة"><span class="vh">أقسام الصفحة</span><span class="ptoc-d" aria-hidden="true"></span></button><div class="ptoc-p" id="ptoc-l" hidden><b class="ptoc-t">في هذه الصفحة</b><ol></ol></div>';
  document.body.appendChild(nav);
  var btn = nav.firstChild, dots = btn.lastChild, panel = nav.lastChild, ol = panel.lastChild, H = [], sig = "", cur = -2, n = 0, tick = 0, t = 0;
  // الكلام الظاهر بس (العنوان الواحد ممكن يكون فيه نسخة للزائر ونسخة للمسجّل)
  function txt(e) { var s = ""; [].forEach.call(e.childNodes, function (c) { if (c.nodeType === 3) s += c.nodeValue; else if (c.nodeType === 1 && c.getClientRects().length) s += txt(c); }); return s; }
  function name(h) { return (h.getAttribute("data-toc") || txt(h)).replace(/^[\s\d★]+/, "").replace(/\s+/g, " ").replace(/[.،:]+$/, "").trim(); }
  function build() {
    var L = [].filter.call(document.querySelectorAll("header.hero h2, main h2"), function (h) { return h.getClientRects().length && !h.closest(".toc,dialog,.lbody") && !/\bfold-h\b/.test(h.className) && name(h); });
    var s = L.map(name).join("|"); if (s === sig) return; sig = s; H = L; cur = -2;
    nav.hidden = L.length < 3; nav.classList.toggle("many", L.length > 12);
    dots.innerHTML = L.map(function () { return "<i></i>"; }).join("");
    ol.innerHTML = L.map(function (h, i) { if (!h.id) h.id = "ptoc-s" + (++n); return '<li><a href="#' + h.id + '" data-i="' + i + '">' + U.esc(name(h)) + "</a></li>"; }).join("");
    mark();
  }
  function mark() {
    tick = 0; nav.classList.toggle("far", window.scrollY > 260);
    var k = -1, y = window.innerHeight * .38; for (var i = 0; i < H.length; i++) if (H[i].getBoundingClientRect().top < y) k = i;
    if (k === cur) return; cur = k;
    [].forEach.call(dots.children, function (d, i) { d.className = i === k ? "on" : ""; });
    [].forEach.call(ol.querySelectorAll("a"), function (a, i) { if (i === k) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  }
  function open(on) { if (on) build(); panel.hidden = !on; btn.setAttribute("aria-expanded", on ? "true" : "false"); nav.classList.toggle("open", !!on); }
  btn.addEventListener("click", function () { open(panel.hidden); });
  ol.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a") : null; if (!a) return; e.preventDefault();
    var h = H[+a.getAttribute("data-i")]; open(false); if (h) h.scrollIntoView({ behavior: U.smooth(), block: "start" });
  });
  document.addEventListener("click", function (e) { if (!panel.hidden && !nav.contains(e.target)) open(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { open(false); btn.focus(); } });
  window.addEventListener("scroll", function () { if (!tick) tick = requestAnimationFrame(mark); }, { passive: true });
  window.addEventListener("resize", function () { if (!tick) tick = requestAnimationFrame(mark); });
  // الأقسام بتترسم وبتظهر بعد التحميل (المواد، والتسجيل): نعيد الحساب لما الصفحة تتغيّر
  function later(m) { if (m && m.length && [].every.call(m, function (x) { return nav.contains(x.target); })) return; clearTimeout(t); t = setTimeout(build, 250); } // تغييراتنا إحنا جوّه الفهرس مابتعيدش الحساب
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });
  window.addEventListener("load", function () { later(); }); build();
})();
