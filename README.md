# Sketchy

A party drawing game for phones. Everyone draws the same scene, except **Sketchy**, whose scene has one thing swapped, and who doesn't know it. After drawing, Sketchy finds out and secretly doodles on someone else's drawing. Then everyone discusses and places 5 accusation tokens.

## How it's built

- Static site served by GitHub Pages (`index.html`, `app.js`, `style.css`, `chars.js`, `deck.js`).
- Live game state in Firebase Realtime Database (project `sketchy-8f47c`), anonymous sign-in.
- `config.js` holds the Firebase web config (not secret; access is controlled by the rules).
- `database.rules.json` is a copy of the security rules. Paste it into Firebase → Realtime Database → Rules when it changes.

## Files

| File | What it is |
|---|---|
| `app.js` | Game logic and screens |
| `deck.js` | Scene deck (slots with near-neighbour swaps) |
| `chars.js` | Player inks and stick-figure characters |
| `style.css` | Look (Case File palette) |

## Playtest data

Public, read-only:
- `archive/<ROOMCODE>_<n>`: each game's rounds, bets and scores (saved after every round)
- `notes`: playtest notes
- `ratings`: scene difficulty ratings
