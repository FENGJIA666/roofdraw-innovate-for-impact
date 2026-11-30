# RoofDraw

**Choose a rainwater tank for a community garden.** Enter the collecting roof area, daily watering demand, capture efficiency and the share of tap water you want to replace. RoofDraw finds the smallest whole-litre tank that reaches that share in a historical rainfall replay. It also checks how the same design performs in two other rainfall periods.

Open `index.html` in a browser. All calculations and station observations are bundled locally. Change any garden setting to recalculate the design. Select **Print design card** for a copy to take to a garden committee meeting.

## One roof, two sizing decisions

Consider a 20 m² collecting roof, 80% collection efficiency, and a garden drawing 70 L each day. Replaying June 2015 through May 2016 at Admiralty, a 200 L tank supplies 15,530.8 L and covers 182 watering days in full. Increasing storage to 335 L supplies 17,939.8 L and covers 237 days in full. That is an additional 2,409 L for the garden across this record.

How much room should the committee allow if it wants to cover 70% of watering demand in each of three rainfall periods? Keep the roof, demand and efficiency fixed. Start each June with an empty tank.

| Admiralty rainfall record | Share supplied by 335 L | Minimum tank for 70% |
| --- | ---: | ---: |
| Jun 2009 – May 2010 | 67.84% | 380 L |
| Jun 2013 – May 2014 | 67.41% | 417 L |
| Jun 2015 – May 2016 | 70.02% | 335 L |

A 417 L tank reaches the target in all three replays. At 416 L, coverage in the 2013–14 replay is 69.98%. A garden can use these figures to compare available tank sizes, then record tank withdrawals and tap top-ups on site to test the estimate against its watering routine.

## Model and evidence

Each millimetre of rain over one square metre yields one litre before collection losses. Each day the model adds captured rain, spills water above tank capacity, draws up to the specified demand, and carries the remainder to the next day. A binary search finds the minimum whole-litre capacity. Annual coverage is the fraction of total irrigation demand supplied by the tank. Water supplied in the examples is a simulation based on station observations.

The three June–May windows use 1,096 daily observations at the same station. The design period is the latest complete June–May window in the NEA dataset. Each comparison period covers the same months. Daily water demand and collection efficiency are adjustable assumptions.

- `data/build_rainfall.py` reproduces the primary record from the bundled station archive.
- `evaluation/check_years.py` independently checks the two comparison records against that archive and reproduces the example table using integer water volumes. Run it with Python 3 from any directory.
- [Data provenance and licence](data/README.md) · [National Environment Agency dataset](https://data.gov.sg/datasets/d_03bb2eb67ad645d0188342fa74ad7066/view)

## Acknowledgments

OpenAI Codex assisted with developing RoofDraw and preparing the submission materials. Kokoro generated the English narration for the demo. The rainfall observations come from Singapore’s National Environment Agency, which publishes its Historical Daily Weather Records under the Singapore Open Data Licence. [NEA dataset](https://data.gov.sg/datasets/d_03bb2eb67ad645d0188342fa74ad7066/view) · [Singapore Open Data Licence](https://data.gov.sg/open-data-licence)
