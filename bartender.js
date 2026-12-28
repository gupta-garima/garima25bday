let open = {}, settings = {}, phones = {};
const ago = t => { const m = Math.floor(Math.max(0, Date.now() - t) / 6e4); return m < 1 ? "just now" : m < 90 ? m + " min ago" : Math.round(m / 60) + " hr ago"; };
// Texts go out through textbelt.com once a key is saved (on this device only, never in these files).
// With no key, or if a send fails, the button opens Messages with the text already written.
let key = ""; try { key = localStorage.getItem("sins-text-key") || ""; } catch {}
addEventListener("hashchange", () => { if (location.hash.startsWith("#key=")) location.reload(); });
// A private link ending in #key=... saves the key on this device, then wipes it from the address bar.
if (location.hash.startsWith("#key=")) {
  key = decodeURIComponent(location.hash.slice(5)).trim();
  try { localStorage.setItem("sins-text-key", key); } catch {}
  history.replaceState(null, "", location.pathname + location.search);
}
const texts = {}; // what happened to each order's text: { say, bad, busy }
const tapped = {};
const auto = () => Store.demo || !!key;
const message = o => `${PARTY.host}'s party: ${o.name}, your ${drinkById(o.drink).name} is ready at the bar!`;
const smsLink = (p, msg) => `sms:${p}?&body=${encodeURIComponent(msg)}`;
const wait = ms => new Promise(r => setTimeout(r, ms));
const API = "https://textbelt.com/";
// Sends plain form data on purpose: browsers let it through without asking the other site's permission first.
// "blind" = the request got there but the browser won't show us the answer. "blocked" = it never got there.
async function textbelt(path, form) {
  let r;
  try { r = await fetch(API + path, form ? { method: "POST", body: new URLSearchParams(form) } : {}); }
  catch (e) {
    console.error(e);
    const up = await fetch(API, { mode: "no-cors" }).then(() => true, () => false);
    throw err(up ? "blind" : "blocked", String(e.message));
  }
  const raw = await r.text();
  try { return JSON.parse(raw); } catch { throw err("odd", `Textbelt had a problem (error ${r.status})`); }
}
const BLOCKED = "This device can't reach textbelt.com. An ad blocker, VPN or this wifi may be blocking it.";
async function send(phone, msg) {
  if (Store.demo) { await wait(700); return { success: true }; }
  const d = await textbelt("text", { phone, message: msg, key }); if (d.quotaRemaining != null) showLeft(d.quotaRemaining); return d;
}
async function textGuest(uid, o) {
  const k = uid + o.at, t = texts[k] ||= {}; if (t.busy) return;
  Object.assign(t, { busy: true, bad: false, say: "Sending the text..." }); draw();
  try {
    const d = await send(phones[uid], message(o));
    if (!d.success) Object.assign(t, { bad: true, say: "Text didn't send: " + (d.error || "unknown problem") });
    else { t.say = Store.demo ? "Text sent (pretend, this is the preview)" : "Text sent"; if (d.textId) check(k, d.textId); }
  } catch (e) { console.error(e); Object.assign(t, e.code === "blind" ? { say: "Text sent (Textbelt didn't confirm)" } : { bad: true, say: "Text didn't send: " + (e.code === "blocked" ? BLOCKED : e.message) }); }
  t.busy = false; draw();
}
// Carriers sometimes reject a text after accepting it, so look once more.
async function check(k, id) { await wait(25000); try { const d = await textbelt("status/" + encodeURIComponent(id));
  if (d.status === "FAILED") { Object.assign(texts[k], { bad: true, say: "The carrier rejected this text." }); draw(); } } catch {} }
const run = async (b, fn) => { if (b) b.disabled = true; try { await fn(); } catch (e) { console.error(e); if (b) b.disabled = false; ask({ title: "That didn't save", body: "Check the connection and try again.", yes: "OK", no: null }); } };

function draw() {
  const rows = Object.entries(open).sort((a, b) => a[1].at - b[1].at), todo = rows.filter(r => r[1].status === "pending");
  $("count").textContent = todo.length ? `${todo.length} to make` : "Nothing to make";
  document.title = (todo.length ? `(${todo.length}) ` : "") + "Bartender";
  $("need").replaceChildren(...DRINKS.map(d => [d, todo.filter(r => r[1].drink === d.id).length]).filter(x => x[1]).map(([d, n]) => el("li", {}, el("b", { textContent: n }), d.name)));
  $("orders").replaceChildren(...rows.map(([uid, o]) => {
    const d = drinkById(o.drink), up = o.status === "ready";
    const p = phones[uid], t = texts[uid + o.at], link = p && smsLink(p, message(o));
    const main = !up && p && !auto() ? el("a", { className: "btn", href: link, textContent: "Ready + text" }) : el("button", { className: "btn", textContent: up ? "Picked up" : p ? "Ready + text" : "Ready" });
    main.onclick = e => {
      // "Picked up" lands where "Ready" was, so ignore a double tap.
      if (up && Date.now() - (tapped[uid + o.at] || 0) < 1500) return e.preventDefault();
      if (!up) tapped[uid + o.at] = Date.now();
      run(main, async () => { if (up) return Store.handOff(uid, o); await Store.markReady(uid); if (p && auto()) textGuest(uid, o); });
    };
    return el("article", { className: "card" + (up ? " up" : "") }, pic(d), el("div", {},
      el("p", { className: "for", textContent: o.name }), el("h3", { textContent: d.name }),
      el("p", { className: "soft", textContent: `${d.type}: ${d.mix}` }),
      el("p", { className: "soft", textContent: up ? `Waiting for pickup, ready ${ago(o.readyAt)}` : `Ordered ${ago(o.at)}` }), up && t && el("p", { style: { color: t.bad ? "var(--hot)" : "#a3e07f", "font-weight": 700 }, textContent: t.say })),
      el("div", { className: "row" }, main, up && p && auto() && el("button", { className: "btn quiet", textContent: "Text again", disabled: !!t?.busy, onclick: () => textGuest(uid, o) }),
        up && p && (!auto() || t?.bad) && el("a", { className: "btn quiet", href: link, textContent: auto() ? "Use Messages" : "Text again" }), el("button", { className: "btn quiet", textContent: "Remove", onclick: async () => {
        if (await ask({ title: `Remove ${o.name}'s drink?`, body: "They can order again after this.", yes: "Remove it" })) run(null, () => Store.remove(uid)); } })));
  }));
  $("closed").textContent = settings.closed ? "Open the bar" : "Close the bar";
  $("sold").replaceChildren(...DRINKS.map(d => { const on = !!settings.soldOut?.[d.id];
    return el("button", { className: "btn quiet" + (on ? " on" : ""), "aria-pressed": String(on), textContent: d.name + (on ? ": sold out" : ""), onclick: () => run(null, () => Store.set("soldOut/" + d.id, !on)) }); }));
}
$("closed").onclick = () => run(null, () => Store.set("closed", !settings.closed));
$("wipe").onclick = async () => { if (await ask({ title: "Delete everything?", body: "All names, orders and stats. You can't undo this.", yes: "Delete it all", no: "Keep it" })) run(null, () => Store.wipe()); };
$("logout").onclick = async () => { await Store.logout(); location.reload(); };
const showLeft = n => { $("left").textContent = `${n} ${n === 1 ? "text" : "texts"} left on your key.`; $("left").classList.toggle("oops", n < 15); };
async function drawTexting() {
  $("autoSay").textContent = Store.demo ? "Preview: texts are pretend here." : key ? "Texts send by themselves when you tap Ready + text." : "No key yet, so each text opens in Messages and you hit send.";
  $("keyForm").hidden = !!key || Store.demo; $("dropKey").hidden = !key; $("left").textContent = "";
  if (key && !Store.demo) try { const d = await textbelt("quota/" + encodeURIComponent(key)); if (d.success) showLeft(d.quotaRemaining); else $("left").textContent = "Textbelt doesn't recognize that key."; } catch (e) { $("left").textContent = e.code === "blind" ? "Can't show how many texts are left, but sending should still work." : e.code === "blocked" ? BLOCKED : e.message; }
}
const saveKey = v => { key = v; try { v ? localStorage.setItem("sins-text-key", v) : localStorage.removeItem("sins-text-key"); } catch {} drawTexting(); draw(); };
$("keyForm").onsubmit = e => { e.preventDefault(); const v = $("key").value.trim(); $("key").value = ""; if (v) saveKey(v); };
$("dropKey").onclick = () => saveKey("");
$("testForm").onsubmit = async e => { e.preventDefault(); const say = $("testOops"); say.textContent = ""; let p;
  try { p = cleanPhone($("testPhone").value); if (!p) throw 0; } catch { say.textContent = "That number looks off."; return; }
  const msg = `${PARTY.host}'s party: test from the bar. If you got this, texting works!`;
  if (!auto()) { location.href = smsLink(p, msg); return; }
  say.textContent = "Sending..."; try { const d = await send(p, msg); say.textContent = d.success ? "Sent. Check that phone." : "Didn't send: " + (d.error || "unknown problem"); } catch (x) { console.error(x); say.textContent = x.code === "blind" ? "Sent, but Textbelt didn't confirm it. Check that phone." : x.code === "blocked" ? BLOCKED : x.message; } };
$("forget").onclick = async () => { if (await ask({ title: "Delete all phone numbers?", body: "You won't be able to text anyone after this.", yes: "Delete them" })) run(null, () => Store.forgetPhones()); };
function start() {
  $("login").hidden = true; $("app").hidden = false; drawTexting();
  if (Store.demo) banner("Preview: orders stay on this device"); else { let t; Store.onOnline(ok => { clearTimeout(t); if (ok) banner(""); else t = setTimeout(() => banner("Offline. New orders won't show up."), 3000); }); }
  Store.onPhones(p => { phones = p; draw(); }); Store.onSettings(s => { settings = s; draw(); }); Store.onOpen(o => { open = o; draw(); });
  setInterval(draw, 30000);
}
$("login").onsubmit = async e => { e.preventDefault(); $("pwOops").textContent = "";
  try { await Store.login($("pw").value); $("pw").value = ""; start(); } catch (x) { console.error(x); $("pwOops").textContent = /network/.test(x.code) ? "No connection." : /too-many/.test(x.code) ? "Too many tries. Wait a minute." : "Wrong password."; } };
(async () => {
  if (!Store) return banner("Couldn't load the bar. Refresh the page.");
  try { if (await Store.startBar()) start(); else $("login").hidden = false; } catch (e) { console.error(e); banner("Can't reach the database. Refresh the page."); }
})();
