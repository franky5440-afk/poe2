#!/usr/bin/env python3
"""彙整 data/*.json → site/ 靜態站，並在 build 階段做 BD 資料正規化。

正規化（T2/T5/T6）只發生在產出的 site.json，不回寫 data/ 原始快照：
- builds_all：三來源合併，每筆加 stage / class_name / ascendancy /
  updated_days_ago / is_current_patch / share_pct / trend
- ascendancy_stats：升華跨來源出現次數 + poe.ninja 占比
- 影片加 labels（標題關鍵字標籤）
app.py 本機版 import enrich() 共用同一套邏輯。

SEO 基礎包也在 build 階段產出（只進 site/，不 commit）：預渲染 BD 清單注入
site/index.html 的 <!--PRERENDER--> 佔位（JS 載入後覆蓋），以及 robots.txt /
sitemap.xml / llms.txt。meta/OG/JSON-LD 靜態寫在 templates/index.html head。
"""
import html
import json
import re
import shutil
from collections import Counter
from datetime import date, datetime
from pathlib import Path

BASE = Path(__file__).resolve().parent
DATA = BASE / "data"
SITE = BASE / "site"

# SEO 基礎包：canonical / sitemap / robots / llms.txt 共用的站台常數。
# meta description 的正文在 templates/index.html（head 靜態寫死，Flask 本機版共用），
# 改文案時兩邊要一起改。
SITE_URL = "https://franky5440-afk.github.io/poe2/"
SITE_NAME = "流亡黯道2 攻略武庫 | PoE2 Build Hub"
SITE_DESCRIPTION = (
    "流亡黯道2（Path of Exile 2）BD 彙整站，每日更新 Mobalytics、Maxroll 與 "
    "poe.ninja 三大來源熱門 Build，附職業／升華、開荒與終局階段篩選，還有熱門"
    "攻略影片、巴哈姆特討論與 X 推文，一站看完當季主流玩法。"
)
PRERENDER_PLACEHOLDER = "<!--PRERENDER-->"
PRERENDER_LIMIT = 30
SOURCE_LABELS = {
    "mobalytics": "Mobalytics",
    "maxroll": "Maxroll",
    "poeninja": "poe.ninja",
}

SECTIONS = [
    "builds_mobalytics", "builds_maxroll", "builds_poeninja",
    "videos_hot_zh", "videos_hot_en", "videos_hot_ja",
    "videos_new_zh", "videos_new_en", "videos_new_ja",
    "bahamut", "faq", "seasons",
    "tweets_zh", "tweets_en", "tweets_ja",
    "meta",
]

# 升華 → 基礎職業（Mobalytics classes 欄位放的是升華，Maxroll 放的是基礎職業）
ASCENDANCY_CLASS = {
    "Titan": "Warrior", "Warbringer": "Warrior", "Smith of Kitava": "Warrior",
    "Deadeye": "Ranger", "Pathfinder": "Ranger",
    "Chronomancer": "Sorceress", "Stormweaver": "Sorceress",
    "Disciple of Varashta": "Sorceress",
    "Gemling Legionnaire": "Mercenary", "Witch Hunter": "Mercenary",
    "Tactician": "Mercenary",
    "Invoker": "Monk", "Martial Artist": "Monk", "Acolyte of Chayula": "Monk",
    "Blood Mage": "Witch", "Infernalist": "Witch", "Lich": "Witch",
    "Abyssal Lich": "Witch",
    "Amazon": "Huntress", "Spirit Walker": "Huntress", "Ritualist": "Huntress",
    "Shaman": "Druid", "Oracle": "Druid",
    "Knight": "Duelist", "Master at Arms": "Duelist",
    "Assassin": "Shadow", "Infiltrator": "Shadow",
}
BASE_CLASSES = set(ASCENDANCY_CLASS.values())

STAGE_TAGS = {
    "starter": "starter", "league starter": "starter",
    "end game": "endgame", "endgame": "endgame",
    "leveling": "leveling", "speed leveling": "leveling",
    "twink leveling": "leveling",
}

# 影片標題關鍵字標籤（中英日）；順序即顯示順序
VIDEO_LABELS = [
    ("實測", ["實測", "實戰", "tested", "実測", "検証"]),
    ("開荒", ["開荒", "開服", "league start", "starter", "リーグ開始"]),
    ("懶人包", ["懶人包", "新手", "入坑", "beginner", "初心者", "入門"]),
    ("終局", ["終局", "endgame", "end game", "エンドゲーム", "t15", "boss"]),
    ("教學", ["教學", "解析", "怎麼", "how to", "tutorial", "guide", "解説", "やり方"]),
]

# BD 標題中譯詞彙表：長詞優先比對，未收錄的詞保留英文原文。
# 職業／升華／技能譯名以《流亡編年史2》中英對照為準（Frank 2026-12-18 指定）；新詞先查編年史2再往這裡加。
TITLE_TERMS_ZH = [
    ("Master at Arms", "萬兵之主"), ("Master of Shades", "暗影大師"),
    ("Acolyte of Chayula", "夏烏拉侍僧"), ("Smith of Kitava", "奇塔弗工匠"),
    ("Disciple of Varashta", "瓦拉什塔門徒"), ("Gemling Legionnaire", "古靈軍團"),
    ("Spirit Walker", "魂靈行者"), ("Martial Artist", "武聖"),
    ("Blood Mage", "血法師"), ("Witchhunter", "女巫獵人"), ("Witch Hunter", "女巫獵人"),
    ("Abyssal Lich", "深淵妖巫"), ("Infernal Legion", "煉獄軍團"),
    ("Infernalist", "獄火師"), ("Infiltrator", "潛伏者"),
    ("Assassin", "刺客"), ("Deadeye", "銳眼"), ("Pathfinder", "追獵者"),
    ("Titan", "泰坦"), ("Warbringer", "戰爭使者"), ("Chronomancer", "時空幻術師"),
    ("Stormweaver", "風暴編織者"), ("Invoker", "祈靈者"), ("Amazon", "亞馬遜"),
    ("Ritualist", "儀式行者"), ("Shaman", "狂徒薩滿"), ("Oracle", "天啟先知"),
    ("Knight", "斷罪驍騎"), ("Tactician", "智勇軍師"), ("Lich", "巫妖"),
    ("Duelist", "決鬥者"), ("Warrior", "戰士"), ("Ranger", "遊俠"),
    ("Sorceress", "女術者"), ("Mercenary", "傭兵"), ("Monk", "僧侶"),
    ("Witch", "女巫"), ("Huntress", "女獵人"), ("Druid", "德魯伊"),
    ("Shadow", "暗影刺客"),
    ("Charged Slash", "充能斬"), ("Flash Step", "閃步"), ("Eviscerate", "剔骨"),
    ("Blade Vortex", "飛刃風暴"), ("Poisonburst Arrow", "毒爆箭矢"),
    ("Hollow Focus", "空無專注"), ("Storm Wave", "風暴浪湧"),
    ("Cyclone", "旋風斬"), ("Contagion", "瘟疫"), ("Eclipse", "日蝕"),
    ("Twister", "旋風"), ("Minion Army", "召喚大軍"), ("Minion", "召喚物"),
    ("Lightning", "閃電"), ("Poison", "毒"), ("Chaos", "混沌"),
    ("Dagger", "匕首"), ("Daggers", "匕首"), ("Fire", "火焰"),
    ("Spin2Win", "轉轉樂"), ("SWORDSPINNER", "劍刃旋轉"), ("Perma", "常駐"),
    ("League Starter to Endgame", "開荒到終局"), ("League Starter", "開荒"),
    ("Level 1 to Endgame", "1 等到終局"), ("Campaign & Endgame", "劇情與終局"),
    ("Speed Leveling", "速練"), ("Leveling", "練等"), ("Endgame", "終局"),
    ("End Game", "終局"), ("Full Guide + Breakdown", "完整攻略＋解析"),
    ("Build Guide", "BD 攻略"), ("Guide", "攻略"), ("Build", "BD"),
    ("BOSSES", "Boss"), ("BOSS", "Boss"), ("SHOT", "擊殺"),
    ("BIG UPDATE", "大更新"), ("WiP", "製作中"), ("SSF", "SSF"),
    ("Chayula", "夏烏拉"), ("ED", "靈魂吸取"), ("to", "到"),
]
_TITLE_RE = re.compile(
    r"\b(" + "|".join(re.escape(k) for k, _ in TITLE_TERMS_ZH) + r")\b",
    re.IGNORECASE)
_TITLE_MAP = {k.lower(): v for k, v in TITLE_TERMS_ZH}


def term_zh(name):
    """職業／升華英文名 -> 官方繁中（詞彙表查無就回原文）。"""
    if not name:
        return name
    return _TITLE_MAP.get(str(name).lower(), name)


def translate_title(title):
    """BD 標題中譯：詞彙表替換，未收錄詞保留原文；原文另存 title 對照。"""
    if not title:
        return title
    return _TITLE_RE.sub(lambda m: _TITLE_MAP[m.group(1).lower()], str(title))


def parse_date(raw):
    if not raw:
        return None
    s = str(raw).strip()
    for fmt in ("%b %d, %Y", "%B %d, %Y", "%Y-%m-%d"):
        try:
            return datetime.strptime(s, fmt).date()
        except ValueError:
            continue
    m = re.match(r"(\d{4}-\d{2}-\d{2})", s)
    if m:
        try:
            return date.fromisoformat(m.group(1))
        except ValueError:
            return None
    return None


def patch_version(patch):
    m = re.search(r"(\d+)\.(\d+)(?:\.(\d+))?", patch or "")
    return tuple(int(x or 0) for x in m.groups()) if m else None


def normalize_build(b, ninja_by_asc, current_version, today):
    out = dict(b)
    tags = b.get("tags") or []
    classes = b.get("classes") or []
    ascendancy = next((c for c in classes if c in ASCENDANCY_CLASS), None)
    if not ascendancy:  # Maxroll 把升華放在 tags 裡
        ascendancy = next((t for t in tags if t in ASCENDANCY_CLASS), None)
    if b.get("source") == "poeninja":
        ascendancy = b.get("title")
    class_name = next((c for c in classes if c in BASE_CLASSES), None)
    if not class_name and ascendancy:
        class_name = ASCENDANCY_CLASS.get(ascendancy)
    out["title_zh"] = translate_title(b.get("title"))
    out["ascendancy"] = ascendancy
    out["ascendancy_zh"] = term_zh(ascendancy)
    out["class_name"] = class_name
    out["class_name_zh"] = term_zh(class_name)
    out["stage"] = sorted({STAGE_TAGS[t.lower()] for t in tags if t.lower() in STAGE_TAGS})
    updated = parse_date(b.get("updated")) or parse_date(b.get("found_date"))
    out["updated_days_ago"] = (today - updated).days if updated else None
    created = parse_date(b.get("created_at"))
    out["created_days_ago"] = (today - created).days if created else None
    if b.get("source") == "poeninja":
        out["is_current_patch"] = True  # poe.ninja 永遠是現行聯盟
        out["patch"] = b.get("league")
    else:
        v = patch_version(b.get("patch"))
        out["is_current_patch"] = bool(v and current_version and v >= current_version)
    ninja = ninja_by_asc.get(ascendancy or "")
    if b.get("source") == "poeninja":
        out["share_pct"] = b.get("share_pct")
        out["trend"] = b.get("trend")
    elif ninja:
        out["share_pct"] = ninja.get("share_pct")
        out["trend"] = ninja.get("trend")
    else:
        out["share_pct"] = None
        out["trend"] = None
    return out


def video_labels(title):
    t = (title or "").lower()
    return [label for label, kws in VIDEO_LABELS if any(k in t for k in kws)]


def enrich(merged, today=None):
    today = today or date.today()
    ninja = merged.get("builds_poeninja") or []
    ninja_by_asc = {m.get("title"): m for m in ninja}
    versions = [patch_version(b.get("patch"))
                for s in ("builds_mobalytics", "builds_maxroll")
                for b in (merged.get(s) or [])]
    versions = [v for v in versions if v]
    current_version = max(versions) if versions else None

    builds_all = []
    for s in ("builds_mobalytics", "builds_maxroll", "builds_poeninja"):
        for b in merged.get(s) or []:
            builds_all.append(normalize_build(b, ninja_by_asc, current_version, today))
    merged["builds_all"] = builds_all

    counts = Counter(b["ascendancy"] for b in builds_all if b.get("ascendancy"))
    merged["ascendancy_stats"] = [
        {"ascendancy": asc, "ascendancy_zh": term_zh(asc),
         "class_name": ASCENDANCY_CLASS.get(asc),
         "class_name_zh": term_zh(ASCENDANCY_CLASS.get(asc)),
         "count": n,
         "share_pct": (ninja_by_asc.get(asc) or {}).get("share_pct"),
         "trend": (ninja_by_asc.get(asc) or {}).get("trend")}
        for asc, n in counts.most_common()
    ]

    for s in SECTIONS:
        if s.startswith("videos_"):
            for v in merged.get(s) or []:
                v["labels"] = video_labels(v.get("title"))
    return merged


def prerender_builds_html(builds, limit=PRERENDER_LIMIT):
    """builds_all 前 N 筆的靜態清單，注入 site/index.html 供搜尋引擎索引。

    JS 載入後 renderBuilds() 會以 innerHTML 覆蓋整個 #buildList，
    所以這份清單只服務爬蟲與無 JS 環境，不影響互動版面。
    所有外部文字（標題／職業／來源／URL）一律 HTML escape；
    非 http(s) 的 URL 不輸出為連結。
    """
    items = []
    for b in (builds or [])[:limit]:
        title = html.escape(str(b.get("title") or ""), quote=True)
        if not title:
            continue
        url = str(b.get("url") or "")
        if url.startswith(("https://", "http://")):
            link = (f'<a href="{html.escape(url, quote=True)}" '
                    f'target="_blank" rel="noopener noreferrer">{title}</a>')
        else:
            link = title
        meta = " · ".join(
            html.escape(str(v), quote=True)
            for v in (
                b.get("class_name"),
                b.get("ascendancy"),
                SOURCE_LABELS.get(b.get("source"), b.get("source")),
            )
            if v
        )
        items.append(f"<li>{link}" + (f" — {meta}" if meta else "") + "</li>")
    if not items:
        return ""
    return ('<ul class="prerender-builds">\n'
            + "\n".join(items)
            + "\n</ul>")


def render_index_html(template_text, builds):
    """把預渲染清單注入 template 的佔位；佔位遺失時直接失敗，避免 SEO 靜默失效。"""
    if PRERENDER_PLACEHOLDER not in template_text:
        raise ValueError(
            f"templates/index.html 缺少 {PRERENDER_PLACEHOLDER} 佔位，"
            "預渲染 BD 清單無處注入")
    return template_text.replace(
        PRERENDER_PLACEHOLDER, prerender_builds_html(builds), 1)


def robots_txt():
    return ("User-agent: *\n"
            "Allow: /\n"
            f"Sitemap: {SITE_URL}sitemap.xml\n")


def sitemap_xml(today=None):
    lastmod = (today or date.today()).isoformat()
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            "  <url>\n"
            f"    <loc>{SITE_URL}</loc>\n"
            f"    <lastmod>{lastmod}</lastmod>\n"
            "    <changefreq>daily</changefreq>\n"
            "    <priority>1.0</priority>\n"
            "  </url>\n"
            "</urlset>\n")


def llms_txt():
    return f"""# {SITE_NAME}

> {SITE_DESCRIPTION}

本站彙整《流亡黯道2》（Path of Exile 2）的攻略資訊，每日自動更新，線上版位於 {SITE_URL} 。

## 主要內容

- BD（Build）彙整：合併 Mobalytics、Maxroll、poe.ninja 三大來源的熱門 Build，可依職業／升華、開荒／練等／終局階段與來源篩選，並附 poe.ninja 同升華使用占比。
- 熱門攻略影片：近 30 天 YouTube 熱門攻略影片 TOP 10，分中文、英文、日文區。
- 最新攻略影片：YouTube 最新發布的攻略影片，分中文、英文、日文區。
- 巴哈姆特討論：巴哈姆特流亡黯道 PoE 2 哈啦板（bsn=82273）最新討論。
- X 推文：X（Twitter）上與 PoE2 相關的推文與官方 @pathofexile 動態，分中文、英文、日文區。
- 攻略錦集：每日熱門問答（中英雙版，分類累積）。
- 劇情小說：六幕主線原創敘事改寫章回（中英雙版，含劇透，非官方劇本）。
- 賽季介紹：歷代聯盟賽季內容介紹（中英雙版，新賽季由機器人自動整理）。

## 更新頻率

每日自動更新（GitHub Actions 每日 UTC 00:00 執行爬蟲、建置靜態站並發布 GitHub Pages）。
"""


# ---------- 劇情小說（content/story/{zh,en}/*.md → data/story.json） ----------
# 比照 diablo4：章回 markdown 在 build 階段轉 HTML，前端 loadStory() 渲染。
# poe2 無 markdown 依賴（requirements 未宣告），用簡單自寫轉換：
# 標題 / 粗體 / 斜體 / blockquote / hr / 清單 / 段落，其餘文字 escape。
STORY_SRC = BASE / "content" / "story"


def _md_inline(text: str) -> str:
    text = html.escape(text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", text)
    return text


def md_to_html(raw: str) -> str:
    out, para, quote, items = [], [], [], []

    def flush():
        if para:
            out.append("<p>" + _md_inline(" ".join(para)) + "</p>"); para.clear()
        if quote:
            out.append("<blockquote>" + "".join(
                f"<p>{_md_inline(q)}</p>" for q in quote) + "</blockquote>"); quote.clear()
        if items:
            out.append("<ul>" + "".join(
                f"<li>{_md_inline(i)}</li>" for i in items) + "</ul>"); items.clear()

    for line in raw.splitlines():
        line = line.rstrip()
        m = re.match(r"^(#{1,6})\s+(.*)$", line)
        if m:
            flush()
            lvl = min(len(m.group(1)) + 1, 6)  # 章標題降一級，頁面 h2 為分頁標題
            out.append(f"<h{lvl}>{_md_inline(m.group(2).strip())}</h{lvl}>")
        elif re.match(r"^\s*(-{3,}|\*{3,})\s*$", line):
            flush(); out.append("<hr>")
        elif line.startswith(">"):
            if para or items: flush()
            q = line.lstrip("> ").strip()
            if q: quote.append(q)
        elif re.match(r"^\s*[-*]\s+", line):
            if para or quote: flush()
            items.append(re.sub(r"^\s*[-*]\s+", "", line).strip())
        elif not line.strip():
            flush()
        else:
            if quote or items: flush()
            para.append(line.strip())
    flush()
    return "\n".join(out)


def _story_chapters(lang: str) -> list:
    src = STORY_SRC / lang
    chapters = []
    if not src.is_dir():
        return chapters
    for path in sorted(src.glob("*.md")):
        raw = path.read_text(encoding="utf-8")
        m = re.search(r"(?m)^#\s+(.+)$", raw)
        chapters.append({
            "file": path.name,
            "title": m.group(1).strip() if m else path.stem,
            "html": md_to_html(raw),
        })
    return chapters


def build_story() -> dict:
    """中英章節以檔名序號（00..07）對齊合併；缺一邊時該語言欄位為空，前端 fallback。"""
    zh, en = _story_chapters("zh"), _story_chapters("en")
    chapters = []
    for i in range(max(len(zh), len(en))):
        z = zh[i] if i < len(zh) else {}
        e = en[i] if i < len(en) else {}
        chapters.append({
            "id": f"story-ch{i}",
            "title_zh": z.get("title", ""), "html_zh": z.get("html", ""),
            "title_en": e.get("title", ""), "html_en": e.get("html", ""),
        })
    return {"chapters": chapters, "chapter_count": len(chapters)}


def main():
    merged = {}
    for name in SECTIONS:
        p = DATA / f"{name}.json"
        merged[name] = json.loads(p.read_text(encoding="utf-8")) if p.exists() else ({} if name in ("meta", "faq", "seasons") else [])
    enrich(merged)

    if SITE.exists():
        shutil.rmtree(SITE)
    (SITE / "data").mkdir(parents=True)
    payload = json.dumps(merged, ensure_ascii=False)
    (DATA / "site.json").write_text(payload, encoding="utf-8")
    (SITE / "data" / "site.json").write_text(payload, encoding="utf-8")
    # SEO：預渲染 BD 清單注入首頁（Flask 本機版直接讀 template，佔位維持空註解）
    template_text = (BASE / "templates" / "index.html").read_text(encoding="utf-8")
    (SITE / "index.html").write_text(
        render_index_html(template_text, merged.get("builds_all")),
        encoding="utf-8")
    (SITE / "robots.txt").write_text(robots_txt(), encoding="utf-8")
    (SITE / "sitemap.xml").write_text(sitemap_xml(), encoding="utf-8")
    (SITE / "llms.txt").write_text(llms_txt(), encoding="utf-8")
    # Google Search Console 驗證檔（勿刪，刪了驗證會失效）
    (SITE / "google7de6304cb8cc2ca7.html").write_text(
        "google-site-verification: google7de6304cb8cc2ca7.html", encoding="utf-8")
    story_payload = json.dumps(build_story(), ensure_ascii=False)
    (DATA / "story.json").write_text(story_payload, encoding="utf-8")
    (SITE / "data" / "story.json").write_text(story_payload, encoding="utf-8")
    shutil.copytree(BASE / "static", SITE / "static")
    print(f"site built: {len(merged['builds_all'])} builds, "
          f"{sum(len(merged[k]) for k in merged if k.startswith('videos_'))} videos")


if __name__ == "__main__":
    main()
