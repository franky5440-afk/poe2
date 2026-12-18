#!/usr/bin/env python3
"""彙整 data/*.json → site/ 靜態站，並在 build 階段做 BD 資料正規化。

正規化（T2/T5/T6）只發生在產出的 site.json，不回寫 data/ 原始快照：
- builds_all：三來源合併，每筆加 stage / class_name / ascendancy /
  updated_days_ago / is_current_patch / share_pct / trend
- ascendancy_stats：升華跨來源出現次數 + poe.ninja 占比
- 影片加 labels（標題關鍵字標籤）
app.py 本機版 import enrich() 共用同一套邏輯。
"""
import json
import re
import shutil
from collections import Counter
from datetime import date, datetime
from pathlib import Path

BASE = Path(__file__).resolve().parent
DATA = BASE / "data"
SITE = BASE / "site"

SECTIONS = [
    "builds_mobalytics", "builds_maxroll", "builds_poeninja",
    "videos_hot_zh", "videos_hot_en", "videos_hot_ja",
    "videos_new_zh", "videos_new_en", "videos_new_ja",
    "bahamut",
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
    out["ascendancy"] = ascendancy
    out["class_name"] = class_name
    out["stage"] = sorted({STAGE_TAGS[t.lower()] for t in tags if t.lower() in STAGE_TAGS})
    updated = parse_date(b.get("updated")) or parse_date(b.get("found_date"))
    out["updated_days_ago"] = (today - updated).days if updated else None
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
        {"ascendancy": asc, "class_name": ASCENDANCY_CLASS.get(asc),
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


def main():
    merged = {}
    for name in SECTIONS:
        p = DATA / f"{name}.json"
        merged[name] = json.loads(p.read_text(encoding="utf-8")) if p.exists() else ([] if name != "meta" else {})
    enrich(merged)

    if SITE.exists():
        shutil.rmtree(SITE)
    (SITE / "data").mkdir(parents=True)
    payload = json.dumps(merged, ensure_ascii=False)
    (DATA / "site.json").write_text(payload, encoding="utf-8")
    (SITE / "data" / "site.json").write_text(payload, encoding="utf-8")
    shutil.copy(BASE / "templates" / "index.html", SITE / "index.html")
    shutil.copytree(BASE / "static", SITE / "static")
    print(f"site built: {len(merged['builds_all'])} builds, "
          f"{sum(len(merged[k]) for k in merged if k.startswith('videos_'))} videos")


if __name__ == "__main__":
    main()
