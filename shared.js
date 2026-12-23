// المشترك بين سكربتات صفحات الموقع (مش ملفات المواد): بيتحمّل الأول في كل صفحة، قبل أي سكربت تاني.
// (2026-12-23) بدل ما كل ملف يعرّف get/set/getJ/$/esc/EP لنفسه (كانت 11 نسخة من get و9 من EP).
// acct.js و stats.js مش بيستخدموه: دول نفس الملفات اللي جوّه ملفات المواد (build/core)، ولازم يفضلوا مستقلين.
(function () {
  "use strict";
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  // getJ(k, d): القيمة من localStorage كـ JSON، أو d (الافتراضي null) لو مش موجودة أو بايظة
  function getJ(k, d) { try { var v = JSON.parse(get(k)); return v == null ? (d === undefined ? null : d) : v; } catch (e) { return d === undefined ? null : d; } }
  var EP = "https://mustadrak-stats.mustadrak.workers.dev";
  if (location.hostname === "localhost" && get("mst-ep")) EP = get("mst-ep"); // للتجربة على الجهاز
  window.MSTU = {
    EP: EP,
    CONTENT: "mustadrak-study-content", // اسم كاش المواد (sw.js و c.html)
    get: get, set: set, del: del, getJ: getJ,
    $: function (id) { return document.getElementById(id); },
    esc: function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); },
    // ثواني → «3 دقيقة» أو «ساعة و 5 دقيقة» (وقت المذاكرة في «حسابك»: account.js و mytime.js)
    fmt: function (s) {
      s = Math.round(s || 0); if (s < 60) return s ? "أقل من دقيقة" : "0 دقيقة";
      var m = Math.round(s / 60); if (m < 60) return m + " دقيقة";
      var h = Math.floor(m / 60); m = m % 60; return h + " ساعة" + (m ? " و " + m + " دقيقة" : "");
    }
  };
})();
