// بيولّد صفحات الموقع الأربع (index.html و m.html و account.html و guide.html) من src/:
//   src/partials/head.html و nav.html و chip.svg و footer-full.html و footer-short.html (المشترك، مكتوب مرة واحدة)
//   src/pages/<الصفحة>.html: أول سطر <!--@page {...}--> (العنوان والوصف والإعدادات)، وبعده جسم الصفحة، وبعد <!--@scripts--> سكربتاتها.
// الاستخدام: node tools/pages.mjs            (بيكتب الأربع صفحات في جذر المستودع)
//           node tools/pages.mjs --check    (بيقارن بس من غير كتابة، للفحص قبل الرفع)
// ماتعدّلش الصفحات اللي في الجذر بإيدك: عدّل في src/ وشغّل الأداة.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const rd = (p) => fs.readFileSync(p, "utf8");
const P = (n) => rd(path.join(SRC, "partials", n));
const CHECK = process.argv.includes("--check");

const chip = P("chip.svg").trim();
// {{chip class="..."}} و {{chip class="..." role="img" aria-label="..."}}
function chips(html) {
  return html.replace(/\{\{chip([^}]*)\}\}/g, (_, attrs) => {
    const a = attrs.trim();
    return chip.replace(/^<svg /, "<svg " + (a ? a + " " : "")).replace(/ aria-hidden="true"/, / aria-label=/.test(a) ? "" : ' aria-hidden="true"');
  });
}
function fill(tpl, vars) { return tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => (k in vars ? vars[k] : "")); }

const BOOT_DEFAULT = `<script>try{var t=localStorage.getItem("hub-theme"){{boot_vars}}}catch(e){}document.documentElement.setAttribute("data-theme",t==="dark"?"dark":"light");{{boot_after}}</script>`;

let changed = 0;
for (const f of fs.readdirSync(path.join(SRC, "pages")).filter((f) => f.endsWith(".html"))) {
  const src = rd(path.join(SRC, "pages", f));
  const m = /^<!--@page\s*(\{[\s\S]*?\})\s*-->\n?/.exec(src);
  if (!m) throw new Error(f + ": مفيش سطر @page في الأول");
  const cfg = JSON.parse(m[1]);
  const rest = src.slice(m[0].length);
  const si = rest.indexOf("<!--@scripts-->");
  const body = (si >= 0 ? rest.slice(0, si) : rest).replace(/\s+$/, "");
  const scripts = si >= 0 ? rest.slice(si + "<!--@scripts-->".length).replace(/^\s+|\s+$/g, "") : "";
  const boot = cfg.boot ? P(cfg.boot) : fill(BOOT_DEFAULT, {
    boot_vars: cfg.gate ? ',g=!localStorage.getItem("mst-name")' : "",
    boot_after: cfg.gate ? '\n// (2026-12-23) التسجيل إجباري: من غير اسم الصفحة بتفتح على شاشة التسجيل (html.gate)، والمواد ظاهرة بس مقفولة. بيتحط هنا قبل الـ CSS عشان مايحصلش وميض\nif(g)document.documentElement.classList.add("gate");\n' : "",
  });
  const head = fill(P("head.html"), { title: cfg.title, desc: cfg.desc || "", head_extra: cfg.head_extra ? P(cfg.head_extra).trim() + "\n" : "", boot, style: cfg.style ? "<style>\n" + P(cfg.style).trim() + "\n</style>\n" : "" });
  const nav = fill(P("nav.html"), { cur_guide: cfg.current === "guide" ? ' aria-current="page"' : "", cur_account: cfg.current === "account" ? ' aria-current="page"' : "" });
  const footer = cfg.footer === "full" ? P("footer-full.html") : cfg.footer === "short" ? P("footer-short.html") : "";
  const out = chips(head + `<body${cfg.body_class ? ' class="' + cfg.body_class + '"' : ""}>\n<div class="wrap">\n` + nav + body + "\n" + (footer ? footer.replace(/\s+$/, "") + "\n" : "") + "</div>\n\n" + (scripts ? scripts + "\n" : "") + "</body>\n</html>\n");
  const dest = path.join(ROOT, f);
  const old = fs.existsSync(dest) ? rd(dest) : "";
  if (old !== out) { changed++; if (CHECK) console.log("≠ " + f + " (مش مطابقة لـ src)"); else { fs.writeFileSync(dest, out); console.log("✓ " + f); } }
  else console.log("= " + f);
}
if (CHECK && changed) process.exitCode = 1;
