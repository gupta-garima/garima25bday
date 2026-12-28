$("who").textContent = PARTY.title;
const note = t => { $("sum").textContent = ""; $("body").replaceChildren(el("div", { className: "none" }, el("h2", { textContent: t }))); };
const names = a => a.length > 3 ? `${a.slice(0, 3).join(", ")} +${a.length - 3}` : a.join(", ").replace(/, ([^,]*)$/, " & $1");
const bar = (label, n, max, color, sub) => el("div", { className: "b", title: `${label}: ${n}` }, el("span", { className: "n", textContent: label }),
  el("div", { className: "t" }, el("i", { style: { "--w": n / max, ...(color && { "--c": color }) } }), el("b", { textContent: n })), sub && el("small", { textContent: sub }));

function draw(h) {
  const s = partyStats(h); if (!s.total) return note("No drinks yet");
  $("sum").textContent = `${s.total} ${s.total === 1 ? "drink" : "drinks"}, ${s.list.length} ${s.list.length === 1 ? "sinner" : "sinners"}, zero regrets.`;
  const most = s.list[0].total, dr = DRINKS.map(d => [d, s.drinks[d.id] || 0]).sort((a, b) => b[1] - a[1]), peak = Math.max(...s.hours.map((x, i) => x.n));
  $("body").replaceChildren(
    el("section", {}, el("h2", { textContent: "The guilty" }), el("div", { className: "aw" }, ...s.awards.map(a => { const d = drinkById(a.sin);
      return el("article", { style: { "--c": d.color } }, pic(d), el("div", {}, el("p", { className: "sin", textContent: d.sin }), el("h3", { textContent: a.names.length ? names(a.names) : "Nobody" }),
        el("p", { textContent: a.detail }), el("p", { className: "soft", textContent: a.why }))); }))),
    el("section", {}, el("h2", { textContent: "Most ordered" }), ...dr.map(([d, n]) => bar(d.name, n, dr[0][1], d.color))),
    el("section", {}, el("h2", { textContent: "Orders by hour" }), el("div", { className: "hrs" }, ...s.hours.map((x, i) => el("div", { style: { "--w": x.n / peak } }, String(x.n), el("i"),
      el("small", { textContent: i % Math.ceil(s.hours.length / 7) ? "\u00a0" : new Date(x.t).toLocaleTimeString("en-US", { hour: "numeric" }).replace(":00", "") }))))),
    el("section", {}, el("h2", { textContent: "Everyone's tab" }), ...s.list.map(p => bar(p.name, p.total, most, null,
      Object.entries(p.by).sort((a, b) => b[1] - a[1]).map(([d, n]) => drinkById(d).name + (n > 1 ? ` x${n}` : "")).join(", ")))));
  if (!Store.demo) $("body").append(el("section", {}, el("button", { className: "btn quiet", textContent: "Download the data", onclick: () => download(h) })));
}
function download(h) {
  // A leading apostrophe stops a name like "=SUM(1)" running as a formula in Excel.
  const q = v => { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; }, t = x => new Date(x).toLocaleString("sv");
  const rows = [["name", "sin", "drink", "ordered", "ready", "picked_up"], ...Object.values(h).sort((a, b) => a.at - b.at).map(o => [o.name, drinkById(o.drink).sin, drinkById(o.drink).name, t(o.at), t(o.readyAt), t(o.doneAt)])];
  const a = el("a", { href: URL.createObjectURL(new Blob(["\ufeff" + rows.map(r => r.map(q).join(",")).join("\n")], { type: "text/csv" })), download: "seven-sins-orders.csv" }); a.click();
}
$("lock").onsubmit = async e => {
  e.preventDefault(); $("pwOops").textContent = "";
  try { await Store.unlockStats($("pw").value); }
  catch (x) { console.error(x); $("pwOops").textContent = /network/.test(x.code) ? "No connection." : /too-many/.test(x.code) ? "Too many tries. Wait a minute." : "Wrong password."; return; }
  $("pw").value = ""; $("lock").hidden = true;
  Store.onHistory(draw, x => { console.error(x); note("The stats couldn't load. Refresh the page."); });
};
if (!Store) { $("lock").hidden = true; note("The stats couldn't load. Refresh the page."); }
