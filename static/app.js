const SOURCE_LABELS = {
  mobalytics: "Mobalytics",
  maxroll: "Maxroll",
  poeninja: "poe.ninja",
};
const STAGE_LABELS = { starter: "開荒", leveling: "練等", endgame: "終局" };

const state = {
  data: null,
  hotLang: "zh", newLang: "zh", tweetsLang: "zh",
  activeTab: "builds",
  buildLang: "zh",
  buildFilter: { text: "", cls: "", stage: "", source: "", currentOnly: true, sort: "updated" },
  hotQualityOnly: false, newQualityOnly: false,
};
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s == null ? "" : String(s);
  // textContent→innerHTML 只轉義 & < >，不含引號；值會被插進 src/href 屬性，故補上
  return d.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function fmtViews(n) {
  if (typeof n !== "number") return "";
  if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, "") + " 萬觀看";
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K 觀看";
  return n + " 觀看";
}

function fmtCreated(b) {
  if (typeof b.created_days_ago !== "number") return "";
  const d = b.created_days_ago;
  const rel = d <= 0 ? "今天建立" : d === 1 ? "昨天建立" : `${d} 天前建立`;
  return [b.created_at, rel].filter(Boolean).join(" · ");
}

function fmtDaysAgo(n) {
  if (typeof n !== "number") return "";
  if (n <= 0) return "今天更新";
  if (n === 1) return "昨天更新";
  return `${n} 天前更新`;
}

const EXT_ICON = '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/></svg>';

function trendHtml(trend) {
  return trend === 1 ? '<span class="trend up">↗ 上升</span>'
    : trend === -1 ? '<span class="trend down">↘ 下降</span>'
    : trend === 0 ? '<span class="trend flat">→ 持平</span>' : "";
}

/* ---------- BD 卡片（統一列表） ---------- */
function buildCard(b) {
  const badges = [
    `<span class="badge badge-source badge-${esc(b.source)}">${esc(SOURCE_LABELS[b.source] || b.source)}</span>`,
    b.patch ? `<span class="badge ${b.is_current_patch ? "badge-patch" : "badge-stale"}">${esc(b.patch)}${b.is_current_patch ? "" : "（舊版）"}</span>` : "",
    ...(b.stage || []).map((s) => `<span class="badge badge-stage">${esc(STAGE_LABELS[s] || s)}</span>`),
  ].join("");
  const sub = [
    b.class_name || b.ascendancy ? `<span>${esc([b.class_name, b.ascendancy].filter(Boolean).join(" · "))}</span>` : "",
    b.author ? `<span>👤 ${esc(b.author)}</span>` : "",
    typeof b.updated_days_ago === "number" ? `<span>🕒 ${fmtDaysAgo(b.updated_days_ago)}</span>` : "",
    typeof b.share_pct === "number" ? `<span>poe.ninja 占比 ${b.share_pct.toFixed(2)}%</span>${trendHtml(b.trend)}` : "",
    b.source === "poeninja" && typeof b.total_chars === "number" ? `<span>樣本 ${b.total_chars.toLocaleString()} 角色</span>` : "",
  ].filter(Boolean).join("");
  const stale = b.is_current_patch === false ? " is-stale" : "";
  return `<article class="build-card${stale}" data-build-id="${esc(b.id)}" tabindex="0" role="button" aria-label="查看 BD 詳情：${esc(b.title)}">
    <span class="rank-badge">${b.rank ?? ""}</span>
    <div class="build-main">
      <h4>${esc(state.buildLang === "zh" ? (b.title_zh || b.title) : b.title)}</h4>
      ${b.title_zh && b.title_zh !== b.title ? `<div class="title-alt">${esc(state.buildLang === "zh" ? b.title : b.title_zh)}</div>` : ""}
      <div class="card-foot">${badges}</div>
      ${sub ? `<div class="thread-sub">${sub}</div>` : ""}
    </div>
  </article>`;
}

function filteredBuilds() {
  const f = state.buildFilter;
  let list = (state.data.builds_all || []).filter((b) => {
    if (f.currentOnly && !b.is_current_patch) return false;
    if (f.source && b.source !== f.source) return false;
    if (f.stage && !(b.stage || []).includes(f.stage)) return false;
    if (f.cls && b.class_name !== f.cls && b.ascendancy !== f.cls) return false;
    if (f.text) {
      const hay = [b.title, b.title_zh, b.author, b.class_name, b.ascendancy, b.patch,
        SOURCE_LABELS[b.source], ...(b.tags || [])].join(" ").toLowerCase();
      if (!f.text.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  if (f.sort === "share") {
    list.sort((a, b) => (b.share_pct ?? -1) - (a.share_pct ?? -1));
  } else if (f.sort === "rank") {
    list.sort((a, b) => String(a.source).localeCompare(String(b.source)) || (a.rank ?? 99) - (b.rank ?? 99));
  } else {
    list.sort((a, b) => (a.updated_days_ago ?? 9999) - (b.updated_days_ago ?? 9999)
      || (b.share_pct ?? -1) - (a.share_pct ?? -1));
  }
  return list;
}

function renderAscStats() {
  const stats = (state.data.ascendancy_stats || []).slice(0, 8);
  const el = $("#ascStats");
  if (!stats.length) { el.innerHTML = ""; return; }
  const maxCount = Math.max(...stats.map((s) => s.count));
  el.innerHTML = `<h3 class="asc-stats-title">這季主流升華（跨三來源出現次數）</h3>` + stats.map((s) => `
    <div class="asc-row">
      <span class="asc-name">${esc(s.ascendancy)}</span>
      <span class="asc-bar"><span style="width:${Math.round((s.count / maxCount) * 100)}%"></span></span>
      <span class="asc-num">${s.count} 次${typeof s.share_pct === "number" ? ` · 占比 ${s.share_pct.toFixed(2)}%` : ""}</span>
      ${trendHtml(s.trend)}
    </div>`).join("");
}

function renderBuilds() {
  const list = filteredBuilds();
  const total = (state.data.builds_all || []).length;
  $("#buildHint").textContent =
    `三來源合併 ${total} 筆，篩選後 ${list.length} 筆。點卡片看摘要，再決定要不要去原站抄作業。`;
  $("#buildList").innerHTML = list.length
    ? list.map(buildCard).join("")
    : '<p class="empty-msg">沒有符合篩選的 BD，試著放寬條件（例如取消「只看當季」）。</p>';
}

function initBuildFilters() {
  const sel = $("#buildFilterClass");
  const names = [...new Set((state.data.builds_all || [])
    .flatMap((b) => [b.class_name, b.ascendancy]).filter(Boolean))].sort();
  sel.innerHTML = '<option value="">全部職業／升華</option>'
    + names.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join("");
  const bind = (id, key, parse = (v) => v) => {
    $(id).addEventListener("input", (e) => {
      state.buildFilter[key] = parse(e.target.type === "checkbox" ? e.target.checked : e.target.value);
      renderBuilds();
    });
  };
  bind("#buildFilterText", "text");
  bind("#buildFilterClass", "cls");
  bind("#buildFilterStage", "stage");
  bind("#buildFilterSource", "source");
  bind("#buildSort", "sort");
  bind("#buildFilterCurrent", "currentOnly");
  document.querySelectorAll("[data-build-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.buildLang = btn.dataset.buildLang;
      document.querySelectorAll("[data-build-lang]").forEach((x) =>
        x.classList.toggle("is-active", x === btn));
      renderBuilds();
    });
  });
}

/* ---------- BD 詳情抽屜 ---------- */
function relatedVideos(b) {
  const keys = [b.ascendancy, b.class_name,
    ...String(b.title || "").split(/[\s/[\]()\-–—:：]+/).filter((w) => w.length >= 4)]
    .filter(Boolean).map((k) => k.toLowerCase());
  const all = ["zh", "en", "ja"].flatMap((l) => [
    ...(state.data[`videos_hot_${l}`] || []),
    ...(state.data[`videos_new_${l}`] || []),
  ]);
  const seen = new Set();
  return all.filter((v) => {
    if (seen.has(v.video_id)) return false;
    const t = String(v.title || "").toLowerCase();
    if (!keys.some((k) => t.includes(k))) return false;
    seen.add(v.video_id);
    return true;
  }).slice(0, 4);
}

function openDrawer(b) {
  const rows = [
    ["來源", SOURCE_LABELS[b.source] || b.source],
    ["職業／升華", [b.class_name, b.ascendancy].filter(Boolean).join(" · ")],
    ["階段", (b.stage || []).map((s) => STAGE_LABELS[s] || s).join("、")],
    ["主技能", b.main_skill],
    ["預算", b.budget],
    ["作者", b.author],
    ["Patch", b.patch ? `${b.patch}${b.is_current_patch ? "（當季）" : "（舊版）"}` : ""],
    ["更新", [b.updated, fmtDaysAgo(b.updated_days_ago)].filter(Boolean).join(" · ")],
    ["建立", fmtCreated(b)],
    ["poe.ninja 同升華占比", typeof b.share_pct === "number"
      ? `${b.share_pct.toFixed(2)}% ${b.trend === 1 ? "↗ 上升" : b.trend === -1 ? "↘ 下降" : b.trend === 0 ? "→ 持平" : ""}` : ""],
    ["標籤", (b.tags || []).join("、")],
  ].filter(([, v]) => v);
  const vids = relatedVideos(b);
  $("#drawerBody").innerHTML = `
    <h3 class="drawer-title">${esc(state.buildLang === "zh" ? (b.title_zh || b.title) : b.title)}</h3>
    ${b.title_zh && b.title_zh !== b.title ? `<div class="title-alt drawer-alt">${esc(state.buildLang === "zh" ? b.title : b.title_zh)}</div>` : ""}
    <dl class="drawer-rows">
      ${rows.map(([k, v]) => `<div class="drawer-row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}
    </dl>
    ${vids.length ? `<h4 class="drawer-subtitle">相關影片</h4>
      <ul class="drawer-videos">${vids.map((v) => `
        <li><a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${esc(v.title)}</a>
        <span class="drawer-video-meta">${esc(v.channel)}${v.views != null ? ` · ${fmtViews(v.views)}` : ""}</span></li>`).join("")}
      </ul>` : ""}
    <a class="drawer-cta" href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">
      去 ${esc(SOURCE_LABELS[b.source] || "原站")} 看完整攻略 ↗</a>`;
  $("#buildDrawer").classList.remove("hidden");
  $("#drawerBackdrop").classList.remove("hidden");
  $("#drawerClose").focus();
}

function closeDrawer() {
  $("#buildDrawer").classList.add("hidden");
  $("#drawerBackdrop").classList.add("hidden");
}

/* ---------- 影片 ---------- */
function videoCard(v, rank) {
  const vid = esc(v.video_id);
  const labels = (v.labels || []).map((l) =>
    `<span class="badge badge-video">${esc(l)}</span>`).join("");
  return `<article class="video-card">
    <a class="thumb-link" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">
      <img class="thumb" src="https://i.ytimg.com/vi/${vid}/mqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer">
      <span class="play-badge"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg></span>
      ${rank != null ? `<span class="rank-badge corner">${rank}</span>` : ""}
    </a>
    <div class="video-info">
      <h4><a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${esc(v.title)}</a></h4>
      ${labels ? `<div class="card-foot">${labels}</div>` : ""}
      <div class="video-meta">
        <span class="lang-flag">${v.lang === "zh" ? "中文" : v.lang === "ja" ? "日文" : "EN"}</span>
        <span>${esc(v.channel)}</span>
        ${v.views != null ? `<span>👁 ${fmtViews(v.views)}</span>` : ""}
        ${v.date ? `<span>📅 ${esc(v.date)}</span>` : ""}
      </div>
    </div>
  </article>`;
}

document.addEventListener("error", (e) => {
  const img = e.target;
  if (img.tagName === "IMG" && img.classList.contains("thumb")) img.style.visibility = "hidden";
}, true);

function qualityFilter(list, only) {
  if (!only) return list;
  return list.filter((v) => (v.labels || []).some((l) => l === "實測" || l === "教學"));
}

function renderVideos() {
  const hot = qualityFilter(state.data[`videos_hot_${state.hotLang}`] || [], state.hotQualityOnly);
  const fresh = qualityFilter(state.data[`videos_new_${state.newLang}`] || [], state.newQualityOnly);
  $("#hotGrid").innerHTML = hot.length ? hot.map((v, i) => videoCard(v, i + 1)).join("")
    : '<p class="empty-msg">此區沒有實測／教學標籤的影片，取消勾選看全部。</p>';
  $("#newGrid").innerHTML = fresh.length ? fresh.map((v) => videoCard(v)).join("")
    : '<p class="empty-msg">此區沒有實測／教學標籤的影片，取消勾選看全部。</p>';
}

function renderBahamut() {
  const items = state.data.bahamut || [];
  $("#bahaList").innerHTML = items.length ? items.map((b, i) => `
    <div class="thread-item">
      <span class="thread-num">${i + 1}</span>
      <div class="thread-body">
        <h4><a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(b.title)}</a></h4>
        <div class="thread-sub"><span>👤 ${esc(b.author) || "匿名"}</span><span>🕒 ${esc(b.time)}</span></div>
      </div>
      ${b.replies ? `<span class="reply-badge">回應 ${esc(b.replies)}</span>` : ""}
    </div>`).join("") : '<p class="empty-msg">尚無資料。</p>';
}

function renderTweets() {
  const items = state.data[`tweets_${state.tweetsLang}`] || [];
  $("#tweetList").innerHTML = items.length ? items.map((tw) => `
    <article class="tweet-item">
      <div class="tweet-head">
        <a class="tweet-author" href="https://x.com/${esc(tw.author)}" target="_blank" rel="noopener noreferrer">${esc(tw.author_name || tw.author)}</a>
        <span class="tweet-handle">@${esc(tw.author)}</span>
        ${tw.date ? `<span>📅 ${esc(tw.date)}</span>` : ""}
        ${typeof tw.likes === "number" ? `<span>❤️ ${tw.likes.toLocaleString()}</span>` : ""}
        <a class="ext-link" href="${esc(tw.url)}" target="_blank" rel="noopener noreferrer" aria-label="在 X 開啟">${EXT_ICON}</a>
      </div>
      <p class="tweet-text"><a href="${esc(tw.url)}" target="_blank" rel="noopener noreferrer">${esc(tw.text)}</a></p>
    </article>`).join("") : '<p class="empty-msg">尚無資料。</p>';
}

function renderMeta() {
  const meta = state.data.meta || {};
  const map = {
    builds: ["builds_mobalytics", "builds_maxroll", "builds_poeninja"],
    videos_hot: ["videos_hot_zh", "videos_hot_en", "videos_hot_ja"],
    videos_new: ["videos_new_zh", "videos_new_en", "videos_new_ja"],
    bahamut: ["bahamut"],
    tweets: ["tweets_zh", "tweets_en", "tweets_ja"],
  };
  $$("[data-meta]").forEach((el) => {
    const times = (map[el.dataset.meta] || []).map((k) => meta[k]).filter(Boolean);
    el.textContent = times.length ? `最後更新：${times.sort().reverse()[0]}` : "尚未更新";
  });
  if (meta._last_run) $("#lastRun").textContent = `上次完整掃描：${meta._last_run}`;
}

/* ---------- search ---------- */
function localSearch(raw) {
  const q = raw.trim().toLowerCase();
  if (!q) return null;
  const words = q.split(/\s+/);
  const m = (item, keys) => {
    const hay = keys.map((k) => Array.isArray(item[k]) ? item[k].join(" ") : String(item[k] || "")).join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  };
  const builds = (state.data.builds_all || [])
    .filter((b) => m(b, ["title", "author", "source", "class_name", "ascendancy", "tags", "league", "patch"])).slice(0, 30);
  const hot = [...(state.data.videos_hot_zh || []), ...(state.data.videos_hot_en || []), ...(state.data.videos_hot_ja || [])]
    .filter((v) => m(v, ["title", "channel", "lang", "labels"])).slice(0, 20);
  const fresh = [...(state.data.videos_new_zh || []), ...(state.data.videos_new_en || []), ...(state.data.videos_new_ja || [])]
    .filter((v) => m(v, ["title", "channel", "lang", "labels"])).slice(0, 20);
  const baha = (state.data.bahamut || [])
    .filter((b) => m(b, ["title", "snippet", "author", "source"])).slice(0, 20);
  const tweets = [...(state.data.tweets_zh || []), ...(state.data.tweets_en || []), ...(state.data.tweets_ja || [])]
    .filter((t) => m(t, ["text", "author", "author_name"]))
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))).slice(0, 20);
  return { builds, hot, new: fresh, bahamut: baha, tweets, total: builds.length + hot.length + fresh.length + baha.length + tweets.length };
}

async function doSearch(q) {
  q = q.trim();
  if (!q) return;
  const r = localSearch(q);
  $("#searchTitle").textContent = `「${q}」搜尋結果：共 ${r.total} 筆`;
  let html = "";
  if (r.builds.length) html += `<h3 class="group-title">Build（${r.builds.length}）</h3><div class="build-list">${r.builds.map(buildCard).join("")}</div>`;
  if (r.hot.length) html += `<h3 class="group-title">熱門影片（${r.hot.length}）</h3><div class="video-grid">${r.hot.map((v) => videoCard(v)).join("")}</div>`;
  if (r.new.length) html += `<h3 class="group-title">最新影片（${r.new.length}）</h3><div class="video-grid">${r.new.map((v) => videoCard(v)).join("")}</div>`;
  if (r.bahamut.length) html += `<h3 class="group-title">巴哈討論（${r.bahamut.length}）</h3><div class="thread-list">${r.bahamut.map((b) => `
    <div class="thread-item"><div class="thread-body">
      <h4><a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(b.title)}</a></h4>
      <div class="thread-sub"><span>👤 ${esc(b.author) || "匿名"}</span><span>🕒 ${esc(b.time)}</span></div>
    </div></div>`).join("")}</div>`;
  if (r.tweets.length) html += `<h3 class="group-title">X 推文（${r.tweets.length}）</h3><div class="tweet-list">${r.tweets.map((tw) => `
    <article class="tweet-item">
      <div class="tweet-head">
        <a class="tweet-author" href="https://x.com/${esc(tw.author)}" target="_blank" rel="noopener noreferrer">${esc(tw.author_name || tw.author)}</a>
        <span class="tweet-handle">@${esc(tw.author)}</span>
        ${tw.date ? `<span>📅 ${esc(tw.date)}</span>` : ""}
        ${typeof tw.likes === "number" ? `<span>❤️ ${tw.likes.toLocaleString()}</span>` : ""}
        <a class="ext-link" href="${esc(tw.url)}" target="_blank" rel="noopener noreferrer" aria-label="在 X 開啟">${EXT_ICON}</a>
      </div>
      <p class="tweet-text"><a href="${esc(tw.url)}" target="_blank" rel="noopener noreferrer">${esc(tw.text)}</a></p>
    </article>`).join("")}</div>`;
  $("#searchResults").innerHTML = html || `<p class="no-result">找不到符合「${esc(q)}」的內容。</p>`;
  switchView("search");
}

function switchView(name) {
  if (name !== "search") state.activeTab = name;
  $$(".view").forEach((el) => el.classList.add("hidden"));
  $(`#view-${name}`).classList.remove("hidden");
  $$(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
}
window.switchView = switchView;


/* ---------- 攻略錦集（每日熱門問答，累積不覆寫） ---------- */
const FAQ_CATEGORIES = ["新手入門", "BD配裝", "終局地圖", "通貨交易", "Boss機制", "系統機制"];
state.faqCat = "";
state.faqText = "";

function renderFaq() {
  const items = ((state.data.faq || {}).items || [])
    .slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
  $("#faqMeta").textContent = items.length ? `共 ${items.length} 題 · 最新 ${items[0].date}` : "";
  const cats = ["", ...FAQ_CATEGORIES.filter((c) => items.some((i) => i.category === c))];
  $("#faqCats").innerHTML = cats.map((c) =>
    `<button class="pill${state.faqCat === c ? " active" : ""}" data-faq-cat="${esc(c)}">${esc(c || "全部")}</button>`).join("");
  const q = state.faqText.trim().toLowerCase();
  const list = items.filter((i) =>
    (!state.faqCat || i.category === state.faqCat) &&
    (!q || `${i.question} ${i.answer}`.toLowerCase().includes(q)));
  if (!list.length) {
    $("#faqList").innerHTML = '<p class="empty-msg">尚無符合的問答。</p>';
    return;
  }
  let html = "";
  for (const cat of FAQ_CATEGORIES) {
    const group = list.filter((i) => i.category === cat);
    if (!group.length) continue;
    html += `<h3 class="group-title">${esc(cat)}（${group.length}）</h3>` + group.map((i) => `
      <article class="faq-item">
        <h4 class="faq-q">${esc(i.question)}</h4>
        <p class="faq-a">${esc(i.answer)}</p>
        <div class="faq-foot"><span>${esc(i.date)}</span>${(i.sources || []).map((src) =>
          `<a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${esc(src.title || "來源")}</a>`).join("")}</div>
      </article>`).join("");
  }
  $("#faqList").innerHTML = html;
}

function initFaq() {
  $("#faqCats").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-faq-cat]");
    if (!btn) return;
    state.faqCat = btn.dataset.faqCat;
    renderFaq();
  });
  $("#faqFilterText").addEventListener("input", (e) => {
    state.faqText = e.target.value;
    renderFaq();
  });
}

/* ---------- init ---------- */
document.addEventListener("DOMContentLoaded", async () => {
  state.data = await (await fetch("data/site.json")).json();
  initBuildFilters();
  initFaq();
  renderAscStats(); renderBuilds(); renderVideos(); renderBahamut(); renderTweets(); renderFaq(); renderMeta();

  $$(".tab").forEach((t) => t.addEventListener("click", () => switchView(t.dataset.tab)));

  document.addEventListener("click", (e) => {
    const card = e.target.closest(".build-card[data-build-id]");
    if (card) {
      const b = (state.data.builds_all || []).find((x) => x.id === card.dataset.buildId);
      if (b) openDrawer(b);
      return;
    }
    const pill = e.target.closest(".pill");
    if (!pill) return;
    pill.closest(".pill-group").querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    state[`${pill.closest(".pill-group").dataset.langFor}Lang`] = pill.dataset.lang;
    renderVideos(); renderTweets();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDrawer();
    if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("build-card")) {
      e.preventDefault();
      const b = (state.data.builds_all || []).find((x) => x.id === e.target.dataset.buildId);
      if (b) openDrawer(b);
    }
  });
  $("#drawerClose").addEventListener("click", closeDrawer);
  $("#drawerBackdrop").addEventListener("click", closeDrawer);
  $("#hotQualityOnly").addEventListener("change", (e) => { state.hotQualityOnly = e.target.checked; renderVideos(); });
  $("#newQualityOnly").addEventListener("change", (e) => { state.newQualityOnly = e.target.checked; renderVideos(); });

  $("#searchForm").addEventListener("submit", (e) => { e.preventDefault(); doSearch($("#searchInput").value); });
  $("#clearSearch").addEventListener("click", () => { $("#searchInput").value = ""; switchView(state.activeTab); });

  switchView(state.activeTab);
});
