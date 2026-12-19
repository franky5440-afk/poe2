#!/usr/bin/env python3
import hashlib
import html as html_lib
import json
import logging
import os
import re
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import quote_plus, urljoin, urlparse

import cloudscraper
import requests
import yt_dlp
from bs4 import BeautifulSoup
from ddgs import DDGS

BASE = Path(__file__).resolve().parent
DATA = BASE / "data"
LOGS = BASE / "logs"
DATA.mkdir(exist_ok=True)
LOGS.mkdir(exist_ok=True)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.FileHandler(LOGS / "scraper.log", encoding="utf-8"), logging.StreamHandler()],
)
log = logging.getLogger("poe2")

UA = {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0",
    "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.5",
}

VIDEO_DOMAINS = ("youtube.com", "youtu.be", "bilibili.com", "twitch.tv", "nicovideo.jp")

HOT_CUTOFF_DAYS = 30
RSS_CHANNEL_CAP = 60
NEW_FLAT_LIMIT = 150
GAME_TERMS = ("poe2", "poe 2", "path of exile 2", "流亡黯道")

TWEET_CAP = 250
X_SEARCH_QUERIES = {
    "zh": ('"流亡黯道2" OR "POE2" site:x.com', "tw-zh"),
    "en": ('"Path of Exile 2" site:x.com', "us-en"),
    "ja": ('"PoE2" site:x.com', "jp-jp"),
}
X_OFFICIAL_ACCOUNTS = ("pathofexile",)
SYND_URL = "https://syndication.twitter.com/srv/timeline-profile/screen-name/{}?showReplies=false"
SYND_MARKER = '<script id="__NEXT_DATA__" type="application/json">'
STATUS_RE = re.compile(r"\b(?:x|twitter)\.com/([A-Za-z0-9_]{1,15})/status(?:es)?/(\d{10,})")
TIME_PREFIX_RE = re.compile(
    r"^(?:\d+\s+(?:seconds?|minutes?|hours?|days?|weeks?|months?|years?)\s+ago"
    r"|[A-Z][a-z]{2}\s+\d{1,2},\s+\d{4}"
    r"|\d{4}-\d{2}-\d{2})\s*[·\-–—]\s*"
)
JUNK_RES = (
    re.compile(r"log\s*in\s*sign\s*up"),
    re.compile(r"sensitive\s+content"),
    re.compile(r"this\s+post\s+is\s+(?:only\s+available|unavailable)"),
    re.compile(r"\(\@[A-Za-z0-9_]+\)\.\s*\d+\s+(?:replies|retweets|likes)\b"),
)


def clean_tweet_text(text):
    t = TIME_PREFIX_RE.sub("", text or "").strip()
    if not t:
        return None
    low = t.lower()
    if any(p.search(low) for p in JUNK_RES):
        return None
    return t


def now_str():
    return datetime.now(timezone.utc).astimezone().strftime("%Y-%m-%d %H:%M")


def load_json(name, default):
    p = DATA / name
    if p.exists():
        try:
            return json.loads(p.read_text(encoding="utf-8"))
        except Exception:
            pass
    return default


def save_json(name, obj):
    (DATA / name).write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding="utf-8")


def set_meta(section):
    meta = load_json("meta.json", {})
    meta[section] = now_str()
    save_json("meta.json", meta)


CJK_RE = re.compile(r"[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]")
KANA_RE = re.compile(r"[\u3040-\u30ff]")


def has_cjk(s):
    return bool(CJK_RE.search(s or ""))


def detect_lang(text, url=""):
    t = text or ""
    if KANA_RE.search(t):
        return "ja"
    d = domain_of(url)
    if d.endswith(".jp"):
        return "ja"
    if has_cjk(t):
        return "zh"
    return "en"


def norm_url(u):
    u = u.split("#")[0].rstrip("/")
    return u.lower()


def domain_of(u):
    netloc = urlparse(u).netloc.lower()
    return netloc[4:] if netloc.startswith("www.") else netloc


def md5_id(text):
    return re.sub(r"[^a-f0-9]", "", hashlib.md5(text.encode()).hexdigest())


def is_video_url(url):
    d = domain_of(url)
    return any(d == vd or d.endswith("." + vd) for vd in VIDEO_DOMAINS)


# ---------------------------------------------------------------- 三大站 Top 10 BD

MOBA_BUILDS_URL = "https://mobalytics.gg/poe-2/builds"
MOBA_GQL_URL = "https://mobalytics.gg/api/poe-2/v1/graphql/query"
# 站上 /poe-2/builds 預設就是這組條件（見頁面 SSR 的 discovery.initialState）：
#   build-type=End Game、vefified=expert-verification（站方認證）、patch=defaultValue（自動跟著現行版本走）
#   排序 Trending、時間範圍 All time
# patch 用 defaultValue 而不是寫死 "0-5-rota"，新賽季開了不必改程式
MOBA_FILTER_TAGS = [
    {"groupSlug": "build-type", "slug": "end-game-type"},
    {"groupSlug": "vefified", "slug": "expert-verification"},
    {"groupSlug": "patch", "slug": "defaultValue"},
]
MOBA_SORT_BY = "TRENDING"
MOBA_TIMEFRAME = "ALL"
MOBA_GQL_QUERY = """query($input: Poe2UserGeneratedDocumentsListInput!, $page: Poe2UserGeneratedDocumentsListPage!) {
  game: poe2 { documents { userGeneratedDocuments(input: $input, page: $page) {
    error
    pageInfo { total }
    documents {
      id slugifiedName status updatedAt createdAt
      data { name }
      author { name }
      featured { slug status }
      tags { data { groupSlug name slug } }
    }
  } } }
}"""

MAXROLL_BUILDS_URL = "https://maxroll.gg/poe2/build-guides"
NINJA_STATE_URL = "https://poe.ninja/poe2/api/data/build-index-state"
NINJAA_SITE_URL = "https://poe.ninja/poe2/builds"
BUILD_TOP_N = 10


def fetch_moba_builds(limit):
    """mobalytics 在 Cloudflare 後面，requests 必被 403，須用 cloudscraper。
    列表本身是 client-rendered，SSR 的 HTML 只嵌 5 筆（湊不滿 10），
    所以直接打前端自己用的 GraphQL 端點，把篩選條件寫明、一次要滿 limit 筆"""
    s = cloudscraper.create_scraper(browser={"browser": "firefox", "platform": "linux", "desktop": True})
    s.get(MOBA_BUILDS_URL, timeout=40)  # 先取得 Cloudflare clearance cookie
    payload = {
        "query": MOBA_GQL_QUERY,
        "variables": {
            "input": {
                "type": "builds",
                "sortBy": MOBA_SORT_BY,
                "publishedTimeframe": MOBA_TIMEFRAME,
                "tags": MOBA_FILTER_TAGS,
            },
            "page": {"limit": limit},
        },
    }
    r = s.post(MOBA_GQL_URL, json=payload, timeout=40, headers={
        "Content-Type": "application/json",
        "Referer": MOBA_BUILDS_URL,
        "Origin": "https://mobalytics.gg",
    })
    r.raise_for_status()
    body = r.json()
    if body.get("errors"):
        raise ValueError(f"mobalytics graphql error: {body['errors'][:1]}")
    node = body["data"]["game"]["documents"]["userGeneratedDocuments"]
    if node.get("error"):
        raise ValueError(f"mobalytics discovery error: {node['error']}")
    return node.get("documents") or []


def moba_item(doc):
    """GraphQL 單筆 -> 站內 build dict；缺標題或作者視為非 BD 卡，回 None"""
    title = ((doc.get("data") or {}).get("name") or "").strip()
    author = ((doc.get("author") or {}).get("name") or "").strip()
    if not title or not author:
        return None
    # 站上的網址用 featured.slug（實測 slugifiedName 那條路徑會 404）
    slug = ((doc.get("featured") or {}).get("slug") or "").strip() or doc.get("slugifiedName") or ""
    if not slug:
        return None
    url = f"https://mobalytics.gg/poe-2/builds/{slug}"
    by_group = {}
    for t in ((doc.get("tags") or {}).get("data") or []):
        by_group.setdefault(t.get("groupSlug"), []).append(t.get("name") or "")
    ascendancy = (by_group.get("ascendancy") or [""])[0]
    base_class = (by_group.get("class") or [""])[0]
    if not ascendancy and base_class:
        ascendancy = base_class
    patch = (by_group.get("patch") or [None])[0]
    # build-type 之外的標籤群組（SSF/Budget 等）也保留，build 階段再正規化；
    # 群組名若與預期不同也只是多收標籤，不會壞（2026-12-18 重構 T0）
    skip_groups = {"patch", "ascendancy", "class", "vefified"}
    tags = [t for g, names in by_group.items() if g not in skip_groups for t in names if t]
    created_at = (doc.get("createdAt") or "")[:10] or None
    updated = None
    raw = doc.get("updatedAt") or ""
    if raw:
        try:
            updated = datetime.strptime(raw[:10], "%Y-%m-%d").strftime("%b %d, %Y")
        except ValueError:
            updated = None
    return {
        "id": md5_id(url),
        "title": title,
        "url": url,
        "author": author,
        "updated": updated,
        "created_at": created_at,
        "patch": patch,
        "classes": [c for c in dict.fromkeys([base_class, ascendancy]) if c],
        "tags": tags,
        "source": "mobalytics",
        "found_date": now_str()[:10],
    }


def scrape_mobalytics():
    out, seen = [], set()
    for doc in fetch_moba_builds(BUILD_TOP_N * 2):
        it = moba_item(doc)
        if not it:
            continue
        k = norm_url(it["url"])
        if k in seen:
            continue
        seen.add(k)
        it["rank"] = len(out) + 1
        out.append(it)
        if len(out) >= BUILD_TOP_N:
            break
    return out


def scrape_maxroll():
    """不帶任何 query string 就是站上的預設檢視：職業 All、Endgame/Leveling/Twink Leveling 皆 All、
    Ascendancy All，列表本身依 Last Updated 新到舊排，所以前 10 篇即最新 10 篇"""
    r = requests.get(MAXROLL_BUILDS_URL, headers=UA, timeout=30)
    r.raise_for_status()
    soup = BeautifulSoup(r.text, "html.parser")
    out, seen = [], set()
    for art in soup.find_all("article"):
        a = art.select_one('a[href^="/poe2/build-guides/"]')
        if not a:
            continue
        url = f"https://maxroll.gg{a['href']}"
        k = norm_url(url)
        if k in seen:
            continue
        seen.add(k)
        h2 = art.find("h2")
        title = (h2.get("title") if h2 else "") or (h2.get_text(" ", strip=True) if h2 else "")
        author, updated = "", None
        if h2:
            m = re.search(r"By\s+(\S+)\s*\|\s*Last Updated:\s*(.+)", h2.get_text(" ", strip=True))
            if m:
                author = m.group(1)
                updated = m.group(2).strip()
        tags = []
        patch = None
        for sp in art.select('[class*="_tag_"]'):
            t = sp.get_text(" ", strip=True)
            if not t or t in tags:
                continue
            # 版本/賽季 tag：帶 x.y 版號（如「The Forbidden Rites 0.5.5」「0.5.5」）或舊式賽季名
            if re.search(r"\d+\.\d+", t) or re.match(r"^[A-Z]\w+\s+Of\s+The\s+\w+", t):
                patch = patch or t
                continue
            tags.append(t)
        out.append({
            "id": md5_id(url),
            "rank": len(out) + 1,
            "title": title.strip(),
            "url": url,
            "author": author,
            "updated": updated,
            "patch": patch,
            "classes": tags[-2:-1] or tags[:1],
            "tags": tags,
            "source": "maxroll",
            "found_date": now_str()[:10],
        })
        if len(out) >= BUILD_TOP_N:
            break
    return out


def pick_ninja_league(leagues):
    """挑現行主線軟核聯盟。poe.ninja 是新到舊排，但不能只取「第一個非 hardcore」——
    那樣會撿到 SSF/私人聯盟，賽季交替時也可能停在上一季。條件寫明：
    category 0（官方挑戰聯盟，排除 Standard 與私人聯盟）、status 0（進行中）、
    非 hardcore、leagueUrl 不以 ssf 結尾，且要有 statistics"""
    for l in leagues:
        if l.get("hardcore") or l.get("category") != 0 or l.get("status") != 0:
            continue
        if (l.get("leagueUrl") or "").lower().endswith("ssf"):
            continue
        if l.get("statistics"):
            return l
    return None


def scrape_poeninja():
    """官方未公開但穩定的端點：各聯盟前十升華占比（share of ladder）"""
    r = requests.get(NINJA_STATE_URL, headers={**UA, "Referer": NINJAA_SITE_URL}, timeout=30)
    r.raise_for_status()
    leagues = r.json().get("leagueBuilds") or []
    league = pick_ninja_league(leagues)
    if not league:
        raise ValueError("no active softcore league in build-index-state")
    log.info("poe.ninja league: %s (%d chars)", league.get("leagueName"), league.get("total") or 0)
    out = []
    league_url = (league.get("leagueUrl") or "").strip("/")
    for st in (league.get("statistics") or [])[:BUILD_TOP_N]:
        cls = (st.get("class") or "").strip()
        if not cls:
            continue
        # poe.ninja 官方連結格式：/poe2/builds/{leagueUrl}?class={Name}（空格以 + 連接）
        url = f"{NINJAA_SITE_URL}/{league_url}?class={cls.replace(' ', '+')}" if league_url else NINJAA_SITE_URL
        out.append({
            "id": md5_id(f"{league.get('leagueName')}/{cls}"),
            "rank": len(out) + 1,
            "title": cls,
            "share_pct": round(st.get("percentage", 0), 2),
            "trend": st.get("trend", 0),
            "league": league.get("leagueName"),
            "total_chars": league.get("total"),
            "url": url,
            "source": "poeninja",
            "found_date": now_str()[:10],
        })
    return out


def update_builds():
    steps = [
        ("builds_mobalytics", scrape_mobalytics),
        ("builds_maxroll", scrape_maxroll),
        ("builds_poeninja", scrape_poeninja),
    ]
    for name, fn in steps:
        try:
            items = fn()
        except Exception as e:
            log.error("%s failed: %s", name, e)
            continue
        if items:
            save_json(f"{name}.json", items)
            set_meta(name)
            log.info("%s: %d builds", name, len(items))
        else:
            log.warning("%s: parsed 0 items, keeping previous data", name)


# ---------------------------------------------------------------- YouTube

def yt_flat_search(query, n, sort_by_date=False, flat_limit=None):
    if sort_by_date:
        url = f"https://www.youtube.com/results?search_query={quote_plus(query)}&sp=CAI%3D"
    else:
        url = f"ytsearch{n}:{query}"
    opts = {"quiet": True, "no_warnings": True, "extract_flat": True, "skip_download": True, "socket_timeout": 30}
    if flat_limit:
        opts["playlist_items"] = f"1:{flat_limit}"
    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(url, download=False)
    out = []
    for e in info.get("entries") or []:
        if not isinstance(e, dict):
            continue
        vid = e.get("id")
        if not vid or len(vid) != 11:
            continue
        out.append({
            "video_id": vid,
            "title": e.get("title") or "",
            "channel": e.get("channel") or e.get("uploader") or "",
            "channel_id": e.get("channel_id") or "",
            "view_count": e.get("view_count"),
            "duration": e.get("duration"),
            "url": f"https://www.youtube.com/watch?v={vid}",
        })
    return out


YDL_FULL = {"quiet": True, "no_warnings": True, "skip_download": True, "socket_timeout": 30}


def yt_rss_latest(channel_id):
    """回傳 (video_id, title, published_date, views, channel_name)。
    channel_name 一併帶回，否則只出現在 RSS 的候選影片會沒有頻道名，前端顯示空白、也無法去重"""
    out = []
    try:
        r = requests.get(f"https://www.youtube.com/feeds/videos.xml?channel_id={channel_id}", headers=UA, timeout=15)
        r.raise_for_status()
        ns = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015",
              "m": "http://search.yahoo.com/mrss/"}
        root = ET.fromstring(r.content)
        chan = (root.findtext("a:author/a:name", "", ns) or "").strip()
        for e in root.findall("a:entry", ns):
            vid = e.findtext("yt:videoId", "", ns)
            title = (e.findtext("a:title", "", ns) or "").strip()
            pub = (e.findtext("a:published", "", ns) or "")[:10]
            views = e.find(".//m:statistics", ns)
            out.append((vid, title, pub, int(views.get("views")) if views is not None and views.get("views", "").isdigit() else None, chan))
    except Exception as e:
        log.warning("yt rss %s: %s", channel_id[:12], e)
    return out


def yt_full_info(vid):
    try:
        with yt_dlp.YoutubeDL(YDL_FULL) as ydl:
            info = ydl.extract_info(f"https://www.youtube.com/watch?v={vid}", download=False)
        ud = info.get("upload_date")
        date = f"{ud[:4]}-{ud[4:6]}-{ud[6:8]}" if ud else None
        vc = info.get("view_count")
        return date, vc if isinstance(vc, int) else None
    except Exception as e:
        log.warning("yt full %s: %s", vid, e)
        return None, None


def game_in_title(title):
    t = (title or "").lower().replace("path of exile", "poe").replace("流亡黯道", "poe")
    return any(w in t.replace(" ", "") or w in t for w in ("poe2", "poe 2"))


def within_cutoff(date_str, cutoff):
    try:
        return bool(date_str) and datetime.strptime(date_str, "%Y-%m-%d").date() >= cutoff
    except ValueError:
        return False


def dedupe_video_items(items):
    """同一頻道重複上傳／分段直播常出現完全同名的多支影片，前十名塞 3 份同一支很難看。
    以（頻道, 標題）去重，保留先出現的那支（呼叫端已排好序）"""
    out, seen = [], set()
    for it in items:
        k = ((it.get("channel") or "").strip().lower(), (it.get("title") or "").strip().lower())
        if k in seen:
            continue
        seen.add(k)
        out.append(it)
    return out


HOT_LOOKUP_BUDGET = 30


def resolve_dates_and_views(cands, rss_map, date_cache, budget=HOT_LOOKUP_BUDGET):
    """把候選的上傳日期／觀看數補齊：先吃免費來源（RSS、date_cache），
    只有兩者都沒有的才動用 yt_full_info（會打 YouTube，雲端 IP 容易被擋），且有次數上限。
    日期是熱門排序的第一順位條件，所以補日期的優先序放在觀看數高的候選"""
    for v in cands:
        info = rss_map.get(v["video_id"]) or {}
        if not v.get("date"):
            v["date"] = info.get("date") or date_cache.get(v["video_id"])
        if not isinstance(v.get("view_count"), int) and isinstance(info.get("views"), int):
            v["view_count"] = info["views"]
        if not v.get("channel") and info.get("channel"):
            v["channel"] = info["channel"]

    pending = [v for v in cands if not v.get("date") or not isinstance(v.get("view_count"), int)]
    pending.sort(key=lambda x: -(x.get("view_count") or 0))
    for v in pending[:budget]:
        date, views = yt_full_info(v["video_id"])
        time.sleep(0.4)
        if date:
            v["date"] = date
            date_cache[v["video_id"]] = date
        if isinstance(views, int):
            v["view_count"] = views
    return cands


def pick_hot_videos(pool, rss_map, keep, to_item, top_n, date_cache=None, hot_cutoff_days=HOT_CUTOFF_DAYS):
    """賽季遊戲的「熱門」不看全歷史觀看數：**時間先於觀看數**。
    先把候選的上傳日期補齊，取近 hot_cutoff_days 天內的依觀看數排序；
    窗內湊不滿 top_n 才用窗外（較舊）的依觀看數遞補，窗內候選一律優先，
    不因窗外某支觀看數更高就插隊。日期查不到的排最後，只在真的湊不滿時才用。"""
    date_cache = date_cache if date_cache is not None else {}
    cutoff = (datetime.now(timezone.utc) - timedelta(days=hot_cutoff_days)).date()
    chan_of = {v["video_id"]: v["channel"] for v in pool}
    cands = {v["video_id"]: dict(v) for v in pool}
    # 頻道 RSS 近期上傳也列入候選，避免搜尋結果偏舊時樣本不足
    for vid, info in rss_map.items():
        if vid in cands:
            continue
        if not (within_cutoff(info["date"], cutoff) and keep(info["title"]) and game_in_title(info["title"])):
            continue
        cands[vid] = {"video_id": vid, "title": info["title"],
                      "channel": chan_of.get(vid) or info.get("channel") or "",
                      "url": f"https://www.youtube.com/watch?v={vid}", "view_count": info["views"],
                      "date": info["date"]}

    resolve_dates_and_views(list(cands.values()), rss_map, date_cache)

    by_views = sorted(cands.values(), key=lambda x: -(x["view_count"] or 0))
    recent = [v for v in by_views if within_cutoff(v.get("date"), cutoff)]
    older = [v for v in by_views if v.get("date") and not within_cutoff(v["date"], cutoff)]
    undated = [v for v in by_views if not v.get("date")]

    picked = dedupe_video_items(recent)[:top_n]
    if len(picked) < top_n:
        picked = dedupe_video_items(picked + older + undated)[:top_n]
    return [to_item(v, v.get("date"), v["view_count"]) for v in picked]


def pick_new_videos(pool, rss_map, keep, to_item, top_n):
    """取候選池裡最近上傳的 top_n 部影片：一律依上傳日期新到舊排序；
    近期候選不足 top_n 時，用較舊的候選遞補湊滿——語意是「目前最新的 top_n 部」，
    不因某個時間窗內剛好樣本不足就讓 tab 顯示的部數縮水。"""
    chan_of = {v["video_id"]: v["channel"] for v in pool}
    cands = {}
    for vid, info in rss_map.items():
        if not (keep(info["title"]) and game_in_title(info["title"])):
            continue
        try:
            datetime.strptime(info["date"], "%Y-%m-%d")
        except (ValueError, TypeError):
            continue
        cands[vid] = to_item({"video_id": vid, "title": info["title"],
                              "channel": chan_of.get(vid) or info.get("channel") or "",
                              "url": f"https://www.youtube.com/watch?v={vid}"}, info["date"], info["views"])

    items = dedupe_video_items(sorted(cands.values(), key=lambda x: x["date"] or "", reverse=True))[:top_n]
    if len(items) >= top_n:
        return items

    log.warning("videos new: rss candidates only %d (<%d), falling back to full-extract scan to backfill",
                len(items), top_n)
    seen = {it["video_id"] for it in items}
    extra, scanned = [], 0
    for v in pool:
        if v["video_id"] in seen:
            continue
        if len(items) + len(extra) >= top_n or scanned >= 40:
            break
        scanned += 1
        date, vc = yt_full_info(v["video_id"])
        time.sleep(0.4)
        if date:
            extra.append(to_item(v, date, vc))
            seen.add(v["video_id"])
    return dedupe_video_items(sorted(items + extra, key=lambda x: x["date"] or "", reverse=True))[:top_n]


def collect_videos(lang, date_cache):
    if lang == "zh":
        hot_queries, new_queries = ["POE2 攻略", "流亡黯道2 配裝"], ["POE2 攻略"]

        def keep(title):
            return has_cjk(title) and not KANA_RE.search(title)
    elif lang == "ja":
        hot_queries, new_queries = ["PoE2 ビルド", "POE2 攻略"], ["PoE2 ビルド"]

        def keep(title):
            return bool(KANA_RE.search(title))
    else:
        hot_queries, new_queries = ["PoE2 build guide", "Path of Exile 2 build"], ["Path of Exile 2 build"]

        def keep(title):
            return not has_cjk(title)

    # 熱門池同時吃「相關度」與「上傳時間」兩種排序：只用相關度的話，
    # YouTube 會一直回 2024 上市期那批高觀看數老片，近 30 天的新片根本進不了候選池
    pool_hot = []
    seen = set()
    for q in hot_queries:
        for v in yt_flat_search(q, 25):
            k = v["video_id"]
            if k in seen:
                continue
            seen.add(k)
            if not keep(v["title"]):
                continue
            pool_hot.append(v)
    for q in hot_queries:
        for v in yt_flat_search(q, 25, sort_by_date=True, flat_limit=50):
            k = v["video_id"]
            if k in seen:
                continue
            seen.add(k)
            if not keep(v["title"]):
                continue
            pool_hot.append(v)

    def to_item(v, date, vc):
        return {
            "video_id": v["video_id"],
            "title": v["title"],
            "channel": v["channel"],
            "url": v["url"],
            "views": vc,
            "date": date,
            "lang": lang,
        }

    pool_new = []
    seen2 = set()
    for q in new_queries:
        for v in yt_flat_search(q, 25, sort_by_date=True, flat_limit=NEW_FLAT_LIMIT):
            k = v["video_id"]
            if k in seen2:
                continue
            seen2.add(k)
            if not keep(v["title"]):
                continue
            pool_new.append(v)

    chans = []
    for v in sorted(pool_hot, key=lambda x: -(x.get("view_count") or 0)):
        cid = v.get("channel_id")
        if cid and cid not in chans:
            chans.append(cid)
    for v in pool_new:
        cid = v.get("channel_id")
        if cid and cid not in chans:
            chans.append(cid)
    rss_map = {}
    for cid in chans[:RSS_CHANNEL_CAP]:
        for vid, title, pub, views, chan in yt_rss_latest(cid):
            if pub and len(pub) == 10:
                rss_map[vid] = {"title": title, "date": pub, "views": views, "channel": chan}
        time.sleep(0.3)
    log.info("videos [%s]: %d channels rss -> %d videos", lang, min(len(chans), RSS_CHANNEL_CAP), len(rss_map))
    # RSS 全空代表 YouTube 擋下請求，不把無日期老片遞補成新快照。
    if not rss_map:
        log.warning("videos [%s]: RSS 0 部，視為 YouTube 擋下，hot/new 一律回空 list 讓 update_videos 保留前一日資料", lang)
        return [], []

    hot = pick_hot_videos(pool_hot, rss_map, keep, to_item, 10, date_cache)
    cutoff = (datetime.now(timezone.utc) - timedelta(days=HOT_CUTOFF_DAYS)).date()
    fresh = sum(1 for it in hot if within_cutoff(it["date"], cutoff))
    log.info("videos hot [%s]: %d picked, %d within %dd", lang, len(hot), fresh, HOT_CUTOFF_DAYS)
    if fresh < len(hot):
        log.warning("videos hot [%s]: only %d/%d within %dd, backfilled with older",
                    lang, fresh, len(hot), HOT_CUTOFF_DAYS)

    log.info("videos new [%s]: %d candidates", lang, len(pool_new))
    new = pick_new_videos(pool_new, rss_map, keep, to_item, 10)
    log.info("videos new [%s]: %d picked", lang, len(new))

    return hot, new


def update_videos():
    cache = load_json("video_dates.json", {})
    for lang in ("zh", "en", "ja"):
        hot, new = collect_videos(lang, cache)
        for it in [*hot, *new]:
            vid = it["video_id"]
            if it["date"]:
                cache[vid] = it["date"]
            elif vid in cache:
                it["date"] = cache[vid]
        for category, items in (("hot", hot), ("new", new)):
            name = f"videos_{category}_{lang}"
            if items:
                save_json(f"{name}.json", items)
                set_meta(name)
                log.info("%s: %d videos", name, len(items))
            else:
                log.warning("%s: parsed 0 items, keeping previous data", name)
    save_json("video_dates.json", cache)


# ---------------------------------------------------------------- 巴哈姆特

BAHA_URL = "https://forum.gamer.com.tw/B.php?bsn=82273"
BAHA_BASE = "https://forum.gamer.com.tw/"


def parse_baha_rows(html):
    soup = BeautifulSoup(html, "html.parser")
    items = []
    for row in soup.select("tr.b-list__row"):
        if row.select_one(".b-list__summary__mark"):
            continue
        main_link = row.select_one("td.b-list__main > a[href*='C.php']")
        if not main_link:
            continue
        title_el = row.select_one(".b-list__main__title")
        brief = row.select_one(".b-list__brief")
        num_el = row.select_one(".b-list__count__number span")
        author_el = row.select_one(".b-list__count__user a")
        time_el = row.select_one(".b-list__time__edittime a")
        items.append({
            "title": title_el.get_text(" ", strip=True) if title_el else "",
            "url": urljoin(BAHA_BASE, main_link.get("href", "")),
            "author": author_el.get_text(strip=True) if author_el else "",
            "replies": num_el.get_text(strip=True) if num_el else "",
            "time": time_el.get_text(strip=True) if time_el else "",
            "snippet": brief.get_text(" ", strip=True)[:200] if brief else "",
        })
    return items


def update_bahamut():
    items = []
    try:
        r = requests.get(BAHA_URL, headers=UA, timeout=20)
        r.raise_for_status()
        rows = parse_baha_rows(r.text)
        seen = set()
        for it in rows:
            k = norm_url(it["url"])
            if k in seen:
                continue
            seen.add(k)
            it["id"] = md5_id(k)
            it["source"] = "forum.gamer.com.tw"
            it["found_date"] = now_str()[:10]
            items.append(it)
            if len(items) >= 10:
                break
    except Exception as e:
        log.error("bahamut failed: %s", e)
    if items:
        save_json("bahamut.json", items)
        set_meta("bahamut")
        log.info("bahamut: %d topics", len(items))
    else:
        log.warning("bahamut: no items parsed, keeping previous data")


# ---------------------------------------------------------------- 攻略錦集（每日熱門問答）
# 機器人全自動：抓巴哈提問串 + Reddit 熱門文當候選，交 GitHub Models（免費，
# workflow 需 permissions: models: read 並把 GITHUB_TOKEN 傳進來）挑 20 題、
# 分類、寫繁中問答，append 到 data/faq.json 累積保留。沒有 token 就跳過不報錯。

FAQ_CATEGORIES = ("新手入門", "BD配裝", "終局地圖", "通貨交易", "Boss機制", "系統機制")
FAQ_DAILY = 20
FAQ_MODEL = os.environ.get("FAQ_MODEL", "openai/gpt-4o-mini")
QUESTION_HINTS = ("【問題】", "請益", "請問", "?", "？", "怎麼", "如何", "為什麼", "哪裡", "求解", "求助")


def faq_candidates():
    cands, filler = [], []
    for page in (1, 2, 3, 4, 5):
        try:
            r = requests.get(BAHA_URL, params={"page": page}, headers=UA, timeout=20)
            r.raise_for_status()
            for it in parse_baha_rows(r.text):
                entry = {"title": it["title"], "url": it["url"],
                         "replies": it["replies"], "snippet": it["snippet"]}
                if any(h in it["title"] for h in QUESTION_HINTS):
                    cands.append(entry)
                else:
                    filler.append(entry)
        except Exception as e:
            log.warning("faq bahamut page %d failed: %s", page, e)
    try:
        r = requests.get("https://www.reddit.com/r/PathOfExile2/hot.json",
                         params={"limit": 50}, headers=UA, timeout=20)
        r.raise_for_status()
        for child in r.json()["data"]["children"]:
            d = child["data"]
            if d.get("stickied"):
                continue
            cands.append({"title": d["title"], "url": "https://www.reddit.com" + d["permalink"],
                          "replies": str(d.get("num_comments", "")),
                          "snippet": (d.get("selftext") or "")[:200]})
    except Exception as e:
        log.warning("faq reddit failed: %s", e)
    seen, out = set(), []
    for c in cands:
        k = norm_url(c["url"])
        if k in seen:
            continue
        seen.add(k)
        out.append(c)
    def replies_n(c):
        try:
            return int(re.sub(r"\D", "", c["replies"] or "0") or 0)
        except ValueError:
            return 0
    if not out and not filler:
        # 巴哈/Reddit 當下抓不到時，退用站上既有巴哈資料當候選
        for it in load_json("bahamut.json", []):
            filler.append({"title": it.get("title", ""), "url": it.get("url", ""),
                           "replies": it.get("replies", ""), "snippet": it.get("snippet", "")})
    out.sort(key=replies_n, reverse=True)
    if len(out) < FAQ_DAILY:  # 提問串不足時用高回覆討論串補，模型再挑可問答化的
        have = {norm_url(c["url"]) for c in out}
        extra = [c for c in filler if norm_url(c["url"]) not in have]
        extra.sort(key=replies_n, reverse=True)
        out += extra[:FAQ_DAILY - len(out)]
    log.info("faq: %d candidates", len(out))
    return out[:60]


def model_json(token, prompt):
    """呼叫 GitHub Models 並解析 JSON 回傳；解析失敗自動重試一次。"""
    last_err = None
    for attempt in (1, 2):
        r = requests.post(
            "https://models.github.ai/inference/chat/completions",
            headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
            json={"model": FAQ_MODEL,
                  "messages": [{"role": "user", "content": prompt}],
                  "response_format": {"type": "json_object"},
                  "max_tokens": 8000},
            timeout=180,
        )
        if r.status_code != 200:
            raise ValueError(f"models http {r.status_code} body={r.text[:300]!r}")
        try:
            payload = r.json()
        except Exception:
            raise ValueError(f"models non-json http {r.status_code} body={r.text[:300]!r}")
        choice = (payload.get("choices") or [{}])[0]
        content = ((choice.get("message") or {}).get("content") or "").strip()
        text = re.sub(r"^```(?:json)?\s*|\s*```$", "", content)
        try:
            return json.loads(text)
        except Exception:
            i, j = text.find("{"), text.rfind("}")
            if i >= 0 and j > i:
                try:
                    return json.loads(text[i:j + 1])
                except Exception as e:
                    last_err = ValueError(
                        f"{e} finish={choice.get('finish_reason')} len={len(content)} "
                        f"head={content[:200]!r} tail={content[-200:]!r}")
            else:
                last_err = ValueError(
                    f"empty/non-json content finish={choice.get('finish_reason')} "
                    f"len={len(content)} head={content[:200]!r} tail={content[-200:]!r}")
        log.warning("model_json attempt %d parse failed: %s", attempt, last_err)
    raise last_err


def faq_status(stage, detail=""):
    try:
        save_json("faq_status.json", {"at": now_str(), "stage": stage, "detail": str(detail)[:500]})
    except Exception:
        pass


def update_faq():
    token = os.environ.get("GITHUB_TOKEN", "")
    if not token:
        log.warning("faq: no GITHUB_TOKEN, skipping (workflow needs models: read)")
        faq_status("no_token")
        return
    faq_path = DATA / "faq.json"
    existing = []
    if faq_path.exists():
        existing = json.loads(faq_path.read_text(encoding="utf-8")).get("items", [])
    today = now_str()[:10]
    if any(i.get("date") == today for i in existing):
        log.info("faq: already collected today, skipping")
        faq_status("already_today", f"existing={len(existing)}")
        return
    cands = faq_candidates()
    if len(cands) < 5:
        log.warning("faq: only %d candidates, skipping", len(cands))
        faq_status("few_candidates", f"candidates={len(cands)}")
        return
    pick_n = min(FAQ_DAILY, len(cands))
    done_questions = [i["question"] for i in existing][-200:]
    prompt = (
        "你是《流亡黯道2》(Path of Exile 2) 攻略站編輯。以下是今天巴哈姆特與 Reddit 上"
        "玩家提問的候選串（標題、回覆數、摘要、URL）。\n"
        f"請挑出 {pick_n} 個最多人問、最具普遍性的問題，整理成繁體中文問答。規則：\n"
        "1. 問題改寫成清楚的繁中問句；答案 2-4 句純文字，具體正確，不確定機制就換一題，"
        "不要編造。譯名以《流亡編年史2》官方繁中為準。\n"
        f"2. 分類只能用：{' / '.join(FAQ_CATEGORIES)}，盡量分散。\n"
        "3. sources 只能用候選串裡實際出現的 URL，不要自己編網址。\n"
        "4. 不要和這些已收錄問題重複：" + json.dumps(done_questions, ensure_ascii=False) + "\n"
        "5. 每題同時附英文版 question_en 與 answer_en（自然英文，術語用 PoE2 英文原名）。\n"
        "6. 只輸出 JSON，格式：{\"items\": [{\"category\": \"...\", \"question\": \"...\", \"answer\": \"...\", \"question_en\": \"...\", \"answer_en\": \"...\", "
        "\"sources\": [{\"title\": \"...\", \"url\": \"...\"}]}]}\n\n"
        "候選串：\n" + json.dumps(cands, ensure_ascii=False)
    )
    try:
        picked = model_json(token, prompt).get("items", [])
    except Exception as e:
        log.warning("faq model failed: %s", e)
        faq_status("model_error", e)
        return
    cand_urls = {norm_url(c["url"]) for c in cands}
    done_set = set(done_questions)
    new_items = []
    for it in picked:
        q = (it.get("question") or "").strip()
        a = (it.get("answer") or "").strip()
        cat = it.get("category")
        sources = [src for src in (it.get("sources") or [])
                   if norm_url(src.get("url", "")) in cand_urls]
        if not q or not a or cat not in FAQ_CATEGORIES or not sources or q in done_set:
            continue
        new_items.append({
            "id": f"{today}-{len(new_items) + 1:02d}",
            "date": today,
            "category": cat,
            "question": q,
            "answer": a,
            "question_en": (it.get("question_en") or "").strip(),
            "answer_en": (it.get("answer_en") or "").strip(),
            "sources": [{"title": src.get("title") or "來源", "url": src["url"]} for src in sources[:2]],
        })
        if len(new_items) >= FAQ_DAILY:
            break
    if not new_items:
        log.warning("faq: model returned no usable items, keeping previous data")
        faq_status("no_usable_items", f"candidates={len(cands)} picked={len(picked)}")
        return
    save_json("faq.json", {"items": existing + new_items})
    set_meta("faq")
    faq_status("ok", f"added={len(new_items)} candidates={len(cands)}")
    log.info("faq: +%d -> total %d", len(new_items), len(existing) + len(new_items))

# ---------------------------------------------------------------- 賽季介紹
# 機器人自動偵測新賽季：每日抓 poe.ninja 現行聯盟名（build-index-state，
# 同 scrape_poeninja 的 endpoint 與挑選邏輯），不在 data/seasons.json 就產生
# 中英介紹初版（provisional）；7 天後再產生完整版覆蓋該條目（final），
# 之後不再動。舊賽季永不覆寫。無 token / 偵測或模型失敗只 log 跳過。

SEASON_FINAL_AFTER_DAYS = 7


def season_action(seasons, current_name, today):
    """純判斷（可本機測試）：回傳 ("new"|"finalize"|"skip", 條目或 None)。
    today 為 YYYY-MM-DD。"""
    if not current_name:
        return ("skip", None)
    cur = current_name.strip().lower()
    for it in seasons:
        names = {(it.get("name_en") or "").strip().lower(),
                 (it.get("name_zh") or "").strip().lower()}
        if cur in names:
            if it.get("status") == "provisional":
                try:
                    born = datetime.strptime(it.get("start_date") or it.get("updated_at") or today, "%Y-%m-%d")
                    now = datetime.strptime(today, "%Y-%m-%d")
                except ValueError:
                    return ("skip", it)
                if (now - born).days >= SEASON_FINAL_AFTER_DAYS:
                    return ("finalize", it)
            return ("skip", it)
    return ("new", None)


def current_league_name():
    r = requests.get(NINJA_STATE_URL, headers={**UA, "Referer": NINJAA_SITE_URL}, timeout=30)
    r.raise_for_status()
    league = pick_ninja_league(r.json().get("leagueBuilds") or [])
    return (league or {}).get("leagueName")


def season_candidates(name):
    """官方新聞 + 巴哈賽季串 + Reddit 熱門，標題含賽季名或賽季關鍵字。"""
    cands = []
    keys = [w.lower() for w in re.split(r"\s+", name or "") if len(w) > 2]
    def hit(title):
        t = (title or "").lower()
        return any(k in t for k in keys) or any(k in title for k in ("賽季", "聯盟", "新版本"))
    try:
        r = requests.get("https://pathofexile2.com/news", headers=UA, timeout=20)
        r.raise_for_status()
        for href, title in re.findall(r'href="(/news/[^"]+)"[^>]*>([^<]{4,120})<', r.text):
            if hit(title):
                cands.append({"title": title.strip(), "url": "https://pathofexile2.com" + href,
                              "snippet": "official news"})
    except Exception as e:
        log.warning("seasons official news failed: %s", e)
    for page in (1, 2):
        try:
            r = requests.get(BAHA_URL, params={"page": page}, headers=UA, timeout=20)
            r.raise_for_status()
            for it in parse_baha_rows(r.text):
                if hit(it["title"]):
                    cands.append({"title": it["title"], "url": it["url"], "snippet": it["snippet"]})
        except Exception as e:
            log.warning("seasons bahamut page %d failed: %s", page, e)
    try:
        r = requests.get("https://www.reddit.com/r/PathOfExile2/hot.json",
                         params={"limit": 50}, headers=UA, timeout=20)
        r.raise_for_status()
        for child in r.json()["data"]["children"]:
            d = child["data"]
            if not d.get("stickied") and hit(d["title"]):
                cands.append({"title": d["title"],
                              "url": "https://www.reddit.com" + d["permalink"],
                              "snippet": (d.get("selftext") or "")[:200]})
    except Exception as e:
        log.warning("seasons reddit failed: %s", e)
    seen, out = set(), []
    for c in cands:
        k = norm_url(c["url"])
        if k not in seen:
            seen.add(k); out.append(c)
    return out[:40]


def generate_season_intro(token, name, today, final):
    cands = season_candidates(name)
    if not cands:
        log.warning("seasons: no candidates for %s, skipping", name)
        return None
    stage = "完整版（賽季已上線一週，整理實際內容）" if final else "初版（賽季剛開，依公開資訊整理）"
    prompt = (
        "你是《流亡黯道2》(Path of Exile 2) 攻略站編輯。現行新賽季聯盟名為「" + name + "」，"
        "請依以下候選來源寫賽季介紹" + stage + "。規則：\n"
        "1. 中英雙版：intro_zh 繁體中文 2-3 段（段落間空行，重點可用「- 」清單行），"
        "intro_en 英文對應。內容含核心機制、新增職業/升華、終局變化、重點整理。\n"
        "2. 不確定就寫概括，不要編造機制、日期或專有名詞；中文譯名以《流亡編年史2》"
        "官方繁中為準，不確定保留英文。name_zh 不確定就填英文名。\n"
        "3. version 填版本號（如 1.1），不確定填空字串。sources 只能用候選來源裡"
        "實際出現的 URL（最多 4 個），不要自己編網址。\n"
        "4. 只輸出 JSON：{\"name_zh\": \"...\", \"version\": \"...\", "
        "\"intro_zh\": \"...\", \"intro_en\": \"...\", "
        "\"sources\": [{\"title\": \"...\", \"url\": \"...\"}]}\n\n"
        "候選來源：\n" + json.dumps(cands, ensure_ascii=False)
    )
    got = model_json(token, prompt)
    cand_urls = {norm_url(c["url"]) for c in cands}
    sources = [src for src in (got.get("sources") or [])
               if norm_url(src.get("url", "")) in cand_urls][:4]
    if not (got.get("intro_zh") or "").strip() or not (got.get("intro_en") or "").strip() or not sources:
        log.warning("seasons: model output unusable for %s", name)
        return None
    return {
        "id": re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-"),
        "name_en": name,
        "name_zh": (got.get("name_zh") or name).strip(),
        "version": (got.get("version") or "").strip(),
        "start_date": today,
        "end_date": None,
        "intro_zh": got["intro_zh"].strip(),
        "intro_en": got["intro_en"].strip(),
        "sources": [{"title": src.get("title") or "來源", "url": src["url"]} for src in sources],
        "status": "final" if final else "provisional",
        "updated_at": today,
    }


def update_seasons():
    token = os.environ.get("GITHUB_TOKEN", "")
    if not token:
        log.warning("seasons: no GITHUB_TOKEN, skipping (workflow needs models: read)")
        return
    path = DATA / "seasons.json"
    seasons = []
    if path.exists():
        seasons = json.loads(path.read_text(encoding="utf-8")).get("seasons", [])
    today = now_str()[:10]
    try:
        current = current_league_name()
    except Exception as e:
        log.warning("seasons: league detection failed: %s", e)
        return
    action, entry = season_action(seasons, current, today)
    log.info("seasons: current=%s action=%s", current, action)
    if action == "skip":
        return
    try:
        fresh = generate_season_intro(token, current, today, final=(action == "finalize"))
    except Exception as e:
        log.warning("seasons: generation failed: %s", e)
        return
    if not fresh:
        return
    if action == "finalize" and entry is not None:
        fresh["id"] = entry.get("id") or fresh["id"]
        fresh["start_date"] = entry.get("start_date") or fresh["start_date"]
        seasons = [fresh if it is entry else it for it in seasons]
    else:
        for it in seasons:  # 新賽季開了，舊的進行中條目補 end_date
            if it.get("end_date") is None:
                it["end_date"] = today
        seasons.append(fresh)
    seasons.sort(key=lambda it: it.get("start_date") or "")
    save_json("seasons.json", {"seasons": seasons})
    set_meta("seasons")
    log.info("seasons: %s %s -> total %d", action, current, len(seasons))


# ---------------------------------------------------------------- X 推文

def snowflake_date(tid):
    ts = (int(tid) >> 22) + 1288834974657
    return datetime.fromtimestamp(ts / 1000, tz=timezone.utc).strftime("%Y-%m-%d")


def x_timeline(screen_name):
    try:
        r = requests.get(SYND_URL.format(screen_name), headers=UA, timeout=20)
        r.raise_for_status()
        data = json.loads(r.text.split(SYND_MARKER, 1)[1].split("</script>", 1)[0])
        entries = data["props"]["pageProps"]["timeline"]["entries"]
        out = []
        for e in entries:
            tw = e.get("content", {}).get("tweet", {})
            tid = tw.get("id_str") or ""
            text = (tw.get("full_text") or "").strip()
            likes = tw.get("favorite_count")
            if not tid or not text:
                continue
            out.append({
                "tid": tid,
                "author": screen_name,
                "author_name": (tw.get("user", {}) or {}).get("name") or "",
                "text": text,
                "likes": likes if isinstance(likes, int) else None,
                "date": snowflake_date(tid),
            })
        return out
    except Exception as e:
        log.warning("x timeline %s: %s", screen_name, e)
        return []


def tweet_item(t):
    url = f"https://x.com/{t['author']}/status/{t['tid']}"
    text = t.get("text") or ""
    return {
        "id": md5_id(url),
        "tid": t["tid"],
        "url": url,
        "author": t["author"],
        "author_name": t.get("author_name") or "",
        "text": text,
        "date": t.get("date") or snowflake_date(t["tid"]),
        "likes": t.get("likes"),
        "lang": detect_lang(text),
    }


def update_tweets():
    pool = {}
    for lang in ("zh", "en", "ja"):
        for it in load_json(f"tweets_{lang}.json", []):
            if isinstance(it.get("tid"), str) and it["tid"].isdigit():
                pool[it["tid"]] = it

    added = 0

    def merge(t):
        nonlocal added
        if t["tid"] not in pool:
            added += 1
        pool[t["tid"]] = tweet_item(t)

    with DDGS() as d:
        for qkey, (q, region) in X_SEARCH_QUERIES.items():
            try:
                results = list(d.text(q, region=region, max_results=20))
            except Exception as e:
                log.warning("ddgs x %s %s: %s", qkey, q, e)
                continue
            for r in results:
                m = STATUS_RE.search(r.get("href") or "")
                if not m:
                    continue
                title = html_lib.unescape((r.get("title") or "").strip())
                body = html_lib.unescape((r.get("body") or "").strip())
                if not game_in_title(title + " " + body):
                    continue
                disp, _, rest = title.partition(" on X:")
                text = rest.strip()
                if text.endswith("/ X"):
                    text = text[:-3].strip()
                if len(text) >= 2 and text.startswith('"') and text.endswith('"'):
                    text = text[1:-1].strip()
                if not text:
                    text = body
                text = clean_tweet_text(text)
                if not text:
                    continue
                merge({"tid": m.group(2), "author": m.group(1).lower(),
                       "author_name": disp.strip(), "text": text})
            time.sleep(1.5)

    for sn in X_OFFICIAL_ACCOUNTS:
        for t in x_timeline(sn):
            if game_in_title(t["text"]):
                merge(t)

    buckets = {"zh": [], "en": [], "ja": []}
    for it in pool.values():
        lang = it.get("lang") if it.get("lang") in buckets else detect_lang(it["text"])
        buckets[lang].append(it)
    total = {}
    for lang, items in buckets.items():
        items.sort(key=lambda x: ((x.get("date") or ""), (x.get("likes") or 0)), reverse=True)
        items = items[:TWEET_CAP]
        total[lang] = len(items)
        save_json(f"tweets_{lang}.json", items)
    set_meta("tweets")
    log.info("tweets: +%d -> zh=%d en=%d ja=%d", added, total["zh"], total["en"], total["ja"])


def main():
    started = time.time()
    log.info("=" * 50)
    steps = [
        ("builds", update_builds),
        ("videos", update_videos),
        ("bahamut", update_bahamut),
        ("faq", update_faq),
        ("seasons", update_seasons),
        ("tweets", update_tweets),
    ]
    failures = []
    for name, fn in steps:
        try:
            fn()
        except Exception as e:
            log.exception("%s crashed: %s", name, e)
            failures.append(name)
    set_meta("_last_run")
    log.info("done in %.1fs%s", time.time() - started, f" | FAILED: {failures}" if failures else "")


if __name__ == "__main__":
    main()
