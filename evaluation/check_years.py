"""Check one tank against three complete June-to-May Admiralty rainfall records."""

import csv
import hashlib
import json
import sys
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PERIOD_STARTS = (2009, 2013, 2015)
DESIGN_START = 2015
DAILY_DRAW = 700  # tenths of a litre for a 70 L daily draw


def read_windows(path):
    rows = {}
    with path.open(encoding="utf-8-sig", newline="") as source:
        for item in csv.DictReader(source):
            if item["station"] != "Admiralty":
                continue
            observed = date.fromisoformat(item["date"])
            if observed in rows:
                raise ValueError(f"Duplicate rainfall date: {observed}")
            rows[observed] = item["daily_rainfall_total"]
    windows = {}
    for year in PERIOD_STARTS:
        day = date(year, 6, 1)
        stop = date(year + 1, 6, 1)
        rain = []
        while day < stop:
            raw = rows.get(day)
            if raw is None or str(raw).lower() == "na":
                raise ValueError(f"Missing rainfall on {day}")
            in_tenths = Decimal(str(raw)) * 10
            if not in_tenths.is_finite() or in_tenths < 0 or in_tenths != int(in_tenths):
                raise ValueError(f"Unexpected station value on {day}: {raw}")
            rain.append(int(in_tenths))
            day += timedelta(days=1)
        windows[year] = rain
    return windows


def supplied(rain, capacity):
    held = used = 0
    for depth in rain:
        held = min(10 * capacity, held + 16 * depth)  # 20 m² roof at 80% collection
        draw = min(held, DAILY_DRAW)
        used += draw
        held -= draw
    return used


def reaches_target(rain, capacity):
    return 100 * supplied(rain, capacity) >= 70 * DAILY_DRAW * len(rain)


def minimum_capacity(design):
    high = (16 * sum(design) + 9) // 10
    if not reaches_target(design, high):
        raise ValueError("The design-period target is beyond the available rainfall.")
    low = 0
    while low < high:
        middle = (low + high) // 2
        if reaches_target(design, middle):
            high = middle
        else:
            low = middle + 1
    return low


def main():
    windows = read_windows(ROOT / "data/nea-historical-daily-weather.csv")
    other_windows = [{"label": f"Jun {year} – May {year + 1}", "rain": [x / 10 for x in rain]}
                     for year, rain in windows.items() if year != DESIGN_START]
    reference = (ROOT / "reference-rain.js").read_text(encoding="utf-8").split(" = ", 1)[1]
    if json.loads(reference.rstrip().removesuffix(";")) != other_windows:
        raise ValueError("Browser comparison data differs from the official station archive.")
    design_size = minimum_capacity(windows[DESIGN_START])
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(["start", "end", "days", "tank_L", "rainwater_supplied_L", "coverage_pct", "min_for_70pct_L"])
    for year, rain in windows.items():
        used = supplied(rain, design_size)
        writer.writerow([date(year, 6, 1), date(year + 1, 5, 31), len(rain), design_size,
                         f"{used / 10:.1f}", f"{100 * used / (DAILY_DRAW * len(rain)):.2f}", minimum_capacity(rain)])
    values = "\n".join(f"{year} " + ",".join(map(str, windows[year])) for year in PERIOD_STARTS)
    print("Normalized records SHA-256:", hashlib.sha256(values.encode()).hexdigest(), file=sys.stderr)


if __name__ == "__main__":
    main()
