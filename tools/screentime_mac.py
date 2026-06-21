#!/usr/bin/env python3
"""
screentime_mac.py — export daily Screen Time totals from the local macOS
Screen Time database into JSON that Lumen's Import view understands.

macOS keeps app-usage events in a per-user SQLite DB (knowledgeC.db). With
Screen Time syncing on, your iPhone usage lands there too, so this is the
closest thing to a real Screen Time export.

USAGE
    python3 tools/screentime_mac.py            # last 45 days → stdout
    python3 tools/screentime_mac.py --days 90 > screentime.json
    python3 tools/screentime_mac.py --social com.burbn.instagram com.zhiliaoapp.musically com.google.ios.youtube

Then open Lumen → Import → Screen Time → "Import JSON / CSV" and pick the file.

REQUIREMENTS / CAVEATS
  * Grant your terminal **Full Disk Access** (System Settings → Privacy &
    Security → Full Disk Access) — the DB is otherwise unreadable.
  * The knowledgeC schema shifts between macOS versions; this targets the
    /app/usage and /app/inFocus streams present on recent releases and degrades
    gracefully (a missing stream just yields zeros for that field).
  * "pickups" here approximates iOS's metric using distinct app-focus sessions;
    treat it as directional, not exact.
  * Output unit: screen_hours (float), pickups (int), social_minutes (int).
"""
from __future__ import annotations

import argparse
import json
import os
import sqlite3
import sys
from datetime import datetime, timedelta, timezone

DB = os.path.expanduser("~/Library/Application Support/Knowledge/knowledgeC.db")

# Apple stores timestamps as seconds since 2001-01-01 UTC (Cocoa epoch).
COCOA_EPOCH = datetime(2001, 1, 1, tzinfo=timezone.utc)

# Reasonable default "social / entertainment" bundle ids.
DEFAULT_SOCIAL = {
    "com.burbn.instagram",
    "com.zhiliaoapp.musically",      # TikTok
    "com.google.ios.youtube",
    "com.atebits.Tweetie2",          # X / Twitter
    "com.facebook.Facebook",
    "com.toyopagroup.picaboo",       # Snapchat
    "com.reddit.Reddit",
    "com.netflix.Netflix",
    "com.hammerandchisel.discord",
}


def cocoa_to_dt(seconds: float) -> datetime:
    return COCOA_EPOCH + timedelta(seconds=seconds)


def query(days: int, social: set[str]) -> list[dict]:
    if not os.path.exists(DB):
        sys.exit(f"knowledgeC.db not found at {DB}")
    try:
        con = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    except sqlite3.OperationalError as e:
        sys.exit(f"Could not open the DB (grant Full Disk Access to your terminal): {e}")

    cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).timestamp()
    cutoff_cocoa = cutoff - COCOA_EPOCH.timestamp()

    rows = con.execute(
        """
        SELECT ZOBJECT.ZVALUESTRING AS bundle,
               ZOBJECT.ZSTARTDATE  AS start,
               ZOBJECT.ZENDDATE    AS end
        FROM ZOBJECT
        WHERE ZOBJECT.ZSTREAMNAME = '/app/usage'
          AND ZOBJECT.ZSTARTDATE >= ?
        ORDER BY ZOBJECT.ZSTARTDATE
        """,
        (cutoff_cocoa,),
    ).fetchall()
    con.close()

    by_day: dict[str, dict] = {}
    for bundle, start, end in rows:
        if start is None or end is None:
            continue
        dur = max(0.0, float(end) - float(start))
        day = cocoa_to_dt(float(start)).astimezone().strftime("%Y-%m-%d")
        d = by_day.setdefault(day, {"screen_sec": 0.0, "social_sec": 0.0, "pickups": 0})
        d["screen_sec"] += dur
        d["pickups"] += 1
        if bundle in social:
            d["social_sec"] += dur

    out = []
    for day in sorted(by_day):
        d = by_day[day]
        out.append(
            {
                "date": day,
                "screen_hours": round(d["screen_sec"] / 3600, 2),
                "pickups": int(d["pickups"]),
                "social_minutes": round(d["social_sec"] / 60),
            }
        )
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description="Export macOS Screen Time → Lumen JSON")
    ap.add_argument("--days", type=int, default=45, help="how many days back (default 45)")
    ap.add_argument(
        "--social",
        nargs="*",
        default=None,
        help="bundle ids to count as social/entertainment (overrides defaults)",
    )
    args = ap.parse_args()
    social = set(args.social) if args.social else DEFAULT_SOCIAL
    data = query(args.days, social)
    json.dump(data, sys.stdout, indent=2)
    sys.stdout.write("\n")
    print(f"\n# {len(data)} days exported — import this in Lumen → Import → Screen Time", file=sys.stderr)


if __name__ == "__main__":
    main()
