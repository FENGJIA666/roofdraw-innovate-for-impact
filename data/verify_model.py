"""Compare RoofDraw's JavaScript model with a water-balance ledger in Decimal litres."""

import csv
import json
import math
import subprocess
from decimal import Decimal
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
D = Decimal


def replay(inflows, demand, capacity):
    stored = supplied = overflow = D(0)
    full_days = 0
    for incoming in inflows:
        opening = stored
        admitted = min(incoming, capacity - opening)
        spill = incoming - admitted
        drawn = min(demand, opening + admitted)
        stored = opening + admitted - drawn
        assert opening + incoming == drawn + spill + stored
        assert 0 <= stored <= capacity
        supplied += drawn
        overflow += spill
        full_days += drawn == demand
    assert sum(inflows) == supplied + overflow + stored
    return dict(capacity=capacity, supplied=supplied, overflow=overflow, stored=stored,
                coverage=100 * supplied / (demand * len(inflows)), fullDays=full_days)


def compare(actual, expected):
    for field, value in expected.items():
        assert math.isclose(actual[field], float(value), rel_tol=0, abs_tol=1e-7), (
            field, actual[field], value
        )


def verify():
    with (ROOT / "data/nea-historical-daily-weather.csv").open(newline="") as stream:
        rain = [
            D(row["daily_rainfall_total"]) for row in csv.DictReader(stream)
            if row["station"] == "Admiralty" and "2015-06-01" <= row["date"] <= "2016-05-31"
        ]
    assert len(rain) == 366 and sum(rain) == D("1931.8")
    inflows = [mm * D(20) * D("0.80") for mm in rain]
    demand = D(70)

    # Exhaustive scan independently checks the application's binary search.
    for capacity in range(math.ceil(sum(inflows)) + 1):
        result = replay(inflows, demand, D(capacity))
        if result["coverage"] >= 70:
            break
    else:
        raise AssertionError("The default benchmark should reach its 70% target.")

    js = """
        global.window = globalThis;
        require('./rainfall.js');
        const {readRainfall, simulate, design} = require('./model.js');
        const rain = readRainfall(ROOFDRAW_RAIN);
        const sizing = design(rain,20,70,80,70);
        const flows = sizing.inflows;
        console.log(JSON.stringify({
          zero:simulate(flows,70,0), baseline:simulate(flows,70,200),
          below:simulate(flows,70,sizing.recommendation.capacity-1),
          design:sizing.recommendation, maximum:sizing.maximum, total:sizing.total,
          impossible:design(rain,20,70,80,95).recommendation,
          storm:simulate([0,50,0],10,25)
        }));
    """
    actual = json.loads(subprocess.check_output(["node", "-e", js], cwd=ROOT))
    compare(actual["zero"], replay(inflows, demand, D(0)))
    compare(actual["baseline"], replay(inflows, demand, D(200)))
    compare(actual["below"], replay(inflows, demand, D(capacity - 1)))
    compare(actual["design"], result)
    compare(actual["maximum"], replay(inflows, demand, D(math.ceil(sum(inflows)))))
    assert math.isclose(actual["total"], float(sum(inflows)), rel_tol=0, abs_tol=1e-7)
    assert actual["maximum"]["coverage"] < 95 and actual["impossible"] is None
    # 50 L in one storm; 25 L fits, 25 L spills. The next dry day draws 10 L.
    compare(actual["storm"], dict(capacity=25, supplied=20, overflow=25, stored=5,
                                  fullDays=2, coverage=D(200)/3))
    print(f"Default target first met at {capacity} L; {result['supplied']} L supplied.")
    print("Daily and whole-record mass balances, threshold, zero storage, storm,"
          " maximum coverage and unreachable target all passed.")


if __name__ == "__main__":
    verify()
