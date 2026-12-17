"use strict";

// The dashboard is generated as one file so it can open offline.
const source = JSON.parse(document.getElementById("data").textContent);
const months = source.months.map(row => row.month);
const rows = source.rows.map(([id, bank, month, volume, approved, business, technical, rank]) => ({
  id, bank, month, volume, approved, business, technical, rank,
  estimated: volume * technical / 100
}));
const bankNames = new Map(rows.map(row => [row.id, row.bank]));
const effects = new Map(source.effects.map(row => [row.month, row]));
const monthly = new Map(source.months.map(row => [row.month, row]));
const watch = new Map(source.watch.map(row => [row.month + "|" + row.bank_id, row]));
const byMonth = new Map(months.map(month => [month, rows.filter(r => r.month === month)]));
const byBank = new Map([...bankNames.keys()].map(id => [id,
  new Map(rows.filter(r => r.id === id).map(r => [r.month, r]))
]));
const el = id => document.getElementById(id);
const esc = value => String(value).replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mLabel = m => new Intl.DateTimeFormat("en-GB", {month:"short",year:"numeric",timeZone:"UTC"})
  .format(new Date(m + "-01T00:00:00Z"));
const number = amount => Math.round(amount).toLocaleString("en-IN");
const compact = amount => amount >= 1e9 ? (amount/1e9).toFixed(2) + "B"
  : amount >= 1e6 ? (amount/1e6).toFixed(2) + "M"
  : amount >= 1e3 ? (amount/1e3).toFixed(1) + "K" : number(amount);
const pct = amount => amount.toFixed(2) + "%";
const bp = amount => (Math.abs(amount) < .005 ? "0.00" : (amount > 0 ? "+" : "−") +
  Math.abs(amount).toFixed(2)) + " bp";

function option(value, label) {
  return '<option value="' + esc(value) + '">' + esc(label) + '</option>';
}

function slice() {
  return byMonth.get(el("month").value).filter(r => r.volume >= Number(el("min-volume").value));
}

function watchFor(row) {
  return watch.get(row.month + "|" + row.id);
}

function sum(items, getter) {
  return items.reduce((acc, item) => acc + getter(item), 0);
}

function order(items, key) {
  const comparators = {
    impact: (a,b) => b.estimated - a.estimated,
    rate: (a,b) => b.technical - a.technical,
    watch: (a,b) => watchFor(b).at_or_above_half_pct - watchFor(a).at_or_above_half_pct,
    volume: (a,b) => b.volume - a.volume
  };
  return [...items].sort((a,b) => comparators[key](a,b) || b.estimated - a.estimated ||
    b.volume - a.volume || a.bank.localeCompare(b.bank));
}

function queueRows() {
  const term = el("search").value.trim().toLocaleLowerCase();
  return order(slice().filter(row => row.bank.toLocaleLowerCase().includes(term)),el("sort").value);
}

function evidence(tag, row, copy) {
  return '<article class="evidence"><small>' + tag + '</small><strong>' +
    esc(row.bank) + '</strong><p>' + copy + '</p></article>';
}

function renderMonth() {
  const selected = el("month").value;
  const visible = slice();
  const volume = sum(visible, row => row.volume);
  const est = sum(visible, row => row.estimated);
  const other = sum(visible, row => row.volume * row.business / 100);
  const weight = volume ? est / volume * 100 : null;
  const impact = order(visible,"impact")[0];
  const rate = order(visible,"rate")[0];
  el("scope-status").textContent = mLabel(selected) + " · " + visible.length + " of " +
    monthly.get(selected).observed_banks + " reported cohort banks meet the volume filter.";
  el("metrics").innerHTML = [
    ["Payment attempts", volume ? compact(volume) : "—", "Observed in this selection"],
    ["Technical failure rate", weight === null ? "—" : pct(weight), volume ? "≈ " + number(weight*100) + " per 10,000 attempts" : "Weighted by payment attempts"],
    ["Est. technical failures", volume ? compact(est) : "—", "Attempts × reported failure rate"],
    ["Other decline rate", volume ? pct(other/volume*100) : "—", "Separate from technical failures"]
  ].map(([label,value,note]) => '<article class="metric"><small>' + label + '</small><strong>' +
    value + '</strong><span>' + note + '</span></article>').join("");
  el("story").innerHTML = impact ? evidence("LARGEST ESTIMATED IMPACT", impact,
    "About " + compact(impact.estimated) + " technical failures at a " + pct(impact.technical) + " rate.") +
    evidence("HIGHEST REPORTED RATE", rate,
      pct(rate.technical) + " of attempts, or about " + compact(rate.estimated) + " technical failures.")
    : '<p class="note">No banks meet the visible filters.</p>';
  renderQueue();
  renderDiagnostics();
}

function renderQueue() {
  const visible = queueRows();
  el("queue").innerHTML = visible.length ? visible.map(row => {
    const history = watchFor(row);
    return '<tr><td><button type="button" data-bank="' + esc(row.id) +
      '" aria-label="Show analysis for ' + esc(row.bank) + '">' + esc(row.bank) +
      '</button></td><td title="' + number(row.volume) + '">' + compact(row.volume) +
      '</td><td>' + pct(row.technical) + '</td><td title="About ' + number(row.estimated) +
      '">' + compact(row.estimated) + '</td><td>' + pct(row.business) +
      '</td><td>' + history.at_or_above_half_pct + ' / ' +
      history.observed_months + ' observed</td></tr>';
  }).join("") : '<tr><td colspan="6">No matching banks. Try another search or volume filter.</td></tr>';
  el("queue-note").textContent = visible.length + " matching banks · Watch history covers the selected month plus up to five previous months. The 0.50% threshold is illustrative, not a regulatory limit.";
  el("export").disabled = !visible.length;
}

function renderDiagnostics() {
  const currentMonth = el("month").value;
  const bankId = el("bank").value;
  const bank = byBank.get(bankId);
  const selected = months.indexOf(currentMonth);
  const chartMonths = months.slice(Math.max(0,selected - 11),selected + 1);
  const values = chartMonths.map(m => bank.get(m)?.technical ?? null);
  const peerValues = chartMonths.map(m => monthly.get(m).td_pct);
  const yMax = Math.max(.25, Math.ceil(Math.max(...values, ...peerValues) * 4) / 4);
  const left = 46, right = 492, top = 14, bottom = 152;
  const x = i => chartMonths.length === 1 ? (right + left) / 2 :
    left + (right - left) * i / (chartMonths.length - 1);
  const y = v => bottom - (bottom - top) * v / yMax;
  // Restart each path at a missing month instead of giving a false continuous line.
  function line(series) {
    return series.map((v,i) => v === null ? "" :
      (i === 0 || series[i-1] === null ? "M " : "L ") + x(i).toFixed(1) + " " + y(v).toFixed(1)).join(" ");
  }
  const grid = [0,.25,.5,.75,1].map(step => {
    const yy = y(step*yMax).toFixed(1);
    return '<path d="M'+left+' '+yy+'H'+right+'" stroke="#dae5df"/><text x="39" y="'+
      (Number(yy)+3)+'" text-anchor="end">'+pct(step*yMax)+'</text>';
  }).join("");
  const labels = chartMonths.map((month,i) => {
    if (i !== 0 && i !== chartMonths.length-1 && i % 3 !== 0) return "";
    let anchor = chartMonths.length === 1 ? "middle" : i === 0 ? "start" :
      i === chartMonths.length-1 ? "end" : "middle";
    return '<text x="'+x(i)+'" y="172" text-anchor="'+anchor+'">'+mLabel(month)+'</text>';
  }).join("");
  const marks = (series,colour,label) => series.map((v,i) => v === null ? "" :
    '<circle cx="'+x(i)+'" cy="'+y(v)+'" r="2.7" fill="'+colour+'"><title>'+
    esc(label+" · "+mLabel(chartMonths[i])+": "+pct(v))+'</title></circle>').join("");
  el("chart").innerHTML = '<svg class="chart-svg" viewBox="0 0 510 180" role="img" '+
    'aria-label="Technical failure rate trend. Use the trend table for exact values."><g fill="#4f6461" font-size="10">'+
    grid+labels+'</g><path d="'+line(peerValues)+'" fill="none" stroke="#a75329" stroke-width="2.2" stroke-dasharray="5 4"/>'+
    '<path d="'+line(values)+'" fill="none" stroke="#125748" stroke-width="2.7"/>'+
    marks(peerValues,"#a75329","Observed cohort")+marks(values,"#125748",bankNames.get(bankId))+
    '</svg><div class="chart-legend"><span>'+esc(bankNames.get(bankId))+'</span><span>Observed cohort</span></div>';
  el("trend-table").innerHTML = '<table><thead><tr><th scope="col">Month</th><th scope="col">Bank rate</th>'+
    '<th scope="col">Observed cohort rate</th></tr></thead><tbody>'+chartMonths.map((m,i) =>
      '<tr><td>'+mLabel(m)+'</td><td>'+(values[i] === null ? "Not reported" : pct(values[i]))+
      '</td><td>'+pct(peerValues[i])+'</td></tr>').join("")+'</tbody></table>';
  const observation = bank.get(currentMonth);
  el("chart-note").textContent = observation ? mLabel(currentMonth)+": "+pct(observation.technical)+
    " for this bank vs "+pct(monthly.get(currentMonth).td_pct)+" across the observed cohort." :
    "This bank was not reported for "+mLabel(currentMonth)+". Missing months are not shown as zero.";
  const d = effects.get(currentMonth);
  el("driver-intro").textContent = d ? mLabel(months[selected - 1])+" → "+mLabel(currentMonth)+
     " · "+d.matched_banks+" banks reported in both months. This view uses the full matched cohort, regardless of the volume filter."
     : "No prior month is included for this selection.";
  el("drivers").innerHTML = d ? [
    ["Matched rate change",100*(d.current_rate_pct-d.prior_rate_pct),pct(d.prior_rate_pct)+" → "+pct(d.current_rate_pct)],
    ["Within-bank rate effect",d.rate_effect_bp,"Banks’ own failure rates changed."],
    ["Payment mix effect",d.mix_effect_bp,"Payment activity shifted between banks."]
  ].map(([label,value,note]) => '<article class="driver"><b>'+label+'</b><strong>'+
    bp(value)+'</strong><small>'+note+'</small></article>').join("") : "";
  renderScenario();
}

function renderScenario() {
  const currentMonth = el("month").value;
  const bankId = el("bank").value;
  const observation = byBank.get(bankId).get(currentMonth);
  const reduction = Number(el("reduction").value);
  el("reduction-label").textContent = reduction + "%";
  el("scenario-bank").textContent = bankNames.get(bankId) + " · " + mLabel(currentMonth);
  el("scenario-count").textContent = observation
    ? "≈ " + number(observation.estimated*reduction/100) : "Not reported";
  el("scenario-rate").textContent = observation
    ? pct(observation.technical)+" baseline → "+pct(observation.technical*(1-reduction/100))+" scenario"
    : "Choose a bank with a measurement for this month.";
}

function exportQueue() {
  const headings = ["month","bank","attempts","technical_decline_pct","estimated_technical_declines",
    "business_decline_pct","observed_months_in_watch","months_at_or_above_0_5_pct"];
  const dataRows = queueRows().map(r => [r.month,r.bank,r.volume,r.technical,Math.round(r.estimated),r.business,
    watchFor(r).observed_months,watchFor(r).at_or_above_half_pct]);
  const csv = [headings,...dataRows].map(row => row.map(value =>
    '"' + String(value).replace(/"/g,'""') + '"').join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = "upi-reliability-"+el("month").value+".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}

el("month").innerHTML = [...months].reverse().map(month => option(month,mLabel(month))).join("");
el("bank").innerHTML = [...bankNames].sort((a,b) => a[1].localeCompare(b[1]))
  .map(([id,name]) => option(id,name)).join("");
el("bank").value = order(byMonth.get(months.at(-1)),"impact")[0].id;
for (const control of ["month","min-volume"]) el(control).addEventListener("change",renderMonth);
el("bank").addEventListener("change",renderDiagnostics);
el("reduction").addEventListener("input",renderScenario);
el("sort").addEventListener("change",renderQueue);
el("search").addEventListener("input",renderQueue);
el("export").addEventListener("click",exportQueue);
el("queue").addEventListener("click", event => {
  const button = event.target.closest("button[data-bank]");
  if (button) {
    el("bank").value = button.dataset.bank;
    renderDiagnostics();
    el("bank").focus();
  }
});
const coverage = source.months.map(r => r.observed_banks);
el("coverage").textContent = number(rows.length)+" bank-month observations; monthly coverage ranges from "+
  Math.min(...coverage)+" to "+Math.max(...coverage)+" of "+bankNames.size+
  " banks. Trends use observed rows; the driver breakdown matches banks month to month.";
renderMonth();
