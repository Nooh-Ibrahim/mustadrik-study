// الصفحة الرئيسية: كارت التسجيل و«أهلاً يا …».
// (2026-12-23، طلب نوح) التسجيل إجباري: من غير اسم الصفحة بتفتح على الشاشة الأولى (html.gate: التعريف وكارت التسجيل، والمواد مقفولة تحتهم).
// الكارت بيظهر كمان لتعديل الاسم (?edit=1)، ولما الطالب يدوس على مادة وهو لسه ماسجّلش (mst-next: بتتفتح بعد التسجيل).
// («وقتي» في صفحة «حسابك»: mytime.js)
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  // المكان اللي الطالب كان رايحه قبل التسجيل (مادة أو محاضرة): بيتفتح بعد ما يسجّل
  function next(keep) { var n = null; try { n = sessionStorage.getItem("mst-next"); if (!keep) sessionStorage.removeItem("mst-next"); } catch (e) {} return n && /^c\.html\?s=[A-Za-z0-9_]+(#[A-Za-z0-9_=&%.-]*)?$/.test(n) ? n : null; }

  function first(n) { return String(n || "").trim().split(/\s+/)[0] || ""; }
  // متسجّل: «أهلاً يا …» والمواد مفتوحة. مش متسجّل: الشاشة الأولى
  function hello() {
    var n = get("mst-name");
    $("hello").hidden = !n;
    if (n) $("hello-name").textContent = first(n);
    root.classList.toggle("gate", !n);
    $("gate-intro").hidden = !!n;
    if (!n) $("who").hidden = false;
  }
  // mode: "edit" تعديل اسم موجود، "lock" داس على مادة قبل ما يسجّل، ومن غيره التسجيل العادي. quiet: من غير تمرير ولا تركيز (أول ما الصفحة تفتح)
  function openWho(mode, quiet) {
    var edit = mode === "edit", why = $("who-why");
    $("who").hidden = false;
    $("who-h").textContent = edit ? "عدّل اسمك أو رقمك" : mode === "lock" ? "سجّل أولًا، وتُفتح المادة مباشرة" : "أنشئ حسابك";
    why.hidden = edit;
    why.textContent = "مرة واحدة فقط: تُفتح كل المواد، ويُحفظ تقدّمك على كل أجهزتك.";
    $("join-q").hidden = edit; if (edit) $("join").hidden = true;
    $("who-form").querySelector("button[type=submit]").textContent = edit ? "حفظ" : "ابدأ المذاكرة";
    $("who-later").hidden = !edit; $("who-later").textContent = "إلغاء";
    if (edit) { $("who-name").value = get("mst-name") || ""; $("who-phone").value = get("mst-phone") || ""; }
    if (quiet) return;
    $("who").scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(function () { try { $("who-name").focus({ preventScroll: true }); } catch (e) {} }, 450);
  }
  // بيقفل الكارت بعد التعديل أو التسجيل. قبل التسجيل الكارت مابيتقفلش (التسجيل إجباري)
  function closeWho() {
    if (!get("mst-name")) return;
    $("who").hidden = true;
    if (location.hash === "#who" || /[?&]edit=1/.test(location.search)) try { history.replaceState(null, "", location.pathname); } catch (e) {}
  }
  function saveWho(e) {
    e.preventDefault();
    var name = $("who-name").value.replace(/\s+/g, " ").trim();
    var phone = $("who-phone").value.replace(/[^\d٠-٩]/g, "").replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); });
    // رسالة قصيرة تحت الخانة الغلط بس (طلب نوح 2026-12-19)
    bad($("who-name"), !name ? "اكتب اسمك" : name.split(" ").length < 2 ? "أدخِل اسمك الكامل" : "");
    bad($("who-phone"), !phone ? "اكتب رقم الواتساب" : !/^01[0125]\d{8}$/.test(phone) ? "أدخِل رقم واتساب صحيح" : "");
    var b1 = $("who-form").querySelector('[aria-invalid="true"]'); if (b1) { b1.focus(); return; }
    if (window.MST) window.MST.setWho(name, phone); else { set("mst-name", name); set("mst-phone", phone); set("mst-who-sent", "0"); }
    closeWho(); hello();
    var n = next();
    // التصريح والمزامنة (acct.js): أول ما يسجّل، تقدّمه بيتحفظ على حسابه. ولو كان رايح مادة: نفتحها (c.html بياخد التصريح بنفسه)
    if (n) { location.href = n; return; }
    if (window.MSTA) window.MSTA.ensure().then(function () { return window.MSTA.sync(); }).then(function () { window.dispatchEvent(new CustomEvent("mst-sync")); }).catch(function () {});
    window.dispatchEvent(new CustomEvent("mst-who"));
  }
  function bad(inp, msg) { var e = $(inp.id + "-e"); inp.setAttribute("aria-invalid", msg ? "true" : "false"); e.textContent = msg || ""; e.hidden = !msg; }
  ["who-name", "who-phone"].forEach(function (id) { $(id).addEventListener("input", function () { if (this.getAttribute("aria-invalid") === "true") bad(this, ""); }); });
  $("who-form").addEventListener("submit", saveWho);
  $("who-later").addEventListener("click", function () { next(); closeWho(); });
  function fromHash() {
    if (location.hash !== "#who") return;
    if (get("mst-name")) { try { history.replaceState(null, "", location.pathname); } catch (e) {} return; }
    openWho(next(true) ? "lock" : "");
  }
  window.addEventListener("hashchange", fromHash);
  window.MSTHello = hello;
  window.MSTWho = { open: openWho, close: closeWho };
  hello();
  if (/[?&]edit=1/.test(location.search) && get("mst-name")) openWho("edit");
  else if (location.hash === "#who") fromHash();
  else if (!get("mst-name")) openWho(next(true) ? "lock" : "", true);
})();
