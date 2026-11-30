(function (scope) {
  "use strict";

  function readRainfall(dataset) {
    if (!dataset || dataset.units !== "mm" || !Array.isArray(dataset.days)) {
      throw new Error("The bundled daily rainfall record is unavailable.");
    }
    function utcDay(value) {
      if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
      const time = Date.parse(value + "T00:00:00Z");
      return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time : NaN;
    }
    const start = utcDay(dataset.startDate);
    const end = utcDay(dataset.endDate);
    const anniversary = new Date(start);
    anniversary.setUTCFullYear(anniversary.getUTCFullYear() + 1);
    if (!Number.isFinite(start) || !Number.isFinite(end) || anniversary.getTime() !== end + 86400000) {
      throw new Error("The rainfall record must cover one continuous twelve-month period.");
    }
    const count = (end - start) / 86400000 + 1;
    if (dataset.days.length !== count) throw new Error("The rainfall record needs one reading for every day of the twelve-month period.");
    return dataset.days.map((day, index) => {
      const expected = new Date(start + index * 86400000).toISOString().slice(0, 10);
      if (!day || day.date !== expected || typeof day.mm !== "number" || !Number.isFinite(day.mm) || day.mm < 0) {
        throw new Error("The rainfall record contains a missing, invalid, or out-of-order observation.");
      }
      return day.mm;
    });
  }

  function simulate(inflows, demand, capacity) {
    let stored = 0;
    let supplied = 0;
    let overflow = 0;
    let fullDays = 0;
    for (const collected of inflows) {
      const incoming = stored + collected;
      const held = Math.min(capacity, incoming);
      const used = Math.min(demand, held);
      overflow += incoming - held;
      supplied += used;
      stored = held - used;
      if (used + 1e-8 >= demand) fullDays += 1;
    }
    return { capacity, supplied, overflow, stored, fullDays, coverage: supplied / (demand * inflows.length) * 100 };
  }

  function design(rain, area, demand, efficiency, target) {
    const inflows = rain.map(mm => mm * area * efficiency / 100);
    const total = inflows.reduce((sum, litres) => sum + litres, 0);
    const maximum = simulate(inflows, demand, Math.ceil(total));
    const meets = capacity => simulate(inflows, demand, capacity).coverage + 1e-10 >= target;
    let recommendation = null;
    if (maximum.coverage + 1e-10 >= target) {
      let low = 0;
      let high = maximum.capacity;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (meets(middle)) high = middle;
        else low = middle + 1;
      }
      recommendation = simulate(inflows, demand, low);
    }
    return { inflows, total, maximum, recommendation };
  }

  const api = { readRainfall, simulate, design };
  scope.RoofDrawModel = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
