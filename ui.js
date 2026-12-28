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
