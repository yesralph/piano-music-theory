#!/usr/bin/env node
/**
 * qc-audit.mjs — independent-QC invariants, encoded.
 *
 * Run: node scripts/qc-audit.mjs   (exit 1 on any failure)
 *
 * Every check here exists because an independent music-expert review
 * (Dec 2026) found that exact bug in generated questions or notation.
 * PRs must pass this script. When a new bug class is found, add a check
 * here in the same PR that fixes it — that is how the standard ratchets.
 *
 * Checks are recomputed from first principles where feasible, not by
 * trusting generator internals.
 */
import { generateQuestion, makeRng, midiOf, parseNote } from '../js/theory.js';
import { renderDiagram } from '../js/notation.js';

const errors = [];
const fail = (where, msg) => { if (errors.length < 60) errors.push(`${where}: ${msg}`); };
let checked = 0;

// --- first-principles helpers (independent of theory.js internals) ---
const LETTER_SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const CHORD_DEGREES = { I: [1, 3, 5], II: [2, 4, 6], IV: [4, 6, 1], V: [5, 7, 2] };
const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
function scaleLetters(tonicLetter) {
  const letters = 'CDEFGAB';
  const i = letters.indexOf(tonicLetter);
  return Array.from({ length: 7 }, (_, k) => letters[(i + k) % 7]);
}

for (let seed = 0; seed < 3000; seed++) {
  for (let chapter = 1; chapter <= 8; chapter++) {
    for (const kind of ['text', 'note', 'beat']) {
      const q = generateQuestion({ chapter, kind, difficulty: 3, rng: makeRng(seed * 131 + chapter * 7 + kind.length) });
      checked++;
      const where = `seed${seed} ch${chapter} ${kind} (${q.topic})`;
      const labels = (q.choices ?? []).map((c) => c.label);
      const answer = labels[q.answerIndex];

      // Out-of-syllabus / ambiguous-by-construction content
      if (labels.some((l) => /^interrupted$/i.test(l))) fail(where, 'interrupted cadence offered');
      if (labels.includes('augmented 4th') && labels.includes('diminished 5th') && q.kind === 'note' && ['augmented 4th','diminished 5th'].includes(answer)) {
        fail(where, 'aug4 and dim5 both offered in listening interval (same sound)');
      }
      if (/𝄫|𝄪/.test(q.stem)) fail(where, `double accidental in stem: ${q.stem}`);
      if (labels.some((l) => /𝄫|𝄪/.test(l))) fail(where, `double accidental in choices ${labels}`);
      if (q.diagram?.brackets?.length && q.diagram.timeSig === '4/4'
        && q.diagram.brackets[0].label === '2') fail(where, 'duplet shown in simple time');
      if (q.diagram?.notes?.some((n) => n.name && /𝄫|𝄪/.test(n.name))) fail(where, 'double accidental in diagram notes');

      // Echo target + reference must be on the visible keyboard C4–B5
      if (q.echo) {
        for (const n of [q.echo.target, q.reference?.name]) {
          const m = midiOf(n);
          if (m < 60 || m > 83) fail(where, `echo/reference ${n} off keyboard C4-B5`);
        }
      }

      // Suitable-chord: exactly one offered chord contains both melody notes
      const suitable = /has ([A-G][♯♭]?\d) and ([A-G][♯♭]?\d) in the bracketed bar/.exec(q.stem);
      if (suitable) {
        const tonic = /in ([A-G][♯♭]?) major/.exec(q.stem)[1];
        const letters = scaleLetters(tonic[0]);
        const melody = [suitable[1], suitable[2]].map((n) => n.replace(/\d/, ''));
        const fits = Object.entries(CHORD_DEGREES).filter(([, degs]) =>
          melody.every((m) => degs.some((d) => {
            // chord note letter + accidental from key signature spelling:
            // compare letter and pitch class against major scale degree
            const letter = letters[d - 1];
            const pc = (LETTER_SEMI[tonic[0]] + (tonic.includes('♯') ? 1 : tonic.includes('♭') ? -1 : 0) + MAJOR_STEPS[d - 1]) % 12;
            const mPc = ((LETTER_SEMI[m[0]] + (m.includes('♯') ? 1 : m.includes('♭') ? -1 : 0)) % 12 + 12) % 12;
            return letter === m[0] && pc === mPc;
          }))).map(([r]) => r);
        if (fits.length !== 1) fail(where, `suitable-chord fits=${fits} stem=${q.stem}`);
        if (fits[0] !== answer) fail(where, `suitable-chord answer ${answer} != computed ${fits[0]}`);
      }

      // Ornament diagram must match the named ornament's shape
      const orn = /ornament marked with bracket 1 is a (.+?)\./.exec(q.stem);
      if (orn && q.diagram?.notes) {
        const seq = q.diagram.notes.map((n) => n.name).join(' ');
        const expected = {
          'trill': 'E5 F5 E5 F5 E5 F5 E5', 'upper mordent': 'E5 F5 E5',
          'lower mordent': 'E5 D5 E5', 'turn': 'F5 E5 D5 E5',
          'acciaccatura': 'D5 E5', 'appoggiatura': 'F5 E5',
        }[orn[1]];
        if (expected && seq !== expected) fail(where, `ornament ${orn[1]} diagram ${seq} != ${expected}`);
      }

      // Compound-time wording: quavers are not "beats" in 6/8, 9/8, 12/8
      if (/(6|9|12)\/8 there are ___ quaver.* beats/.test(q.stem)) fail(where, 'compound quavers called beats');

      // Diagram geometry: nothing clipped, minim/semibreve open, beam stems single
      if (q.diagram) {
        const svg = renderDiagram(q.diagram);
        const vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
        if (vb) {
          const h = Number(vb[2]);
          for (const m of svg.matchAll(/class="bracket-label"/g)) {
            const y = Number(/y="([\d.-]+)" class="bracket-label"/.exec(svg)?.[1]);
            if (y < 10) fail(where, `bracket label clipped y=${y}`);
          }
          for (const m of svg.matchAll(/cy="([\d.-]+)"/g)) {
            const y = Number(m[1]);
            if (y < 4 || y > h - 4) fail(where, `notehead clipped cy=${y} height=${h}`);
          }
        }
        const notes = [...(q.diagram.notes ?? []), ...(q.diagram.treble ?? []), ...(q.diagram.bass ?? [])];
        const openExpected = notes.filter((n) => ['minim', 'semibreve'].includes(n.dur)).length;
        const openDrawn = (svg.match(/notehead open/g) ?? []).length;
        if (openDrawn !== openExpected) fail(where, `open noteheads drawn=${openDrawn} expected=${openExpected}`);
        if (q.diagram.beams) {
          const stems = (svg.match(/class="stem"/g) ?? []).length;
          if (stems !== notes.length) fail(where, `beamed stems=${stems} notes=${notes.length} (double stems?)`);
        }
        // Redundant accidentals: accidental glyphs beyond key signature count
        // (only checked when diagram has a key signature and no naturals expected)
        if (q.diagram.keySig) {
          const glyphs = (svg.match(/class="accidental"/g) ?? []).length;
          const staves = q.diagram.type === 'grandStaff' ? 2 : 1;
          const maxExpected = Math.abs(q.diagram.keySig) * staves
            + notes.filter((n) => n.name && parseNote(n.name).accidental
              && !'FCGDAEB'.slice(0, Math.abs(q.diagram.keySig)).includes(n.name[0])
              && !'BEADGCF'.slice(0, Math.abs(q.diagram.keySig)).includes(n.name[0])).length;
          if (glyphs > maxExpected) fail(where, `accidental glyphs=${glyphs} > expected max ${maxExpected} (redundant vs key sig)`);
        }
      }
    }
  }
}

// Key-signature placement: treble F# on top line, Eb in top space
{
  const svg = renderDiagram({ type: 'staff', clef: 'treble', keySig: 1, notes: [] });
  const y = Number(/class="accidental"/.exec(svg) && /y="([\d.]+)" class="accidental"/.exec(svg)[1]);
  // originY=46 top line, accidental baseline = lineY + 9 (glyph centre on line)
  if (Math.abs(y - 55) > 1) fail('keySig', `treble F# baseline y=${y}, expected 55 (top line)`);
}

// Every flat-spelled black-key note must map to a sharp-labelled key,
// otherwise scale demos play notes with no visual flash.
for (const [flat, sharp] of Object.entries({ 'D♭': 'C♯', 'E♭': 'D♯', 'G♭': 'F♯', 'A♭': 'G♯', 'B♭': 'A♯' })) {
  const game = await import('node:fs').then((fs) => fs.readFileSync(new URL('../js/game.js', import.meta.url), 'utf8'));
  if (!game.includes(`'${flat}': '${sharp}'`)) fail('flatKeyFlash', `${flat} has no key mapping`);
}
// Review findings (Meta AI review, 2026-12-21): guard each bug class.
{
  const fs = await import('node:fs');
  const game = fs.readFileSync(new URL('../js/game.js', import.meta.url), 'utf8');
  // 1. Listening target flashes must be delayed to scheduled time.
  if (/playPianoNote\(n, \{ when: t[^}]*\}\); flashKey/.test(game)) fail('reviewFindings', 'interval target flashes before it sounds');
  if (/playChord\(a\.notes[^;]*;\s*a\.notes\.forEach\(\(n\) => flashKey/.test(game)) fail('reviewFindings', 'chord target flashes before it sounds');
  // 4. Mock exam: cheat sheet locked during exam, scaling labelled estimate.
  if (!game.includes("session?.mode === 'exam'")) fail('reviewFindings', 'cheat sheet not locked during mock exam');
  if (!game.includes('Rough practice estimate')) fail('reviewFindings', '/75 scaling not labelled as estimate');
  // 2. Every cheat-sheet figure renders; dotted figure actually has a dot.
  const { cheatSheetHtml } = await import('../js/cheatsheet.js');
  const html = cheatSheetHtml(null);
  const figs = (html.match(/cheat-figure/g) || []).length;
  const svgs = (html.match(/<svg/g) || []).length;
  if (figs < 20 || svgs < figs) fail('reviewFindings', `cheat figures ${figs} svgs ${svgs}`);
  if (!html.includes('class="dot"')) fail('reviewFindings', 'dotted minim figure renders without dot');
  // 3. Regression golden specs use real renderer types/group sizes.
  const reg = fs.readFileSync(new URL('./qc-regression.mjs', import.meta.url), 'utf8');
  if (reg.includes("type: 'grand'")) fail('reviewFindings', "golden spec type 'grand' is not a renderer type");
  if (/beams: \[\[/.test(reg)) fail('reviewFindings', 'golden beams must be group sizes, not index pairs');
}
{
  const fs = await import('node:fs');
  const theory = fs.readFileSync(new URL('../js/theory.js', import.meta.url), 'utf8');
  if (!theory.includes('dotted-crotchet beat becoming a crotchet beat')) fail('rewriteStem', 'rewrite stem must name beat-unit conversion (else 2/2, 3/2, 6/4 also fit)');
}
{
  const { generateQuestion, makeRng } = await import('../js/theory.js');
  const totals = { '2/4':2,'3/4':3,'4/4':4,'5/4':5,'3/2':6,'6/4':6,'5/8':2.5,'6/8':3,'7/8':3.5,'9/8':4.5,'12/8':6,'7/4':7,'9/4':9,'12/4':12,'2/2':4,'3/8':1.5,'4/8':2,'6/2':12 };
  for (let i = 0; i < 4000; i++) {
    const q = generateQuestion({ chapter: 1, kind: 'text', difficulty: 2, rng: makeRng(i * 7 + 1) });
    if (q.stem.startsWith('Circle the correct time signature')) {
      const ts = q.choices.map((c) => totals[c.label]);
      if (new Set(ts).size !== ts.length) fail('circleSigTotals', `equal-duration choices ${q.choices.map(c=>c.label)}`);
      const beams = q.diagram.beams;
      if (beams && beams.reduce((a,b)=>a+b,0) !== q.diagram.notes.length) fail('circleSigTotals', 'beam groups do not sum to note count');
    }
  }
}
// Save-status surfacing: persist must record failure, chip must exist,
// and background/close must flush (Muse-version save-loss bug class).
{
  const src = await import('node:fs').then(fs => fs.readFileSync(new URL('../js/game.js', import.meta.url), 'utf8'));
  for (const needle of ['saveStatus', 'save-chip', 'pagehide', 'visibilitychange']) {
    if (!src.includes(needle)) { console.error('FAIL save-status missing', needle); process.exitCode = 1; }
  }
}
console.log(`QC audit: ${checked} generated questions checked.`);
if (errors.length) {
  console.error(`\n${errors.length} QC failure(s):`);
  errors.slice(0, 30).forEach((e) => console.error(' -', e));
  process.exit(1);
}
console.log('QC audit passed: no ambiguous questions, notation invariants hold.');
