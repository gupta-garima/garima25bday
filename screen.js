// The big screen by the bar. Shows ready drinks until they're picked up. No sound.
let open = {};
const readyOnes = () => Object.entries(open).filter(x => x[1].status === "ready").sort((a, b) => b[1].readyAt - a[1].readyAt);

function draw() {
  const up = readyOnes(), shown = up.slice(0, 5), n = shown.length;
  const f = `min(${[13, 11, 8.5, 7, 6][n - 1] || 6}vw, ${[24, 14, 9.5, 7, 5.5][n - 1] || 5.5}vh)`;
  $("ready").replaceChildren(...shown.map(([, o]) => { const d = drinkById(o.drink);
    return el("article", { style: { "--c": d.color, "--f": f, "--h": `calc(${f} * 1.35)` } }, pic(d), el("div", {}, el("strong", { textContent: o.name }), el("span", { textContent: d.name }))); }));
  if (!n) $("ready").append(el("p", { id: "none", textContent: "Nothing's ready yet. Be patient, sinners." }));
  if (up.length > n) $("ready").append(el("p", { className: "soft", style: { "text-align": "center" }, textContent: "Also ready: " + up.slice(n).map(x => x[1].name).join(", ") }));
  const wait = Object.values(open).filter(o => o.status === "pending").sort((a, b) => a.at - b.at).map(o => o.name);
  $("making").textContent = wait.length ? "Up next: " + wait.slice(0, 8).join(", ") + (wait.length > 8 ? ` +${wait.length - 8}` : "") : "";
}
// Keep the screen from going to sleep.
const awake = () => navigator.wakeLock?.request("screen").catch(() => {});
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") awake(); });
addEventListener("pointerdown", awake); // some browsers want a click first
awake();
(async () => {
  draw();
  if (!Store) return banner("The screen couldn't load. Refresh the page.");
  try { await Store.start(); } catch (e) { console.error(e); return banner("Can't reach the database. Refresh the page."); }
  if (!Store.demo) { let t; Store.onOnline(ok => { clearTimeout(t); if (ok) banner(""); else t = setTimeout(() => banner("Offline. Ready drinks won't show up."), 3000); }); }
  Store.onOpen(o => { open = o; draw(); });
})();
