/**
 * game.js — UI, exploration, encounters, scoring and saved progress.
 *
 * Screens: home (expedition map) → district scene (hotspots) → encounter
 * (one generated question, embedded in dialogue) → festival review.
 * Practice (Piano Studio) and Battle (Recital Duel) reuse the same
 * encounter renderer with different session rules.
 *
 * Progress lives in localStorage — no account, no server.
 */
import {
  generateQuestion, CHAPTER_TOPICS, midiOf,
} from './theory.js';
import { renderDiagram } from './notation.js';
import {
  unlockAudio, playPianoNote, playChord, playDrum, playClick, countIn,
  soundCheck, backupTone, audioState, sampleRate, setVolume, getVolume, now,
} from './audio.js';
import { DISTRICTS, districtByChapter, ENCOUNTERS_PER_DISTRICT } from './world.js';
import { cheatSheetHtml } from './cheatsheet.js';

// --------------------------------------------------------------- saved state

const SAVE_KEY = 'piano-theory-crew-v1';
const defaultSave = () => ({
  score: 0, bestCombo: 0, unlocked: 1, lastDistrict: 1,
  groove: {}, collectibles: [], topicStats: {},
  totalAnswered: 0, totalCorrect: 0,
  showNotes: true, volume: 0.9, tapTutorialSeen: false,
});
let save = defaultSave();
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) save = { ...defaultSave(), ...JSON.parse(raw) };
} catch { /* private mode etc. — play without saving */ }
setVolume(save.volume);

let saveStatus = 'unknown'; // 'unknown' until a write succeeds | 'saved' | 'failed'
function persist() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    saveStatus = 'saved';
  } catch {
    saveStatus = 'failed'; // never swallow: the chip warns the player
  }
}
const saveChipHtml = () => `<span class="save-chip-wrap">${saveStatus === 'saved'
  ? '<span class="save-chip">Saved ✓</span>'
  : `<span class="save-chip warn">⚠ Progress isn't saving on this device — ask a grown-up</span>
     <button class="btn small" data-retry-save>Retry save</button>`}</span>`;
persist(); // startup probe: never claim Saved ✓ until a write succeeds
// Flush on background/close so quitting mid-round never loses progress.
document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
window.addEventListener('pagehide', persist);

const grooveOf = (chapter) => Math.min(ENCOUNTERS_PER_DISTRICT, save.groove[chapter] ?? 0);

// Each encounter is a short set of rounds, sized by topic difficulty:
// gentler topics 3, core topics 4, hardest topics 5.
const ENCOUNTER_ROUNDS = { 1: 4, 2: 3, 3: 5, 4: 4, 5: 5, 6: 5, 7: 3, 8: 5 };
export const encounterRounds = (chapter) => ENCOUNTER_ROUNDS[chapter] ?? 4;
const accuracy = () => save.totalAnswered
  ? Math.round((save.totalCorrect / save.totalAnswered) * 100) : null;

function difficultyFor(topic) {
  const s = save.topicStats[topic];
  if (!s || s.seen < 4) return 1;
  const acc = s.correct / s.seen;
  return acc > 0.8 ? 3 : acc > 0.5 ? 2 : 1;
}
function weakestTopic() {
  let worst = null;
  for (const [topic, s] of Object.entries(save.topicStats)) {
    if (s.seen >= 3 && (!worst || s.correct / s.seen < worst.acc)) {
      worst = { topic, acc: s.correct / s.seen };
    }
  }
  return worst && worst.acc < 0.75 ? worst.topic : null;
}
function recordAnswer(topic, correct) {
  const s = save.topicStats[topic] ?? { seen: 0, correct: 0 };
  s.seen += 1; if (correct) s.correct += 1;
  save.topicStats[topic] = s;
  save.totalAnswered += 1; if (correct) save.totalCorrect += 1;
}

// ------------------------------------------------------------------- helpers

const app = document.getElementById('app');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
let timers = [];
const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
function clearTimers() { timers.forEach(clearTimeout); timers = []; }
function render(html) { clearTimers(); app.innerHTML = html; window.scrollTo(0, 0); }
app.addEventListener('click', (e) => {
  if (e.target.closest('[data-retry-save]')) {
    persist();
    document.querySelectorAll('.save-chip-wrap').forEach((el) => {
      const tmp = document.createElement('span'); tmp.innerHTML = saveChipHtml();
      el.replaceWith(...tmp.childNodes);
    });
  }
});

/** Filled-shape explorer character (backpack, headphones, cap, rolled score). */
const explorerSvg = (cls = 'explorer') => `
<svg class="${cls}" viewBox="0 0 80 96" aria-hidden="true">
  <rect x="8" y="38" width="18" height="30" rx="7" fill="#2a9d8f"/>
  <rect x="26" y="34" width="28" height="38" rx="10" fill="#e4572e"/>
  <circle cx="40" cy="24" r="14" fill="#f2c29b"/>
  <path d="M26 22 a14 14 0 0 1 28 0 l6 0 a3 3 0 0 1 -3 5 l-34 0 a3 3 0 0 1 -3 -5 z" fill="#264653"/>
  <rect x="23" y="20" width="7" height="14" rx="3.5" fill="#264653"/>
  <rect x="50" y="20" width="7" height="14" rx="3.5" fill="#264653"/>
  <path d="M27 14 q13 -9 26 0" stroke="#264653" stroke-width="4" fill="none"/>
  <rect x="52" y="44" width="7" height="26" rx="3.5" transform="rotate(-24 55 57)" fill="#f4f1de"/>
  <rect x="30" y="70" width="9" height="20" rx="4" fill="#264653"/>
  <rect x="43" y="70" width="9" height="20" rx="4" fill="#264653"/>
</svg>`;

// ------------------------------------------------------------- piano keyboard

const WHITE_KEYS = [];
for (let octave = 4; octave <= 5; octave++) {
  for (const letter of ['C', 'D', 'E', 'F', 'G', 'A', 'B']) WHITE_KEYS.push(`${letter}${octave}`);
}
const BLACK_AFTER = { C: 'C♯', D: 'D♯', F: 'F♯', G: 'G♯', A: 'A♯' };

function pianoHtml({ reference = null } = {}) {
  const whites = WHITE_KEYS.map((note, i) => {
    const black = BLACK_AFTER[note[0]]
      ? `<button class="key black" data-note="${BLACK_AFTER[note[0]]}${note[1]}"
           style="left:${((i + 1) / WHITE_KEYS.length) * 100}%"
           aria-label="${BLACK_AFTER[note[0]]}${note[1]}">${save.showNotes ? `<span>${BLACK_AFTER[note[0]]}</span>` : ''}</button>`
      : '';
    return `<button class="key white ${note === reference ? 'reference' : ''}" data-note="${note}"
      aria-label="${note}">${save.showNotes ? `<span>${note}</span>` : ''}</button>${black}`;
  }).join('');
  return `<div class="piano" role="group" aria-label="Piano keyboard, two octaves">${whites}</div>`;
}

/**
 * Flash one key as a distinct tap: press, then release with a clear gap
 * before the next hit — rapid/repeated notes never smear into solid colour.
 */
const FLAT_TO_SHARP = { 'D♭': 'C♯', 'E♭': 'D♯', 'G♭': 'F♯', 'A♭': 'G♯', 'B♭': 'A♯' };
function flashKey(note, hand = 'RH', holdMs = 220) {
  // Black keys are labelled with sharps; a flat-spelled note (E♭ in C minor)
  // must still light its key.
  const keyNote = FLAT_TO_SHARP[note.slice(0, 2)] ? FLAT_TO_SHARP[note.slice(0, 2)] + note.slice(2) : note;
  const el = app.querySelector(`.key[data-note="${CSS.escape(keyNote)}"]`);
  if (!el) return;
  el.classList.remove('flash-lh', 'flash-rh', 'flash-free');
  void el.offsetWidth; // restart the press animation on repeated notes
  el.classList.add(hand === 'LH' ? 'flash-lh' : hand === 'free' ? 'flash-free' : 'flash-rh');
  later(() => el.classList.remove('flash-lh', 'flash-rh', 'flash-free'),
    Math.max(60, holdMs));
}

function wirePiano({ onKey = null, locked = false } = {}) {
  app.querySelectorAll('.key').forEach((key) => {
    key.addEventListener('pointerdown', async () => {
      await unlockAudio();
      const note = key.dataset.note;
      if (locked) { flashKey(note, 'free', 120); return; }
      playPianoNote(note, { dur: 1.4 });
      flashKey(note, 'free', 260);
      onKey?.(note);
    });
  });
}

// ------------------------------------------------------------------ drum kit

function drumKitHtml() {
  return `<div class="drum-kit" aria-label="Drum kit">
    <svg viewBox="0 0 320 170">
      <g class="drum crash"><ellipse cx="52" cy="34" rx="42" ry="9"/><line x1="52" y1="43" x2="52" y2="120"/></g>
      <g class="drum hat"><ellipse cx="104" cy="58" rx="30" ry="7"/><ellipse cx="104" cy="66" rx="30" ry="7"/><line x1="104" y1="73" x2="104" y2="132"/></g>
      <g class="drum tom"><ellipse cx="196" cy="62" rx="34" ry="11"/><path d="M162 62 v26 a34 11 0 0 0 68 0 v-26"/></g>
      <g class="drum snare"><ellipse cx="118" cy="104" rx="40" ry="12"/><path d="M78 104 v22 a40 12 0 0 0 80 0 v-22"/>
        <line class="stick" x1="88" y1="66" x2="112" y2="100"/></g>
      <g class="drum kick"><circle cx="216" cy="112" r="46"/><circle cx="216" cy="112" r="30" class="kick-inner"/>
        <line class="beater" x1="216" y1="150" x2="216" y2="118"/><circle class="beater-head" cx="216" cy="114" r="7"/></g>
    </svg>
    <div class="drum-labels"><span>crash</span><span>hi-hat</span><span>snare</span><span>tom</span><span>kick</span></div>
  </div>`;
}

function flashDrum(kind) {
  const el = app.querySelector(`.drum.${kind}`);
  if (!el) return;
  el.classList.remove('hit'); void el.getBBox?.();
  el.classList.add('hit');
  later(() => el.classList.remove('hit'), 180);
}

// -------------------------------------------------------------- audio playback

/** Play a reference quarter note (named/highlighted) then the question. */
async function playListeningNote(q, { demoOnly = false } = {}) {
  await unlockAudio();
  const t0 = now() + 0.06;
  let t = t0;
  if (q.reference && !demoOnly) {
    // Reference is an explicit quarter note (crotchet): 0.86s, key lit.
    playPianoNote(q.reference.name, { when: t, dur: 0.86, velocity: 0.95 });
    later(() => flashKey(q.reference.name, 'LH', 860), (t - now()) * 1000);
    t += 1.15;
  }
  const a = q.audio;
  if (!a) return;
  if (a.type === 'notes') {
    a.notes.forEach((n) => { playPianoNote(n, { when: t, dur: 1.3 }); later(() => flashKey(n, 'RH', 500), (t - now()) * 1000); });
  } else if (a.type === 'scale') {
    a.notes.forEach((n, i) => {
      playPianoNote(n, { when: t + i * 0.34, dur: 0.9 });
      later(() => flashKey(n, 'RH', 260), (t + i * 0.34 - now()) * 1000);
    });
  } else if (a.type === 'chord') {
    playChord(a.notes, { when: t, dur: 1.8 });
    later(() => a.notes.forEach((n) => flashKey(n, 'RH', 700)), (t - now()) * 1000);
  } else if (a.type === 'cadence') {
    a.chords.forEach((chord, i) => {
      const when = t + i * 1.25;
      playPianoNote(chord.bass, { when, dur: 1.6, velocity: 1 });
      playChord(chord.notes, { when, dur: 1.6 });
      later(() => { flashKey(chord.bass, 'LH', 600); chord.notes.forEach((n) => flashKey(n, 'RH', 600)); },
        (when - now()) * 1000);
    });
  }
}

/**
 * Play a two-hand rhythm pattern. mode: 'piano' | 'drums' | 'both'.
 * LH bass accents light gold, RH notes teal, each flash releases before
 * the next hit on that key.
 */
async function playPattern(pattern, { mode = 'piano', tempoScale = 1, onDone = null } = {}) {
  await unlockAudio();
  const beatDur = (60 / pattern.bpm) / tempoScale;
  const startAt = now() + 0.08;
  const events = [...pattern.events].sort((a, b) => a.t - b.t);
  events.forEach((event, i) => {
    const when = startAt + event.t * beatDur;
    const nextSame = events.slice(i + 1).find((e) => e.note === event.note);
    const gapMs = nextSame ? (nextSame.t - event.t) * beatDur * 1000 : 400;
    const holdMs = Math.max(50, Math.min(event.dur * beatDur * 1000, gapMs - 55));
    if (mode !== 'drums') {
      playPianoNote(event.note, { when, dur: Math.max(0.25, event.dur * beatDur * 1.6), velocity: event.accent ? 1 : 0.75 });
      later(() => flashKey(event.note, event.hand, holdMs), (when - now()) * 1000);
    }
    if (mode !== 'piano') {
      const drum = event.hand === 'LH' ? 'kick' : event.accent ? 'snare' : 'hat';
      playDrum(drum, { when, velocity: event.accent ? 1 : 0.7 });
      later(() => flashDrum(drum), (when - now()) * 1000);
    }
  });
  const totalMs = (pattern.totalBeats * beatDur + 0.4) * 1000;
  if (onDone) later(onDone, totalMs);
  return { startAt, beatDur, totalMs };
}

// ----------------------------------------------------------------- home screen

const PIN_POSITIONS = [
  [10, 68], [24, 44], [38, 62], [50, 36], [62, 56], [74, 32], [86, 52], [93, 24],
];

function soundBarHtml() {
  return `<section class="sound-bar card">
    <span class="sound-dot" id="sound-dot"></span>
    <span id="sound-status">Sound: tap Sound check</span>
    <button class="btn small" id="sound-check">Sound check</button>
    <label class="volume">Volume
      <input type="range" id="volume" min="0" max="100" value="${Math.round(save.volume * 100)}">
    </label>
    <details class="no-sound"><summary>No sound?</summary>
      <p>Check the silent switch and volume, and whether sound is routed to
      Bluetooth earbuds. Then try the backup tone — it uses a different
      playback path.</p>
      <button class="btn small" id="backup-tone">Backup tone</button>
      <span id="backup-status"></span>
    </details>
  </section>`;
}

function wireSoundBar() {
  const status = app.querySelector('#sound-status');
  const dot = app.querySelector('#sound-dot');
  const update = (msg) => {
    if (status) status.textContent = msg;
    dot?.classList.toggle('live', audioState() === 'running');
  };
  app.querySelector('#sound-check')?.addEventListener('click', async () => {
    const ok = await soundCheck();
    update(ok ? `Audio: running · ${sampleRate()} Hz — sound is live`
      : 'Audio could not start — see “No sound?”');
  });
  app.querySelector('#backup-tone')?.addEventListener('click', async () => {
    const ok = await backupTone();
    const el = app.querySelector('#backup-status');
    if (el) el.textContent = ok ? 'Backup tone played.' : 'Backup tone was blocked.';
  });
  app.querySelector('#volume')?.addEventListener('input', (e) => {
    save.volume = Number(e.target.value) / 100;
    setVolume(save.volume);
    persist();
  });
}


// ------------------------------------------------------------- cheat sheet

function openCheatSheet(chapter = null) {
  if (session?.mode === 'exam' && session.index < session.total) return; // no reference during mock exam
  document.querySelector('.cheat-overlay')?.remove();
  const overlay = document.createElement('div');
  overlay.className = 'cheat-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Grade 5 cheat sheet reference');
  overlay.innerHTML = `
    <div class="cheat-panel">
      <header class="cheat-head">
        <h2>📜 Cheat sheet — Grade 5 reference</h2>
        <button class="btn small" id="cheat-close">Close ✕</button>
      </header>
      ${cheatSheetHtml(chapter)}
    </div>`;
  document.body.appendChild(overlay);
  const close = () => overlay.remove();
  overlay.querySelector('#cheat-close').addEventListener('click', close);
  if (chapter != null) {
    overlay.querySelector(`#cheat-section-${chapter}`)
      ?.scrollIntoView({ block: 'start' });
  }
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
}

function showHome() {
  const current = districtByChapter(Math.min(save.lastDistrict, save.unlocked));
  const restored = DISTRICTS.filter((d) => grooveOf(d.chapter) >= ENCOUNTERS_PER_DISTRICT).length;
  const weak = weakestTopic();
  const pins = DISTRICTS.map((d, i) => {
    const locked = d.chapter > save.unlocked;
    const [x, y] = PIN_POSITIONS[i];
    return `<button class="pin ${locked ? 'locked' : ''} ${d.chapter === current.chapter ? 'here' : ''}"
      style="left:${x}%;top:${y}%;--pin:${d.colour}" data-district="${d.chapter}"
      ${locked ? 'aria-disabled="true"' : ''}>
      <span class="pin-flag">${locked ? '🔒'.replace('🔒', '✦') : d.chapter}</span>
      <span class="pin-label">${esc(d.name)}${locked ? ' (locked)' : ''}</span>
      ${d.chapter === current.chapter ? '<span class="you-are-here">You are here</span>' : ''}
    </button>`;
  }).join('');

  render(`
  <header class="hero">
    <div class="cartouche">
      <p class="eyebrow">An exploring music-theory adventure</p>
      <h1>Piano Theory Crew</h1>
      <p class="subtitle">The 88-Key Kingdom · Grade 5 · Listen · Play · Answer</p>
    </div>
    <div class="map" role="group" aria-label="Expedition map of the 88-Key Kingdom">
      <svg class="map-path" viewBox="0 0 100 80" preserveAspectRatio="none" aria-hidden="true">
        <path d="M4 72 C 18 40, 30 74, 44 44 S 72 22, 96 16" />
      </svg>
      <div class="compass" aria-hidden="true">N<span>✦</span></div>
      <div class="keyboard-landscape" aria-hidden="true"></div>
      ${pins}
    </div>
    <p class="quest-banner">Quest: restore the Great Groove — District ${current.chapter},
      ${esc(current.name)} (${grooveOf(current.chapter)}/${ENCOUNTERS_PER_DISTRICT} encounters)</p>
    <button class="btn primary big" id="continue">Set out / Continue exploring</button>
    <div class="journal-chips">
      <span>Groove shards: ${Object.values(save.groove).reduce((a, b) => a + b, 0)}</span>
      <span>Districts restored: ${restored}/8</span>
      <span>Collectibles: ${save.collectibles.length}</span>
      <span>Best combo: ${save.bestCombo}</span>
      <span>Points: ${save.score}</span>
      ${saveChipHtml()}
      ${accuracy() !== null ? `<span>Accuracy: ${accuracy()}%</span>` : ''}
    </div>
  </header>
  ${soundBarHtml()}
  ${weak ? `<section class="card train-next"><h2>Journal note — train next</h2>
    <p>Your weakest topic is <strong>${esc(weak)}</strong>. A side quest in the Piano Studio will help.</p>
    <button class="btn" id="train-next">Train ${esc(weak)}</button></section>` : ''}
  <section class="mode-cards">
    <article class="card mode">
      <h2>Piano Studio</h2><p>Practice: pick a district chapter and question type.</p>
      <label>Chapter <select id="practice-chapter">
        ${DISTRICTS.map((d) => `<option value="${d.chapter}">${d.chapter}. ${esc(d.name)}</option>`).join('')}
      </select></label>
      <label>Type <select id="practice-kind">
        <option value="mixed">Mixed</option><option value="note">Listening · notes</option>
        <option value="beat">Listening · piano beat</option><option value="text">Text / notation</option>
      </select></label>
      <button class="btn" id="start-practice">Start practice</button>
    </article>
    <article class="card mode">
      <h2>Cheat Sheet</h2><p>Grade 5 reference, organised by district — rhythm, clefs, transposition, keys, intervals, chords & cadences, terms & ornaments, exam tips.</p>
      <button class="btn" id="open-cheat">Open cheat sheet</button>
    </article>
    <article class="card mode">
      <h2>Mock Exam Paper</h2><p>Original questions in the shape of the ABRSM Grade 5 sample paper: 7 sections, weighted like the real 75-mark paper (Keys & scales counts most). One shot per question, section report at the end.</p>
      <button class="btn" id="start-exam">Start mock exam (30 questions)</button>
    </article>
    <article class="card mode">
      <h2>Recital Duel</h2><p>90 seconds against Rex the rival pianist. One shot per question — no Try again here.</p>
      <button class="btn" id="start-battle">Start duel</button>
    </article>
  </section>
  <footer class="home-footer">
    <label class="toggle"><input type="checkbox" id="show-notes" ${save.showNotes ? 'checked' : ''}>
      Show notes (learning mode) — off = exam mode</label>
    <p>Original questions, generated from music-theory rules.
       Not affiliated with ABRSM. Progress saves in this browser.</p>
  </footer>`);

  wireSoundBar();
  app.querySelector('#continue').addEventListener('click', () => showDistrict(current.chapter));
  app.querySelectorAll('.pin').forEach((pin) => pin.addEventListener('click', () => {
    const chapter = Number(pin.dataset.district);
    if (chapter > save.unlocked) {
      alert(`That district is fogged. Restore at least half of District ${save.unlocked} to open the gate.`);
      return;
    }
    showDistrict(chapter);
  }));
  app.querySelector('#start-practice').addEventListener('click', () => {
    startSession({
      mode: 'practice',
      chapter: Number(app.querySelector('#practice-chapter').value),
      kind: app.querySelector('#practice-kind').value,
      total: 8,
    });
  });
  app.querySelector('#open-cheat').addEventListener('click', openCheatSheet);
  app.querySelector('#start-exam').addEventListener('click', () =>
    startSession({ mode: 'exam', chapter: null, kind: 'text', total: EXAM_SEQUENCE.length }));
  app.querySelector('#start-battle').addEventListener('click', () =>
    startSession({ mode: 'battle', chapter: null, kind: 'mixed', total: Infinity, seconds: 90 }));
  app.querySelector('#train-next')?.addEventListener('click', () =>
    startSession({ mode: 'practice', chapter: save.unlocked, kind: 'mixed', total: 6 }));
  app.querySelector('#show-notes').addEventListener('change', (e) => {
    save.showNotes = e.target.checked; persist();
  });
}

// ------------------------------------------------------------- district scene

function showDistrict(chapter) {
  const district = districtByChapter(chapter);
  save.lastDistrict = chapter; persist();
  const groove = grooveOf(chapter);
  const spots = district.hotspots.map((h, i) => `
    <button class="hotspot" data-hotspot="${h.id}" style="--spot:${district.colour}">
      <span class="hotspot-num">${i + 1}</span>
      <span><strong>${esc(h.label)}</strong><small>${esc(h.npc)}</small></span>
    </button>`).join('');

  render(`
  <header class="district-head" style="--district:${district.colour}">
    <button class="btn small ghost" id="back-home">← Map</button>
    <p class="eyebrow">District ${chapter} · ${esc(district.tagline)}</p>
    <h1>${esc(district.name)}</h1>
    <p>${esc(district.intro)}</p>
    <p><button class="btn small" id="review-district">📖 Review the ${esc(CHAPTER_TOPICS[chapter])} pages first</button></p>
    ${saveChipHtml()}
    <div class="groove-meter" aria-label="District groove ${groove} of ${ENCOUNTERS_PER_DISTRICT}">
      ${Array.from({ length: ENCOUNTERS_PER_DISTRICT }, (_, i) =>
        `<span class="groove-dot ${i < groove ? 'lit' : ''}"></span>`).join('')}
      <span>Groove ${groove}/${ENCOUNTERS_PER_DISTRICT}${groove >= 3 ? ' — next gate open' : ''}</span>
    </div>
  </header>
  <section class="scene" style="--district:${district.colour}">
    <div class="scene-landmark">${esc(district.landmark)}</div>
    ${explorerSvg()}
    <div class="scene-keys" aria-hidden="true"></div>
    <p class="scene-hint">Tap a place to explore. Your pianist walks there, then the problem happens in the scene.</p>
  </section>
  <section class="hotspots">${spots}</section>
  <section class="card" id="dialogue" hidden></section>
  ${save.collectibles.includes(district.collectible)
    ? `<p class="collectible">Collectible found: ${esc(district.collectible)}</p>` : ''}`);

  app.querySelector('#back-home').addEventListener('click', showHome);
  app.querySelector('#review-district').addEventListener('click', () => openCheatSheet(chapter));
  app.querySelectorAll('.hotspot').forEach((btn) => btn.addEventListener('click', () => {
    const hotspot = district.hotspots.find((h) => h.id === btn.dataset.hotspot);
    const dialogue = app.querySelector('#dialogue');
    dialogue.hidden = false;
    dialogue.innerHTML = `<p><strong>${esc(hotspot.npc)}:</strong> “${esc(hotspot.line)}”</p>
      <p><small>This encounter has ${encounterRounds(chapter)} rounds. Get at least half right to restore a groove shard.</small></p>
      <button class="btn primary" id="begin-encounter">Begin encounter (${encounterRounds(chapter)} rounds)</button>`;
    dialogue.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    dialogue.querySelector('#begin-encounter').addEventListener('click', () =>
      startSession({ mode: 'adventure', chapter, kind: hotspot.kind, total: encounterRounds(chapter), hotspot }));
  }));
}

// ------------------------------------------------------------------- sessions

let session = null;

// Mock exam sequence mirrors the sample paper's section weighting
// (Rhythm 10, Pitch 10, Keys & scales 15, Intervals 10, Chords 10,
// Terms 10, Context 10 of 75 marks), mapped to game chapters
// (Pitch = clefs 2 + transposition 3; Terms = 7).
const EXAM_SEQUENCE = [
  1, 1, 1, 1, 2, 3, 2, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5,
  6, 6, 6, 6, 7, 7, 7, 7, 8, 8, 8, 8,
];

function startSession({ mode, chapter, kind, total, seconds = null, hotspot = null }) {
  session = {
    mode, chapter, kind, total, hotspot,
    index: 0, correct: 0, combo: 0, points: 0, sectionStats: {},
    deadline: seconds ? Date.now() + seconds * 1000 : null,
    battleTimer: null,
  };
  nextQuestion();
}

// Encounter rounds cycle game types: the hotspot's own game first, then
// listening-note, rhythm/beat and text games, so each encounter mixes
// formats instead of repeating one quiz type.
const ROUND_KINDS = ['note', 'beat', 'text'];
const ROUND_NAMES = { note: 'Listening game', beat: 'Rhythm game', text: 'Theory game', mixed: 'Mixed game' };
function kindForRound(session) {
  if (session.mode !== 'adventure') return session.kind;
  if (session.index === 0) return session.kind;
  const cycle = ROUND_KINDS.filter((k) => k !== session.kind);
  return cycle[(session.index - 1) % cycle.length];
}

function nextQuestion() {
  if (session.index >= session.total) return showResult();
  const chapter = session.mode === 'exam'
    ? EXAM_SEQUENCE[session.index]
    : session.chapter ?? 1 + Math.floor(Math.random() * 8);
  const q = generateQuestion({
    chapter, kind: kindForRound(session),
    difficulty: difficultyFor(CHAPTER_TOPICS[chapter]),
  });
  showQuestion(q, { retry: false });
}

function showResult() {
  clearInterval(session?.battleTimer);
  const { mode, correct, index, points, chapter } = session;
  let grooveNote = '';
  if (mode === 'adventure' && index > 0 && correct >= Math.ceil(index / 2)) {
    save.groove[chapter] = grooveOf(chapter) + 1;
    if (grooveOf(chapter) >= 3 && save.unlocked === chapter && chapter < 8) {
      save.unlocked = chapter + 1;
    }
    const district = districtByChapter(chapter);
    if (grooveOf(chapter) >= ENCOUNTERS_PER_DISTRICT
        && !save.collectibles.includes(district.collectible)) {
      save.collectibles.push(district.collectible);
    }
    grooveNote = `<p>Groove shard restored (${grooveOf(chapter)}/${ENCOUNTERS_PER_DISTRICT}).</p>`;
    persist();
  } else if (mode === 'adventure') {
    grooveNote = '<p>No groove shard this time — get at least half the rounds right. Try the encounter again!</p>';
  }
  const weak = weakestTopic();
  render(`
  <section class="card result">
    <p class="eyebrow">${mode === 'adventure' ? 'Festival review' : mode === 'battle' ? 'Recital Duel result' : 'Piano Studio report'}</p>
    <h1>${correct} / ${index} correct · ${points} points</h1>
    <p>${saveChipHtml()}</p>
    ${grooveNote}
    ${mode === 'exam' ? `<table class="cheat-table"><thead><tr><th>Section</th><th>Score</th><th>Review</th></tr></thead><tbody>
      ${Object.entries(session.sectionStats).sort((a, b) => a[0] - b[0]).map(([ch, st]) =>
        `<tr><td>${esc(CHAPTER_TOPICS[ch])}</td><td>${st.correct}/${st.seen}</td>
         <td><button class="btn small" data-review-ch="${ch}">📖 Review</button></td></tr>`).join('')}
      </tbody></table>
      <p>Rough practice estimate only (30 questions, not 75 weighted marks): about ${Math.round((correct / Math.max(1, index)) * 75)}/75. Pass is 50, merit 60, distinction 65.</p>` : ''}
    ${weak ? `<p>Journal note: train <strong>${esc(weak)}</strong> next.</p>` : '<p>No weak topic standing out — nice playing.</p>'}
    <div class="row">
      ${mode === 'adventure'
        ? `<button class="btn primary" id="again">Play this encounter again</button>
           <button class="btn" id="to-district">Return to ${esc(districtByChapter(chapter).name)}</button>`
        : `<button class="btn primary" id="again">Play again</button>`}
      <button class="btn" id="to-map">Expedition map</button>
    </div>
  </section>`);
  app.querySelector('#again').addEventListener('click', () =>
    startSession({ mode, chapter, kind: session.kind, total: session.total === Infinity ? Infinity : session.total, seconds: mode === 'battle' ? 90 : null, hotspot: session.hotspot }));
  app.querySelector('#to-district')?.addEventListener('click', () => showDistrict(chapter));
  app.querySelector('#to-map').addEventListener('click', showHome);
  app.querySelectorAll('[data-review-ch]').forEach((b) =>
    b.addEventListener('click', () => openCheatSheet(Number(b.dataset.reviewCh))));
}

// ------------------------------------------------------------------ questions

function showQuestion(q, { retry }) {
  const district = districtByChapter(q.chapter);
  const isTapback = Boolean(q.tapback);
  const isEcho = Boolean(q.echo);
  let answered = false;
  let played = false;

  const battleClock = session.deadline
    ? `<span class="battle-clock" id="battle-clock"></span>` : '';

  render(`
  <header class="question-head">
    <button class="btn small ghost" id="quit">← ${session.mode === 'adventure' ? esc(district.name) : 'Map'}</button>
    <span>${esc(district.name)} · ${esc(q.topic)}${session.mode === 'adventure' ? ` · Round ${session.index + 1} of ${session.total} · ${ROUND_NAMES[q.kind] ?? 'Game'}` : ''}</span>
    <span>Combo ×${session.combo} · ${session.points} pts ${battleClock}</span>
    ${saveChipHtml()}
    ${session.mode !== 'battle' ? `<button class="btn small ghost" id="open-cheat-q">📖 Review: ${esc(CHAPTER_TOPICS[q.chapter])}</button>` : ''}
  </header>
  ${session.hotspot && session.mode === 'adventure'
    ? `<p class="dialogue-line"><strong>${esc(session.hotspot.npc)}:</strong> “${esc(session.hotspot.line)}”</p>` : ''}
  <section class="card question">
    <p class="stem">${esc(q.stem)}</p>
    <div id="diagram">${q.diagram && !q.diagram.revealOnly ? renderDiagram(q.diagram) : ''}</div>
    ${q.reference ? `<div class="reference-card">
        <span>${save.showNotes ? esc(q.reference.label) : 'Reference note (exam mode: name hidden)'}</span>
        <span class="reference-note" aria-label="Reference quarter note">♩ ${save.showNotes ? esc(q.reference.name) : '?'}</span>
      </div>` : ''}
    <div id="hint-slot" aria-live="polite"></div>
    <div id="audio-controls" class="row"></div>
    <div id="tapback-zone"></div>
    <div id="drum-zone"></div>
    <details class="piano-panel" ${q.kind !== 'text' ? 'open' : ''}>
      <summary>Piano keyboard ${save.showNotes ? '' : '(exam mode: locked until you answer)'}</summary>
      ${pianoHtml({ reference: save.showNotes ? q.reference?.name : null })}
    </details>
    <div id="choices" class="choices"></div>
    <div id="feedback" aria-live="polite"></div>
  </section>`);

  app.querySelector('#open-cheat-q')?.addEventListener('click', () => openCheatSheet(q.chapter));
  app.querySelector('#quit').addEventListener('click', () => {
    const warn = session.mode === 'exam'
      ? 'Leave the mock exam? Your points are saved, but this exam will not be scored.'
      : session.mode === 'battle'
        ? 'Leave the Recital Duel? Your points are saved, but this duel will not be scored.'
        : session.mode === 'adventure' && session.index > 0
          ? 'Leave this encounter? Your points are saved, but no groove shard until you finish it.'
          : null;
    if (warn && !window.confirm(warn)) return;
    clearInterval(session.battleTimer);
    session.mode === 'adventure' ? showDistrict(q.chapter) : showHome();
  });

  if (session.deadline) {
    clearInterval(session.battleTimer);
    const clock = app.querySelector('#battle-clock');
    const tick = () => {
      const left = Math.max(0, Math.ceil((session.deadline - Date.now()) / 1000));
      if (clock) clock.textContent = `· ${left}s`;
      if (left <= 0) { clearInterval(session.battleTimer); session.index = session.total; showResult(); }
    };
    tick();
    session.battleTimer = setInterval(tick, 250);
  }

  const feedback = app.querySelector('#feedback');
  const choicesEl = app.querySelector('#choices');
  const controls = app.querySelector('#audio-controls');

  function finish(correct, detail = '') {
    if (answered) return;
    answered = true;
    recordAnswer(q.topic, correct);
    const sec = session.sectionStats[q.chapter] ??= { seen: 0, correct: 0 };
    sec.seen += 1; if (correct) sec.correct += 1;
    session.index += 1;
    let earned = 0;
    if (correct) {
      session.correct += 1;
      session.combo += 1;
      save.bestCombo = Math.max(save.bestCombo, session.combo);
      earned = retry ? 50 : 100;
      session.points += earned;
      save.score += earned;
    } else {
      session.combo = 0;
    }
    persist();
    // Reveal diagram (e.g. tuplet bracket) and demo the answer on piano.
    if (q.diagram?.revealOnly) {
      app.querySelector('#diagram').innerHTML = renderDiagram(q.diagram);
    }
    if (q.kind === 'note') playListeningNote(q, { demoOnly: false }).catch(() => {});
    const canRetry = session.mode !== 'battle' && session.mode !== 'exam' && !correct;
    feedback.innerHTML = `
      <div class="feedback ${correct ? 'good' : 'bad'}">
        <p><strong>${correct ? `Correct! +${earned} points` : 'Not quite.'}</strong> ${esc(detail)}</p>
        <p><em>Remember!</em> ${esc(q.explanation)}</p>
        <div class="row">
          ${canRetry ? `<button class="btn" id="try-again">${isTapback ? 'Try again slower' : 'Try again'}</button>` : '<span>Recital Duel is one-shot — no Try again.</span>'}
          ${session.mode !== 'battle' && session.mode !== 'exam' ? `<button class="btn" id="review-topic">📖 Review ${esc(CHAPTER_TOPICS[q.chapter])} pages</button>` : ''}
          <button class="btn primary" id="next">${session.index >= session.total ? 'See report' : 'Next'}</button>
        </div>
      </div>`;
    feedback.querySelector('#next').addEventListener('click', nextQuestion);
    feedback.querySelector('#review-topic')?.addEventListener('click', () => openCheatSheet(q.chapter));
    feedback.querySelector('#try-again')?.addEventListener('click', () => {
      session.index -= 1; // retry replaces this question in the session
      if (correct) { session.correct -= 1; }
      const fresh = isTapback ? q : generateQuestion({
        chapter: q.chapter, kind: q.kind, difficulty: q.difficulty,
      });
      showQuestion(fresh, { retry: true, tapTempoScale: isTapback ? 0.7 : 1 });
    });
    wirePiano(); // unlock free play after answering
  }

  // Choices (multiple choice)
  if (q.choices) {
    choicesEl.innerHTML = q.choices.map((choice, i) => `
      <button class="choice" data-choice="${i}">
        <span class="tick-box" aria-hidden="true"></span>
        <span>${esc(choice.label)}</span>
        ${choice.diagram ? renderDiagram(choice.diagram) : ''}
      </button>`).join('');
    choicesEl.querySelectorAll('.choice').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (answered) return;
        await unlockAudio();
        const i = Number(btn.dataset.choice);
        const correct = i === q.answerIndex;
        btn.classList.add(correct ? 'correct' : 'wrong');
        choicesEl.querySelector(`[data-choice="${q.answerIndex}"]`)?.classList.add('correct');
        choicesEl.querySelectorAll('.choice').forEach((b) => { b.disabled = true; });
        finish(correct);
      });
    });
  }

  // Piano: free play, echo answering, exam-mode lock.
  wirePiano({
    locked: !save.showNotes && !isEcho,
    onKey: (note) => {
      if (isEcho && !answered) {
        finish(midiOf(note) === midiOf(q.echo.target),
          midiOf(note) === midiOf(q.echo.target) ? '' : `That was ${note}; the note was ${q.echo.target}.`);
      }
    },
  });

  // Audio controls — first play + teaching demos. No Replay button.
  if (q.kind === 'note') {
    controls.innerHTML = `
      <button class="btn primary" id="play-q">▶ Play (reference, then question)</button>
      <button class="btn" id="ref-only">Reference only</button>
      <button class="btn" id="demo-piano">Demo on piano</button>
      <button class="btn ghost" id="hint">Smart tip (hint)</button>`;
    controls.querySelector('#play-q').addEventListener('click', async (e) => {
      if (played) return;
      played = true;
      e.currentTarget.disabled = true;
      e.currentTarget.textContent = 'Played';
      await playListeningNote(q);
    });
    controls.querySelector('#ref-only').addEventListener('click', async () => {
      await unlockAudio();
      playPianoNote(q.reference.name, { dur: 0.86, velocity: 0.95 });
      later(() => flashKey(q.reference.name, 'LH', 860), (t - now()) * 1000);
    });
    controls.querySelector('#demo-piano').addEventListener('click', () =>
      playListeningNote(q, { demoOnly: true }));
  } else if (q.kind === 'beat' && !isTapback) {
    controls.innerHTML = `
      <button class="btn primary" id="play-q">▶ Play two hands</button>
      <span class="demo-group" role="group" aria-label="Demo instrument">
        <button class="btn" data-demo="piano">Piano</button>
        <button class="btn" data-demo="drums">Drums</button>
        <button class="btn" data-demo="both">Both</button>
        <button class="btn" data-demo="slow">Slow demo</button>
      </span>
      <button class="btn ghost" id="hint">Smart tip (hint)</button>`;
    const play = async (mode, tempoScale = 1) => {
      app.querySelector('#drum-zone').innerHTML =
        mode === 'drums' || mode === 'both' ? drumKitHtml() : '';
      await playPattern(q.audio.pattern, { mode, tempoScale });
    };
    controls.querySelector('#play-q').addEventListener('click', async (e) => {
      if (played) return;
      played = true;
      e.currentTarget.disabled = true;
      e.currentTarget.textContent = 'Played';
      await play('piano');
    });
    controls.querySelectorAll('[data-demo]').forEach((btn) =>
      btn.addEventListener('click', () =>
        btn.dataset.demo === 'slow' ? play('piano', 0.5) : play(btn.dataset.demo)));
  } else if (q.kind === 'text') {
    controls.innerHTML = `<button class="btn ghost" id="hint">Smart tip (hint)</button>`;
  }
  if (isTapback) {
    controls.innerHTML = `<button class="btn ghost" id="hint">Smart tip (hint)</button>`;
  }
  if (session.mode === 'exam') controls.querySelector('#hint')?.remove();
  controls.querySelector('#hint')?.addEventListener('click', () => {
    const slot = app.querySelector('#hint-slot');
    const HINTS = {
      'Rhythm & time': 'Count the beat units and look at how notes are beamed/grouped.',
      'Clefs & pitch': 'Find a note you know in this clef (middle C in alto/tenor), then count lines and spaces.',
      'Transposition': 'Work out what the instrument sounds compared with what is written, then move the note by that interval.',
      'Keys & scales': 'Use the order of sharps/flats and the scale pattern T–T–S–T–T–T–S.',
      'Intervals': 'Count letter names for the number, then semitones (use your cheat sheet table) for the quality.',
      'Chords & cadences': 'Build I, II, IV and V from scale degrees 1-3-5, 2-4-6, 4-6-1, 5-7-2; read the bass note for inversions.',
      'Terms, ornaments & instruments': 'Think of the Italian/German root of the word, or what the ornament notes do around the main note.',
      'Music in context': 'Check tempo, key, time signature and dynamics first, then scan bar by bar.',
    };
    const hint = HINTS[q.topic] ?? 'Sing or count it slowly from the reference note; check the cheat sheet table for this district.';
    slot.innerHTML = `<p class="hint"><em>Smart tip:</em> ${esc(hint)}</p>`;
    slot.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });

  if (isTapback) setupTapback(q, finish, arguments[1]?.tapTempoScale ?? 1);
}

// ------------------------------------------------------------------- tap-back

function setupTapback(q, finish, tempoScale = 1) {
  const zone = app.querySelector('#tapback-zone');
  const { pattern, targets } = q.tapback;
  const bpm = pattern.bpm * tempoScale;
  const beatDur = 60 / bpm;
  let taps = [];
  let tapStartAt = null;
  let state = 'idle'; // idle → listening → countin → tapping → done

  zone.innerHTML = `
    <ol class="tap-steps">
      <li><strong>Listen</strong> to the two-hand piano pattern.</li>
      <li><strong>Count-in:</strong> 3 – 2 – 1 monotone clicks.</li>
      <li><strong>Tap</strong> the big key in the same rhythm. Pitch does not matter — only timing.</li>
    </ol>
    ${save.tapTutorialSeen ? '' : `<div class="tap-tutorial card">
      <p><strong>How tapping works:</strong> ghost dots show where taps belong.
      Tap when each note should play — close to the beat earns points.</p>
      <button class="btn small" id="tap-tutorial-done">Got it</button></div>`}
    <div class="tap-state" id="tap-state">Ready when you are.</div>
    <div class="countdown" id="countdown" aria-live="assertive"></div>
    <button class="tap-pad" id="tap-pad" disabled>TAP HERE</button>
    <div class="tap-timeline" id="tap-timeline" aria-label="Pattern dots versus your taps"></div>
    <div class="row">
      <button class="btn primary" id="tap-listen">▶ Listen to the pattern</button>
      <button class="btn" id="tap-start" disabled>Count-in 3-2-1, then tap</button>
      <button class="btn" id="tap-slow">Slow demo</button>
      <span class="demo-group">
        <button class="btn" data-tap-demo="drums">Drums</button>
        <button class="btn" data-tap-demo="both">Both</button>
      </span>
    </div>`;

  const stateEl = zone.querySelector('#tap-state');
  const countdownEl = zone.querySelector('#countdown');
  const pad = zone.querySelector('#tap-pad');
  const timeline = zone.querySelector('#tap-timeline');
  const listenBtn = zone.querySelector('#tap-listen');
  const startBtn = zone.querySelector('#tap-start');

  const drawTimeline = () => {
    const total = pattern.barBeats;
    const targetDots = targets.map((t) =>
      `<span class="tl-dot target" style="left:${(t / total) * 100}%"></span>`).join('');
    const tapDots = taps.map((t) =>
      `<span class="tl-dot tap" style="left:${Math.min(100, (t / total) * 100)}%"></span>`).join('');
    timeline.innerHTML = targetDots + tapDots;
  };
  drawTimeline();

  zone.querySelector('#tap-tutorial-done')?.addEventListener('click', (e) => {
    save.tapTutorialSeen = true; persist();
    e.currentTarget.closest('.tap-tutorial').remove();
  });

  listenBtn.addEventListener('click', async () => {
    if (state !== 'idle') return;
    state = 'listening';
    stateEl.textContent = 'Listen… left hand bass, right hand fills the group.';
    listenBtn.disabled = true;
    await playPattern(pattern, {
      mode: 'piano', tempoScale,
      onDone: () => {
        state = 'idle';
        stateEl.textContent = 'Now count-in 3-2-1, then tap it back.';
        startBtn.disabled = false;
        listenBtn.disabled = false;
        listenBtn.textContent = 'Demo on piano';
      },
    });
  });
  zone.querySelector('#tap-slow').addEventListener('click', () =>
    playPattern(pattern, { mode: 'piano', tempoScale: tempoScale * 0.5 }));
  zone.querySelectorAll('[data-tap-demo]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      app.querySelector('#drum-zone').innerHTML = drumKitHtml();
      await playPattern(pattern, { mode: btn.dataset.tapDemo, tempoScale });
    }));

  startBtn.addEventListener('click', async () => {
    if (state !== 'idle') return;
    await unlockAudio();
    state = 'countin';
    taps = []; drawTimeline();
    startBtn.disabled = true; listenBtn.disabled = true;
    stateEl.textContent = 'Get ready…';
    tapStartAt = countIn({
      beatDur,
      onCount: (n) => { countdownEl.textContent = String(n); },
    });
    later(() => {
      state = 'tapping';
      countdownEl.textContent = '';
      stateEl.textContent = 'Your turn — TAP!';
      pad.disabled = false;
      pad.classList.add('armed');
      // Finish shortly after the bar ends.
      later(finishTapback, (pattern.barBeats * beatDur + 0.6) * 1000);
    }, (tapStartAt - now()) * 1000);
  });

  pad.addEventListener('pointerdown', async () => {
    if (state !== 'tapping') return;
    await unlockAudio();
    const t = (now() - tapStartAt) / beatDur; // in quarter beats
    taps.push(t);
    playPianoNote('E5', { dur: 0.5 });
    flashKey('E5', 'RH', 180);
    pad.classList.remove('pulse'); void pad.offsetWidth; pad.classList.add('pulse');
    // Live feedback against the nearest target.
    const nearest = targets.reduce((best, target) =>
      Math.abs(target - t) < Math.abs(best - t) ? target : best, targets[0]);
    const errMs = Math.round((t - nearest) * beatDur * 1000);
    const label = Math.abs(errMs) <= 90 ? 'Perfect'
      : Math.abs(errMs) <= 180 ? 'Good' : errMs < 0 ? 'Early' : 'Late';
    stateEl.textContent = `${label}${Math.abs(errMs) > 90 ? ` (${Math.abs(errMs)} ms)` : ''} · ${taps.length}/${targets.length} taps`;
    drawTimeline();
  });

  function finishTapback() {
    if (state === 'done') return;
    state = 'done';
    pad.disabled = true;
    pad.classList.remove('armed');
    // Score: each target matched by the closest tap within a wide window.
    let matched = 0;
    for (const target of targets) {
      if (taps.some((t) => Math.abs(t - target) * beatDur <= 0.22)) matched += 1;
    }
    const ratio = targets.length ? matched / targets.length : 0;
    const correct = ratio >= 0.6;
    stateEl.textContent = correct
      ? `You landed ${matched} of ${targets.length} taps in time.`
      : `You landed ${matched} of ${targets.length} taps — try again slower.`;
    drawTimeline();
    finish(correct, `Pattern dots vs your taps are on the timeline.`);
  }
}

// ----------------------------------------------------------------------- boot

showHome();
