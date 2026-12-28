// الصفحة الرئيسية: بطاقة التسجيل، ولوحة «موادك» بعد التسجيل.
// (2026-12-23، طلب نوح) التسجيل إجباري: من غير اسم الصفحة بتفتح على الشاشة الأولى (html.gate: الكلمة والعنوان وبطاقة التسجيل، والمواد مقفولة تحتهم).
// (2026-12-24) بعد التسجيل (html.reg): لوحة «موادك» مكان البطاقة، وزر «استدرك الآن» في الشريط (ui.js).
// البطاقة بتظهر كمان لتعديل الاسم (?edit=1)، ولما الطالب يضغط مادة وهو لسه ماسجّلش (mst-next: بتتفتح بعد التسجيل).
(function () {
  "use strict";
  var U = window.MSTU, get = U.get, set = U.set, root = document.documentElement;
  // العنصر الناقص بياخد بديل فاضي: على نت بطيء أول فتحة بعد التحديث، الصفحة ممكن تيجي من المحفوظ (الإصدار القديم) والسكربت جديد، فمايقفش بخطأ
  var $ = function (id) { return U.$(id) || document.createElement("i"); };
  var editing = false, seen = get("mst-name") || "";
  // المكان اللي الطالب كان رايحه قبل التسجيل (مادة أو محاضرة): بيتفتح بعد ما يسجّل
  function next(keep) { var n = null; try { n = sessionStorage.getItem("mst-next"); if (!keep) sessionStorage.removeItem("mst-next"); } catch (e) {} return n && /^c\.html\?s=[A-Za-z0-9_]+(#[A-Za-z0-9_=&%.-]*)?$/.test(n) ? n : null; }

  // الرقم المحظور مابيتحفظلوش حاجة على السيرفر: مانقولوش «محفوظ». وأول ما يتفتحله تاني (mst-sync) الكلام يرجع لوحده
  function note() {
    var b = get("mst-blocked") === "1";
    // (2026-12-28) من غير تصريح (mst-tok) التسجيل لسه ماوصلش السيرفر: التقدّم على الجهاز بس
    $("mine-sub").textContent = b ? U.BLOCKED : get("mst-tok") ? "موادك، وتقدّمك محفوظ على حسابك." : "موادك. تقدّمك محفوظ على هذا الجهاز، ويُرفع إلى حسابك عند أول اتصال.";
    $("snote-reg").hidden = b;
  }
  // متسجّل: «أهلًا بك، …» ولوحة المواد. مش متسجّل: البطاقة
  function hello() {
    var n = get("mst-name"); seen = n || "";
    root.classList.toggle("gate", !n); root.classList.toggle("reg", !!n);
    $("hello-name").textContent = U.first(n);
    note();
    $("mine").hidden = !n;
    if (!n) $("who").hidden = false;
    if (window.MSTNav) window.MSTNav();
  }
  // mode: "edit" تعديل اسم موجود، "lock" ضغط مادة قبل ما يسجّل، ومن غيره التسجيل العادي. quiet: من غير تمرير ولا تركيز (أول ما الصفحة تفتح)
  function openWho(mode, quiet) {
    var edit = editing = mode === "edit", why = $("who-why");
    $("who").hidden = false; $("mine").hidden = true;
    $("who-h").textContent = edit ? "عدّل اسمك أو رقمك" : mode === "lock" ? "سجّل أولًا، وتُفتح المادة مباشرة" : "سجّل وابدأ";
    why.hidden = edit;
    why.textContent = "خطوة واحدة، وبعدها تُفتح جميع المواد مباشرة.";
    $("join-q").hidden = edit; if (edit) $("join").hidden = true;
    $("who-form").querySelector("button[type=submit]").textContent = edit ? "حفظ" : "سجّل";
    $("who-later").hidden = !edit; $("who-later").textContent = "إلغاء";
    if (edit) { $("who-name").value = get("mst-name") || ""; $("who-phone").value = get("mst-phone") || ""; }
    if (quiet) return;
    $("who").scrollIntoView({ behavior: U.smooth(), block: "center" });
    setTimeout(function () { try { $("who-name").focus({ preventScroll: true }); } catch (e) {} }, 450);
  }
  // بيقفل البطاقة بعد التعديل أو التسجيل. قبل التسجيل البطاقة مابتتقفلش (التسجيل إجباري)
  function closeWho() {
    if (!get("mst-name")) return;
    editing = false;
    $("who").hidden = true; $("mine").hidden = false;
    if (location.hash === "#who" || /[?&]edit=1/.test(location.search)) try { history.replaceState(null, "", location.pathname); } catch (e) {}
  }
  // بعد التسجيل: اللوحة مكان البطاقة. لو أولها طلع تحت الشريط ننزله، والتركيز يروح لـ «أهلًا بك، …» (القارئ الصوتي يقراها)
  function land() {
    var m = $("mine"); if (m.getBoundingClientRect().top < 74) m.scrollIntoView({ behavior: U.smooth(), block: "start" });
    try { $("mine-h").focus({ preventScroll: true }); } catch (e) {}
  }
  function saveWho(e) {
    e.preventDefault();
    var ed = editing;
    var name = $("who-name").value.replace(/\s+/g, " ").trim();
    var phone = $("who-phone").value.replace(/[^\d٠-٩]/g, "").replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); });
    // رسالة قصيرة تحت الخانة الغلط بس (طلب نوح 2026-12-19)
    bad($("who-name"), !name ? "اكتب اسمك" : name.split(" ").length < 2 ? "أدخِل اسمك الكامل" : "");
    bad($("who-phone"), !phone ? "اكتب رقم الواتساب" : !/^01[0125]\d{8}$/.test(phone) ? "أدخِل رقم واتساب صحيحًا" : "");
    var b1 = $("who-form").querySelector('[aria-invalid="true"]'); if (b1) { b1.focus(); return; }
    if (window.MST) window.MST.setWho(name, phone); else { set("mst-name", name); set("mst-phone", phone); set("mst-who-sent", "0"); }
    closeWho(); hello(); land();
    var n = next(); if (ed) n = null; // بيعدّل اسمه بس: مانفتحلوش مادة كان ضغطها زمان
    // التصريح والمزامنة (acct.js): أول ما يسجّل، تقدّمه بيتحفظ على حسابه. ولو كان رايح مادة: نفتحها (c.html بياخد التصريح بنفسه)
    if (n) { location.href = n; return; }
    if (window.MSTA) window.MSTA.ensure().then(function () { return window.MSTA.sync(); }).then(function () { window.dispatchEvent(new CustomEvent("mst-sync")); }).catch(function (er) { if (er && er.message === "blocked") note(); });
    window.dispatchEvent(new CustomEvent("mst-who"));
  }
  function bad(inp, msg) { var e = $(inp.id + "-e"); inp.setAttribute("aria-invalid", msg ? "true" : "false"); e.textContent = msg || ""; e.hidden = !msg; }
  ["who-name", "who-phone"].forEach(function (id) { $(id).addEventListener("input", function () { if (this.getAttribute("aria-invalid") === "true") bad(this, ""); }); });
  $("who-form").addEventListener("submit", saveWho);
  $("who-later").addEventListener("click", function () { next(); closeWho(); fresh(); land(); });
  function fromHash() {
    if (location.hash !== "#who") return;
    if (get("mst-name")) { try { history.replaceState(null, "", location.pathname); } catch (e) {} return; }
    openWho(next(true) ? "lock" : "");
  }
  window.addEventListener("hashchange", fromHash);
  // لينكات «سجّل» في الصفحة نفسها: بتفتح البطاقة كل مرة، حتى لو العنوان فيه #who من قبل (hashchange مابيحصلش ساعتها)
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href="#who"],a[href="./#who"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); if (get("mst-name")) fresh(); else openWho(next(true) ? "lock" : "");
  });
  // سجّل (أو غيّر اسمه) في تبويب تاني، أو رجع للصفحة بزر الرجوع: البطاقة واللوحة والجدول يمشوا مع الحالة الحقيقية. ولو بيعدّل اسمه دلوقتي مانقاطعوش
  function fresh() {
    var n = get("mst-name") || ""; if (n === seen || editing) return;
    if (n) closeWho(); else openWho("", true);
    hello(); window.dispatchEvent(new CustomEvent("mst-who"));
  }
  window.addEventListener("pageshow", function (e) { if (e.persisted) fresh(); });
  window.addEventListener("storage", function (e) { if (e.key === "mst-name" || e.key === null) fresh(); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") fresh(); });
  window.addEventListener("mst-sync", note);
  window.MSTHello = hello; window.MSTNote = note;
  window.MSTWho = { open: openWho, close: closeWho, next: next, land: land };
  hello();
  if (/[?&]edit=1/.test(location.search) && get("mst-name")) openWho("edit");
  else if (location.hash === "#who") fromHash();
  else if (!get("mst-name")) openWho(next(true) ? "lock" : "", true);
})();
