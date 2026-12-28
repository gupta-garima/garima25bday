// Turns the list of finished drinks into stats. No page code in here.
function partyStats(history) {
  const all = Object.values(history).filter(o => o && o.at).sort((a, b) => a.at - b.at);
  const people = {};
  all.forEach((o, i) => {
    const p = people[o.uid] ||= { uid: o.uid, total: 0, by: {}, envy: 0, gap: Infinity, pickup: 0, wait: 0, last: null };
    p.name = o.name; p.total++; p.by[o.drink] = (p.by[o.drink] || 0) + 1;
    const prev = all[i - 1];
    if (prev && prev.uid !== o.uid && prev.drink === o.drink) p.envy++;
    if (p.last) p.gap = Math.min(p.gap, Math.max(0, o.at - p.last.doneAt));
    p.pickup = Math.max(p.pickup, o.doneAt - o.readyAt);
    p.wait = Math.max(p.wait, o.readyAt - o.at);
    p.last = o;
  });
  const list = Object.values(people).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  list.forEach(p => { p.kinds = Object.keys(p.by).length; p.fav = Object.entries(p.by).sort((a, b) => b[1] - a[1])[0]; });

  const mins = ms => { const s = Math.round(ms / 1000); return s < 60 ? s + " sec" : Math.round(s / 60) + " min"; };
  const award = (sin, why, score, ok, say) => {
    const c = list.filter(p => ok(score(p))); if (!c.length) return { sin, why, names: [], detail: "" };
    const top = Math.max(...c.map(score)), w = c.filter(p => score(p) === top);
    return { sin, why, names: w.map(p => p.name), detail: say(w[0]) };
  };
  const awards = [
    award("lust", "Couldn't quit one drink", p => p.fav[1], v => v >= 2, p => `${p.fav[1]} of the same one`),
    award("envy", "Ordered what the last person just ordered", p => p.envy, v => v >= 1, p => p.envy === 1 ? "1 copycat order" : `${p.envy} copycat orders`),
    award("greed", "Fastest to come back for another", p => -p.gap, v => v > -Infinity, p => `back in ${mins(p.gap)}`),
    award("wrath", "Waited the longest for a drink", p => p.wait, v => v > 0, p => `${mins(p.wait)} in line`),
    award("gluttony", "Most drinks of the night", p => p.total, v => v >= 2, p => `${p.total} drinks`),
    award("sloth", "Left a finished drink sitting the longest", p => p.pickup, v => v > 0, p => `${mins(p.pickup)} to pick it up`),
    award("pride", "Tried the most different sins", p => p.kinds, v => v >= 2, p => `${p.kinds} of 7 sins`),
  ];

  const drinks = {}; all.forEach(o => drinks[o.drink] = (drinks[o.drink] || 0) + 1);
  const hours = [];
  if (all.length) {
    const top = t => new Date(t).setMinutes(0, 0, 0);
    for (let t = top(all[0].at), n = 0; t <= all.at(-1).at && n < 48; t += 36e5, n++)
      hours.push({ t, n: all.filter(o => top(o.at) === t).length });
  }
  return { all, list, awards, drinks, hours, total: all.length };
}
if (typeof module !== "undefined") module.exports = { partyStats };
