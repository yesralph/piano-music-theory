/**
 * theory.js — original Grade-5-level question generators.
 *
 * Every question is generated from music-theory rules (never copied from a
 * workbook) and returned in one common shape so the UI, the audio engine and
 * the test script can all consume it:
 *
 * {
 *   id, chapter, topic, kind: 'note' | 'beat' | 'text',
 *   stem,                 // exam-style wording, e.g. "Tick (✓) one box…"
 *   diagram,              // notation spec for notation.js, or null
 *   choices,              // [{ label, diagram? }] — absent for tap-back/echo
 *   answerIndex,          // index into choices, when choices exist
 *   explanation,          // "Remember!" teaching text
 *   reference,            // listening-note anchor, e.g. { name:'E4', label }
 *   audio,                // playback spec for audio.js / game.js
 *   tapback,              // tap-back pattern spec, when kind is tap-back
 *   echo,                 // { target:'G4' } for echo-the-note, when present
 * }
 *
 * Contributors: add a generator function, register it in GENERATORS, and run
 * `node scripts/check-generators.mjs` — it verifies answer keys and that no
 * question has duplicate choices.
 */

// ---------------------------------------------------------------- utilities

/** Deterministic RNG (mulberry32) so tests can reproduce questions. */
export function makeRng(seed = Math.random() * 2 ** 31) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const randInt = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

function shuffle(rng, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Build a multiple-choice question with shuffled, de-duplicated choices. */
function mcq(rng, base, correct, distractors) {
  const seen = new Set([String(correct.label ?? correct)]);
  const wrong = [];
  for (const d of distractors) {
    const label = String(d.label ?? d);
    if (!seen.has(label)) { seen.add(label); wrong.push(d); }
    if (wrong.length === 3) break;
  }
  const choices = shuffle(rng, [correct, ...wrong]).map((c) =>
    typeof c === 'string' ? { label: c } : c);
  return {
    ...base,
    choices,
    answerIndex: choices.findIndex((c) => c.label === String(correct.label ?? correct)),
  };
}

// ---------------------------------------------------------------- note maths

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCIDENTAL_VALUE = { '𝄫': -2, '♭': -1, '': 0, '♯': 1, '𝄪': 2 };
const VALUE_ACCIDENTAL = { '-2': '𝄫', '-1': '♭', 0: '', 1: '♯', 2: '𝄪' };

/** Parse "F♯4" / "B♭3" / "E4" into { letter, accidental, octave, midi }. */
export function parseNote(name) {
  const m = /^([A-G])(𝄫|♭|♯|𝄪)?(-?\d)$/.exec(name);
  if (!m) throw new Error(`Bad note name: ${name}`);
  const [, letter, accidental = '', octaveStr] = m;
  const octave = Number(octaveStr);
  const midi = 12 * (octave + 1) + LETTER_SEMITONES[letter] + ACCIDENTAL_VALUE[accidental];
  return { letter, accidental, octave, midi, name };
}

export const noteName = (letter, accidental, octave) => `${letter}${accidental}${octave}`;
export const midiOf = (name) => parseNote(name).midi;

/** Diatonic index (C4 = 28) — used for staff positions and interval numbers. */
export function diatonicIndex(name) {
  const { letter, octave } = parseNote(name);
  return octave * 7 + LETTERS.indexOf(letter);
}

/** Transpose a spelled note by a diatonic step count + semitone count. */
export function transposeNote(name, diatonicSteps, semitones) {
  const start = parseNote(name);
  const targetIndex = diatonicIndex(name) + diatonicSteps;
  const letter = LETTERS[((targetIndex % 7) + 7) % 7];
  const octave = Math.floor(targetIndex / 7);
  const naturalMidi = 12 * (octave + 1) + LETTER_SEMITONES[letter];
  const diff = start.midi + semitones - naturalMidi;
  const accidental = VALUE_ACCIDENTAL[diff];
  if (accidental === undefined) throw new Error(`Unspellable transposition of ${name}`);
  return noteName(letter, accidental, octave);
}

const INTERVALS = [
  // [number, quality, semitones]
  [2, 'minor', 1], [2, 'major', 2], [3, 'minor', 3], [3, 'major', 4],
  [4, 'perfect', 5], [4, 'augmented', 6], [5, 'diminished', 6],
  [5, 'perfect', 7], [6, 'minor', 8], [6, 'major', 9],
  [7, 'minor', 10], [7, 'major', 11], [8, 'perfect', 12],
];
export const intervalLabel = ([n, q]) => `${q} ${n}${n === 8 ? 've (octave)' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];
export const MAJOR_KEYS = [
  // [tonic, sharps(+)/flats(−)]
  ['C', 0], ['G', 1], ['D', 2], ['A', 3], ['E', 4], ['B', 5], ['F♯', 6],
  ['F', -1], ['B♭', -2], ['E♭', -3], ['A♭', -4], ['D♭', -5], ['G♭', -6],
];
export const keySignatureAccidentals = (count) =>
  count >= 0
    ? SHARP_ORDER.slice(0, count).map((l) => `${l}♯`)
    : FLAT_ORDER.slice(0, -count).map((l) => `${l}♭`);

/** Major scale note names (one octave, spelled) for a tonic like "E♭". */
export function majorScale(tonic, octave = 4) {
  const steps = [0, 2, 4, 5, 7, 9, 11, 12];
  return steps.map((semi, i) => transposeNote(`${tonic}${octave}`, i, semi));
}

/** Harmonic / melodic minor scale note names for a tonic like "D". */
export function minorScale(tonic, kind = 'harmonic', octave = 4) {
  const up = kind === 'harmonic'
    ? [0, 2, 3, 5, 7, 8, 11, 12]
    : [0, 2, 3, 5, 7, 9, 11, 12];
  return up.map((semi, i) => transposeNote(`${tonic}${octave}`, i, semi));
}

/** Triad note names for a scale degree (1-based) in a major key. */
export function chordInKey(tonic, degree, octave = 4) {
  const scale = majorScale(tonic, octave);
  const root = scale[degree - 1];
  return [0, 2, 4].map((s) => {
    const idx = degree - 1 + s;
    return idx < 7 ? scale[idx] : transposeNote(scale[idx - 7], 7, 12);
  }).map((n) => (parseNote(n).midi < parseNote(root).midi ? transposeNote(n, 7, 12) : n));
}

const ROMAN = { 1: 'I', 2: 'II', 4: 'IV', 5: 'V' };

// ------------------------------------------------------------- rhythm patterns

/**
 * A two-hand piano rhythm pattern. Events are in quarter-note beats:
 * LH = bass accent (gold keys), RH = chord stabs / repeated notes (teal).
 */
export function rhythmPattern({ timeSig, grouping = null, bpm = 84, bars = 2, tuplet = null }) {
  const [top, bottom] = timeSig.split('/').map(Number);
  const unit = 4 / bottom; // length of one counted unit, in quarter beats
  const barBeats = top * unit;
  const groups = grouping ?? defaultGrouping(top, bottom);
  const events = [];
  const bassNotes = ['C3', 'G2', 'F2', 'G2'];
  let groupStart = 0;
  const accentUnits = new Set();
  for (const g of groups) { accentUnits.add(groupStart); groupStart += g; }

  for (let bar = 0; bar < bars; bar++) {
    const barStart = bar * barBeats;
    if (tuplet) {
      // Repeated RH notes squeezed evenly between beats, LH on each beat.
      const beatsInBar = Math.round(barBeats);
      for (let b = 0; b < beatsInBar; b++) {
        events.push({ t: barStart + b, hand: 'LH', note: bassNotes[b % 4], accent: b === 0, dur: 0.9 });
        for (let i = 0; i < tuplet; i++) {
          events.push({ t: barStart + b + i / tuplet, hand: 'RH', note: 'E5', accent: i === 0, dur: 0.8 / tuplet });
        }
      }
    } else {
      for (let u = 0; u < top; u++) {
        const t = barStart + u * unit;
        if (accentUnits.has(u)) {
          events.push({ t, hand: 'LH', note: bassNotes[[...accentUnits].indexOf(u) % 4], accent: true, dur: unit * 1.8 });
          events.push({ t, hand: 'RH', note: 'E5', accent: true, dur: unit * 0.9 });
        } else {
          events.push({ t, hand: 'RH', note: u % 2 ? 'G4' : 'E5', accent: false, dur: unit * 0.9 });
        }
      }
    }
  }
  return { timeSig, grouping: groups, bpm, bars, tuplet, barBeats, totalBeats: barBeats * bars, events };
}

function defaultGrouping(top, bottom) {
  if (bottom === 8 && top % 3 === 0) return Array(top / 3).fill(3);
  if (top === 5) return [2, 3];
  if (top === 7) return [2, 2, 3];
  return Array(top).fill(1);
}

const patternLabel = (p) => `${p.timeSig}${p.grouping.length > 1 && p.timeSig.endsWith('/8') ? ` (${p.grouping.join('+')})` : ''}`;

// --------------------------------------------------------------- generators
// Each generator: (rng, difficulty) => question object.

function ch1Text(rng, diff) {
  const variant = pick(rng, ['beats', 'grouping', 'simpleCompound', 'tuplet', 'rest', 'doubleDot', 'upbeat', 'breve', 'demisemi', 'circleSig', 'rewrite', 'dottedBeats']);
  const base = { chapter: 1, topic: 'Rhythm & time', kind: 'text' };
  if (variant === 'beats') {
    const [sig, unitName, answer] = pick(rng, [
      ['5/4', 'crotchet (quarter-note)', 5], ['7/8', 'quaver (eighth-note)', 7],
      ['6/8', 'quaver (eighth-note)', 6], ['3/2', 'minim (half-note)', 3],
      ['5/8', 'quaver (eighth-note)', 5], ['9/8', 'quaver (eighth-note)', 9],
    ]);
    return mcq(rng, {
      ...base,
      stem: `Complete the sentence by adding a number. “In ${sig} there are ___ ${unitName} notes in a bar.”`,
      diagram: { type: 'staff', clef: 'treble', timeSig: sig, notes: [] },
      explanation: `The top number counts how many ${unitName} notes fill the bar; the bottom number names the note value: 2 = minim, 4 = crotchet, 8 = quaver. (In compound time like 6/8 those quavers group into 2 dotted-crotchet beats.)`,
    }, String(answer), [answer - 1, answer + 1, answer + 2].map(String));
  }
  if (variant === 'grouping') {
    const [sig, groups] = pick(rng, [['5/8', [2, 3]], ['5/8', [3, 2]], ['7/8', [2, 2, 3]], ['7/8', [3, 2, 2]], ['7/8', [2, 3, 2]]]);
    const notes = Array.from({ length: Number(sig[0]) }, () => ({ name: 'E5', dur: 'quaver' }));
    return mcq(rng, {
      ...base,
      stem: `Study this bar in ${sig}. The beams show how the quavers are grouped. Tick (✓) one box to show the grouping.`,
      diagram: { type: 'staff', clef: 'treble', timeSig: sig, notes, beams: groups },
      explanation: `Irregular time groups quavers in 2s and 3s. Count the beamed groups: ${groups.join(' + ')}.`,
    }, groups.join(' + '), ['2 + 2 + 3', '3 + 3', '2 + 3', '3 + 2', '2 + 2 + 2 + 1'].filter((g) => g !== groups.join(' + ')));
  }
  if (variant === 'simpleCompound') {
    const [sig, answer] = pick(rng, [
      ['3/4', 'simple'], ['6/8', 'compound'], ['2/4', 'simple'],
      ['9/8', 'compound'], ['4/4', 'simple'], ['12/8', 'compound'],
    ]);
    return mcq(rng, {
      ...base,
      stem: `Tick (✓) one box. Is ${sig} simple time or compound time?`,
      diagram: { type: 'staff', clef: 'treble', timeSig: sig, notes: [] },
      explanation: `In compound time each beat divides into three (6/8, 9/8, 12/8). In simple time each beat divides into two.`,
    }, answer, [answer === 'simple' ? 'compound' : 'simple', 'irregular', 'neither']);
  }
  if (variant === 'tuplet') {
    const [n, name, equalTo] = pick(rng, [
      [3, 'triplet', '2'], [5, 'quintuplet', '4'], [6, 'sextuplet', '4'], [2, 'duplet', '3'],
    ]);
    const notes = Array.from({ length: n }, () => ({ name: 'E5', dur: 'quaver' }));
    return mcq(rng, {
      ...base,
      stem: `Study the bracketed notes. Tick (✓) one box to name the group and say how many ordinary quavers it lasts as long as.`,
      diagram: { type: 'staff', clef: 'treble', timeSig: n === 2 ? '6/8' : '4/4', notes, brackets: [{ from: 0, to: n - 1, label: String(n) }] },
      explanation: `A ${name} is ${n} notes played in the time of ${equalTo}. The bracket and number are the writing to look for.`,
    }, `${name} — time of ${equalTo}`,
    ['triplet — time of 2', 'quintuplet — time of 4', 'sextuplet — time of 4', 'duplet — time of 3']
      .filter((x) => !x.startsWith(name)));
  }
  if (variant === 'doubleDot') {
    const [note, ans, wrong] = pick(rng, [
      ['dotted minim', '3 crotchets', ['2½ crotchets', '4 crotchets', '2 crotchets']],
      ['double-dotted crotchet', '1¾ crotchets', ['1½ crotchets', '2 crotchets', '1¼ crotchets']],
      ['double-dotted minim', '3½ crotchets', ['3 crotchets', '4 crotchets', '2¾ crotchets']],
    ]);
    return mcq(rng, { ...base,
      stem: `Tick (✓) one box. How long is a ${note}?`,
      explanation: 'First dot adds half the value; second dot adds half of the first dot (a quarter of the note).',
    }, ans, wrong);
  }
  if (variant === 'upbeat') {
    const [sig, up, ans] = pick(rng, [
      ['3/4', 'one crotchet', '2 crotchets'], ['4/4', 'one quaver', '3½ crotchets'],
      ['6/8', 'one quaver', '5 quavers'], ['2/4', 'one quaver', '1½ crotchets'],
    ]);
    return mcq(rng, { ...base,
      stem: `A piece in ${sig} begins with an upbeat (anacrusis) of ${up}. Tick (✓) one box: how much is missing from the final bar?`,
      explanation: 'Upbeat + final bar together make one complete bar — the final bar is short by exactly the upbeat.',
    }, ans, ['nothing — the final bar is complete', 'one whole bar', 'half a bar']);
  }
  if (variant === 'breve') {
    return mcq(rng, { ...base,
      stem: 'Complete the sentence by adding a number. “A breve is equal to ___ crotchet(s).”',
      explanation: 'Breve = 2 semibreves = 4 minims = 8 crotchets.',
    }, '8', ['4', '2', '16']);
  }
  if (variant === 'demisemi') {
    const [q, ans, wrong] = pick(rng, [
      ['How many demisemiquavers (32nd notes) fit into one crotchet?', '8', ['4', '6', '16']],
      ['How many semiquavers (16th notes) fit into one dotted crotchet?', '6', ['4', '3', '8']],
    ]);
    return mcq(rng, { ...base, stem: `Tick (✓) one box. ${q}`,
      explanation: 'Each step halves: crotchet → 2 quavers → 4 semiquavers → 8 demisemiquavers. A dot adds half again.',
    }, ans, wrong);
  }
  if (variant === 'circleSig') {
    const pitch = pick(rng, ['E5','G4','A4','C5','D5']);
    const [notes, sig, wrong] = pick(rng, [
      [Array(7).fill({ name: pitch, dur: 'quaver' }), '7/8', ['5/8', '7/4', '6/8']],
      [Array(5).fill({ name: pitch, dur: 'quaver' }), '5/8', ['5/4', '6/8', '7/8']],
      [[{ name: pitch, dur: 'minim' }, { name: pitch, dur: 'crotchet', dotted: true }, { name: pitch, dur: 'quaver' }], '4/4', ['3/4', '2/4', '5/4']],
      [Array(9).fill({ name: pitch, dur: 'quaver' }), '9/8', ['9/4', '6/8', '12/8']],
      [[{ name: pitch, dur: 'crotchet', dotted: true }, { name: pitch, dur: 'crotchet', dotted: true }], '6/8', ['2/4', '6/4', '9/8']],
      [[{ name: pitch, dur: 'minim' }, { name: pitch, dur: 'crotchet' }], '3/4', ['4/4', '2/4', '3/2']],
    ]);
    return mcq(rng, { ...base,
      stem: 'Circle the correct time signature for this bar.',
      diagram: { type: 'staff', clef: 'treble', notes, beams: notes.every((n) => n.dur === 'quaver') ? defaultGrouping(parseInt(sig), 8) : undefined },
      explanation: `Add the note values up: they fill exactly one bar of ${sig}.`,
    }, sig, wrong);
  }
  if (variant === 'rewrite') {
    const [from, to, wrong] = pick(rng, [
      ['12/8', '4/4', ['3/4', '6/4', '12/4']],
      ['6/8', '2/4', ['3/4', '6/4', '2/2']],
      ['9/8', '3/4', ['9/4', '6/8', '3/2']],
      ['4/4', '12/8', ['6/8', '4/8', '3/4']],
      ['2/4', '6/8', ['2/2', '3/8', '6/4']],
    ]);
    const compound = ['6/8','9/8','12/8'].includes(from);
    return mcq(rng, { ...base,
      stem: `Here is a bar in ${compound ? 'compound' : 'simple'} time (${from}). Tick (✓) one box: which time signature shows the same bar correctly rewritten in ${compound ? 'simple' : 'compound'} time, keeping the same number of beats, with each ${compound ? 'dotted-crotchet beat becoming a crotchet beat' : 'crotchet beat becoming a dotted-crotchet beat'}?`,
      diagram: { type: 'staff', clef: 'treble', timeSig: from,
        notes: Array.from({ length: compound ? parseInt(from) / 3 : parseInt(from) },
          () => ({ name: 'E5', dur: 'crotchet', dotted: compound })) },
      explanation: 'Compound beats divide in three, simple beats in two. Keep the beat count, change the division: 6/8↔2/4, 9/8↔3/4, 12/8↔4/4.',
    }, to, wrong);
  }
  if (variant === 'dottedBeats') {
    const [sig, unit, ans] = pick(rng, [
      ['6/8', 'dotted-crotchet (dotted quarter-note)', 2],
      ['9/8', 'dotted-crotchet (dotted quarter-note)', 3],
      ['12/8', 'dotted-crotchet (dotted quarter-note)', 4],
      ['9/4', 'dotted-minim (dotted half-note)', 3],
      ['6/4', 'dotted-minim (dotted half-note)', 2],
    ]);
    return mcq(rng, { ...base,
      stem: `Complete the sentence by adding a number. “In ${sig} there are ___ ${unit} beats in a bar.”`,
      diagram: { type: 'staff', clef: 'treble', timeSig: sig, notes: [] },
      explanation: `In compound time the top number divides by three: ${sig} has ${ans} dotted beats.`,
    }, String(ans), [ans + 1, ans * 3, ans + 3].map(String));
  }
  const restTarget = pick(rng, ['dotted crotchet', 'minim', 'crotchet']);
  const restTrue = restTarget === 'dotted crotchet';
  return mcq(rng, {
    ...base,
    stem: `Circle TRUE or FALSE. “A crotchet rest and a quaver rest together last as long as a ${restTarget}.”`,
    diagram: { type: 'staff', clef: 'treble', timeSig: '4/4', notes: [{ rest: 'crotchet' }, { rest: 'quaver' }] },
    explanation: `Crotchet (1) + quaver (½) = 1½ beats — a dotted crotchet, not a minim (2) or crotchet (1). ${restTrue ? 'TRUE' : 'FALSE'}.`,
  }, restTrue ? 'TRUE' : 'FALSE', [restTrue ? 'FALSE' : 'TRUE']);
}

function ch2Text(rng) {
  const variant = pick(rng, ['clefNote', 'octave', 'enharmonic']);
  const base = { chapter: 2, topic: 'Clefs & pitch', kind: 'text' };
  if (variant === 'clefNote') {
    const clef = pick(rng, ['tenor', 'alto', 'bass', 'treble']);
    const note = pick(rng, ['C4', 'D4', 'E4', 'F3', 'G3', 'A3', 'B3', 'C3', 'E3', 'G4']);
    return mcq(rng, {
      ...base,
      stem: `Name the note written in the ${clef} clef. Tick (✓) one box.`,
      diagram: { type: 'staff', clef, notes: [{ name: note, dur: 'minim' }] },
      explanation: clef === 'alto' || clef === 'tenor'
        ? `In the ${clef} clef the C-clef notch points at middle C (C4). Count lines and spaces from there.`
        : `Count lines and spaces in the ${clef} clef from a note you know.`,
    }, note.replace(/\d/, ''), shuffle(rng, LETTERS.filter((l) => l !== note[0])).slice(0, 3));
  }
  if (variant === 'octave') {
    const note = pick(rng, ['E4', 'G3', 'A3', 'C4', 'D4', 'F3']);
    const answer = transposeNote(note, 7, 12);
    return mcq(rng, {
      ...base,
      stem: `The note shown is rewritten one octave higher. Tick (✓) one box to name the new note.`,
      diagram: { type: 'staff', clef: 'treble', notes: [{ name: note, dur: 'minim' }] },
      explanation: 'An octave keeps the same letter name and moves the number up by one.',
    }, answer, [transposeNote(note, 7, 11), transposeNote(note, 8, 14), note]);
  }
  const [note, answer] = pick(rng, [
    ['F♯4', 'G♭4'], ['D♯4', 'E♭4'], ['A♯3', 'B♭3'], ['C♯4', 'D♭4'], ['G♯4', 'A♭4'],
  ]);
  return mcq(rng, {
    ...base,
    stem: `Tick (✓) one box. Which note is the enharmonic equivalent of ${note} — the same piano key, spelled differently?`,
    diagram: { type: 'staff', clef: 'treble', notes: [{ name: note, dur: 'minim' }] },
    explanation: 'Enharmonic notes share one piano key but use different letter names.',
  }, answer, [transposeNote(note, 1, 2), transposeNote(note, -1, -2), transposeNote(note, 1, 1)]);
}

const TRANSPOSING = [
  // [instrument, diatonic steps written→concert, semitones written→concert, rule]
  ['clarinet in B♭', -1, -2, 'sounds a major 2nd lower than written'],
  ['trumpet in B♭', -1, -2, 'sounds a major 2nd lower than written'],
  ['clarinet in A', -2, -3, 'sounds a minor 3rd lower than written'],
  ['horn in F', -4, -7, 'sounds a perfect 5th lower than written'],
  ['piccolo', 7, 12, 'sounds an octave higher than written'],
  ['double bass', -7, -12, 'sounds an octave lower than written'],
];

function ch3Text(rng) {
  const [instrument, steps, semis, rule] = pick(rng, TRANSPOSING);
  const written = pick(rng, ['C4', 'D4', 'E4', 'G4', 'A4', 'F4']);
  const concert = transposeNote(written, steps, semis);
  return mcq(rng, {
    chapter: 3, topic: 'Transposition', kind: 'text',
    stem: `A ${instrument} plays a written ${written}. The piano must match its concert pitch. Tick (✓) one box to name the note the piano plays.`,
    diagram: { type: 'staff', clef: 'treble', notes: [{ name: written, dur: 'minim' }] },
    explanation: `A ${instrument} ${rule}, so written ${written} sounds as ${concert}.`,
  }, concert, [written, transposeNote(written, -steps, -semis), transposeNote(concert, 1, 2), transposeNote(concert, -1, -2), transposeNote(written, 7, 12)]);
}

function ch4Text(rng) {
  const variant = pick(rng, ['keySig', 'relativeMinor', 'degree', 'missingNote', 'circle']);
  const base = { chapter: 4, topic: 'Keys & scales', kind: 'text' };
  const [tonic, count] = pick(rng, MAJOR_KEYS.filter(([, c]) => c !== 0));
  if (variant === 'keySig') {
    return mcq(rng, {
      ...base,
      stem: 'Circle the correct key for this key signature. Tick (✓) one box.',
      diagram: { type: 'staff', clef: 'treble', keySig: count, notes: [] },
      explanation: count > 0
        ? 'For sharps, the last sharp is the leading note — a semitone below the tonic.'
        : count === -1
          ? 'One flat (B♭) is F major — the exception to the flats rule.'
          : 'For flats, the second-to-last flat names the major key.',
    }, `${tonic} major`,
    shuffle(rng, MAJOR_KEYS.filter(([t]) => t !== tonic)).slice(0, 3).map(([t]) => `${t} major`));
  }
  if (variant === 'relativeMinor') {
    const scale = majorScale(tonic);
    const minorTonic = scale[5].replace(/\d/, '');
    return mcq(rng, {
      ...base,
      stem: `Tick (✓) one box. What is the relative minor of ${tonic} major?`,
      diagram: { type: 'staff', clef: 'treble', keySig: count, notes: [] },
      explanation: 'The relative minor shares the key signature and starts on the 6th degree (submediant).',
    }, `${minorTonic} minor`,
    shuffle(rng, ['A minor', 'E minor', 'D minor', 'B minor', 'F♯ minor', 'C♯ minor', 'G minor']
      .filter((m) => m !== `${minorTonic} minor`)).slice(0, 3));
  }
  if (variant === 'degree') {
    const [degree, name] = pick(rng, [
      [1, 'tonic'], [2, 'supertonic'], [3, 'mediant'], [4, 'subdominant'],
      [5, 'dominant'], [6, 'submediant'], [7, 'leading note'],
    ]);
    return mcq(rng, {
      ...base,
      stem: `Complete the sentence. “The ${degree}${degree === 1 ? 'st' : degree === 2 ? 'nd' : degree === 3 ? 'rd' : 'th'} degree of a scale is called the ___.”`,
      diagram: null,
      explanation: 'Tonic, supertonic, mediant, subdominant, dominant, submediant, leading note.',
    }, name, shuffle(rng, ['tonic', 'supertonic', 'mediant', 'subdominant', 'dominant', 'submediant', 'leading note']
      .filter((n) => n !== name)).slice(0, 3));
  }
  if (variant === 'missingNote') {
    const scale = majorScale(tonic);
    const missing = randInt(rng, 1, 6);
    const notes = scale.map((n, i) => i === missing
      ? { missing: true, label: 'X', name: n, dur: 'crotchet' }
      : { name: n, dur: 'crotchet' });
    const keyAcc = Object.fromEntries(keySignatureAccidentals(count).map((a) => [a[0], a.slice(1)]));
    const spelled = (letter) => `${letter}${keyAcc[letter] ?? ''}`;
    return mcq(rng, {
      ...base,
      stem: `Add one note at X to complete the scale of ${tonic} major. Tick (✓) one box to name the missing note.`,
      diagram: { type: 'staff', clef: 'treble', keySig: count, notes },
      explanation: `The ${tonic} major scale is ${scale.map((n) => n.replace(/\d/, '')).join(' – ')}.`,
    }, scale[missing].replace(/\d/, ''),
    shuffle(rng, LETTERS.filter((l) => l !== scale[missing][0])).slice(0, 3).map(spelled));
  }
  return mcq(rng, {
    ...base,
    stem: 'Study the circle of fifths. Moving clockwise from C major, each new key adds… Tick (✓) one box.',
    diagram: { type: 'circleOfFifths' },
    explanation: 'Clockwise adds one sharp each time (C → G → D → A…); anticlockwise adds one flat.',
  }, 'one sharp', ['one flat', 'one tone', 'one octave']);
}

function ch5Text(rng, diff) {
  const variant = pick(rng, diff >= 3 ? ['interval', 'compound', 'bracket', 'writeAbove'] : ['interval', 'bracket', 'writeAbove']);
  const base = { chapter: 5, topic: 'Intervals', kind: 'text' };
  const lower = pick(rng, ['C4', 'D4', 'E4', 'F3', 'G3', 'A3']);
  const interval = pick(rng, INTERVALS);
  const upper = transposeNote(lower, interval[0] - 1, interval[2]);
  if (variant === 'compound') {
    const compoundUpper = transposeNote(upper, 7, 12);
    return mcq(rng, {
      ...base,
      stem: 'Tick (✓) one box to name this compound interval (more than an octave).',
      diagram: { type: 'staff', clef: 'treble', notes: [{ name: lower, dur: 'minim' }, { name: compoundUpper, dur: 'minim' }] },
      explanation: `Take away the octave: it is a compound ${intervalLabel(interval)} (a ${interval[1]} ${interval[0] + 7}th).`,
    }, `compound ${intervalLabel(interval)}`,
    shuffle(rng, INTERVALS.filter((i) => i !== interval)).slice(0, 3).map((i) => `compound ${intervalLabel(i)}`));
  }
  if (variant === 'bracket') {
    let filler = transposeNote(upper, -2, -4);
    if (/𝄫|𝄪|C♭|F♭|E♯|B♯/.test(filler)) filler = transposeNote(lower, 2, 4);
    if (/𝄫|𝄪|C♭|F♭|E♯|B♯/.test(filler)) filler = lower;
    const melody = [lower, upper, filler, transposeNote(lower, 4, 7)];
    return mcq(rng, {
      ...base,
      stem: 'Study this melody. Tick (✓) one box to name the interval marked by bracket 1.',
      diagram: {
        type: 'staff', clef: 'treble', timeSig: '4/4',
        notes: melody.map((n) => ({ name: n, dur: 'crotchet' })),
        brackets: [{ from: 0, to: 1, label: '1' }],
      },
      explanation: `Bracket 1 spans ${lower} to ${upper}: count letter names for the number, semitones for the quality — ${intervalLabel(interval)}.`,
    }, intervalLabel(interval),
    shuffle(rng, INTERVALS.filter((i) => i !== interval)).slice(0, 3).map(intervalLabel));
  }
  if (variant === 'writeAbove') {
    const compound = diff >= 3 && rng() < 0.5;
    const target = compound ? transposeNote(upper, 7, 12) : upper;
    const label = compound ? `compound ${intervalLabel(interval)}` : intervalLabel(interval);
    const near = [transposeNote(target, 0, 1), transposeNote(target, 0, -1),
      transposeNote(target, 1, 2), transposeNote(target, -1, -2)];
    const wrongNotes = shuffle(rng, [...near, transposeNote(target, 2, 4), transposeNote(target, -2, -3)])
      .filter((n, i, a) => n !== target && a.indexOf(n) === i && !/𝄫|𝄪|C♭|F♭|E♯|B♯/.test(n)).slice(0, 3);
    return mcq(rng, { ...base,
      stem: `Write the note a ${label} above the given note. Tick (✓) one box to choose the note you would write.`,
      diagram: { type: 'staff', clef: 'treble', notes: [{ name: lower, dur: 'minim' }] },
      explanation: `Count ${interval[0] + (compound ? 7 : 0)} letter names up from ${lower[0]}, then adjust the accidental for ${interval[1]}: ${target}.`,
    }, target, wrongNotes);
  }
  return mcq(rng, {
    ...base,
    stem: 'Tick (✓) one box to name this interval. The lower note is given first.',
    diagram: { type: 'staff', clef: 'treble', notes: [{ name: lower, dur: 'minim' }, { name: upper, dur: 'minim' }] },
    explanation: `Count letter names (${lower[0]} to ${upper[0]}) for the number, then semitones for the quality: ${intervalLabel(interval)}.`,
  }, intervalLabel(interval),
  shuffle(rng, INTERVALS.filter((i) => i !== interval)).slice(0, 3).map(intervalLabel));
}

function ch6Text(rng) {
  const variant = pick(rng, ['cadence', 'inversion', 'suitableChord', 'markedChord', 'cadential64']);
  const base = { chapter: 6, topic: 'Chords & cadences', kind: 'text' };
  const tonic = pick(rng, ['C', 'G', 'D', 'F']);
  if (variant === 'cadence') {
    const [from, to, name] = pick(rng, [
      [5, 1, 'perfect'], [4, 1, 'plagal'], [1, 5, 'imperfect'], [2, 5, 'imperfect'], [4, 5, 'imperfect'],
    ]);
    return mcq(rng, {
      ...base,
      stem: `The last two chords of a phrase in ${tonic} major are ${ROMAN[from]} – ${ROMAN[to]}. Tick (✓) one box to name the cadence.`,
      diagram: {
        type: 'grandStaff', keySig: MAJOR_KEYS.find(([t]) => t === tonic)[1],
        treble: [from, to].flatMap((d, ci) => chordInKey(tonic, d).map((n, i) => ({ name: n, dur: 'minim', at: ci, chordTone: i > 0 }))),
        bass: [from, to].map((d, ci) => ({ name: chordInKey(tonic, d, 2)[0], dur: 'minim', at: ci })),
      },
      explanation: 'Perfect V–I, plagal IV–I, imperfect ends on V.',
    }, name, ['perfect', 'plagal', 'imperfect'].filter((n) => n !== name));
  }
  if (variant === 'cadential64') {
    return mcq(rng, { ...base,
      stem: `At a perfect cadence in ${tonic} major the chords are Ic – V – I (the 6/4–5/3 progression). Tick (✓) one box: what is the Ic chord really doing?`,
      explanation: 'The cadential 6/4 is a decorated dominant: its 6th and 4th resolve down onto the 5th and 3rd of V over the dominant bass. It is not a tonic chord in function.',
    }, 'Decorating the dominant (V) before it resolves to I',
    ['Acting as a plain tonic chord', 'Starting a plagal cadence', 'Modulating to the subdominant']);
  }
  if (variant === 'inversion' || variant === 'markedChord') {
    const degree = pick(rng, [1, 2, 4, 5]);
    const chord = chordInKey(tonic, degree);
    const inv = randInt(rng, 0, 2);
    const bassNote = transposeNote(chord[inv], -7, -12);
    const answer = `${ROMAN[degree]}${'abc'[inv]}`;
    return mcq(rng, {
      ...base,
      stem: `Study the marked chord A in ${tonic} major (left hand plays ${bassNote}). Tick (✓) one box to name it, with its inversion letter.`,
      diagram: {
        type: 'grandStaff', keySig: MAJOR_KEYS.find(([t]) => t === tonic)[1],
        treble: chord.map((n, i) => ({ name: n, dur: 'minim', at: 0, chordTone: i > 0 })),
        bass: [{ name: bassNote, dur: 'minim', at: 0 }],
        mark: 'A',
      },
      explanation: 'a = root position, b = first inversion (3rd in the bass), c = second inversion (5th in the bass). II stays capital even in minor keys.',
    }, answer,
    shuffle(rng, [1, 2, 4, 5].flatMap((d) => ['a', 'b', 'c'].map((l) => `${ROMAN[d]}${l}`))
      .filter((x) => x !== answer)).slice(0, 3));
  }
  // Two melody notes whose only common chord (of I/II/IV/V) is the answer,
  // so exactly one choice fits.
  const scaleNotes = majorScale(tonic);
  const chordLetters = [1, 2, 4, 5].map((d) => new Set(chordInKey(tonic, d).map((n) => n.replace(/\d/, ''))));
  let degree; let melodyNotes;
  outer: for (const d of shuffle(rng, [1, 2, 4, 5])) {
    const notes = chordInKey(tonic, d);
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
      const pair = [notes[i], notes[j]].map((n) => n.replace(/\d/, ''));
      const fits = [1, 2, 4, 5].filter((dd) => pair.every((p) => chordLetters[[1, 2, 4, 5].indexOf(dd)].has(p)));
      if (fits.length === 1 && fits[0] === d) { degree = d; melodyNotes = [notes[i], notes[j]]; break outer; }
    }
  }
  const chord = chordInKey(tonic, degree);
  return mcq(rng, {
    ...base,
    stem: `A melody in ${tonic} major has ${melodyNotes.join(' and ')} in the bracketed bar. Which chord (I, II, IV or V) fits underneath both notes? Tick (✓) one box.`,
    diagram: {
      type: 'staff', clef: 'treble', keySig: MAJOR_KEYS.find(([t]) => t === tonic)[1],
      notes: melodyNotes.map((n) => ({ name: n, dur: 'minim' })),
      brackets: [{ from: 0, to: 1, label: '1' }],
    },
    explanation: `Both ${melodyNotes.map((n) => n.replace(/\d/, '')).join(' and ')} are notes of chord ${ROMAN[degree]} in ${tonic} major (${chord.map((n) => n.replace(/\d/, '')).join('–')}), and no other of I, II, IV, V contains both.`,
  }, ROMAN[degree], ['I', 'II', 'IV', 'V'].filter((r) => r !== ROMAN[degree]));
}

const TERMS = [
  ['morendo', 'dying away'],
  ['rinforzando', 'reinforcing — a sudden accent'],
  ['sotto voce', 'in an undertone — hushed'],
  ['largamente', 'broadly'],
  ['cantando', 'singing'],
  ['con dolore', 'with grief'],
  ['con spirito', 'with spirit'],
  ['doloroso', 'sorrowful'],
  ['sonoro', 'sonorous — full and rich'],
  ['ad libitum', 'at liberty — freely'],
  ['attacca', 'go straight on to the next section'],
  ['quasi', 'as if — almost'],
  ['langsam (German)', 'slowly'],
  ['lebhaft (German)', 'lively'],
  ['ruhig (German)', 'calmly'],
  ['schnell (German)', 'quickly'],
  ['traurig (German)', 'sadly'],
  ['una corda', 'use the soft (left) pedal'],
  ['tre corde', 'release the soft pedal'],
  ['senza pedale', 'without pedal'],
  ['m.s. (mano sinistra)', 'left hand'],
  ['m.d. (mano destra)', 'right hand'],
];
const ORNAMENTS = [
  ['trill', 'rapid alternation with the note above'],
  ['upper mordent', 'main note, note above, main note again'],
  ['lower mordent', 'main note, note below, main note again'],
  ['turn', 'note above, main note, note below, main note'],
  ['acciaccatura', 'a crushed grace note before the beat'],
  ['appoggiatura', 'a leaning note that takes half the main note’s value'],
];
const INSTRUMENTS = [
  ['harp', 'strings, plucked; definite pitch'],
  ['piccolo', 'woodwind; sounds an octave higher than written'],
  ['cor anglais', 'double-reed woodwind in F'],
  ['xylophone', 'percussion with wooden bars; definite pitch'],
  ['glockenspiel', 'percussion with metal bars; definite pitch'],
  ['tambourine', 'percussion with jingles; indefinite pitch'],
  ['triangle', 'percussion: a struck metal bar; indefinite pitch'],
  ['celesta', 'keyboard instrument with a bell-like sound'],
  ['tubular bells', 'percussion; definite pitch'],
  ['castanets', 'percussion: wooden clappers; indefinite pitch'],
];
const VOICES = [
  ['soprano', 'highest female voice'], ['mezzo-soprano', 'female voice between soprano and alto'],
  ['alto', 'lowest female voice'], ['tenor', 'highest male voice'],
  ['baritone', 'male voice between tenor and bass'], ['bass', 'lowest male voice'],
];

function ch7Text(rng) {
  const variant = pick(rng, ['term', 'ornament', 'instrument', 'voice', 'score']);
  const base = { chapter: 7, topic: 'Terms, ornaments & instruments', kind: 'text' };
  const table = { term: TERMS, ornament: ORNAMENTS, instrument: INSTRUMENTS, voice: VOICES }[variant];
  if (table) {
    const [name, meaning] = pick(rng, table);
    const ORNAMENT_NOTES = {
      'trill': ['E5', 'F5', 'E5', 'F5', 'E5', 'F5', 'E5'],
      'upper mordent': ['E5', 'F5', 'E5'],
      'lower mordent': ['E5', 'D5', 'E5'],
      'turn': ['F5', 'E5', 'D5', 'E5'],
      'acciaccatura': ['D5', 'E5'],
      'appoggiatura': ['F5', 'E5'],
    };
    const diagram = variant === 'ornament'
      ? {
          type: 'staff', clef: 'treble',
          notes: ORNAMENT_NOTES[name].map((n, i, arr) => ({
            name: n,
            dur: name === 'appoggiatura' ? 'crotchet'
              : (name.includes('mordent') && i === arr.length - 1) ? 'crotchet'
              : name === 'acciaccatura' && i === arr.length - 1 ? 'crotchet' : 'semiquaver',
            small: name === 'acciaccatura' && i === 0,
          })),
          brackets: [{ from: 0, to: ORNAMENT_NOTES[name].length - 1, label: '1' }],
        }
      : null;
    return mcq(rng, {
      ...base,
      stem: variant === 'ornament'
        ? `The written-out ornament marked with bracket 1 is a ${name}. Tick (✓) one box to show how it is played.`
        : `Tick (✓) one box. What does “${name}” mean?`,
      diagram,
      explanation: `${name}: ${meaning}.`,
    }, meaning, shuffle(rng, table.filter(([n]) => n !== name)).slice(0, 3).map(([, m]) => m));
  }
  return mcq(rng, {
    ...base,
    stem: 'Circle TRUE or FALSE. “In an open score, each voice or instrument has its own stave; in a short score the music is compressed onto two staves, like piano music.”',
    diagram: { type: 'grandStaff', treble: [{ name: 'E5', dur: 'minim' }], bass: [{ name: 'C3', dur: 'minim' }] },
    explanation: 'TRUE — a short score fits everything onto a grand staff.',
  }, 'TRUE', ['FALSE']);
}

function ch8Text(rng) {
  const tonic = pick(rng, ['C', 'G', 'F', 'D']);
  const scale = majorScale(tonic);
  const melody = [scale[0], scale[2], scale[4], scale[2], scale[1], scale[0]]
    .map((n) => ({ name: n, dur: 'crotchet' }));
  const variant = pick(rng, ['trueFalse', 'countDegree', 'compareBars']);
  const base = { chapter: 8, topic: 'Music in context', kind: 'text' };
  const diagram = {
    type: 'grandStaff', keySig: MAJOR_KEYS.find(([t]) => t === tonic)[1], timeSig: '3/4',
    treble: melody.map((n, i) => ({ ...n, at: i })),
    bass: [0, 3].map((at) => ({ name: chordInKey(tonic, 1, 2)[0], dur: 'minim', dotted: true, at })),
    tempo: 'Allegretto', dynamics: 'mf', bars: 2, barEvery: 3,
  };
  if (variant === 'countDegree') {
    const degreeNote = scale[0];
    const count = melody.filter((n) => n.name === degreeNote).length;
    return mcq(rng, {
      ...base,
      stem: `Study this extract in ${tonic} major. Complete the sentence. “The tonic note appears ___ times in the right-hand melody.”`,
      diagram,
      explanation: `Count every ${degreeNote.replace(/\d/, '')} in the melody: ${count}.`,
    }, String(count), [count - 1, count + 1, count + 2].map(String));
  }
  if (variant === 'compareBars') {
    return mcq(rng, {
      ...base,
      stem: `Compare the melody with the left-hand note. Circle TRUE or FALSE. “The left hand plays the tonic of ${tonic} major.”`,
      diagram,
      explanation: `The bass note is ${chordInKey(tonic, 1, 2)[0]}, the tonic. TRUE.`,
    }, 'TRUE', ['FALSE']);
  }
  const statement = pick(rng, [
    ['The tempo marking means “fairly fast”.', 'TRUE', 'Allegretto means fairly fast — a little slower than Allegro.'],
    ['The dynamic marking means “very loud”.', 'FALSE', 'mf = mezzo-forte, moderately loud.'],
    ['The melody ends on the dominant.', 'FALSE', 'The melody ends on the tonic.'],
  ]);
  return mcq(rng, {
    ...base,
    stem: `Study this extract. Circle TRUE or FALSE. “${statement[0]}”`,
    diagram,
    explanation: statement[2],
  }, statement[1], [statement[1] === 'TRUE' ? 'FALSE' : 'TRUE']);
}

// ---------------------------------------------------------- listening: notes

function listeningNote(rng, chapter, diff) {
  const variant = pick(rng, chapter === 3
    ? ['concert', 'interval']
    : chapter === 6 ? ['cadence', 'chord', 'interval']
    : chapter === 4 ? ['scale', 'interval']
    : ['interval', 'echo', 'scale', 'chord']);
  const base = { chapter, topic: 'Listening · notes', kind: 'note' };

  if (variant === 'interval' || variant === 'echo') {
    const reference = pick(rng, ['C4', 'D4', 'E4', 'F4', 'G4']);
    const interval = pick(rng, INTERVALS.filter(([n]) => n <= (diff >= 3 ? 8 : 6)));
    const target = transposeNote(reference, interval[0] - 1, interval[2]);
    if (variant === 'echo') {
      return {
        ...base, topic: 'Listening · echo the note',
        stem: 'Theory in sound: Tuner Tam plays the reference note, then one more note. Tap the piano key that matches the second note.',
        diagram: null, choices: null, answerIndex: null,
        reference: { name: reference, label: `Reference: ${reference}` },
        echo: { target },
        audio: { type: 'notes', notes: [target], reference },
        explanation: `The second note was ${target} — a ${intervalLabel(interval)} above ${reference}.`,
      };
    }
    return mcq(rng, {
      ...base,
      stem: 'Theory in sound: you hear a reference note, then a second note. Tick (✓) one box to name the interval.',
      diagram: null,
      reference: { name: reference, label: `Reference: ${reference}` },
      audio: { type: 'notes', notes: [target], reference },
      explanation: `${reference} to ${target} is a ${intervalLabel(interval)}. Sing it back from the reference to check.`,
    }, intervalLabel(interval),
    shuffle(rng, INTERVALS.filter((i) => i !== interval && i[2] !== interval[2]
      && !(i[2] === 6 && interval[2] !== 6 && rng() < 0.5))).slice(0, 3).map(intervalLabel));
  }
  if (variant === 'scale') {
    const tonic = pick(rng, ['C', 'D', 'G', 'A', 'E']);
    const kind = pick(rng, ['major', 'harmonic minor', 'melodic minor']);
    const notes = kind === 'major' ? majorScale(tonic) : minorScale(tonic, kind.split(' ')[0]);
    return mcq(rng, {
      ...base,
      stem: 'Theory in sound: you hear the tonic, then a scale. Tick (✓) one box to name the scale.',
      diagram: null,
      reference: { name: `${tonic}4`, label: `Tonic: ${tonic}4` },
      audio: { type: 'scale', notes, reference: `${tonic}4` },
      explanation: kind === 'major'
        ? 'Bright and even, with a semitone between degrees 7–8: major.'
        : kind === 'harmonic minor'
          ? 'The raised 7th gives that wide gap between degrees 6 and 7: harmonic minor.'
          : 'Raised 6th and 7th on the way up: melodic minor.',
    }, kind, ['major', 'harmonic minor', 'melodic minor', 'chromatic'].filter((k) => k !== kind));
  }
  if (variant === 'chord') {
    const tonic = pick(rng, ['C', 'G', 'F', 'D']);
    const degree = pick(rng, [1, 2, 4, 5]);
    const chord = chordInKey(tonic, degree);
    return mcq(rng, {
      ...base,
      stem: `Theory in sound: in ${tonic} major you hear the tonic, then a chord. Tick (✓) one box to name the chord.`,
      diagram: null,
      reference: { name: `${tonic}4`, label: `Tonic: ${tonic}4` },
      audio: { type: 'chord', notes: chord, reference: `${tonic}4` },
      explanation: `The chord was ${chord.map((n) => n.replace(/\d/, '')).join('–')} = ${ROMAN[degree]} in ${tonic} major.`,
    }, ROMAN[degree], ['I', 'II', 'IV', 'V'].filter((r) => r !== ROMAN[degree]));
  }
  if (variant === 'cadence') {
    const tonic = pick(rng, ['C', 'G', 'F', 'D']);
    const [from, to, name] = pick(rng, [[5, 1, 'perfect'], [4, 1, 'plagal'], [1, 5, 'imperfect'], [4, 5, 'imperfect']]);
    const chords = [from, to].map((d) => ({
      bass: chordInKey(tonic, d, 2)[0], notes: chordInKey(tonic, d),
    }));
    return mcq(rng, {
      ...base,
      stem: `Theory in sound: in ${tonic} major, the pianist plays the last two chords of a phrase. Tick (✓) one box to name the cadence.`,
      diagram: null,
      reference: { name: `${tonic}4`, label: `Tonic: ${tonic}4` },
      audio: { type: 'cadence', chords, reference: `${tonic}4` },
      explanation: `${ROMAN[from]}–${ROMAN[to]} is a ${name} cadence. Perfect lands home, plagal is the “Amen”, imperfect stops mid-sentence on V.`,
    }, name, ['perfect', 'plagal', 'imperfect'].filter((n) => n !== name));
  }
  // concert pitch
  const [instrument, steps, semis, rule] = pick(rng, TRANSPOSING.slice(0, 4));
  const written = pick(rng, ['C4', 'D4', 'E4', 'G4', 'A4']);
  const concert = transposeNote(written, steps, semis);
  return mcq(rng, {
    ...base,
    stem: `Theory in sound: a ${instrument} plays written ${written} (shown as your reference). You hear the note that actually sounds. Tick (✓) one box to name its concert pitch.`,
    diagram: { type: 'staff', clef: 'treble', notes: [{ name: written, dur: 'minim' }] },
    reference: { name: written, label: `Written note: ${written}` },
    audio: { type: 'notes', notes: [concert], reference: written },
    explanation: `A ${instrument} ${rule}: written ${written} sounds as ${concert}.`,
  }, concert, [written, transposeNote(concert, 1, 2), transposeNote(concert, -1, -2)]);
}

// ----------------------------------------------------------- listening: beats

function listeningBeat(rng, chapter, diff) {
  const variant = pick(rng, diff >= 2
    ? ['timeSig', 'grouping', 'tuplet', 'tapback']
    : ['timeSig', 'grouping', 'tapback']);
  const base = { chapter, topic: 'Listening · piano beat', kind: 'beat' };

  if (variant === 'tapback') {
    const pattern = rhythmPattern(pick(rng, [
      { timeSig: '4/4', bpm: 76 }, { timeSig: '3/4', bpm: 76 },
      { timeSig: '6/8', bpm: 92 }, { timeSig: '5/8', grouping: [2, 3], bpm: 92 },
    ]));
    // Tap targets: the accent + RH pattern of one bar, in quarter beats.
    const targets = [...new Set(pattern.events.filter((e) => e.t < pattern.barBeats).map((e) => e.t))]
      .sort((a, b) => a - b);
    return {
      ...base, topic: 'Listening · tap-back rhythm',
      stem: 'Tap-back: listen to the two-hand piano pattern, then tap it back in time.',
      diagram: null, choices: null, answerIndex: null,
      tapback: { pattern, targets, bpm: pattern.bpm },
      audio: { type: 'pattern', pattern },
      explanation: `The pattern was in ${patternLabel(pattern)} — left-hand bass on the accents, right hand filling the group.`,
    };
  }
  if (variant === 'tuplet') {
    const tuplet = pick(rng, [3, 5, 6]);
    const name = { 3: 'triplets (3 in the time of 2)', 5: 'quintuplets (5 in the time of 4)', 6: 'sextuplets (6 in the time of 4)' }[tuplet];
    const pattern = rhythmPattern({ timeSig: '4/4', bpm: 72, bars: 1, tuplet });
    return mcq(rng, {
      ...base,
      stem: 'Theory in sound: the right hand squeezes equal notes between each left-hand beat. Tick (✓) one box to name the subdivision.',
      diagram: {
        type: 'staff', clef: 'treble', timeSig: '4/4',
        notes: Array.from({ length: tuplet }, () => ({ name: 'E5', dur: tuplet === 3 ? 'quaver' : 'semiquaver' })),
        brackets: [{ from: 0, to: tuplet - 1, label: String(tuplet) }],
        revealOnly: true,
      },
      audio: { type: 'pattern', pattern },
      explanation: `Those were ${name} — count how many fit between two bass beats.`,
    }, name, ['triplets (3 in the time of 2)', 'quintuplets (5 in the time of 4)',
      'sextuplets (6 in the time of 4)', 'ordinary semiquavers (4 per beat)'].filter((n) => n !== name));
  }
  const options = [
    { timeSig: '3/4', bpm: 84 }, { timeSig: '4/4', bpm: 84 },
    { timeSig: '6/8', bpm: 96 }, { timeSig: '5/8', grouping: [2, 3], bpm: 96 },
    { timeSig: '5/8', grouping: [3, 2], bpm: 96 }, { timeSig: '7/8', grouping: [2, 2, 3], bpm: 96 },
    { timeSig: '2/4', bpm: 92 },
  ];
  const chosen = pick(rng, options);
  const pattern = rhythmPattern(chosen);
  const answer = patternLabel(pattern);
  const distractors = shuffle(rng, options.filter((o) => patternLabel(rhythmPattern(o)) !== answer))
    .slice(0, 3).map((o) => patternLabel(rhythmPattern(o)));
  return mcq(rng, {
    ...base,
    stem: 'Theory in sound: listen to where the left-hand bass accents land. Tick (✓) one box to show the time signature and grouping.',
    diagram: null,
    audio: { type: 'pattern', pattern },
    explanation: `It was ${answer}: bass accents mark the groups (${pattern.grouping.join(' + ')}).`,
  }, answer, distractors);
}

// ------------------------------------------------------------------- registry

const TEXT_GENERATORS = {
  1: ch1Text, 2: ch2Text, 3: ch3Text, 4: ch4Text,
  5: ch5Text, 6: ch6Text, 7: ch7Text, 8: ch8Text,
};

let questionCounter = 0;

/**
 * Generate one question.
 * @param {object} opts
 * @param {number} opts.chapter 1–8
 * @param {'note'|'beat'|'text'|'mixed'} [opts.kind]
 * @param {number} [opts.difficulty] 1–3
 * @param {Function} [opts.rng]
 */
export function generateQuestion({ chapter = 1, kind = 'mixed', difficulty = 1, rng = makeRng() } = {}) {
  const resolvedKind = kind === 'mixed' ? pick(rng, ['note', 'beat', 'text', 'text']) : kind;
  let q;
  if (resolvedKind === 'note') q = listeningNote(rng, chapter, difficulty);
  else if (resolvedKind === 'beat') q = listeningBeat(rng, chapter, difficulty);
  else q = TEXT_GENERATORS[chapter](rng, difficulty);
  return { id: `q${++questionCounter}`, difficulty, ...q };
}

export const CHAPTER_TOPICS = {
  1: 'Rhythm & time', 2: 'Clefs & pitch', 3: 'Transposition', 4: 'Keys & scales',
  5: 'Intervals', 6: 'Chords & cadences', 7: 'Terms, ornaments & instruments',
  8: 'Music in context',
};
