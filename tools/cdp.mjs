// كروم من غير واجهة + سيرفر محلي لملفات المواد (F:\دراسة)، لأدوات course-data و key-shots.
// open() بترجّع: go(ملف المادة) و ev(كود جوّه الصفحة) و shot(مكان، ملف) و close().
import fs from "fs"; import os from "os"; import path from "path"; import { spawn } from "child_process"; import net from "net";
const BUILD = "F:/آخر/Claude/study/build";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const ROOT = "F:/دراسة"; // بعض المواد مابترسمش ملاعبها من file://، فبتتفتح من سيرفر (build/serve.mjs)
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function open({ width = 420 } = {}) {
  // (2026-12-24) كل تشغيلة ليها كروم وبورت وفولدر لوحدها. قبل كده كانت بتدوّر على أول بورت فاضي من 9334، فلو أداتين بدأوا في نفس اللحظة
  // كانوا بيمسكوا نفس المتصفح، وبيانات مادة تتقري من صفحة مادة تانية. دلوقتي كروم بيختار البورت بنفسه (0) ويكتبه في DevToolsActivePort جوّه الفولدر بتاعه.
  // وفولدرات التشغيلات القديمة اللي ماتمسحتش (كروم بيكون لسه ماسكها لحظة القفل) بتتمسح لو أقدم من ساعة
  for (const d of fs.readdirSync(os.tmpdir())) if (d.startsWith("mustadrak-cdp-")) { const p = path.join(os.tmpdir(), d); try { if (Date.now() - fs.statSync(p).mtimeMs > 36e5) fs.rmSync(p, { recursive: true, force: true }); } catch {} }
  const busy = (p) => new Promise((r) => { const sk = net.connect(p, "127.0.0.1"); sk.once("connect", () => { sk.destroy(); r(true); }); sk.once("error", () => r(false)); });
  let sport = 0; do sport = 20000 + Math.floor(Math.random() * 25000); while (await busy(sport));
  const srv = spawn(process.execPath, [BUILD + "/serve.mjs", String(sport), ROOT], { stdio: "ignore" });
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), "mustadrak-cdp-"));
  const ch = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", "--user-data-dir=" + prof, "--remote-debugging-port=0", "about:blank"], { stdio: "ignore" });
  process.once("exit", () => { try { ch.kill(); srv.kill(); } catch {} try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch {} }); // لو الأداة وقعت، كروم والسيرفر مايفضلوش شغالين في الخلفية
  let tabs; for (let i = 0; i < 80 && !tabs; i++) { try { const port = +fs.readFileSync(path.join(prof, "DevToolsActivePort"), "utf8").split("\n")[0]; tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); } catch { await sleep(250); } }
  if (!tabs) throw new Error("كروم مافتحش");
  const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  let id = 0; const pend = {};
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; } });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (!r.result) throw new Error("CDP: " + JSON.stringify(r.error || r).slice(0, 300)); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 2, mobile: false });
  return {
    ev,
    // file: مسار ملف المادة المبني (config.json → htmlOut)
    async go(file) {
      await send("Page.navigate", { url: `http://localhost:${sport}/` + path.relative(ROOT, file).split(path.sep).map(encodeURIComponent).join("/") });
      await sleep(3500);
      // (2026-12-09) ملف المادة الكبير ممكن مايخلصش في 3.5ث (كان بيوقع بـ body = null): نستنى لحد ما الصفحة تخلص، لحد 60ث
      for (let i = 0; i < 120 && !(await ev(`document.readyState==="complete"&&!!document.body`)); i++) await sleep(500);
      await ev(`(function(){var w=document.getElementById("welcome");if(w)w.hidden=true;})()`);
    },
    async shot(r, out, pad = 6) {
      const s = await send("Page.captureScreenshot", { format: "webp", quality: 70, captureBeyondViewport: true, clip: { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: r.w + 2 * pad, height: r.h + 2 * pad, scale: 1 } });
      fs.writeFileSync(out, Buffer.from(s.result.data, "base64"));
    },
    close() { ws.close(); ch.kill(); srv.kill(); }
  };
}
