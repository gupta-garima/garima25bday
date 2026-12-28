# Seven Deadly Sins: the open bar

| Page | Who it's for |
|---|---|
| `index.html` | Guests: menu, wheel, the line |
| `bartender.html` | The bar: orders, sold out, close the bar |
| `screen.html` | A laptop or TV by the bar: shows whose drink is ready |
| `stats.html` | You: locked with its own password |

## Setup (once, in the Firebase console)

Open the `garima-s-24th-birthday` project at console.firebase.google.com.

1. **Authentication > Sign-in method:** turn on **Anonymous** and **Email/Password**.
2. **Authentication > Users > Add user:** email `bartender@garima25.party`, and a strong password you pick. This is the bartender login. Then add a second user, `stats@garima25.party`, with your stats password. Do both before sharing the link, and never write either password in these files: the repo is public.
3. **Realtime Database > Rules:** replace everything with the contents of `database.rules.json`, then Publish. Skip this and nothing is protected. Last year's orders stay saved, but last year's site will stop working.
4. Put these files in a GitHub repo and turn on Pages (Settings > Pages > main). The link preview image in `index.html` assumes the repo is called `garima25bday`.

## Test it before the party

1. On your phone, order a drink. Every order button should lock.
2. On another device, open `bartender.html`, log in, tap **Ready**, then **Picked up**. Your phone should buzz or show the alert, then unlock.
3. On the bartender page, tap **Delete everything** to clear the tests. Anyone who had a page open needs to refresh and enter their name again.

## The ready screen

Open `screen.html` on a laptop or TV by the bar and turn off its sleep setting. Names stay up until **Picked up**. It makes no sound.

## Texting guests

Guests give a number when they join (set `needPhone` to `false` in `config.js` to make it optional). When the bar taps **Ready + text**, the page sends the text itself through textbelt.com.

1. Buy a key at textbelt.com. Get more texts than you think you need: one per drink, plus extras.
2. On the bar's iPad, open the bartender page, scroll to **Texting**, paste the key and tap **Save key**. It stays on that iPad. (Or open `bartender.html#key=YOURKEY` once and it saves itself.) Never put it in these files, because the repo is public.
3. Send a test to an iPhone, and to an Android or two if any are coming.

Good to know:

- Texts come from Textbelt's numbers, not yours. A guest's first one also says "Reply STOP to unsubscribe."
- Textbelt won't text internet numbers like Google Voice. The card shows an error if a text fails, with a **Use Messages** button as backup.
- Without a key, the button opens Messages with the text already written.
- Textbelt keeps its logs, including numbers, for 60 days.

## The next day

Open `stats.html` and enter the stats password. The bartender login can't see any stats, during or after the party. To let guests look, send them the link and the password. It only opens the stats, nothing else.

Then on the bartender page, tap **Delete phone numbers**.

Drinks only count once the bar taps **Picked up**. Add `?demo` to any page address to play with it without touching the real orders.
