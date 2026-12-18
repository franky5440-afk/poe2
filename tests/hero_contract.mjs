#!/usr/bin/env node
// Hero 影片場景的契約測試（2026-12-18 起背景改為影片，舊四層場景圖已移除）。
//
// 跑法：node tests/hero_contract.mjs
// 不需要任何 npm 套件：用 Node 22 內建 WebSocket 直接講 CDP，驅動本機 Chrome headless。
//
// C1–C5 在 hero 實作完成前必然失敗（那就是待實作的契約）。
// R1–R3 是回歸保護，任何時候都必須綠。

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const BASE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = path.join(BASE, "site");
const HTTP_PORT = 8797;  // 8791 被 nioh3 專案的 dev server 佔用
const CDP_PORT = 9337;

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
               ".json": "application/json", ".webp": "image/webp", ".mp4": "video/mp4", ".png": "image/png",
               ".jpg": "image/jpeg", ".svg": "image/svg+xml" };

// ── 在瀏覽器裡跑的契約 ─────────────────────────────────────────────
const CONTRACT = `(async () => {
  const results = [];
  const check = (name, fn) => {
    try { const r = fn(); results.push({ name, ok: r === true, detail: r === true ? "" : String(r) }); }
    catch (e) { results.push({ name, ok: false, detail: "EXCEPTION: " + e.message }); }
  };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // 等資料 fetch 完成、內容區渲染出來
  for (let i = 0; i < 60; i++) {
    if (document.querySelector("#buildList")?.children.length) break;
    await sleep(100);
  }

  // ── 回歸：初次載入就該看得到內容（必須放在任何點擊/捲動之前）──
  check("R0 初次載入內容區就可見（不需先點 tab）", () => {
    const v = document.querySelector("#view-builds");
    if (!v) return "找不到 #view-builds";
    if (v.classList.contains("hidden")) return "#view-builds 初次載入就是 hidden — init 沒有做初始 switchView";
    const h = Math.round(v.getBoundingClientRect().height);
    return h > 0 ? true : "#view-builds 可見但高度是 " + h;
  });

  // ── 契約：hero 結構 ──
  check("C1 hero section 存在", () =>
    document.querySelector("#hero") ? true : "找不到 #hero");

  check("C2 hero 影片與 poster 齊全", () => {
    const v = document.querySelector("#hero .hero-video");
    if (!v) return "找不到 .hero-video";
    const src = v.querySelector("source")?.getAttribute("src") || v.getAttribute("src") || "";
    if (!src.endsWith("static/hero.mp4")) return "影片來源不是 static/hero.mp4：" + src;
    const poster = v.getAttribute("poster") || "";
    if (!poster.endsWith("static/hero-poster.webp")) return "poster 不是 static/hero-poster.webp：" + poster;
    if (v.hasAttribute("loop")) return "影片不可 loop（播一次停在最後一幀）";
    return true;
  });

  check("C3 六張 CTA 卡的 data-tab 依序對應既有 tab", () => {
    const got = [...document.querySelectorAll("#hero .cta-card")].map(e => e.dataset.tab);
    const want = ["builds", "hot", "new", "bahamut", "tweets", "resources"];
    return JSON.stringify(got) === JSON.stringify(want)
      ? true : \`期望 \${JSON.stringify(want)}，實得 \${JSON.stringify(got)}\`;
  });

  check("C6 影片滿版 hero 舞台且 object-fit cover（桌機 1440）", () => {
    const v = document.querySelector("#hero .hero-video");
    if (!v) return "找不到 .hero-video";
    const box = v.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    if (box.left > 1 || box.right < vw - 1)
      return \`影片沒有滿版寬（left=\${box.left.toFixed(0)}, right=\${box.right.toFixed(0)}, vw=\${vw}）\`;
    const fit = getComputedStyle(v).objectFit;
    return fit === "cover" ? true : "object-fit=" + fit + "，應為 cover（不可拉伸變形）";
  });

  check("C12 hero 高度 ≤100vh 且 CTA 卡初次載入就可見（2026-12-18 瘦身）", () => {
    const h = document.querySelector("#hero");
    if (!h) return "找不到 #hero";
    if (h.offsetHeight > window.innerHeight + 1)
      return \`hero 高 \${h.offsetHeight}px > 視窗高 \${window.innerHeight}px\`;
    const card = document.querySelector("#hero .cta-card");
    const op = parseFloat(getComputedStyle(document.querySelector(".cta-grid")).opacity);
    if (!(op > 0.9)) return \`CTA grid opacity=\${op}，初次載入看不到卡片\`;
    const r = card.getBoundingClientRect();
    return r.top < window.innerHeight ? true : "第一張 CTA 卡不在首屏內";
  });

  // ── 契約：hero 行為 ──
  const hero = document.querySelector("#hero");
  if (hero) {
    window.scrollTo(0, hero.offsetHeight);
    window.dispatchEvent(new Event("scroll"));
    await sleep(400);
  }

  check("C4 捲到 hero 底部時 SCROLL TO EXPLORE 已淡出", () => {
    if (!hero) return "找不到 #hero，無法捲動";
    const prompt = document.querySelector("#hero .hero-prompt");
    if (!prompt) return "找不到 .hero-prompt";
    const v = parseFloat(getComputedStyle(prompt).opacity);
    return v <= 0.05 ? true : \`prompt opacity 實得 \${v}\`;
  });

  check("C7 影片不 loop 且靜音（自動播不被擋、播完停最後一幀）", () => {
    const v = document.querySelector("#hero .hero-video");
    if (!v) return "找不到 .hero-video";
    if (v.loop) return "影片設了 loop，會跳回蛇頭特寫";
    if (!v.muted) return "影片未靜音，瀏覽器會擋自動播";
    return true;
  });

  // C4 用 scrollTo(0, hero.offsetHeight) 會捲過 sticky 的有效範圍，
  // 舞台已經離開畫面，量幾何沒有意義。這裡捲回「進度 100% 但舞台仍黏著」的位置。
  if (hero) {
    window.scrollTo(0, hero.offsetHeight - window.innerHeight);
    window.dispatchEvent(new Event("scroll"));
    await sleep(400);
  }

  check("C11 影片仍蓋滿 hero 舞台（不露出下緣硬邊）", () => {
    const v = document.querySelector("#hero .hero-video");
    const stage = document.querySelector("#hero .hero-stage");
    if (!v || !stage) return "找不到 .hero-video / .hero-stage";
    const vb = v.getBoundingClientRect(), sb = stage.getBoundingClientRect();
    return vb.bottom >= sb.bottom - 1 && vb.top <= sb.top + 1
      ? true : \`影片 top=\${vb.top.toFixed(0)} bottom=\${vb.bottom.toFixed(0)}，舞台 top=\${sb.top.toFixed(0)} bottom=\${sb.bottom.toFixed(0)}\`;
  });

  check("C5 點第 3 張 CTA 卡會切到「最新影片」view", () => {
    const cards = document.querySelectorAll("#hero .cta-card");
    if (cards.length < 3) return \`只有 \${cards.length} 張卡\`;
    cards[2].click();
    const view = document.querySelector("#view-new");
    const tab = document.querySelector('.tab[data-tab="new"]');
    if (!view) return "找不到 #view-new";
    if (view.classList.contains("hidden")) return "#view-new 仍是 hidden";
    if (!tab?.classList.contains("active")) return ".tab[data-tab=new] 沒有 active";
    return true;
  });

  // ── 回歸：既有功能不可被破壞 ──
  check("R1 六個既有 tab 按鈕都還在", () => {
    const got = [...document.querySelectorAll("nav.tabs .tab")].map(e => e.dataset.tab);
    const want = ["builds", "hot", "new", "bahamut", "tweets", "resources"];
    return JSON.stringify(got) === JSON.stringify(want) ? true : \`實得 \${JSON.stringify(got)}\`;
  });

  check("R2 既有 tab 切換仍正常運作", () => {
    document.querySelector('.tab[data-tab="bahamut"]').click();
    const v = document.querySelector("#view-bahamut");
    return v && !v.classList.contains("hidden") ? true : "#view-bahamut 沒有顯示出來";
  });

  check("R4 遊戲資料分頁可切換且三個外部連結都在", () => {
    document.querySelector('.tab[data-tab="resources"]').click();
    const v = document.querySelector("#view-resources");
    if (!v || v.classList.contains("hidden")) return "#view-resources 沒有顯示出來";
    const got = [...v.querySelectorAll("a.link-card")].map(a => a.getAttribute("href"));
    const want = ["https://www.pathofexile.com/trade2", "https://poe2db.tw/tw/", "https://poe.ninja/poe2/economy/"];
    return JSON.stringify(got) === JSON.stringify(want) ? true : \`實得 \${JSON.stringify(got)}\`;
  });

  check("R3 BD 內容區仍有渲染出卡片（資料流沒斷）", () => {
    const n = document.querySelector("#buildList")?.children.length ?? 0;
    return n > 0 ? true : "#buildList 是空的";
  });

  return JSON.stringify(results);
})()`;


// ── 窄／直式視窗下的 hero 契約（跑在多個尺寸上）──────────────────
const narrowContract = (label) => `(async () => {
  const results = [];
  const push = (name, ok, detail) => results.push({ name, ok, detail });
  const v = document.querySelector("#hero .hero-video");
  const vw = document.documentElement.clientWidth;
  if (!v) {
    push("C8 ${label} hero 影片存在且滿版寬", false, "找不到 .hero-video");
  } else {
    const box = v.getBoundingClientRect();
    const ok = box.left <= 1 && box.right >= vw - 1 && getComputedStyle(v).objectFit === "cover";
    push("C8 ${label} hero 影片存在且滿版寬", ok,
         ok ? "" : \`left=\${box.left.toFixed(0)} right=\${box.right.toFixed(0)} vw=\${vw} object-fit=\${getComputedStyle(v).objectFit}\`);
  }
  const heroEl = document.querySelector("#hero");
  const heroH = heroEl ? heroEl.offsetHeight : 0;
  push("C13 ${label} hero 高度 ≤65vh", heroH > 0 && heroH <= window.innerHeight * 0.65 + 1,
       \`hero 高 \${heroH}px，視窗高 \${window.innerHeight}px\`);
  return JSON.stringify(results);
})()`;

// ── CDP 小客戶端 ───────────────────────────────────────────────────
class CDP {
  constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map();
    ws.onmessage = e => { const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) { this.pending.get(m.id)(m); this.pending.delete(m.id); } }; }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise(res => { this.pending.set(id, res);
      this.ws.send(JSON.stringify({ id, method, params })); });
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  console.log("[1/4] 建置靜態站…");
  const venvPy = path.join(BASE, "venv", "bin", "python");
  const py = fs.existsSync(venvPy) ? venvPy : "python3";
  const b = spawnSync(py, [path.join(BASE, "build_site.py")], { cwd: BASE, encoding: "utf8" });
  if (b.status !== 0) { console.error("build_site.py 失敗：", b.stderr); return 2; }
  console.log("      ", b.stdout.trim());

  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split("?")[0]);
    const file = path.join(SITE, rel === "/" ? "/index.html" : rel);
    if (!file.startsWith(SITE) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end("nope"); return;
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] ?? "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(HTTP_PORT, "127.0.0.1", r));
  console.log(`[2/4] 靜態站起在 127.0.0.1:${HTTP_PORT}`);

  const chrome = spawn("google-chrome", [
    "--headless", "--disable-gpu", "--no-sandbox", "--window-size=1440,900",
    `--remote-debugging-port=${CDP_PORT}`,
    "--user-data-dir=/tmp/poe2-hero-test-profile",
    "about:blank",
  ], { stdio: "ignore" });

  let target = null;
  for (let i = 0; i < 60; i++) {
    await sleep(500);
    try {
      const list = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
      target = list.find(t => t.type === "page");
      if (target?.webSocketDebuggerUrl) break;
    } catch { /* chrome 還沒起來 */ }
  }
  if (!target) { console.error("連不上 Chrome CDP"); chrome.kill(); server.close(); return 2; }
  console.log("[3/4] Chrome 已連上，跑契約…");

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const cdp = new CDP(ws);

  await cdp.send("Page.enable");
  await cdp.send("Page.navigate", { url: `http://127.0.0.1:${HTTP_PORT}/index.html` });
  let ready = false;
  for (let i = 0; i < 80; i++) {
    await sleep(500);
    const rs = await cdp.send("Runtime.evaluate", {
      expression: "document.readyState + '|' + location.pathname", returnByValue: true });
    const v = rs.result?.result?.value ?? "";
    if (v.startsWith("complete") && v.includes("/index.html")) { ready = true; break; }
  }
  if (!ready) { console.error("頁面沒有載入完成"); ws.close(); chrome.kill(); server.close(); return 2; }

  const r = await cdp.send("Runtime.evaluate", {
    expression: CONTRACT, awaitPromise: true, returnByValue: true,
  });

  // 切成直式尺寸再驗巨蛇可見性（Bug A 的真正現場，桌機看不出來）
  const PORTRAITS = [
    { label: "iPad 直式 768x1024", w: 768, h: 1024 },
    { label: "手機直式 390x844", w: 390, h: 844 },
  ];
  const rn = [];
  for (const p of PORTRAITS) {
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: p.w, height: p.h, deviceScaleFactor: 1, mobile: false });
    await cdp.send("Runtime.evaluate", { expression: "window.scrollTo(0,0); window.dispatchEvent(new Event('scroll'));" });
    await sleep(400);
    rn.push(await cdp.send("Runtime.evaluate", {
      expression: narrowContract(p.label), awaitPromise: true, returnByValue: true }));
  }
  await cdp.send("Emulation.clearDeviceMetricsOverride");

  ws.close(); chrome.kill(); server.close();

  if (r.error) {
    console.error("CDP 回錯誤：", JSON.stringify(r.error, null, 2));
    return 2;
  }
  if (!r.result) {
    console.error("CDP 回應非預期：", JSON.stringify(r).slice(0, 600));
    return 2;
  }
  if (r.result?.exceptionDetails) {
    console.error("契約腳本自己爆了：", JSON.stringify(r.result.exceptionDetails, null, 2));
    return 2;
  }
  const results = JSON.parse(r.result.result.value);
  for (let i = 0; i < rn.length; i++) {
    try {
      results.push(...JSON.parse(rn[i].result.result.value));
    } catch {
      results.push({ name: `直式契約（第 ${i + 1} 組尺寸）`, ok: false,
                     detail: "沒有回傳結果：" + JSON.stringify(rn[i]).slice(0, 300) });
    }
  }
  console.log("[4/4] 契約結果：\n");
  let passed = 0;
  for (const x of results) {
    console.log(`  [${x.ok ? "PASS" : "FAIL"}] ${x.name}`);
    if (!x.ok) console.log(`         → ${x.detail}`);
    passed += x.ok ? 1 : 0;
  }
  console.log(`\n  ${passed}/${results.length} 通過`);
  return passed === results.length ? 0 : 1;
}

main().then(c => process.exit(c)).catch(e => { console.error(e); process.exit(2); });
