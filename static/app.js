const SOURCE_LABELS = {
  mobalytics: "Mobalytics",
  maxroll: "Maxroll",
  poeninja: "poe.ninja",
};

/* ---------- 全站中英介面（內容資料不翻，只翻 UI） ---------- */
const I18N = {
  zh: {
    brandTitle: "流亡<span>黯道</span>2 武庫",
    searchPlaceholder: "搜尋 BD、影片、討論、推文…", searchBtn: "搜尋",
    ctaBuilds: "十大 BD", ctaHot: "熱門影片 TOP10",
    ctaNew: "最新影片", ctaBahamut: "巴哈討論",
    ctaTweets: "X 推文", ctaFaq: "攻略錦集",
    ctaStory: "劇情小說", ctaSeasons: "賽季介紹", ctaResources: "遊戲資料",
    tabBuilds: "十大 BD", tabHot: "熱門影片 TOP10（30 天內）", tabNew: "最新影片",
    tabBahamut: "巴哈討論區", tabTweets: "X 推文", tabFaq: "攻略錦集", tabStory: "劇情小說", tabSeasons: "賽季介紹", tabResources: "遊戲資料",
    clearSearch: "✕ 清除搜尋",
    buildsTitle: "三大來源 Top 10 Build", ascStatsAria: "升華跨來源對照",
    buildFilterPlaceholder: "即時篩選 BD 關鍵字…",
    filterClassAria: "職業／升華", filterAllClasses: "全部職業／升華",
    filterStageAria: "階段", filterAllStages: "全部階段",
    stageStarterOpt: "開荒 Starter", stageLevelingOpt: "練等 Leveling", stageEndgameOpt: "終局 Endgame",
    filterSourceAria: "來源", filterAllSources: "全部來源",
    sortAria: "排序", sortUpdated: "依更新日", sortShare: "依 poe.ninja 占比", sortRank: "依來源排名",
    currentOnly: "只看當季",
    noscriptMsg: "本站需 JavaScript 才能使用完整篩選與詳情功能，以下為熱門 BD 清單，可直接點連結前往原站攻略。",
    hotTitle: "近 30 天熱門攻略影片 TOP 10", newTitle: "最新發布攻略影片",
    qualityOnly: "只看實測／教學",
    bahamutTitle: "巴哈姆特 流亡黯道2 哈啦板 — 最新討論",
    tweetsTitle: "X（Twitter）PoE2 相關推文",
    faqTitle: "攻略錦集 — 每日熱門問答", faqFilterPlaceholder: "篩選問題關鍵字…",
    storyTitle: "劇情小說 — 六幕章回",
    storySpoilerLabel: "劇透警告",
    storySpoiler: "本章回小說含主線關鍵劇情。未通關或不欲知曉劇情者請勿閱讀。繼續瀏覽即視為接受劇透。原創敘事改寫，非官方劇本。",
    storyToc: "章回目錄", storyBackToc: "↑ 回目錄",
    storyLoading: "載入章回中…", storyEmpty: "尚無章回內容。",
    storyMeta: (n) => `共 ${n} 章 · 原創敘事改寫`,
    seasonsTitle: "賽季介紹 — 歷代聯盟", seasonsMeta: (n) => `共 ${n} 個賽季 · 新賽季自動整理`,
    seasonCurrent: "進行中", seasonProvisional: "初版整理", seasonEmpty: "尚無賽季資料。",
    resourcesTitle: "遊戲資料 — 官方與社群工具站",
    resTradeTitle: "官方交易市集",
    resTradeDesc: "網頁版 Trade 2，搜尋玩家掛售的裝備與通貨，直接產生密語指令。",
    resDbTitle: "編年史 POE2",
    resDbDesc: "繁體中文資料庫，技能寶石、詞綴、地圖、怪物數值全套查詢。",
    resEcoTitle: "通貨即時匯率",
    resEcoDesc: "當季聯盟的通貨與物品行情走勢，開幕後價格波動大時最實用。",
    drawerAria: "BD 詳情", closeAria: "關閉",
    footerNote: "資料每日自動更新 · BD 來源：Mobalytics / Maxroll / poe.ninja",
    stage_starter: "開荒", stage_leveling: "練等", stage_endgame: "終局",
    oldPatch: "（舊版）", currentPatch: "（當季）",
    shareOf: (pct) => `poe.ninja 占比 ${pct}%`,
    sampleChars: (n) => `樣本 ${n} 角色`,
    buildCardAria: (title) => `查看 BD 詳情：${title}`,
    ascStatsTitle: "這季主流升華（跨三來源出現次數）",
    ascCount: (n) => `${n} 次`, ascShare: (pct) => `占比 ${pct}%`,
    buildHint: (total, shown) => `三來源合併 ${total} 筆，篩選後 ${shown} 筆。點卡片看摘要，再決定要不要去原站抄作業。`,
    noBuilds: "沒有符合篩選的 BD，試著放寬條件（例如取消「只看當季」）。",
    trendUp: "↗ 上升", trendDown: "↘ 下降", trendFlat: "→ 持平",
    viewsWan: (n) => `${n} 萬觀看`, viewsK: (n) => `${n}K 觀看`, viewsN: (n) => `${n} 觀看`,
    createdToday: "今天建立", createdYesterday: "昨天建立", createdDaysAgo: (d) => `${d} 天前建立`,
    updatedToday: "今天更新", updatedYesterday: "昨天更新", updatedDaysAgo: (d) => `${d} 天前更新`,
    dSource: "來源", dClass: "職業／升華", dStage: "階段", dSkill: "主技能",
    dBudget: "預算", dAuthor: "作者", dPatch: "Patch", dUpdated: "更新", dCreated: "建立",
    dShare: "poe.ninja 同升華占比", dTags: "標籤", joiner: "、",
    relatedVideos: "相關影片", drawerCta: (src) => `去 ${src} 看完整攻略 ↗`, originSite: "原站",
    langFlagZh: "中文", langFlagJa: "日文",
    noQualityVideos: "此區沒有實測／教學標籤的影片，取消勾選看全部。",
    anonymous: "匿名", replies: (n) => `回應 ${n}`, noData: "尚無資料。",
    openOnX: "在 X 開啟",
    lastUpdated: (time) => `最後更新：${time}`, notUpdated: "尚未更新",
    lastRun: (time) => `上次完整掃描：${time}`,
    searchTitle: (q, total) => `「${q}」搜尋結果：共 ${total} 筆`,
    groupHot: "熱門影片", groupNew: "最新影片", groupBahamut: "巴哈討論", groupTweets: "X 推文",
    noResults: (q) => `找不到符合「${q}」的內容。`,
    faqMeta: (n, date) => `共 ${n} 題 · 最新 ${date}`,
    faqAll: "全部", faqEmpty: "尚無符合的問答。", faqSource: "來源",
    faqCat_新手入門: "新手入門", faqCat_BD配裝: "BD配裝", faqCat_終局地圖: "終局地圖",
    faqCat_通貨交易: "通貨交易", faqCat_Boss機制: "Boss機制", faqCat_系統機制: "系統機制",
  },
  en: {
    brandTitle: "PoE2 <span>Build</span> Hub",
    searchPlaceholder: "Search builds, videos, threads, posts…", searchBtn: "Search",
    ctaBuilds: "Top 10 Builds", ctaHot: "Top Videos",
    ctaNew: "Latest Videos", ctaBahamut: "Bahamut Forum",
    ctaTweets: "X Posts", ctaFaq: "Guide Q&A",
    ctaStory: "Story", ctaSeasons: "Seasons", ctaResources: "Resources",
    tabBuilds: "Top Builds", tabHot: "Top Videos (30 Days)", tabNew: "Latest Videos",
    tabBahamut: "Bahamut Forum", tabTweets: "X Posts", tabFaq: "Guide Digest", tabStory: "Story", tabSeasons: "Seasons", tabResources: "Game Data",
    clearSearch: "✕ Clear search",
    buildsTitle: "Top 10 Builds from 3 Sources", ascStatsAria: "Ascendancy comparison across sources",
    buildFilterPlaceholder: "Filter builds by keyword…",
    filterClassAria: "Class / Ascendancy", filterAllClasses: "All classes / ascendancies",
    filterStageAria: "Stage", filterAllStages: "All stages",
    stageStarterOpt: "Starter", stageLevelingOpt: "Leveling", stageEndgameOpt: "Endgame",
    filterSourceAria: "Source", filterAllSources: "All sources",
    sortAria: "Sort", sortUpdated: "By last updated", sortShare: "By poe.ninja share", sortRank: "By source rank",
    currentOnly: "Current patch only",
    noscriptMsg: "This site needs JavaScript for full filtering and details. Below is the popular build list — click through to the original guides.",
    hotTitle: "Top 10 Guide Videos (Last 30 Days)", newTitle: "Latest Guide Videos",
    qualityOnly: "Tested / tutorials only",
    bahamutTitle: "Bahamut PoE2 Forum — Latest Threads",
    tweetsTitle: "PoE2 Posts on X (Twitter)",
    faqTitle: "Guide Digest — Daily Top Questions", faqFilterPlaceholder: "Filter questions…",
    storyTitle: "Story — A Six-Act Retelling",
    storySpoilerLabel: "Spoiler warning",
    storySpoiler: "This retelling contains key main-story spoilers. If you have not finished the campaign and wish to stay unspoiled, please stop here. Continuing means you accept the spoilers. An original narrative retelling, not an official script.",
    storyToc: "Contents", storyBackToc: "↑ Back to contents",
    storyLoading: "Loading chapters…", storyEmpty: "No chapters yet.",
    storyMeta: (n) => `${n} chapters · original retelling`,
    seasonsTitle: "Seasons — League History", seasonsMeta: (n) => `${n} seasons · auto-updated each league`,
    seasonCurrent: "Current", seasonProvisional: "Early summary", seasonEmpty: "No season data yet.",
    resourcesTitle: "Game Data — Official & Community Tools",
    resTradeTitle: "Official Trade Site",
    resTradeDesc: "Web-based Trade 2: search player listings for gear and currency and generate whisper messages.",
    resDbTitle: "PoE2DB (Chronicle)",
    resDbDesc: "Traditional Chinese database: skill gems, modifiers, maps and monster stats.",
    resEcoTitle: "Currency Exchange Rates",
    resEcoDesc: "Live currency and item prices for the current league — most useful when prices swing after launch.",
    drawerAria: "Build details", closeAria: "Close",
    footerNote: "Updated daily · Build sources: Mobalytics / Maxroll / poe.ninja",
    stage_starter: "Starter", stage_leveling: "Leveling", stage_endgame: "Endgame",
    oldPatch: " (old)", currentPatch: " (current)",
    shareOf: (pct) => `poe.ninja share ${pct}%`,
    sampleChars: (n) => `${n} characters sampled`,
    buildCardAria: (title) => `View build details: ${title}`,
    ascStatsTitle: "Meta ascendancies this season (appearances across 3 sources)",
    ascCount: (n) => `${n}×`, ascShare: (pct) => `share ${pct}%`,
    buildHint: (total, shown) => `${total} builds merged from 3 sources, ${shown} after filtering. Click a card for a summary before heading to the source.`,
    noBuilds: "No builds match the filters — try loosening them (e.g. uncheck “Current patch only”).",
    trendUp: "↗ Rising", trendDown: "↘ Falling", trendFlat: "→ Flat",
    viewsWan: (n) => `${n}0K views`, viewsK: (n) => `${n}K views`, viewsN: (n) => `${n} views`,
    createdToday: "Created today", createdYesterday: "Created yesterday", createdDaysAgo: (d) => `Created ${d} days ago`,
    updatedToday: "Updated today", updatedYesterday: "Updated yesterday", updatedDaysAgo: (d) => `Updated ${d} days ago`,
    dSource: "Source", dClass: "Class / Ascendancy", dStage: "Stage", dSkill: "Main skill",
    dBudget: "Budget", dAuthor: "Author", dPatch: "Patch", dUpdated: "Updated", dCreated: "Created",
    dShare: "poe.ninja ascendancy share", dTags: "Tags", joiner: ", ",
    relatedVideos: "Related videos", drawerCta: (src) => `Read the full guide on ${src} ↗`, originSite: "the source site",
    langFlagZh: "ZH", langFlagJa: "JA",
    noQualityVideos: "No tested/tutorial videos in this section — uncheck to see all.",
    anonymous: "Anonymous", replies: (n) => `${n} replies`, noData: "No data yet.",
    openOnX: "Open on X",
    lastUpdated: (time) => `Last updated: ${time}`, notUpdated: "Not updated yet",
    lastRun: (time) => `Last full scan: ${time}`,
    searchTitle: (q, total) => `Results for “${q}”: ${total}`,
    groupHot: "Top videos", groupNew: "Latest videos", groupBahamut: "Bahamut threads", groupTweets: "X posts",
    noResults: (q) => `Nothing matches “${q}”.`,
    faqMeta: (n, date) => `${n} questions · latest ${date}`,
    faqAll: "All", faqEmpty: "No matching Q&A yet.", faqSource: "Source",
    faqCat_新手入門: "Getting Started", faqCat_BD配裝: "Builds & Gear", faqCat_終局地圖: "Endgame & Maps",
    faqCat_通貨交易: "Currency & Trade", faqCat_Boss機制: "Boss Mechanics", faqCat_系統機制: "Game Systems",
  },
};
// 影片標籤在資料裡是中文，英文介面顯示對照（內容標籤本身不改資料）
const VIDEO_LABEL_EN = { "實測": "Tested", "開荒": "League Start", "懶人包": "Beginner", "終局": "Endgame", "教學": "Tutorial" };

const state = {
  data: null,
  lang: localStorage.getItem("poe2-lang") === "en" ? "en" : "zh",
  hotLang: "zh", newLang: "zh", tweetsLang: "zh",
  activeTab: "builds",
  drawerBuild: null,
  buildFilter: { text: "", cls: "", stage: "", source: "", currentOnly: true, sort: "updated" },
  hotQualityOnly: false, newQualityOnly: false,
};
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

function t(key, ...args) {
  const v = I18N[state.lang][key] ?? I18N.zh[key] ?? key;
  return typeof v === "function" ? v(...args) : v;
}
const stageLabel = (s) => t(`stage_${s}`) === `stage_${s}` ? s : t(`stage_${s}`);
const videoLabel = (l) => state.lang === "en" ? (VIDEO_LABEL_EN[l] || l) : l;
const faqCatLabel = (c) => t(`faqCat_${c}`) === `faqCat_${c}` ? c : t(`faqCat_${c}`);
// 職業／升華顯示名跟著介面語言（資料同時有英文原名與 _zh）
const classLabel = (b) => state.lang === "zh" ? (b.class_name_zh || b.class_name) : b.class_name;
const ascLabel = (b) => state.lang === "zh" ? (b.ascendancy_zh || b.ascendancy) : b.ascendancy;
const buildTitle = (b) => state.lang === "zh" ? (b.title_zh || b.title) : b.title;
const buildTitleAlt = (b) => state.lang === "zh" ? b.title : b.title_zh;

function applyStaticI18n() {
  document.documentElement.lang = state.lang === "en" ? "en" : "zh-Hant";
  $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $$("[data-i18n-html]").forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  $$("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  $$("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
  $$("[data-site-lang]").forEach((btn) =>
    btn.classList.toggle("is-active", btn.dataset.siteLang === state.lang));
}


// 下拉寬度貼合目前選項文字（原生 select 會以最長選項定寬，留大片空白）
const _fitCanvas = document.createElement("canvas").getContext("2d");
function fitSelects() {
  $$(".filter-select").forEach((sel) => {
    const opt = sel.options[sel.selectedIndex];
    if (!opt) return;
    const cs = getComputedStyle(sel);
    _fitCanvas.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const w = Math.ceil(_fitCanvas.measureText(opt.textContent.trim()).width);
    sel.style.width = `${Math.max(w + 66, 118)}px`;
  });
}

function renderAll() {
  renderClassOptions();
  renderAscStats(); renderBuilds(); renderVideos(); renderBahamut();
  renderTweets(); renderFaq(); renderStory(); renderSeasons(); renderMeta(); fitSelects();
  if (state.drawerBuild && !$("#buildDrawer").classList.contains("hidden")) {
    openDrawer(state.drawerBuild);
  }
  if (!$("#view-search").classList.contains("hidden") && $("#searchInput").value.trim()) {
    doSearch($("#searchInput").value);
  }
}

function setLang(lang) {
  state.lang = lang === "en" ? "en" : "zh";
  localStorage.setItem("poe2-lang", state.lang);
  applyStaticI18n();
  if (state.data) renderAll();
}

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s == null ? "" : String(s);
  // textContent→innerHTML 只轉義 & < >，不含引號；值會被插進 src/href 屬性，故補上
  return d.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function fmtViews(n) {
  if (typeof n !== "number") return "";
  if (state.lang === "en") {
    if (n >= 1000) return t("viewsK", (n / 1000).toFixed(1).replace(/\.0$/, ""));
    return t("viewsN", n);
  }
  if (n >= 10000) return t("viewsWan", (n / 10000).toFixed(1).replace(/\.0$/, ""));
  if (n >= 1000) return t("viewsK", (n / 1000).toFixed(1).replace(/\.0$/, ""));
  return t("viewsN", n);
}

function fmtCreated(b) {
  if (typeof b.created_days_ago !== "number") return "";
  const d = b.created_days_ago;
  const rel = d <= 0 ? t("createdToday") : d === 1 ? t("createdYesterday") : t("createdDaysAgo", d);
  return [b.created_at, rel].filter(Boolean).join(" · ");
}

function fmtDaysAgo(n) {
  if (typeof n !== "number") return "";
  if (n <= 0) return t("updatedToday");
  if (n === 1) return t("updatedYesterday");
  return t("updatedDaysAgo", n);
}

const EXT_ICON = '<svg class="ext-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/></svg>';

function trendHtml(trend) {
  return trend === 1 ? `<span class="trend up">${t("trendUp")}</span>`
    : trend === -1 ? `<span class="trend down">${t("trendDown")}</span>`
    : trend === 0 ? `<span class="trend flat">${t("trendFlat")}</span>` : "";
}

/* ---------- BD 卡片（統一列表） ---------- */
function buildCard(b) {
  const badges = [
    `<span class="badge badge-source badge-${esc(b.source)}">${esc(SOURCE_LABELS[b.source] || b.source)}</span>`,
    b.patch ? `<span class="badge ${b.is_current_patch ? "badge-patch" : "badge-stale"}">${esc(b.patch)}${b.is_current_patch ? "" : esc(t("oldPatch"))}</span>` : "",
    ...(b.stage || []).map((s) => `<span class="badge badge-stage">${esc(stageLabel(s))}</span>`),
  ].join("");
  const sub = [
    b.class_name || b.ascendancy ? `<span>${esc([classLabel(b), ascLabel(b)].filter(Boolean).join(" · "))}</span>` : "",
    b.author ? `<span>👤 ${esc(b.author)}</span>` : "",
    typeof b.updated_days_ago === "number" ? `<span>🕒 ${fmtDaysAgo(b.updated_days_ago)}</span>` : "",
    typeof b.share_pct === "number" ? `<span>${esc(t("shareOf", b.share_pct.toFixed(2)))}</span>${trendHtml(b.trend)}` : "",
    b.source === "poeninja" && typeof b.total_chars === "number" ? `<span>${esc(t("sampleChars", b.total_chars.toLocaleString()))}</span>` : "",
  ].filter(Boolean).join("");
  const stale = b.is_current_patch === false ? " is-stale" : "";
  return `<article class="build-card${stale}" data-build-id="${esc(b.id)}" tabindex="0" role="button" aria-label="${esc(t("buildCardAria", buildTitle(b)))}">
    <span class="rank-badge">${b.rank ?? ""}</span>
    <div class="build-main">
      <h4>${esc(buildTitle(b))}</h4>
      ${b.title_zh && b.title_zh !== b.title ? `<div class="title-alt">${esc(buildTitleAlt(b))}</div>` : ""}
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
      const hay = [b.title, b.title_zh, b.author, b.class_name, b.class_name_zh, b.ascendancy, b.ascendancy_zh, b.patch,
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
  el.innerHTML = `<h3 class="asc-stats-title">${esc(t("ascStatsTitle"))}</h3>` + stats.map((s) => `
    <div class="asc-row">
      <span class="asc-name">${esc(ascLabel(s))}</span>
      <span class="asc-bar"><span style="width:${Math.round((s.count / maxCount) * 100)}%"></span></span>
      <span class="asc-num">${esc(t("ascCount", s.count))}${typeof s.share_pct === "number" ? ` · ${esc(t("ascShare", s.share_pct.toFixed(2)))}` : ""}</span>
      ${trendHtml(s.trend)}
    </div>`).join("");
}

function renderBuilds() {
  const list = filteredBuilds();
  const total = (state.data.builds_all || []).length;
  $("#buildHint").textContent = t("buildHint", total, list.length);
  $("#buildList").innerHTML = list.length
    ? list.map(buildCard).join("")
    : `<p class="empty-msg">${esc(t("noBuilds"))}</p>`;
}

function renderClassOptions() {
  const sel = $("#buildFilterClass");
  const byName = new Map();
  for (const b of state.data.builds_all || []) {
    if (b.class_name) byName.set(b.class_name, classLabel(b));
    if (b.ascendancy) byName.set(b.ascendancy, ascLabel(b));
  }
  const names = [...byName.keys()].sort();
  sel.innerHTML = `<option value="">${esc(t("filterAllClasses"))}</option>`
    + names.map((n) => `<option value="${esc(n)}">${esc(byName.get(n))}</option>`).join("");
  sel.value = state.buildFilter.cls;
}

function initBuildFilters() {
  renderClassOptions();
  const bind = (id, key, parse = (v) => v) => {
    $(id).addEventListener("input", (e) => {
      state.buildFilter[key] = parse(e.target.type === "checkbox" ? e.target.checked : e.target.value);
      renderBuilds(); fitSelects();
    });
  };
  bind("#buildFilterText", "text");
  bind("#buildFilterClass", "cls");
  bind("#buildFilterStage", "stage");
  bind("#buildFilterSource", "source");
  bind("#buildSort", "sort");
  bind("#buildFilterCurrent", "currentOnly");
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
  state.drawerBuild = b;
  const rows = [
    [t("dSource"), SOURCE_LABELS[b.source] || b.source],
    [t("dClass"), [classLabel(b), ascLabel(b)].filter(Boolean).join(" · ")],
    [t("dStage"), (b.stage || []).map((s) => stageLabel(s)).join(t("joiner"))],
    [t("dSkill"), b.main_skill],
    [t("dBudget"), b.budget],
    [t("dAuthor"), b.author],
    [t("dPatch"), b.patch ? `${b.patch}${b.is_current_patch ? t("currentPatch") : t("oldPatch")}` : ""],
    [t("dUpdated"), [b.updated, fmtDaysAgo(b.updated_days_ago)].filter(Boolean).join(" · ")],
    [t("dCreated"), fmtCreated(b)],
    [t("dShare"), typeof b.share_pct === "number"
      ? `${b.share_pct.toFixed(2)}% ${b.trend === 1 ? t("trendUp") : b.trend === -1 ? t("trendDown") : b.trend === 0 ? t("trendFlat") : ""}` : ""],
    [t("dTags"), (b.tags || []).join(t("joiner"))],
  ].filter(([, v]) => v);
  const vids = relatedVideos(b);
  $("#drawerBody").innerHTML = `
    <h3 class="drawer-title">${esc(buildTitle(b))}</h3>
    ${b.title_zh && b.title_zh !== b.title ? `<div class="title-alt drawer-alt">${esc(buildTitleAlt(b))}</div>` : ""}
    <dl class="drawer-rows">
      ${rows.map(([k, v]) => `<div class="drawer-row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}
    </dl>
    ${vids.length ? `<h4 class="drawer-subtitle">${esc(t("relatedVideos"))}</h4>
      <ul class="drawer-videos">${vids.map((v) => `
        <li><a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${esc(v.title)}</a>
        <span class="drawer-video-meta">${esc(v.channel)}${v.views != null ? ` · ${fmtViews(v.views)}` : ""}</span></li>`).join("")}
      </ul>` : ""}
    <a class="drawer-cta" href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">
      ${esc(t("drawerCta", SOURCE_LABELS[b.source] || t("originSite")))}</a>`;
  $("#buildDrawer").classList.remove("hidden");
  $("#drawerBackdrop").classList.remove("hidden");
  $("#drawerClose").focus();
}

function closeDrawer() {
  state.drawerBuild = null;
  $("#buildDrawer").classList.add("hidden");
  $("#drawerBackdrop").classList.add("hidden");
}

/* ---------- 影片 ---------- */
function videoCard(v, rank) {
  const vid = esc(v.video_id);
  const labels = (v.labels || []).map((l) =>
    `<span class="badge badge-video">${esc(videoLabel(l))}</span>`).join("");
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
        <span class="lang-flag">${v.lang === "zh" ? t("langFlagZh") : v.lang === "ja" ? t("langFlagJa") : "EN"}</span>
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
    : `<p class="empty-msg">${esc(t("noQualityVideos"))}</p>`;
  $("#newGrid").innerHTML = fresh.length ? fresh.map((v) => videoCard(v)).join("")
    : `<p class="empty-msg">${esc(t("noQualityVideos"))}</p>`;
}

function renderBahamut() {
  const items = state.data.bahamut || [];
  $("#bahaList").innerHTML = items.length ? items.map((b, i) => `
    <div class="thread-item">
      <span class="thread-num">${i + 1}</span>
      <div class="thread-body">
        <h4><a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(b.title)}</a></h4>
        <div class="thread-sub"><span>👤 ${esc(b.author) || esc(t("anonymous"))}</span><span>🕒 ${esc(b.time)}</span></div>
      </div>
      ${b.replies ? `<span class="reply-badge">${esc(t("replies", b.replies))}</span>` : ""}
    </div>`).join("") : `<p class="empty-msg">${esc(t("noData"))}</p>`;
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
        <a class="ext-link" href="${esc(tw.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(t("openOnX"))}">${EXT_ICON}</a>
      </div>
      <p class="tweet-text"><a href="${esc(tw.url)}" target="_blank" rel="noopener noreferrer">${esc(tw.text)}</a></p>
    </article>`).join("") : `<p class="empty-msg">${esc(t("noData"))}</p>`;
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
    el.textContent = times.length ? t("lastUpdated", times.sort().reverse()[0]) : t("notUpdated");
  });
  $("#lastRun").textContent = meta._last_run ? t("lastRun", meta._last_run) : "";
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
    .filter((b) => m(b, ["title", "title_zh", "author", "source", "class_name", "class_name_zh", "ascendancy", "ascendancy_zh", "tags", "league", "patch"])).slice(0, 30);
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
  $("#searchTitle").textContent = t("searchTitle", q, r.total);
  let html = "";
  if (r.builds.length) html += `<h3 class="group-title">Build（${r.builds.length}）</h3><div class="build-list">${r.builds.map(buildCard).join("")}</div>`;
  if (r.hot.length) html += `<h3 class="group-title">${esc(t("groupHot"))}（${r.hot.length}）</h3><div class="video-grid">${r.hot.map((v) => videoCard(v)).join("")}</div>`;
  if (r.new.length) html += `<h3 class="group-title">${esc(t("groupNew"))}（${r.new.length}）</h3><div class="video-grid">${r.new.map((v) => videoCard(v)).join("")}</div>`;
  if (r.bahamut.length) html += `<h3 class="group-title">${esc(t("groupBahamut"))}（${r.bahamut.length}）</h3><div class="thread-list">${r.bahamut.map((b) => `
    <div class="thread-item"><div class="thread-body">
      <h4><a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(b.title)}</a></h4>
      <div class="thread-sub"><span>👤 ${esc(b.author) || esc(t("anonymous"))}</span><span>🕒 ${esc(b.time)}</span></div>
    </div></div>`).join("")}</div>`;
  if (r.tweets.length) html += `<h3 class="group-title">${esc(t("groupTweets"))}（${r.tweets.length}）</h3><div class="tweet-list">${r.tweets.map((tw) => `
    <article class="tweet-item">
      <div class="tweet-head">
        <a class="tweet-author" href="https://x.com/${esc(tw.author)}" target="_blank" rel="noopener noreferrer">${esc(tw.author_name || tw.author)}</a>
        <span class="tweet-handle">@${esc(tw.author)}</span>
        ${tw.date ? `<span>📅 ${esc(tw.date)}</span>` : ""}
        ${typeof tw.likes === "number" ? `<span>❤️ ${tw.likes.toLocaleString()}</span>` : ""}
        <a class="ext-link" href="${esc(tw.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(t("openOnX"))}">${EXT_ICON}</a>
      </div>
      <p class="tweet-text"><a href="${esc(tw.url)}" target="_blank" rel="noopener noreferrer">${esc(tw.text)}</a></p>
    </article>`).join("")}</div>`;
  $("#searchResults").innerHTML = html || `<p class="no-result">${esc(t("noResults", q))}</p>`;
  switchView("search");
}

function switchView(name) {
  if (name !== "search") state.activeTab = name;
  $$(".view").forEach((el) => el.classList.add("hidden"));
  $(`#view-${name}`).classList.remove("hidden");
  $$(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
  if (name === "story") loadStory();
}
window.switchView = switchView;


/* ---------- 攻略錦集（每日熱門問答，累積不覆寫） ---------- */
const FAQ_CATEGORIES = ["新手入門", "BD配裝", "終局地圖", "通貨交易", "Boss機制", "系統機制"];
state.faqCat = "";
state.faqText = "";


/* ---------- 賽季介紹（歷代聯盟，新賽季機器人自動整理） ---------- */
function seasonIntroHtml(text) {
  const lines = String(text || "").split(/\n+/).map((l) => l.trim()).filter(Boolean);
  let html = "", inList = false;
  for (const line of lines) {
    if (line.startsWith("- ") || line.startsWith("・")) {
      if (!inList) { html += "<ul>"; inList = true; }
      html += `<li>${esc(line.replace(/^(- |・)/, ""))}</li>`;
    } else {
      if (inList) { html += "</ul>"; inList = false; }
      html += `<p>${esc(line)}</p>`;
    }
  }
  if (inList) html += "</ul>";
  return html;
}

function renderSeasons() {
  const list = ((state.data.seasons || {}).seasons || [])
    .slice().sort((a, b) => String(b.start_date || "").localeCompare(String(a.start_date || "")));
  const meta = $("#seasonsMeta");
  if (meta) meta.textContent = list.length ? t("seasonsMeta", list.length) : "";
  const box = $("#seasonsList");
  if (!box) return;
  if (!list.length) { box.innerHTML = `<p class="empty-msg">${esc(t("seasonEmpty"))}</p>`; return; }
  box.innerHTML = list.map((it) => {
    const name = state.lang === "en" ? (it.name_en || it.name_zh) : (it.name_zh || it.name_en);
    const alt = state.lang === "en" ? it.name_zh : it.name_en;
    const intro = state.lang === "en" ? (it.intro_en || it.intro_zh) : (it.intro_zh || it.intro_en);
    const dates = `${it.start_date || ""} – ${it.end_date || ""}`;
    return `<article class="season-card">
      <div class="season-head">
        <h3>${esc(name || "")}${alt && alt !== name ? ` <span class="season-alt">${esc(alt)}</span>` : ""}</h3>
        ${it.end_date ? "" : `<span class="season-badge">${esc(t("seasonCurrent"))}</span>`}
        ${it.status === "provisional" ? `<span class="season-badge season-badge-prov">${esc(t("seasonProvisional"))}</span>` : ""}
      </div>
      <div class="season-meta">${it.version ? `v${esc(it.version)} · ` : ""}${esc(dates)}</div>
      <div class="season-intro">${seasonIntroHtml(intro)}</div>
      <div class="faq-foot">${(it.sources || []).map((src) =>
        `<a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${esc(src.title || t("faqSource"))}</a>`).join("")}</div>
    </article>`;
  }).join("");
}

function renderFaq() {
  const items = ((state.data.faq || {}).items || [])
    .slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
  $("#faqMeta").textContent = items.length ? t("faqMeta", items.length, items[0].date) : "";
  const cats = ["", ...FAQ_CATEGORIES.filter((c) => items.some((i) => i.category === c))];
  $("#faqCats").innerHTML = cats.map((c) =>
    `<button class="pill${state.faqCat === c ? " active" : ""}" data-faq-cat="${esc(c)}">${esc(c ? faqCatLabel(c) : t("faqAll"))}</button>`).join("");
  const q = state.faqText.trim().toLowerCase();
  const list = items.filter((i) =>
    (!state.faqCat || i.category === state.faqCat) &&
    (!q || `${i.question} ${i.answer} ${i.question_en || ""} ${i.answer_en || ""}`.toLowerCase().includes(q)));
  if (!list.length) {
    $("#faqList").innerHTML = `<p class="empty-msg">${esc(t("faqEmpty"))}</p>`;
    return;
  }
  let html = "";
  for (const cat of FAQ_CATEGORIES) {
    const group = list.filter((i) => i.category === cat);
    if (!group.length) continue;
    html += `<h3 class="group-title">${esc(faqCatLabel(cat))}（${group.length}）</h3>` + group.map((i) => `
      <article class="faq-item">
        <h4 class="faq-q">${esc(state.lang === "en" && i.question_en ? i.question_en : i.question)}</h4>
        <p class="faq-a">${esc(state.lang === "en" && i.answer_en ? i.answer_en : i.answer)}</p>
        <div class="faq-foot"><span>${esc(i.date)}</span>${(i.sources || []).map((src) =>
          `<a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${esc(src.title || t("faqSource"))}</a>`).join("")}</div>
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


/* ---------- 劇情小說（中英雙版，隨 state.lang 切換） ---------- */
state.story = null;
state.storyLoading = false;

async function loadStory() {
  if (state.story || state.storyLoading) { renderStory(); return; }
  state.storyLoading = true;
  try {
    state.story = await (await fetch("data/story.json")).json();
  } catch (err) {
    console.warn("story load failed", err);
    state.story = { chapters: [] };
  }
  state.storyLoading = false;
  renderStory();
}

function renderStory() {
  const body = $("#storyBody"), toc = $("#storyToc"), meta = $("#storyMeta");
  if (!body || !toc) return;
  if (!state.story) return; // 尚未載入，保留 template 的載入訊息（i18n 已處理）
  const chapters = state.story.chapters || [];
  const en = state.lang === "en";
  const title = (c) => (en ? (c.title_en || c.title_zh) : (c.title_zh || c.title_en));
  const bodyHtml = (c) => (en ? (c.html_en || c.html_zh) : (c.html_zh || c.html_en));
  if (meta) meta.textContent = chapters.length ? t("storyMeta", chapters.length) : "";
  if (!chapters.length) {
    toc.innerHTML = "";
    body.innerHTML = `<p class="empty-msg">${esc(t("storyEmpty"))}</p>`;
    return;
  }
  toc.innerHTML = `<h3 class="story-toc-title">${esc(t("storyToc"))}</h3><ol class="story-toc-list">` +
    chapters.map((c) => `<li><a href="#${esc(c.id)}">${esc(title(c))}</a></li>`).join("") + "</ol>";
  body.innerHTML = chapters.map((c) => `
    <section class="story-chapter" id="${esc(c.id)}">
      <div class="story-chapter-inner">${bodyHtml(c)}</div>
      <a class="story-back-toc" href="#storyToc">${esc(t("storyBackToc"))}</a>
    </section>`).join("");
}

/* ---------- init ---------- */
document.addEventListener("DOMContentLoaded", async () => {
  applyStaticI18n();
  $$("[data-site-lang]").forEach((btn) =>
    btn.addEventListener("click", () => setLang(btn.dataset.siteLang)));
  state.data = await (await fetch("data/site.json")).json();
  initBuildFilters();
  initFaq();
  renderAll();

  $$(".tab").forEach((t) => t.addEventListener("click", () => switchView(t.dataset.tab)));

  document.addEventListener("click", (e) => {
    const card = e.target.closest(".build-card[data-build-id]");
    if (card) {
      const b = (state.data.builds_all || []).find((x) => x.id === card.dataset.buildId);
      if (b) openDrawer(b);
      return;
    }
    const pill = e.target.closest(".pill");
    if (!pill || !pill.closest(".pill-group")?.dataset.langFor) return;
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
