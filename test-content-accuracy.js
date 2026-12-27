// test-content-accuracy.js — content and copy checks for Preludio Band.
const fs = require('fs');
const path = require('path');

const root = __dirname;
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const sw = read('sw.js');
const { CURRICULUM, CANONICAL_SONGS } = new Function(read('js/curriculum.js') + '\nreturn { CURRICULUM, CANONICAL_SONGS };')();

let pass = 0, fail = 0;
function check(cond, msg) {
  if (cond) pass++;
  else { fail++; console.log('  FAIL: ' + msg); }
}

// 1. A note that may be a student's first note must not describe itself
//    relative to another note the student has not learned yet (no "step up
//    from X", "step down from X", "than the low notes"). Starting on any
//    scale degree is fine; only comparative references to unknown notes are
//    wrong.
const BANNED = ['step up from', 'step down from', 'than the low notes'];
for (const inst of Object.values(CURRICULUM)) {
  for (const l of inst.lessons || []) {
    if (l.type) continue;
    const text = ((l.description || '') + ' ' + (l.prompt || '')).toLowerCase();
    for (const b of BANNED) {
      check(!text.includes(b),
        `${inst.id}/${l.id} must not reference another note comparatively ("${b}")`);
    }
  }
}

// 2. The four notes that were wrongly worded as "your first note" now carry
//    purely factual descriptions that reference no other note.
const fixed = [
  ['trumpet', 'tr-5', 'G — open, no valves.'],
  ['trombone', 'tb-5', 'F — 1st position, the third harmonic.'],
  ['euphonium', 'eu-5', 'F — open, the 3rd harmonic.'],
  ['tuba', 'tu-5', 'F — open, the 3rd harmonic of the Bb bugle.'],
];
for (const [instId, id, want] of fixed) {
  const inst = CURRICULUM[instId];
  const l = (inst.lessons || []).find(x => x.id === id);
  check(!!l && l.description === want,
    `${instId}/${id} description is factual and references no other note`);
  check(!!l && !l.description.includes('first note'),
    `${instId}/${id} must not call itself "first note"`);
}

// 3. French horn genuinely teaches degree 1 first (it overrides degree 1 in
//    EXTENDED_NOTES as "your first note"), so that wording is correct there.
{
  const fh = CURRICULUM['french-horn'];
  const byId = {};
  for (const l of fh.lessons || []) byId[l.id] = l;
  const first = fh.lessons.find(l => !l.type && l.degree === 1 && !(l.alter || 0));
  check(!!first && byId[first.id].description.includes('first note'),
    'french-horn degree 1 (taught first) may call itself "first note"');
}

// 3. The canonical song list is present so a typo can't silently drop a song.
for (const name of ['Hot Cross Buns', 'Merrily We Roll Along', 'Lightly Row']) {
  check(!!CANONICAL_SONGS[name], `Canonical song "${name}" is present`);
}

// 4. Service worker cache version is current so content fixes reach existing users.
check(sw.includes('preludio-band-v135'), 'service worker cache version is current');

console.log(`\ncontent-accuracy: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
