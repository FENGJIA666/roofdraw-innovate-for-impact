"use strict";

const byId = id => document.getElementById(id);
const format = (value, decimals = 0) => value.toLocaleString("en-SG", { maximumFractionDigits: decimals });
const litres = value => format(value) + " L";
const percent = value => format(value, 1) + "%";
const model = globalThis.RoofDrawModel;
const dataset = globalThis.ROOFDRAW_RAIN;
const fields = ["area", "demand", "efficiency", "capacity"];
let rainfall;
let attainable = 0;
let methodWasOpen;

function notifyError(message) {
  byId("notice").textContent = message;
  byId("notice").hidden = false;
  byId("results").hidden = true;
  byId("print").disabled = true;
  byId("announcement").textContent = "";
}

function row(label, result, selected = false) {
  const tr = document.createElement("tr");
  if (selected) tr.className = "selected";
  const heading = document.createElement("th");
  heading.scope = "row";
  heading.textContent = label;
  const size = document.createElement("small");
  size.textContent = litres(result.capacity);
  heading.append(size);
  const supplied = document.createElement("td");
  supplied.textContent = litres(result.supplied);
  const share = document.createElement("small");
  share.textContent = percent(result.coverage);
  supplied.append(share);
  const days = document.createElement("td");
  days.textContent = format(result.fullDays);
  const overflow = document.createElement("td");
  overflow.textContent = litres(result.overflow);
  tr.append(heading, supplied, days, overflow);
  return tr;
}

function renderChart(analysis, demand, current, target) {
  const W = Math.min(600, Math.max(240, byId("chart").clientWidth)), H = 153;
  const left = 40, top = 12, right = 16, bottom = 31;
  const width = W - left - right, height = H - top - bottom;
  const recommended = analysis.recommendation;
  const focus = recommended ? recommended.capacity : demand * 12;
  const extent = Math.max(1, Math.ceil(Math.max(current, focus * 1.5, demand * 5)));
  const capacities = new Set([0, current, extent]);
  if (recommended) capacities.add(recommended.capacity);
  for (let i = 1; i < 64; i++) capacities.add(Math.round(extent * i / 64));
  const x = capacity => left + capacity / extent * width;
  const y = coverage => top + (100 - coverage) / 100 * height;
  const points = Array.from(capacities).sort((a, b) => a - b).map(capacity => {
    const coverage = model.simulate(analysis.inflows, demand, capacity).coverage;
    return x(capacity).toFixed(2) + "," + y(coverage).toFixed(2);
  }).join(" ");
  const grids = [0, 50, 100].map(v => '<line x1="' + left + '" x2="' + (W-right) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#cdd5be" /><text x="' + (left - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '%</text>').join("");
  const ticks = [0, .5, 1].map(fraction => {
    const value = Math.round(extent * fraction);
    const anchor = fraction === 0 ? "start" : fraction === 1 ? "end" : "middle";
    return '<text x="' + x(value) + '" y="' + (H-9) + '" text-anchor="' + anchor + '">' + litres(value) + '</text>';
  }).join("");
  const marker = recommended ? '<circle cx="' + x(recommended.capacity) + '" cy="' + y(recommended.coverage) + '" r="4.5" fill="#dff398" stroke="#1d5e48" stroke-width="2"/>' : "";
  byId("chart").innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-labelledby="plot-title plot-desc" fill="#40554c" font-size="12"><title id="plot-title">Tank capacity and annual coverage</title><desc id="plot-desc">The curve shows the percentage of demand covered from zero to ' + litres(extent) + ' of storage. The dashed line marks the ' + percent(target) + ' target.</desc>' +
    grids + '<polygon points="' + left + ',' + y(0) + ' ' + points + ' ' + x(extent) + ',' + y(0) + '" fill="#e5edcf" fill-opacity=".8"/><line x1="' + left + '" x2="' + (W-right) + '" y1="' + y(target) + '" y2="' + y(target) + '" stroke="#985723" stroke-width="1.6" stroke-dasharray="6 4"/><polyline points="' + points + '" fill="none" stroke="#26755b" stroke-width="3" stroke-linejoin="round"/>' + marker + ticks + '</svg>';
}

function renderReferences(analysis, area, demand, efficiency, capacity, target) {
  const comparisons = globalThis.ROOFDRAW_COMPARISONS;
  const years = byId("reference-results");
  const summary = byId("robust-size");
  years.replaceChildren();
  summary.replaceChildren();
  const valid = Array.isArray(comparisons) && comparisons.length === 2 && comparisons.every(period =>
    typeof period.label === "string" && Array.isArray(period.rain) && [365, 366].includes(period.rain.length)
    && period.rain.every(value => Number.isFinite(value) && value >= 0));
  if (!valid) {
    byId("reference-intro").textContent = "Two additional daily records are needed for the cross-year comparison.";
    return;
  }
  const recommendation = analysis.recommendation;
  const testedCapacity = recommendation ? recommendation.capacity : capacity;
  const scenario = recommendation ? "target tank" : "current tank";
  byId("reference-intro").textContent = "Replay the " + litres(testedCapacity) + " " + scenario + " in two other twelve-month records from the same station.";
  const required = recommendation ? [recommendation.capacity] : [];
  const unattainable = recommendation ? [] : [dataset.label || "the primary period"];
  for (const period of comparisons) {
    const reference = model.design(period.rain, area, demand, efficiency, target);
    const tested = model.simulate(reference.inflows, demand, testedCapacity);
    if (reference.recommendation) required.push(reference.recommendation.capacity);
    else unattainable.push(period.label);
    const item = document.createElement("div");
    const label = document.createElement("span");
    label.textContent = period.label;
    const result = document.createElement("strong");
    result.textContent = percent(tested.coverage) + " covered";
    item.append(label, result);
    years.append(item);
  }
  if (unattainable.length) {
    summary.textContent = "The " + target + "% target exceeds the maximum coverage in " + unattainable.join(", ") + ".";
  } else {
    const value = document.createElement("strong");
    value.textContent = litres(Math.max(...required));
    summary.append(value, " is the smallest tank that reaches the " + target + "% target in all three replays.");
  }
}

function update() {
  const target = Number(byId("target").value);
  byId("target-value").textContent = target + "%";
  if (!rainfall) return;
  const invalid = fields.filter(id => !byId(id).validity.valid);
  fields.forEach(id => byId(id).setAttribute("aria-invalid", String(invalid.includes(id))));
  if (invalid.length) {
    const field = byId(invalid[0]);
    const label = field.labels[0].textContent;
    const whole = field.step === "1" ? "whole litres" : "a value";
    notifyError("For " + label.toLowerCase() + ", enter " + whole + " from " + field.min + " to " + format(Number(field.max)) + ".");
    return;
  }
  const [area, demand, efficiency, capacity] = fields.map(id => byId(id).valueAsNumber);
  const analysis = model.design(rainfall, area, demand, efficiency, target);
  const picked = analysis.recommendation;
  const current = model.simulate(analysis.inflows, demand, capacity);
  const empty = model.simulate(analysis.inflows, demand, 0);
  byId("notice").hidden = true;
  byId("results").hidden = false;
  byId("print").disabled = false;
  byId("decision-label").textContent = picked ? "Smallest tank that meets your target" : "Maximum coverage for this garden";
  byId("recommended").textContent = picked ? format(picked.capacity) : format(analysis.maximum.coverage, 1);
  byId("capacity-unit").textContent = picked ? " L" : "%";
  byId("summary").textContent = picked ? "Replaces " + litres(picked.supplied) + " of tap water across " + rainfall.length + " days, covering " + percent(picked.coverage) + " of annual watering demand." :
    "At a " + target + "% target, rainfall or its timing limits supply even with unlimited storage. Adjust collection area, daily demand, or the target to find a tank.";
  byId("attainable").hidden = Boolean(picked);
  attainable = Math.max(0, Math.min(100, Math.floor(analysis.maximum.coverage + 1e-10)));
  byId("attainable").textContent = "Use " + attainable + "% target";
  const tank = picked || current;
  const fill = tank.capacity > 0 ? tank.stored / tank.capacity * 100 : 0;
  byId("tank-fill").style.height = fill + "%";
  byId("tank-label").textContent = picked ? "CLOSING STORAGE · " + litres(tank.stored) : "CURRENT TANK · " + litres(tank.stored) + " AT PERIOD END";
  const rows = [row("No tank", empty), row("Current tank", current)];
  if (picked) rows.push(row("Target tank", picked, true));
  byId("comparison-rows").replaceChildren(...rows);
  const proof = byId("boundary");
  proof.hidden = !picked || picked.capacity === 0;
  if (!proof.hidden) {
    const oneLess = model.simulate(analysis.inflows, demand, picked.capacity - 1);
    proof.textContent = "Minimum-size check · " + litres(oneLess.capacity) + " covers " + format(oneLess.coverage, 3) + "%. At " + litres(picked.capacity) + ", coverage reaches " + format(picked.coverage, 3) + "%.";
  }
  renderChart(analysis, demand, capacity, target);
  renderReferences(analysis, area, demand, efficiency, capacity, target);
  byId("announcement").textContent = picked ? "Target tank " + litres(picked.capacity) + ", replacing " + litres(picked.supplied) + " of tap water." :
    "Maximum annual coverage " + percent(analysis.maximum.coverage) + ".";
}

function start() {
  try {
    rainfall = model.readRainfall(dataset);
  } catch (error) {
    notifyError(error.message + " Reopen the app with the complete rainfall.js file to calculate a design.");
    return;
  }
  const rainTotal = rainfall.reduce((sum, mm) => sum + mm, 0);
  const monthLabel = iso => new Intl.DateTimeFormat("en-SG", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));
  const period = monthLabel(dataset.startDate) + " – " + monthLabel(dataset.endDate);
  byId("record-site").textContent = dataset.station + " · " + period;
  byId("record-span").textContent = rainfall.length + " days · " + format(rainTotal, 1) + " mm recorded";
  const credit = byId("source-credit");
  credit.append("Rainfall source: ");
  const link = document.createElement("a");
  link.href = dataset.sourceUrl;
  link.textContent = "National Environment Agency, Historical Daily Weather Records via data.gov.sg, " + dataset.station + " (" + dataset.startDate + " to " + dataset.endDate + ")";
  credit.append(link, ". Rainfall is observed. Water volumes and watering days are simulated. ");
  const licence = document.createElement("a");
  licence.href = "https://data.gov.sg/open-data-licence";
  licence.textContent = "Singapore Open Data Licence";
  credit.append(licence, ".");
  byId("settings").addEventListener("input", update);
  byId("settings").addEventListener("submit", event => event.preventDefault());
  byId("reset").addEventListener("click", () => { HTMLFormElement.prototype.reset.call(byId("settings")); update(); });
  byId("attainable").addEventListener("click", () => { byId("target").value = attainable; update(); byId("target").focus(); });
  byId("print").addEventListener("click", () => window.print());
  window.addEventListener("beforeprint", () => { methodWasOpen = byId("method").open; byId("method").open = true; });
  window.addEventListener("afterprint", () => { byId("method").open = methodWasOpen; });
  update();
  if ("ResizeObserver" in window) {
    let chartWidth = byId("chart").clientWidth;
    new ResizeObserver(entries => {
      const width = entries[0].contentRect.width;
      if (width > 0 && width !== chartWidth) {
        chartWidth = width;
        update();
      }
    }).observe(byId("chart"));
  }
}
start();
