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

// 1. Degree-1 is taught first for every instrument, so a degree-5 open note
//    must never describe itself as "your first note" (that is degree 1's job).
const brass = ['trumpet', 'trombone', 'euphonium', 'tuba'];
for (const instId of brass) {
  const inst = CURRICULUM[instId];
  const byId = {};
  for (const l of inst.lessons || []) byId[l.id] = l;
  const first = (inst.lessons || []).find(l => !l.type && l.degree === 1 && !(l.alter || 0));
  const fifth = (inst.lessons || []).find(l => !l.type && l.degree === 5 && !(l.alter || 0));
  check(!!first && !!fifth, `${instId} teaches both degree 1 and degree 5`);
  if (first && fifth) {
    check(!byId[fifth.id].description.includes('first note'),
      `${instId}/${fifth.id} (degree 5) must not call itself "first note" — degree 1 (${first.id}) is taught first`);
    check(!byId[fifth.id].prompt.includes('first note'),
      `${instId}/${fifth.id} (degree 5) prompt must not say "first note"`);
  }
}

// 2. French horn genuinely teaches degree 1 (F4) first, so "your first note" there is correct.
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
