"""Validate the NEA source snapshot and export RoofDraw's offline data."""

import argparse
import csv
import hashlib
import json
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path


HERE = Path(__file__).resolve().parent
SOURCE = HERE / "nea-historical-daily-weather.csv"
ASSET = HERE.parent / "rainfall.js"
STATION = "Admiralty"
START = date(2015, 6, 1)
END = date(2016, 5, 31)
SOURCE_URL = "https://data.gov.sg/datasets/d_03bb2eb67ad645d0188342fa74ad7066/view"
SHA256 = "1861a0388d3b2109ee2c09518504bdcd15b5aacc5ec7179f7c6f8db55010ceec"


def build():
    if hashlib.sha256(SOURCE.read_bytes()).hexdigest() != SHA256:
        raise ValueError("The input differs from the reviewed NEA CSV snapshot.")

    dates = []
    amounts = []
    with SOURCE.open(encoding="utf-8", newline="") as stream:
        for row in csv.DictReader(stream):
            day = date.fromisoformat(row["date"])
            if row["station"] != STATION or not START <= day <= END:
                continue
            amount = Decimal(row["daily_rainfall_total"])
            if not amount.is_finite() or amount < 0:
                raise ValueError(f"Invalid rainfall on {day}")
            dates.append(day)
            amounts.append(amount)

    expected = [START + timedelta(days=n) for n in range((END - START).days + 1)]
    if dates != expected:
        raise ValueError("Dates must cover the entire period, once each, in order.")
    if sum(amounts) != Decimal("1931.8"):
        raise ValueError("Rainfall sum differs from the reviewed station record.")

    daily_records = [
        json.dumps({"date": day.isoformat(), "mm": float(amount)})
        for day, amount in zip(dates, amounts)
    ]
    heading = {
        "station": STATION,
        "year": START.year,
        "units": "mm",
        "startDate": START.isoformat(),
        "endDate": END.isoformat(),
        "label": "Jun 2015 – May 2016",
        "sourceUrl": SOURCE_URL,
    }
    metadata = json.dumps(heading, indent=2, ensure_ascii=False).removesuffix("\n}")
    return (
        "// NEA Historical Daily Weather Records. See data/README.md for source and licence.\n"
        + "window.ROOFDRAW_RAIN = " + metadata + ',\n  "days": [\n    '
        + ",\n    ".join(daily_records) + "\n  ]\n};\n"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Compare with the existing asset.")
    args = parser.parse_args()
    content = build()
    if args.check:
        if ASSET.read_bytes() != content.encode("utf-8"):
            raise SystemExit("rainfall.js differs from the verified NEA snapshot.")
    else:
        ASSET.write_text(content, encoding="utf-8")
    print(f"366 complete days, 1931.8 mm. Asset SHA-256: {hashlib.sha256(content.encode()).hexdigest()}")
