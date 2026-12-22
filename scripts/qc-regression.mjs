#!/usr/bin/env node
/**
 * qc-regression.mjs — fundamental-issue guards.
 *
 * 1. Golden notation snapshots: fixed diagrams (every clef, key
 *    signatures, ornaments, cadences, brackets, beams, extracts) are
 *    rendered and their SVG geometry hashed against
 *    scripts/golden-notation.json. Any engraving change shows up as a
 *    diff a human must approve by re-running with --update-golden.
 * 2. Save compatibility: a frozen v1 save must merge over current
 *    defaults with every value preserved (progress never lost).
 * 3. Syllabus coverage matrix: every chapter x kind x difficulty cell
 *    must generate valid questions with topic diversity, so a change
 *    cannot silently delete a topic.
 *
 * Run: node scripts/qc-regression.mjs [--update-golden]
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { generateQuestion, makeRng } from '../js/theory.js';
import { renderDiagram } from '../js/notation.js';

const errors = [];
const fail = (m) => errors.push(m);

// ---------------------------------------------------------- 1. golden
const GOLDEN_SPECS = {
  'treble-scale': { type: 'staff', clef: 'treble', timeSig: '4/4', notes: ['C4','D4','E4','F4','G4','A4','B4','C5'].map((name) => ({ name, dur: 'crotchet' })) },
  'bass-low': { type: 'staff', clef: 'bass', notes: ['C2','E2','G2','C3'].map((name) => ({ name, dur: 'minim' })) },
  'alto-middle-c': { type: 'staff', clef: 'alto', notes: [{ name: 'C4', dur: 'semibreve' }, { name: 'E4', dur: 'crotchet' }] },
  'tenor-middle-c': { type: 'staff', clef: 'tenor', notes: [{ name: 'C4', dur: 'semibreve' }, { name: 'E4', dur: 'crotchet' }] },
  'key-sig-6-sharps-treble': { type: 'staff', clef: 'treble', keySig: 6, notes: [{ name: 'F♯5', dur: 'crotchet' }] },
  'key-sig-6-flats-bass': { type: 'staff', clef: 'bass', keySig: -6, notes: [{ name: 'G♭3', dur: 'crotchet' }] },
  'key-sig-alto-sharps': { type: 'staff', clef: 'alto', keySig: 4, notes: [{ name: 'C4', dur: 'crotchet' }] },
  'key-sig-tenor-sharps': { type: 'staff', clef: 'tenor', keySig: 4, notes: [{ name: 'C4', dur: 'crotchet' }] },
  'beamed-7-8': { type: 'staff', clef: 'treble', timeSig: '7/8',
    notes: ['C4','D4','E4','F4','G4','A4','B4'].map((name) => ({ name, dur: 'quaver' })),
    beams: [[0,1],[2,3],[4,5,6]] },
  'bracket-trill': { type: 'staff', clef: 'treble',
    notes: ['E5','F5','E5','F5','E5'].map((name) => ({ name, dur: 'semiquaver' })),
    brackets: [{ from: 0, to: 4, label: 'trill' }] },
  'grace-note': { type: 'staff', clef: 'treble',
    notes: [{ name: 'D5', dur: 'semiquaver', small: true }, { name: 'E5', dur: 'crotchet' }] },
  'natural-after-flat': { type: 'staff', clef: 'treble',
    notes: [{ name: 'A♭4', dur: 'crotchet' }, { name: 'A4', dur: 'crotchet' }] },
  'ledger-extremes': { type: 'staff', clef: 'treble',
    notes: [{ name: 'C3', dur: 'crotchet' }, { name: 'C6', dur: 'crotchet' }] },
  'grand-cadence': { type: 'grand', keySig: 1, timeSig: '4/4',
    treble: [{ name: 'D5', dur: 'minim', at: 0 }, { name: 'B4', dur: 'minim', at: 0 },
             { name: 'G4', dur: 'minim', at: 0 }, { name: 'D5', dur: 'minim', at: 1 },
             { name: 'B4', dur: 'minim', at: 1 }, { name: 'G4', dur: 'minim', at: 1 }],
    bass: [{ name: 'D3', dur: 'minim', at: 0 }, { name: 'G2', dur: 'minim', at: 1 }] },
};
const geometryHash = (svg) => createHash('sha256')
  .update(svg.replace(/\s+/g, ' ')).digest('hex').slice(0, 16);
const goldenPath = new URL('./golden-notation.json', import.meta.url);
const current = Object.fromEntries(Object.entries(GOLDEN_SPECS)
  .map(([name, spec]) => [name, geometryHash(renderDiagram(spec))]));
if (process.argv.includes('--update-golden')) {
  writeFileSync(goldenPath, JSON.stringify(current, null, 2) + '\n');
  console.log('Golden notation snapshots updated — review the diff before committing.');
} else if (!existsSync(goldenPath)) {
  fail('golden-notation.json missing; run with --update-golden');
} else {
  const golden = JSON.parse(readFileSync(goldenPath, 'utf8'));
  for (const [name, hash] of Object.entries(current)) {
    if (golden[name] !== hash) {
      fail(`golden notation changed: ${name} (${golden[name]} -> ${hash}). ` +
        'If deliberate, inspect the diagram visually, then re-run with --update-golden.');
    }
  }
  for (const name of Object.keys(golden)) {
    if (!(name in current)) fail(`golden snapshot removed: ${name}`);
  }
}

// ------------------------------------------------- 2. save compatibility
const FROZEN_V1_SAVE = {
  score: 4200, bestCombo: 9, unlocked: 5, lastDistrict: 4,
  groove: { 1: 6, 2: 6, 3: 4 }, collectibles: ['Golden Metronome'],
  topicStats: { Intervals: { seen: 20, correct: 15 } },
  totalAnswered: 120, totalCorrect: 90,
  showNotes: false, volume: 0.7, tapTutorialSeen: true,
};
const gameSrc = readFileSync(new URL('../js/game.js', import.meta.url), 'utf8');
if (!gameSrc.includes("const SAVE_KEY = 'piano-theory-crew-v1'")) {
  fail('SAVE_KEY changed — existing localStorage progress would be orphaned');
}
const defaultsMatch = gameSrc.match(/const defaultSave = \(\) => \(\{([\s\S]*?)\}\);/);
if (!defaultsMatch) fail('defaultSave not found in game.js');
else {
  const defaultKeys = [...defaultsMatch[1].matchAll(/(\w+):/g)].map((m) => m[1]);
  for (const key of Object.keys(FROZEN_V1_SAVE)) {
    if (!defaultKeys.includes(key)) fail(`save field dropped from defaults: ${key}`);
  }
  // Simulate the game's merge: frozen values must survive untouched.
  const merged = { ...Object.fromEntries(defaultKeys.map((k) => [k, null])), ...FROZEN_V1_SAVE };
  for (const [k, v] of Object.entries(FROZEN_V1_SAVE)) {
    if (JSON.stringify(merged[k]) !== JSON.stringify(v)) fail(`save merge altered ${k}`);
  }
}

// ------------------------------------------------------ 3. coverage matrix
const topicsByChapter = new Map();
let cells = 0;
for (let chapter = 1; chapter <= 8; chapter++) {
  topicsByChapter.set(chapter, new Set());
  for (const kind of ['text', 'note', 'beat']) {
    for (const difficulty of [1, 3]) {
      cells++;
      let valid = 0;
      for (let seed = 0; seed < 200; seed++) {
        const q = generateQuestion({ chapter, kind, difficulty, rng: makeRng(seed * 977 + chapter * 31 + difficulty) });
        topicsByChapter.get(chapter).add(q.topic);
        const labels = (q.choices ?? []).map((c) => c.label);
        const choiceValid = labels.length >= 2 && q.answerIndex >= 0
          && q.answerIndex < labels.length && new Set(labels).size === labels.length;
        if (q.stem && (choiceValid || q.tapback || q.echo || q.parts?.length)) valid++;
      }
      if (valid < 200) fail(`coverage cell ch${chapter} ${kind} d${difficulty}: only ${valid}/200 valid`);
    }
  }
  if (topicsByChapter.get(chapter).size < 3) {
    fail(`chapter ${chapter} topic diversity collapsed: ${[...topicsByChapter.get(chapter)].join(', ')}`);
  }
}

if (errors.length) {
  console.error(`\n${errors.length} regression failure(s):`);
  for (const e of errors.slice(0, 40)) console.error(' -', e);
  process.exit(1);
}
console.log(`Regression guards passed: ${Object.keys(GOLDEN_SPECS).length} golden diagrams, ` +
  `v1 save compatibility, ${cells} coverage cells (${[...topicsByChapter.values()].reduce((a, s) => a + s.size, 0)} chapter-topics).`);
