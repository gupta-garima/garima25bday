// Everything you might want to change lives here.
const PARTY = {
  host: "Garima",
  title: "Garima's 25th",
  note: "Mocktails offered for select few only. Please see bar staff for more information.",
  key: "party2026",                      // where this party lives in the database
  barEmail: "bartender@garima25.party",  // the bartender login (not a real inbox)
  statsEmail: "stats@garima25.party",    // the stats login (not a real inbox); password is set in Firebase, never here
  needPhone: true,                       // false = guests can skip their number
  demo: false,                           // true = no database, everything stays in this browser
};

const firebaseConfig = {
  apiKey: "AIzaSyDyLdg4CiY0j8Yj2Geb2UyQvRHmoJ7-Y8E",
  authDomain: "garima-s-24th-birthday.firebaseapp.com",
  databaseURL: "https://garima-s-24th-birthday-default-rtdb.firebaseio.com",
  projectId: "garima-s-24th-birthday",
  storageBucket: "garima-s-24th-birthday.firebasestorage.app",
  messagingSenderId: "993503875378",
  appId: "1:993503875378:web:35cf8f3224c05bd7dac72b",
};

// If you add or rename an id here, change the drink list in database.rules.json too.
const DRINKS = [
  { id: "lust",     sin: "Lust",     name: "Forbidden Kiss",     type: "Cosmopolitan",                color: "#ff8fb3", mix: "Vodka, Triple Sec, Cranberry Juice, Lemon Juice" },
  { id: "envy",     sin: "Envy",     name: "Green-Eyed Monster", type: "Midori Sour",                 color: "#a3e07f", mix: "Midori, Vodka, Triple Sec, Lemon Juice" },
  { id: "greed",    sin: "Greed",    name: "Gold Digger",        type: "Whiskey Sour",                color: "#f2c868", mix: "Whiskey, Lemon Juice, Simple Syrup" },
  { id: "wrath",    sin: "Wrath",    name: "Gates of Hell",      type: "Fireball Apple Cider Cocktail", color: "#ff9a5c", mix: "Fireball, Vodka, Apple Cider, Ginger Beer" },
  { id: "gluttony", sin: "Gluttony", name: "Guilty Pleasure",    type: "Espresso Martini",            color: "#e0bd97", mix: "Vodka, Kahlúa, Espresso, Simple Syrup" },
  { id: "sloth",    sin: "Sloth",    name: "Good Night",         type: "AMF",                         color: "#86c5ff", mix: "Vodka, Gin, Rum, Tequila, Blue Curaçao, Lemon Juice, Simple Syrup, Sprite" },
  { id: "pride",    sin: "Pride",    name: "Loud & Proud",       type: "Vodka Cranberry",             color: "#ff8078", mix: "Vodka, Cranberry Juice" },
];
// The small print under the menu.
document.addEventListener("DOMContentLoaded", () => { const m = document.getElementById("menu");
  if (m && PARTY.note) m.insertAdjacentElement("afterend", Object.assign(document.createElement("p"), { className: "soft", textContent: PARTY.note, style: "text-align:center;padding:6px 0 30px" })); });
const drinkById = id => DRINKS.find(d => d.id === id) || { id, sin: "?", name: String(id), type: "", mix: "", color: "#fff" };
