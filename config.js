// Everything you might want to change lives here.
const PARTY = {
  host: "Garima",
  title: "Garima's 25th",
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
  { id: "lust",     sin: "Lust",     name: "Forbidden Kiss",     type: "Cosmopolitan",                color: "#ff8fb3", mix: "Vodka, Triple sec, Cranberry juice, Lime juice" },
  { id: "envy",     sin: "Envy",     name: "Green-Eyed Monster", type: "Midori Sour",                 color: "#a3e07f", mix: "Midori, Lemon juice, Lime juice, Sprite" },
  { id: "greed",    sin: "Greed",    name: "Gold Digger",        type: "Whiskey Sour",                color: "#f2c868", mix: "Bourbon, Lemon juice, Simple syrup" },
  { id: "wrath",    sin: "Wrath",    name: "Gates of Hell",      type: "Fireball Apple Cider Cocktail", color: "#ff9a5c", mix: "Fireball, Apple cider, Ginger beer, Grenadine" },
  { id: "gluttony", sin: "Gluttony", name: "Guilty Pleasure",    type: "Espresso Martini",            color: "#e0bd97", mix: "Vodka, Kahlúa, Espresso, Baileys" },
  { id: "sloth",    sin: "Sloth",    name: "Good Night",         type: "AMF",                         color: "#86c5ff", mix: "Vodka, Gin, White rum, Tequila, Blue curaçao, Sweet and Sour mix, Sprite" },
  { id: "pride",    sin: "Pride",    name: "Loud & Proud",       type: "Vodka Cranberry",             color: "#ff8078", mix: "Vodka, Cranberry juice, Lime" },
];
const drinkById = id => DRINKS.find(d => d.id === id) || { id, sin: "?", name: String(id), type: "", mix: "", color: "#fff" };
