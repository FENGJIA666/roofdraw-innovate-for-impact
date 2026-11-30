# RoofDraw

**Tagline**  
Size a community garden’s rain tank with real Singapore rainfall. Compare three historical periods and print a design card for the next meeting.

## Inspiration

Imagine a community garden with room beside its shed for one rain tank. Two questions come up at the meeting. How much tap water could the roof replace over a year? How often would the tank supply a whole day’s watering? The answer depends on timing. A shower can fill the tank in an hour. The garden needs that water to last until the next one.

Singapore’s Community in Bloom programme has registered over 2,000 community gardening groups. For a group planning an approved roof collection system, even a tape measure and a watering log can start a conversation about its design. [National Parks Board, Community in Bloom](https://gardeningsg.nparks.gov.sg/get-involved/cib/about/)

## What it does

RoofDraw turns that conversation into a sizing decision. Enter a roof area, daily watering demand and collection efficiency. Choose how much of that demand rain should cover. RoofDraw finds the smallest whole-litre tank that meets the target in a historical replay. The screen compares it with the garden’s current tank and a zero-storage baseline. A printable design card keeps the assumptions, rainfall source and results together.

## How it works

The browser replays 366 daily rainfall observations at Admiralty, Singapore, from June 2015 through May 2016. One millimetre on one square metre yields one litre before collection losses. The simulation fills the tank, spills any excess, waters the beds and carries the balance into the next day. It starts with an empty tank and uses a constant daily demand. A binary search finds the first whole-litre capacity that reaches the requested share of annual watering volume. The app and its rainfall record run locally, including offline.

## What the replay showed

For a 20 m² roof, 80% collection efficiency and demand of 70 litres a day, the 200-litre tank supplied **15,531 litres** in the main replay. It covered the entire day’s watering on **182 days**. At 335 litres, supply reached **17,940 litres** and **237 full watering days**. That is 55 extra days on which the tank alone watered the beds. At 334 litres, coverage was 69.98%. The additional litre brought it to 70.02%.

Would the same tank reach 70% in another year? RoofDraw replays two additional complete 12-month records from the same station, keeping the roof, demand and collection efficiency fixed. The 335-litre tank supplied **67.4–70.0%** across the three records. To reach at least 70% in each, the smallest capacity was **417 litres**. A committee can now discuss a concrete trade-off. Is there room for the extra 82 litres?

## Potential impact and evaluation

Community garden committees can use the design card to discuss available space, a practical watering target and a candidate tank size with their site manager. For a field evaluation, volunteers could log tank withdrawals and tap-water top-ups alongside local rainfall, then compare the measured totals and full watering days with a replay for the same period. That would show how closely the chosen assumptions describe their own garden.

## Acknowledgments

OpenAI Codex assisted with developing RoofDraw and preparing the submission materials. Kokoro generated the English narration for the demo. The rainfall observations come from Singapore’s National Environment Agency, which publishes its Historical Daily Weather Records under the Singapore Open Data Licence. [NEA dataset](https://data.gov.sg/datasets/d_03bb2eb67ad645d0188342fa74ad7066/view) · [Singapore Open Data Licence](https://data.gov.sg/open-data-licence)
