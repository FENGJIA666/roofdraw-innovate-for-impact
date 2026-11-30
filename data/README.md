# Admiralty rainfall record

RoofDraw replays 366 consecutive daily rainfall totals from Singapore's Admiralty station, from 1 June 2015 through 31 May 2016. The National Environment Agency recorded 1,931.8 mm across this period, including 179 days with a positive reading. The highest daily reading was 72.2 mm on 21 September 2015. [NEA Historical Daily Weather Records](https://data.gov.sg/datasets/d_03bb2eb67ad645d0188342fa74ad7066/view)

## Source and licence

The bundled CSV contains the 2,859 records in the agency's original downloadable file. The station, source dates and rainfall amounts are preserved. The application loads only the selected period and the daily rainfall total in millimetres. The full table includes gaps. Each day in the selected period has exactly one numeric, non-negative reading. Recorded zeros are retained, and all 366 values come directly from the source.

The rainfall observations come from the National Environment Agency’s *Historical Daily Weather Records*, accessed on 30 November 2026 through data.gov.sg. The Singapore Open Data Licence v1.0 allows reuse, adaptation and distribution with source attribution and a link to the licence. [NEA dataset](https://data.gov.sg/datasets/d_03bb2eb67ad645d0188342fa74ad7066/view) · [Singapore Open Data Licence](https://data.gov.sg/open-data-licence)

## Reproduce the data

1. Select **Download CSV** on the dataset page. To compare a fresh copy, compute its SHA-256 digest. The archived download at `data/nea-historical-daily-weather.csv` has digest `1861a0388d3b2109ee2c09518504bdcd15b5aacc5ec7179f7c6f8db55010ceec`.
2. From the project root, run `python3 data/build_rainfall.py --check`. The script checks the CSV digest, calendar coverage, order, uniqueness, amounts, period total and the generated browser asset. Run it without `--check` to regenerate the asset. Python 3.9 or later is required.
3. Check the generated `rainfall.js` against SHA-256 `241a9a175b1c9e202c581797bcaa0756219d041777ddbf096a3e6fbd7173d6b4`.

## Verify the model

Run `python3 data/verify_model.py` with Node.js available on the command line. The Python ledger reads rainfall directly from the CSV and uses decimal litres. Each day it admits rainfall up to the free tank space, records overflow, then draws the day's water. It checks that the opening storage and inflow equal the closing storage, draw and overflow on every day.

The test compares this independent ledger with the browser's JavaScript model for an empty tank with zero capacity, a 200 L tank, a tank one litre below the target, the smallest qualifying tank and a tank large enough to contain all inflow. It also checks an unreachable target and a short storm followed by a dry day. An exhaustive scan of integer tank sizes verifies the application's binary search.

## Reproducible example

With a 20 m² roof, 80% capture efficiency, 70 L daily demand and an initially empty tank, the period yields 30,908.8 L of roof inflow. Total demand is 25,620 L. These volumes are calculated from the observed rainfall and the selected design assumptions.

| Capacity | Demand supplied | Volume drawn | Overflow | Ending storage | Full-demand days |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 200 L | 60.6198% | 15,530.8 L | 15,378.0 L | 0.0 L | 182 |
| 334 L | 69.9797% | 17,928.8 L | 12,922.8 L | 57.2 L | 237 |
| 335 L | 70.0226% | 17,939.8 L | 12,910.8 L | 58.2 L | 237 |
