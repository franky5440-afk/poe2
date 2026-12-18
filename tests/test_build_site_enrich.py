#!/usr/bin/env python3
"""build_site.enrich 正規化測試（2026-12-18 重構 T2/T5/T6）。

跑法：python3 tests/test_build_site_enrich.py
"""
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from build_site import enrich, video_labels  # noqa: E402

TODAY = date(2026, 12, 18)


def fixture():
    return {
        "builds_mobalytics": [{
            "id": "m1", "title": "Cyclone Duelist", "url": "https://x/m1",
            "author": "A", "updated": "Dec 17, 2026", "patch": "1.0 CoW",
            "classes": ["Master at Arms"], "tags": ["Starter", "End Game"],
            "source": "mobalytics", "rank": 1,
        }],
        "builds_maxroll": [{
            "id": "x1", "title": "Minion Guide", "url": "https://x/x1",
            "author": "B", "updated": "November 8, 2026",
            "patch": "The Forbidden Rites 0.5.5",
            "classes": ["Sorceress"],
            "tags": ["Endgame", "Leveling", "Sorceress", "Disciple of Varashta"],
            "source": "maxroll", "rank": 1,
        }],
        "builds_poeninja": [{
            "id": "n1", "title": "Master at Arms", "url": "https://x/n1",
            "share_pct": 22.18, "trend": 1, "league": "Conquerors of Wraeclast",
            "total_chars": 123954, "source": "poeninja", "rank": 1,
            "found_date": "2026-12-18",
        }],
        "videos_hot_zh": [{"title": "決鬥者開荒實測", "video_id": "v1"}],
        "meta": {},
    }


def main():
    d = enrich(fixture(), today=TODAY)
    assert len(d["builds_all"]) == 3
    m, x, n = d["builds_all"]
    # Mobalytics：升華在 classes，基礎職業由對照表補
    assert (m["class_name"], m["ascendancy"]) == ("Duelist", "Master at Arms"), m
    assert m["stage"] == ["endgame", "starter"]
    assert m["is_current_patch"] is True and m["updated_days_ago"] == 1
    assert m["share_pct"] == 22.18 and m["trend"] == 1  # 同升華 poe.ninja 占比
    # Maxroll：升華在 tags，舊 patch 標記
    assert (x["class_name"], x["ascendancy"]) == ("Sorceress", "Disciple of Varashta"), x
    assert x["is_current_patch"] is False and x["updated_days_ago"] == 40
    assert x["share_pct"] is None
    # poe.ninja：永遠當季
    assert n["is_current_patch"] is True and n["patch"] == "Conquerors of Wraeclast"
    # 跨來源對照：Master at Arms 出現 2 次（mobalytics + poeninja）
    stats = {s["ascendancy"]: s for s in d["ascendancy_stats"]}
    assert stats["Master at Arms"]["count"] == 2
    assert stats["Master at Arms"]["share_pct"] == 22.18
    assert stats["Disciple of Varashta"]["count"] == 1
    # 影片標籤
    assert d["videos_hot_zh"][0]["labels"] == ["實測", "開荒"]
    assert video_labels("12 Best Starter Builds") == ["開荒"]
    assert video_labels("リーグ開始ティアリスト") == ["開荒"]
    assert video_labels("普通影片標題") == []
    print("test_build_site_enrich: all passed")


if __name__ == "__main__":
    main()
