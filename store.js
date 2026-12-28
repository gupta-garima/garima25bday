// The only file that talks to the database. Pages call Store.*
//
//   guests/{uid}   { name }                       who is on this phone
//   names/{name}   uid                            stops two people using one name
//   phones/{uid}   number                         optional, only the bar can read it
//   open/{uid}     { name, drink, status, at }    ONE slot per guest = one open order
//   history/{id}   finished drinks, only the stats login can read it
//   settings       { closed, soldOut }
//
// The limit is the shape of the data: a guest has one slot, and database.rules.json
// refuses to write to it while it's full. Tapping faster can't get around that.
const err = (code, m) => Object.assign(new Error(m || code), { code });
// "(415) 555-0123" -> "+14155550123". Empty stays empty, nonsense throws.
const cleanPhone = s => { const plus = /^\s*\+/.test(s); let d = s.replace(/\D/g, ""); if (!d) return "";
  if (!plus && d.length === 11 && d[0] === "1") d = d.slice(1);
  if (plus ? d.length < 8 || d.length > 15 : d.length !== 10) throw err("phone"); return plus ? "+" + d : "+1" + d; };

const Store = (() => {
  const demo = PARTY.demo || new URLSearchParams(location.search).has("demo");
  const cleanName = s => s.replace(/[.#$\[\]\/\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, 24);
  const nameKey = s => s.toLowerCase();
  const finished = (uid, o, now) => ({ uid, name: o.name, drink: o.drink, at: o.at, readyAt: o.readyAt || now, doneAt: now });

  /* ---------- demo: same behaviour, kept in this browser ---------- */
  function demoStore() {
    const K = "sins-demo-" + PARTY.key;
    let mem = null, subs = [];
    const read = () => { try { return JSON.parse(localStorage.getItem(K)) || mem || {}; } catch { return mem || {}; } };
    const fire = () => subs.forEach(f => f());
    const change = fn => { const d = read(); for (const k of ["guests","names","phones","open","history","settings"]) d[k] ||= {};
      fn(d); mem = d; try { localStorage.setItem(K, JSON.stringify(d)); } catch {} fire(); };
    addEventListener("storage", e => e.key === K && fire());
    const on = path => cb => { const f = () => cb(read()[path] || {}); subs.push(f); f(); };
    const uid = "me";
    return {
      demo: true, uid: () => uid,
      async start() {}, async startBar() { return true; }, async login() {}, async logout() {},
      async unlockStats(pw) { if (PARTY.demoPassword && pw !== PARTY.demoPassword) throw err("wrong"); },
      async me() { return read().guests?.[uid]?.name || null; },
      async join(raw) { const n = cleanName(raw); if (!n) throw err("empty");
        const o = read().names?.[nameKey(n)]; if (o && o !== uid) throw err("taken");
        change(d => { const old = d.guests[uid]?.name; if (old) delete d.names[nameKey(old)]; d.guests[uid] = { name: n }; d.names[nameKey(n)] = uid; }); return n; },
      async myPhone() { return read().phones?.[uid] || ""; },
      async setPhone(raw) { const p = cleanPhone(raw); change(d => { if (p) d.phones[uid] = p; else delete d.phones[uid]; }); },
      onPhones: on("phones"), async forgetPhones() { change(d => { d.phones = {}; }); },
      async order(drink) { const d0 = read(); if (d0.open?.[uid]) throw err("has-open");
        if (d0.settings?.closed || d0.settings?.soldOut?.[drink]) throw err("refused");
        change(d => { d.open[uid] = { name: d.guests[uid].name, drink, status: "pending", at: Date.now() }; }); },
      async cancel() { change(d => { if (d.open[uid]?.status === "pending") delete d.open[uid]; }); },
      onOpen: on("open"), onHistory: on("history"), onSettings: on("settings"), onOnline: cb => cb(true),
      async markReady(u) { change(d => { if (d.open[u]) Object.assign(d.open[u], { status: "ready", readyAt: Date.now() }); }); },
      async handOff(u, o) { change(d => { if (!d.open[u]) return; d.history[o.at + "-" + u] = finished(u, o, Date.now()); delete d.open[u]; }); },
      async remove(u) { change(d => { delete d.open[u]; }); },
      async set(k, v) { change(d => { const [a, b] = k.split("/"); if (b) (d.settings[a] ||= {})[b] = v; else d.settings[a] = v; }); },
      async wipe() { change(d => { for (const k in d) d[k] = {}; }); },
      seed(h, o, p) { change(d => { Object.assign(d.history, h); Object.assign(d.open, o); Object.assign(d.phones, p); }); },
    };
  }

  /* ---------- the real thing ---------- */
  function liveStore() {
    let app, db, auth, user;
    const ref = p => db.ref(PARTY.key + (p ? "/" + p : ""));
    const now = firebase.database.ServerValue.TIMESTAMP;
    // The bar gets its own session, so logging in never knocks out a guest tab on the same phone.
    const open = name => { app = name ? firebase.initializeApp(firebaseConfig, name) : firebase.initializeApp(firebaseConfig); db = app.database(); auth = app.auth(); };
    const settled = () => new Promise(r => { const off = auth.onAuthStateChanged(u => { off(); r(u); }); });
    const on = path => (cb, bad) => ref(path).on("value", s => cb(s.val() || {}), bad || (e => console.error(path, e)));
    const S = {
      demo: false, uid: () => user && user.uid,
      async start() { open(); user = await settled() || (await auth.signInAnonymously()).user; },
      async startBar() { open("bar"); user = await settled(); return !!user && user.email === PARTY.barEmail; },
      async login(pw) { user = (await auth.signInWithEmailAndPassword(PARTY.barEmail, pw)).user; },
      async logout() { await auth.signOut(); },
      // Never remembered: the stats page asks for the password every time.
      async unlockStats(pw) { if (!app) { open("stats"); await auth.setPersistence(firebase.auth.Auth.Persistence.NONE); }
        user = (await auth.signInWithEmailAndPassword(PARTY.statsEmail, pw)).user; },
      async me() { return (await ref("guests/" + user.uid + "/name").get()).val(); },
      async join(raw) {
        const n = cleanName(raw), k = nameKey(n); if (!n) throw err("empty");
        const owner = (await ref("names/" + k).get()).val();
        if (owner && owner !== user.uid) throw err("taken");
        const old = await S.me(), up = {};
        if (old && nameKey(old) !== k) up["names/" + nameKey(old)] = null;
        up["names/" + k] = user.uid; up["guests/" + user.uid] = { name: n };
        await ref().update(up); return n;
      },
      async myPhone() { return (await ref("phones/" + user.uid).get()).val() || ""; },
      async setPhone(raw) { await ref("phones/" + user.uid).set(cleanPhone(raw) || null); },
      onPhones: on("phones"), async forgetPhones() { await ref("phones").remove(); },
      async order(drink) {
        const name = await S.me();
        try { await ref("open/" + user.uid).set({ name, drink, status: "pending", at: now }); }
        catch (e) { throw err((await ref("open/" + user.uid).get()).exists() ? "has-open" : "refused", e.message); }
      },
      async cancel() { await ref("open/" + user.uid).remove(); },
      onOpen: on("open"), onHistory: on("history"), onSettings: on("settings"),
      onOnline: cb => db.ref(".info/connected").on("value", s => cb(!!s.val())),
      async markReady(u) { await ref("open/" + u).update({ status: "ready", readyAt: now }); },
      // Saving to history and freeing the slot happen together or not at all.
      async handOff(u, o) { await ref().update({ ["history/" + o.at + "-" + u]: finished(u, o, now), ["open/" + u]: null }); },
      async remove(u) { await ref("open/" + u).remove(); },
      async set(k, v) { await ref("settings/" + k).set(v); },
      async wipe() { await ref().remove(); },
    };
    return S;
  }

  if (demo) return demoStore();
  if (typeof firebase === "undefined") return null; // pages show an error instead of pretending to work
  return liveStore();
})();

/* ---------- small shared helpers ---------- */
const $ = id => document.getElementById(id);
// Text always goes in as text, so a name can never run as code.
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "style") for (const [p, x] of Object.entries(v)) n.style.setProperty(p, x);
    else if (k in n) n[k] = v; else n.setAttribute(k, v);
  }
  n.append(...kids.filter(x => x != null && x !== false));
  return n;
}
const pic = (d, cls) => el("img", { src: `img/${d.id}.webp`, alt: "", className: cls || "" });
// Nice in-page yes/no, resolves true or false.
function ask({ title, body, yes, no = "Never mind", drink }) {
  return new Promise(done => {
    const dlg = el("dialog", { className: "ask" });
    const close = v => { dlg.close(); dlg.remove(); done(v); };
    dlg.append(...[drink && pic(drink), el("h2", { textContent: title }), body && el("p", { textContent: body }),
      el("div", { className: "row" }, el("button", { className: "btn", textContent: yes, onclick: () => close(true) }),
        no && el("button", { className: "btn quiet", textContent: no, onclick: () => close(false) }))].filter(Boolean));
    dlg.addEventListener("cancel", e => { e.preventDefault(); close(false); });
    document.body.append(dlg); dlg.showModal();
  });
}
function banner(msg) { const b = $("banner"); b.textContent = msg || ""; b.hidden = !msg; }
if (Store && Store.demo) document.documentElement.classList.add("demo");
