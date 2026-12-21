// Player inks and stick-figure characters (each with one accessory in its ink).
window.SK_INKS = {
  Slate: '#34557F', Moss: '#4E6A33', Plum: '#6B4A7E', Teal: '#2F6F73',
  Ochre: '#946519', Rose: '#9C4E6A', Walnut: '#6E4B32', Charcoal: '#3A3835'
};
window.SK_RED = '#C62828';
window.SK_ACC = {
  Slate: '<path d="M47.6 50.5 L52.4 50.5 L51.6 55 L48.4 55 Z" fill="{c}"/><path d="M48.4 55 L51.6 55 L54.5 65 L50 70 L45.5 65 Z" fill="{c}"/>',
  Moss: '<rect x="38" y="7" width="24" height="19" rx="2" fill="{c}"/><rect x="30" y="23.5" width="40" height="5" rx="2.5" fill="{c}"/>',
  Plum: '<circle cx="55.5" cy="33" r="5.5" fill="none" stroke="{c}" stroke-width="3"/><path d="M61 35 Q68 46 63 58" fill="none" stroke="{c}" stroke-width="1.8"/>',
  Teal: '<path d="M41 51 Q50 55.5 59 51 L59 56.5 Q50 61 41 56.5 Z" fill="{c}"/><path d="M52.5 57 L54.5 67 L50.8 67.5 L49.5 58 Z" fill="{c}"/>',
  Ochre: '<path d="M38 22 Q37 6 50 9 Q63 6 62 22 Z" fill="{c}"/><path d="M22 20 Q50 31 78 20 Q50 27 22 20 Z" fill="{c}" stroke="{c}" stroke-width="3" stroke-linejoin="round"/>',
  Rose: '<path d="M50 54 L43.5 50.5 L43.5 57.5 Z M50 54 L56.5 50.5 L56.5 57.5 Z" fill="{c}"/><circle cx="50" cy="54" r="2.2" fill="{c}"/>',
  Walnut: '<path d="M50 39.5 Q43 35 36.5 41.5 Q43 39.5 50 43 Q57 39.5 63.5 41.5 Q57 35 50 39.5 Z" fill="{c}" stroke="{c}" stroke-width="1.5"/>',
  Charcoal: '<g transform="rotate(-12 47 20)"><ellipse cx="47" cy="21" rx="18" ry="6.5" fill="{c}"/><path d="M47 14 L48 9" stroke="{c}" stroke-width="3" stroke-linecap="round"/></g>',
  Sketchy: '<rect x="33" y="28" width="34" height="9" rx="3" fill="#C62828"/><circle cx="44.5" cy="32.5" r="2" fill="#FFFDF6"/><circle cx="55.5" cy="32.5" r="2" fill="#FFFDF6"/>'
};
// Full figure. ink = ink name or 'Sketchy'.
window.skFig = function (ink, w) {
  w = w || 60;
  const c = window.SK_INKS[ink] || window.SK_RED;
  const acc = (window.SK_ACC[ink] || '').split('{c}').join(c);
  const mouth = ink === 'Walnut' ? 'M45.5 45 Q50 48.5 54.5 45' : ink === 'Sketchy' ? 'M44 41.5 Q50 44 57 40' : 'M44.5 40.5 Q50 45.5 55.5 40.5';
  const eyes = ink === 'Sketchy' ? '' : '<circle cx="44.5" cy="33" r="1.8" fill="#24211D"/><circle cx="55.5" cy="33" r="1.8" fill="#24211D"/>';
  return '<svg width="' + w + '" height="' + Math.round(w * 1.3) + '" viewBox="0 0 100 130" aria-hidden="true"><g fill="none" stroke="#24211D" stroke-width="3" stroke-linecap="round"><circle cx="50" cy="35" r="14"/><path d="M50 49V92M50 55L30 72M50 55L70 72M50 92L36 122M50 92L64 122"/><path d="' + mouth + '" stroke-width="2.2"/></g>' + eyes + acc + '</svg>';
};
// Head-and-shoulders avatar.
window.skHead = function (ink, s) {
  s = s || 24;
  const c = window.SK_INKS[ink] || window.SK_RED;
  const acc = (window.SK_ACC[ink] || '').split('{c}').join(c);
  const mouth = ink === 'Walnut' ? 'M45.5 45 Q50 48.5 54.5 45' : 'M44.5 40.5 Q50 45.5 55.5 40.5';
  const eyes = ink === 'Sketchy' ? '' : '<circle cx="44.5" cy="33" r="1.8" fill="#24211D"/><circle cx="55.5" cy="33" r="1.8" fill="#24211D"/>';
  return '<svg width="' + s + '" height="' + s + '" viewBox="20 2 60 70" aria-hidden="true"><g fill="none" stroke="#24211D" stroke-width="3" stroke-linecap="round"><circle cx="50" cy="35" r="14"/><path d="M50 49V72M50 55L32 70M50 55L68 70"/><path d="' + mouth + '" stroke-width="2.2"/></g>' + eyes + acc + '</svg>';
};
