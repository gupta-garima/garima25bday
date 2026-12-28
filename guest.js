let me = null, open = {}, settings = {}, sending = false, wasReady = null, spinning = false, audio = null;
$("who").textContent = PARTY.title;
if (PARTY.needPhone) $("phone").required = true; else $("phone").placeholder = "Cell number (optional)";

const SAY = {
  "has-open": "You already have a drink coming. Pick that one up first.",
  "refused": "The bar can't take that right now. It may be closed or out of that drink.",
};
const mine = () => open[Store.uid()];
const out = d => !!settings.soldOut?.[d.id];

function drawMenu() {
  const busy = !!mine() || sending;
  $("menu").replaceChildren(...DRINKS.map(d => el("article", { className: "drink" + (out(d) ? " out" : ""), style: { "--c": d.color } },
    pic(d), el("div", {},
      el("p", { className: "sin", textContent: d.sin }), el("h3", { textContent: d.name }),
      el("p", { className: "type", textContent: d.type }), el("p", { className: "mix", textContent: d.mix }),
      el("button", { className: "btn", disabled: busy || out(d) || !!settings.closed, onclick: () => order(d),
        textContent: out(d) ? "Sold out" : settings.closed ? "Bar's closed" : busy ? "One at a time" : "Order", "aria-label": "Order " + d.name })))));
  $("spin").disabled = spinning || busy || !!settings.closed || DRINKS.every(out);
  $("spin").textContent = settings.closed ? "Bar's closed" : busy ? "Finish your order first" : "Spin for your sin";
}
function drawQueue() {
  const rows = Object.entries(open).sort((a, b) => a[1].at - b[1].at);
  $("queue").replaceChildren(...rows.map(([uid, o]) => el("li", { className: (uid === Store.uid() ? "mine " : "") + (o.status === "ready" ? "up" : "") },
    pic(drinkById(o.drink)), el("span", { textContent: o.name }), el("span", { textContent: o.status === "ready" ? "Ready" : drinkById(o.drink).name }))));
  if (!rows.length) $("queue").append(el("li", { className: "soft", textContent: "No one's waiting. Suspiciously well behaved." }));
}
function drawMine() {
  const o = mine(), box = $("mine"); box.hidden = !o; if (!o) { wasReady = false; return; }
  const d = drinkById(o.drink), up = o.status === "ready";
  const ahead = Object.values(open).filter(x => x.status === "pending" && x.at < o.at).length;
  box.className = up ? "up" : "";
  box.replaceChildren(el("div", {}, pic(d), el("div", { className: "txt" },
    el("strong", { textContent: up ? `${d.name} is ready` : d.name }),
    el("span", { className: "soft", textContent: up ? "Go grab it at the bar." : ahead ? `${ahead} ${ahead === 1 ? "order" : "orders"} ahead of you` : "You're next" })),
    !up && el("button", { className: "btn quiet", textContent: "Cancel", onclick: cancel })));
  if (up && wasReady === false) alertReady(d);
  wasReady = up;
}
function draw() { drawMenu(); drawQueue(); drawMine(); }

function alertReady(d) {
  try { navigator.vibrate?.([200, 100, 200]); } catch {}
  try { [660, 880, 1320].forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .18;
    o.frequency.value = f; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .5); }); } catch {}
  if (!document.querySelector("dialog[open]")) ask({ title: "Your drink's ready", body: `${d.name} is waiting at the bar.`, yes: "On my way", no: null, drink: d });
}
// Phones only allow sound after a tap, so set it up on the first one.
addEventListener("pointerdown", () => { try { audio ||= new AudioContext(); audio.resume(); } catch {} });

async function order(d) {
  if (sending || mine()) return;
  if (!me) return $("join").showModal();
  if (!await ask({ title: d.name, body: `${d.type}. You can have one order in at a time.`, yes: "Order it", drink: d })) return;
  sending = true; drawMenu();
  try { await Store.order(d.id); }
  catch (e) { console.error(e); await ask({ title: "That didn't go through", body: SAY[e.code] || "Check your signal and try again.", yes: "OK", no: null }); }
  sending = false; draw();
}
async function cancel() {
  if (!await ask({ title: "Cancel this drink?", yes: "Cancel it", no: "Keep it" })) return;
  try { await Store.cancel(); } catch { ask({ title: "Too late to cancel", body: "The bar already made it.", yes: "OK", no: null }); }
}

/* wheel */
let turned = 0;
(function drawWheel() {
  const n = DRINKS.length, a = 2 * Math.PI / n, at = (r, t) => `${(r * Math.sin(t)).toFixed(2)} ${(-r * Math.cos(t)).toFixed(2)}`;
  $("wheel").innerHTML = `<svg viewBox="-102 -102 204 204" aria-hidden="true">` + DRINKS.map((d, i) =>
    `<path d="M0 0L${at(98, (i - .5) * a)}A98 98 0 0 1 ${at(98, (i + .5) * a)}Z" fill="${d.color}" stroke="#1a0b0e" stroke-width="2"/>
     <g transform="rotate(${i * 360 / n})"><text y="-78" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="12" fill="#1a0b0e">${d.sin}</text>
     <image href="img/${d.id}.webp" x="-18" y="-72" width="36" height="42"/></g>`).join("") +
    `<circle r="98" fill="none" stroke="#e3261d" stroke-width="5"/><circle r="13" fill="#1a0b0e" stroke="#e3261d" stroke-width="4"/></svg>`;
})();
$("spin").onclick = () => {
  if (spinning || mine()) return;
  const pool = DRINKS.filter(d => !out(d)), d = pool[Math.floor(Math.random() * pool.length)], step = 360 / DRINKS.length;
  const land = (360 - DRINKS.indexOf(d) * step + (Math.random() - .5) * step * .7 + 360) % 360;
  turned += 360 * 5 + ((land - turned % 360) + 360) % 360;
  spinning = true; drawMenu(); $("wheel").firstElementChild.style.transform = `rotate(${turned}deg)`;
  setTimeout(() => { spinning = false; drawMenu(); order(d); }, matchMedia("(prefers-reduced-motion:reduce)").matches ? 100 : 4400);
};

/* name */
$("joinForm").onsubmit = async e => {
  e.preventDefault(); $("nameOops").textContent = "";
  try { await Store.setPhone($("phone").value); me = await Store.join($("name").value); $("join").close(); }
  catch (x) { console.error(x); $("nameOops").textContent = x.code === "taken" ? "Someone's already using that name. Add your last initial." : x.code === "phone" ? "That number looks off. Outside the US, start with + and the country code." : x.code === "empty" ? "Use letters or numbers." : "Couldn't save that. Check your signal and try again."; }
};
$("rename").onclick = async () => { $("name").value = me || ""; try { $("phone").value = await Store.myPhone(); } catch {} $("join").showModal(); };

// Say what's actually wrong, so it can be fixed fast.
function why(e) {
  const c = String(e.code || "") + " " + String(e.message || e);
  if (/restricted-operation|operation-not-allowed|configuration-not-found/.test(c)) return "Setup: Anonymous sign-in is off in Firebase.";
  if (/permission.denied/i.test(c)) return "Setup: the database rules aren't published.";
  if (/network|offline/i.test(c)) return "No connection. Check your wifi and refresh.";
  return "Refresh, or order in person. (" + (e.code || e.message || "unknown error") + ")";
}
(async () => {
  drawMenu();
  if (!Store) return banner("Ordering couldn't load. Refresh, or order at the bar.");
  try { await Store.start(); me = await Store.me(); } catch (e) { console.error(e); return banner("Can't reach the bar. " + why(e)); }
  if (Store.demo) banner("Preview: orders stay on this device");
  else { let t; Store.onOnline(ok => { clearTimeout(t); if (ok) banner(""); else t = setTimeout(() => banner("You're offline. Orders won't go through yet."), 3000); }); }
  Store.onSettings(s => { settings = s; draw(); });
  Store.onOpen(o => { open = o; draw(); });
  if (!me || (PARTY.needPhone && !await Store.myPhone().catch(() => "skip"))) { $("name").value = me || ""; $("join").showModal(); }
})();
