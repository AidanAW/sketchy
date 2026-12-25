// Player inks and stick-figure characters. Ink and character are chosen separately:
// ink is one per player; characters can be shared. Accessories are drawn in the player's ink.
window.SK_INKS = {"Slate": "#34557F", "Moss": "#4E6A33", "Plum": "#6B4A7E", "Teal": "#2F6F73", "Ochre": "#946519", "Rose": "#9C4E6A", "Walnut": "#6E4B32", "Charcoal": "#3A3835"};
window.SK_RED = '#C62828';
window.SK_CHARS = [
{
"id": "gentleman",
"name": "Gentleman",
"ink": "Plum",
"acc": "<circle cx=\"44.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><circle cx=\"55.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><circle cx=\"55.5\" cy=\"33\" r=\"3.9\" fill=\"none\" stroke=\"{c}\" stroke-width=\"1.4\"/><path d=\"M59.3 32 Q70.6 30.6 70.2 42 Q69.6 52 62 58\" fill=\"none\" stroke=\"{c}\" stroke-width=\"0.6\"/><path d=\"M46.8 45.6 Q50 47 53.2 45.6\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><path d=\"M47.6 41.2 Q50 40.2 52.4 41.2 Q50 42.6 47.6 41.2 Z\" fill=\"{c}\"/><path d=\"M50 41.6 C46 40 41.6 43.8 36.8 42.6 C33.2 41.6 31.6 37.8 33.8 35.6 C35.8 33.6 39 34.8 38.8 37.6 C38.6 40 35.8 40.6 34.8 39 C34 37.8 35 36.6 36.1 37.2\" fill=\"none\" stroke=\"{c}\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M 50 41.6 C 54 40 58.4 43.8 63.2 42.6 C 66.8 41.6 68.4 37.8 66.2 35.6 C 64.2 33.6 61 34.8 61.2 37.6 C 61.4 40 64.2 40.6 65.2 39 C 66 37.8 65 36.6 63.9 37.2\" fill=\"none\" stroke=\"{c}\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"
},
{
"id": "pirate",
"name": "Pirate",
"ink": "Rose",
"acc": "<circle cx=\"55.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><path d=\"M45 42 Q51 44.5 56 40\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M35.5 29 Q36 17 50 17 Q64 17 64.5 29 Z\" fill=\"{c}\"/><path d=\"M63 26 L73 21 L71 31 Z\" fill=\"{c}\"/><path d=\"M40.4 32.2 L35.8 29.2\" stroke=\"{c}\" stroke-width=\"1.6\"/><path d=\"M48.6 31.8 Q55 27 64 28.4\" fill=\"none\" stroke=\"{c}\" stroke-width=\"1.6\"/><ellipse cx=\"44.5\" cy=\"33.5\" rx=\"4.5\" ry=\"4\" fill=\"{c}\"/>"
},
{
"id": "commuter",
"name": "Commuter",
"ink": "Charcoal",
"acc": "<circle cx=\"44.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><circle cx=\"55.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><path d=\"M45 42 Q51 44.5 56 40\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M38 24 Q38 11 50 11 Q62 11 62 24 Z\" fill=\"{c}\"/><ellipse cx=\"50\" cy=\"24\" rx=\"17\" ry=\"3.2\" fill=\"{c}\"/><path d=\"M71 71 Q70.5 65 76 66\" fill=\"none\" stroke=\"{c}\" stroke-width=\"2.5\" stroke-linecap=\"round\"/><path d=\"M71 71 L73 122\" stroke=\"{c}\" stroke-width=\"2.2\"/><path d=\"M69.5 80 L75.5 79.5 L73 112 Z\" fill=\"{c}\"/>"
},
{
"id": "dj",
"name": "DJ",
"ink": "Teal",
"acc": "<path d=\"M44.5 40.5 Q50 45.5 55.5 40.5\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M34 33 Q33 14 50 14 Q67 14 66 33\" fill=\"none\" stroke=\"{c}\" stroke-width=\"3.5\"/><rect x=\"30\" y=\"28\" width=\"7\" height=\"12\" rx=\"2.5\" fill=\"{c}\"/><rect x=\"63\" y=\"28\" width=\"7\" height=\"12\" rx=\"2.5\" fill=\"{c}\"/><rect x=\"39.5\" y=\"29.5\" width=\"9.5\" height=\"6.5\" rx=\"2.5\" fill=\"{c}\"/><rect x=\"51\" y=\"29.5\" width=\"9.5\" height=\"6.5\" rx=\"2.5\" fill=\"{c}\"/><path d=\"M49 31.5 L51 31.5\" stroke=\"{c}\" stroke-width=\"1.6\"/>"
},
{
"id": "skier",
"name": "Skier",
"ink": "Moss",
"acc": "<circle cx=\"44.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><circle cx=\"55.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><path d=\"M44.5 40.5 Q50 45.5 55.5 40.5\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M36 25 Q36 12 50 12 Q64 12 64 25 Z\" fill=\"{c}\"/><rect x=\"35\" y=\"22.5\" width=\"30\" height=\"5.5\" rx=\"2.5\" fill=\"{c}\"/><path d=\"M38 23 V28 M42 23 V28 M46 23 V28 M50 23 V28 M54 23 V28 M58 23 V28 M62 23 V28\" stroke=\"#FBF8F0\" stroke-width=\"0.9\" opacity=\"0.6\"/><circle cx=\"50\" cy=\"9.5\" r=\"4.2\" fill=\"{c}\"/>"
},
{
"id": "wizard",
"name": "Wizard",
"ink": "Plum",
"acc": "<circle cx=\"44.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><circle cx=\"55.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><path d=\"M33 25 L57 1 L67 25 Z\" fill=\"{c}\"/><ellipse cx=\"50\" cy=\"25\" rx=\"19\" ry=\"3.5\" fill=\"{c}\"/><path d=\"M53 13 l1.2 2.6 2.8.3-2.1 1.9.6 2.8-2.5-1.4-2.5 1.4.6-2.8-2.1-1.9 2.8-.3z\" fill=\"#FBF8F0\"/><path d=\"M36.5 33 Q35 62 50 74 Q65 62 63.5 33 Q61 40.5 56 41 Q50 39.2 44 41 Q39 40.5 36.5 33 Z\" fill=\"{c}\"/><ellipse cx=\"50\" cy=\"46.5\" rx=\"4.6\" ry=\"2.6\" fill=\"#FFFDF6\"/><path d=\"M46.6 45.8 Q50 48.6 53.4 45.8\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><path d=\"M72.5 48 L72.5 124\" stroke=\"{c}\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><circle cx=\"72.5\" cy=\"44\" r=\"4\" fill=\"{c}\"/>"
},
{
"id": "viking",
"name": "Viking",
"ink": "Walnut",
"acc": "<circle cx=\"44.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><circle cx=\"55.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><path d=\"M35.5 27 Q36 14 50 14 Q64 14 64.5 27 Z\" fill=\"{c}\"/><path d=\"M37 22 Q26 20 27 8 Q31 17 38 17.5\" fill=\"#FBF8F0\" stroke=\"{c}\" stroke-width=\"2\" stroke-linejoin=\"round\"/><path d=\"M63 22 Q74 20 73 8 Q69 17 62 17.5\" fill=\"#FBF8F0\" stroke=\"{c}\" stroke-width=\"2\" stroke-linejoin=\"round\"/><path d=\"M36.3 33 Q36 55 50 60 Q64 55 63.7 33 Q61 40.5 56 41 Q50 39.2 44 41 Q39 40.5 36.3 33 Z\" fill=\"{c}\"/><ellipse cx=\"50\" cy=\"46.5\" rx=\"4.6\" ry=\"2.6\" fill=\"#FFFDF6\"/><path d=\"M46.6 45.8 Q50 48.6 53.4 45.8\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><path d=\"M68.5 80 L75 50\" stroke=\"{c}\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M74 51.6 Q81.4 50.2 85 55.4 Q83.2 60.8 76.6 64 Q79 58 74 51.6 Z\" fill=\"{c}\"/><path d=\"M74.6 51 L76.8 61.4\" stroke=\"{c}\" stroke-width=\"2\"/>"
},
{
"id": "cowpoke",
"name": "Cowpoke",
"ink": "Walnut",
"acc": "<circle cx=\"55.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><path d=\"M41.5 33.5 Q44.5 31 47.5 33.5\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"2\" stroke-linecap=\"round\"/><path d=\"M44.5 40.5 Q50 45.5 55.5 40.5\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M38 22 Q37 6 50 9 Q63 6 62 22 Z\" fill=\"{c}\"/><path d=\"M22 20 Q50 31 78 20 Q50 27 22 20 Z\" fill=\"{c}\" stroke=\"{c}\" stroke-width=\"3\" stroke-linejoin=\"round\"/>"
},
{
"id": "detective",
"name": "Detective",
"ink": "Slate",
"acc": "<circle cx=\"44.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><circle cx=\"55.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><path d=\"M45 42 Q51 44.5 56 40\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M36 26 Q36 13 50 13 Q64 13 64 26 Z\" fill=\"{c}\"/><path d=\"M36.5 24 L26 28 L37 28 Z M63.5 24 L74 28 L63 28 Z\" fill=\"{c}\"/><path d=\"M47 13 Q50 9 53 13\" fill=\"none\" stroke=\"{c}\" stroke-width=\"2\"/><circle cx=\"23\" cy=\"66\" r=\"6.5\" fill=\"none\" stroke=\"{c}\" stroke-width=\"2.8\"/><path d=\"M27.5 70.5 L31.5 74.5\" stroke=\"{c}\" stroke-width=\"3\" stroke-linecap=\"round\"/>"
},
{
"id": "graduate",
"name": "Graduate",
"ink": "Slate",
"acc": "<circle cx=\"44.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><circle cx=\"55.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><path d=\"M44.5 40.5 Q50 45.5 55.5 40.5\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M28 16 L50 9.5 L72 16 L50 22.5 Z\" fill=\"{c}\"/><path d=\"M39 19 L39 25 Q50 28 61 25 L61 19 L50 22.5 Z\" fill=\"{c}\"/><path d=\"M50 16 L67 18.5 L67 29\" fill=\"none\" stroke=\"{c}\" stroke-width=\"1.6\"/><rect x=\"65.5\" y=\"28\" width=\"3\" height=\"5\" rx=\"1\" fill=\"{c}\"/>"
},
{
"id": "royal",
"name": "Royal",
"ink": "Ochre",
"acc": "<g transform=\"translate(0 1.8)\"><path d=\"M37.5 23 L37 10 L43.5 16.5 L50 7 L56.5 16.5 L63 10 L62.5 23 Z\" fill=\"{c}\" stroke=\"{c}\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><circle cx=\"50\" cy=\"18\" r=\"1.8\" fill=\"#FBF8F0\"/><circle cx=\"42\" cy=\"19.5\" r=\"1.4\" fill=\"#FBF8F0\"/><circle cx=\"58\" cy=\"19.5\" r=\"1.4\" fill=\"#FBF8F0\"/></g><circle cx=\"44.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><circle cx=\"55.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><path d=\"M45 42 Q51 44.5 56 40\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/>"
},
{
"id": "artist",
"name": "Artist",
"ink": "Teal",
"acc": "<circle cx=\"44.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><circle cx=\"55.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><path d=\"M45 42 Q51 44.5 56 40\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><ellipse cx=\"47\" cy=\"22.5\" rx=\"16.5\" ry=\"5.5\" transform=\"rotate(-9 47 22.5)\" fill=\"{c}\"/><path d=\"M46.5 17.2 L47.5 13.6\" stroke=\"{c}\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M70 72 L77.5 61.5\" stroke=\"{c}\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M76.36 60.69 Q77.6 57.2 80.87 56.78 Q80.9 60 78.64 62.31 Z\" fill=\"{c}\"/>"
},
{
"id": "knitter",
"name": "Knitter",
"ink": "Charcoal",
"acc": "<circle cx=\"44.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><circle cx=\"55.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><path d=\"M44.5 40.5 Q50 45.5 55.5 40.5\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M36.4 31 Q35.6 20.5 50 20.5 Q64.4 20.5 63.6 31 Q58 25.6 50 26 Q42 25.6 36.4 31 Z\" fill=\"{c}\"/><circle cx=\"50\" cy=\"18.6\" r=\"4.4\" fill=\"{c}\"/><circle cx=\"44.5\" cy=\"33\" r=\"4\" fill=\"none\" stroke=\"{c}\" stroke-width=\"1.5\"/><circle cx=\"55.5\" cy=\"33\" r=\"4\" fill=\"none\" stroke=\"{c}\" stroke-width=\"1.5\"/><path d=\"M48.5 32.6 Q50 31.6 51.5 32.6\" fill=\"none\" stroke=\"{c}\" stroke-width=\"1.3\"/><circle cx=\"25.5\" cy=\"77\" r=\"5.2\" fill=\"{c}\"/><path d=\"M22 74 Q25.5 77 29 74 M21.5 79 Q25.5 76.5 29.5 79.5\" fill=\"none\" stroke=\"#FBF8F0\" stroke-width=\"0.8\"/><path d=\"M24 70 L35 62 M27 71 L33 60\" stroke=\"{c}\" stroke-width=\"1.4\" stroke-linecap=\"round\"/>"
},
{
"id": "star",
"name": "Star",
"ink": "Rose",
"acc": "<circle cx=\"44.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><circle cx=\"55.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><path d=\"M35 44.5 Q31.5 17.5 50 17.5 Q68.5 17.5 65 44.5 L61.2 44.5 Q62.6 31 56 26.5 Q49 31 39.2 30.5 Q38.4 38 39.2 44.5 Z\" fill=\"{c}\"/><circle cx=\"37.4\" cy=\"44\" r=\"2.6\" fill=\"none\" stroke=\"{c}\" stroke-width=\"1.4\"/><circle cx=\"62.6\" cy=\"44\" r=\"2.6\" fill=\"none\" stroke=\"{c}\" stroke-width=\"1.4\"/><path d=\"M45.6 41.6 Q48 40.2 50 41.3 Q52 40.2 54.4 41.6 Q50 45.6 45.6 41.6 Z\" fill=\"{c}\"/>"
},
{
"id": "witch",
"name": "Witch",
"ink": "Moss",
"acc": "<circle cx=\"44.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><circle cx=\"55.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><path d=\"M45 42 Q51 44.5 56 40\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M38.5 24.5 C33.6 27.5 33 36 34 44 C34.6 49 35.4 52.2 36.8 54.2 L41.4 52.6 C39.6 47 39.2 40 40 34.5 C40.5 30.5 41.8 27.6 43.6 26 Z\" fill=\"{c}\"/><path d=\"M 61.5 24.5 C 66.4 27.5 67 36 66 44 C 65.4 49 64.6 52.2 63.2 54.2 L 58.6 52.6 C 60.4 47 60.8 40 60 34.5 C 59.5 30.5 58.2 27.6 56.4 26 Z\" fill=\"{c}\"/><ellipse cx=\"50\" cy=\"24\" rx=\"22\" ry=\"3.6\" fill=\"{c}\"/><path d=\"M38.5 24 Q44 14 47 5 Q50 -1 58 5 Q53 6.5 55 13 Q57 19 61.5 24 Z\" fill=\"{c}\"/>"
},
{
"id": "sunhat",
"name": "Sunhat",
"ink": "Ochre",
"acc": "<circle cx=\"44.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><circle cx=\"55.5\" cy=\"33\" r=\"1.8\" fill=\"#24211D\"/><path d=\"M44.5 40.5 Q50 45.5 55.5 40.5\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path d=\"M38.5 24.5 C33.6 27.5 33 36 34 44 C34.6 49 35.4 52.2 36.8 54.2 L41.4 52.6 C39.6 47 39.2 40 40 34.5 C40.5 30.5 41.8 27.6 43.6 26 Z\" fill=\"{c}\"/><path d=\"M 61.5 24.5 C 66.4 27.5 67 36 66 44 C 65.4 49 64.6 52.2 63.2 54.2 L 58.6 52.6 C 60.4 47 60.8 40 60 34.5 C 59.5 30.5 58.2 27.6 56.4 26 Z\" fill=\"{c}\"/><path d=\"M39.5 24 Q39.5 12 50 12 Q60.5 12 60.5 24 Z\" fill=\"{c}\"/><ellipse cx=\"50\" cy=\"24.5\" rx=\"25\" ry=\"4.2\" fill=\"{c}\"/><rect x=\"39.5\" y=\"19.4\" width=\"21\" height=\"2.6\" fill=\"#FBF8F0\"/>"
}
];
window.SK_BANDIT = "<rect x=\"33\" y=\"28\" width=\"34\" height=\"9\" rx=\"3\" fill=\"#C62828\"/><circle cx=\"44.5\" cy=\"32.5\" r=\"2\" fill=\"#FFFDF6\"/><circle cx=\"55.5\" cy=\"32.5\" r=\"2\" fill=\"#FFFDF6\"/><path d=\"M44 41.5 Q50 44 57 40\" fill=\"none\" stroke=\"#24211D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/>";
window.skChar = function (id, ink) {
  const C = window.SK_CHARS;
  return C.find(c => c.id === id) || C.find(c => c.ink === ink) || C[0];
};
function skBody(top) {
  return '<g fill="none" stroke="#24211D" stroke-width="3" stroke-linecap="round"><circle cx="50" cy="35" r="14" fill="#FFFDF6"/><path d="' + (top ? 'M50 49V80M50 55L30 72M50 55L70 72' : 'M50 49V92M50 55L30 72M50 55L70 72M50 92L36 122M50 92L64 122') + '"/></g>';
}
function skAcc(ink, ch) {
  if (ink === 'Sketchy') return window.SK_BANDIT;
  const c = window.SK_INKS[ink] || window.SK_INKS.Charcoal;
  return window.skChar(ch, ink).acc.split('{c}').join(c);
}
// Full figure. ink = ink name or 'Sketchy'; ch = character id (optional).
window.skFig = function (ink, w, ch) {
  w = w || 60;
  return '<svg width="' + w + '" height="' + Math.round(w * 1.3) + '" viewBox="0 0 100 130" aria-hidden="true" style="overflow:visible">' + skBody(false) + skAcc(ink, ch) + '</svg>';
};
// Head-and-shoulders avatar.
window.skHead = function (ink, s, ch) {
  s = s || 24;
  return '<svg width="' + s + '" height="' + s + '" viewBox="14 -2 72 76" aria-hidden="true">' + skBody(true) + skAcc(ink, ch) + '</svg>';
};
