/**
 * Grade 5 theory cheat sheet — in-game reference.
 * Original summary of standard music-theory facts (no workbook text).
 * Sections mirror the 8 districts so players can look up the rule
 * for the chapter they are exploring.
 */

import { renderDiagram } from './notation.js';

// Worked notation examples shown at the top of each section —
// seeing the notes beats reading about them.
const FIGURES = {
  0: [
    ['Chromatic scale C to C — every semitone, black and white keys',
      { type: 'staff', clef: 'treble', notes: ['C4','C♯4','D4','D♯4','E4','F4','F♯4','G4','G♯4','A4','A♯4','B4','C5'].map((name) => ({ name, dur: 'crotchet' })) }],
    ['Intervals from C: 2nd, 3rd, 4th, 5th, 6th, 7th, octave (count letter names)',
      { type: 'staff', clef: 'treble', notes: ['C4','D4','E4','F4','G4','A4','B4','C5'].map((name) => ({ name, dur: 'minim' })) }],
  ],
  1: [
    ['Note values: semibreve (4), minim (2), crotchet (1), quaver (½), semiquaver (¼)',
      { type: 'staff', clef: 'treble', timeSig: '4/4', notes: [{ name: 'C5', dur: 'semibreve' }] }],
    ['Dotted notes: dot adds half. Dotted minim = 3 crotchets',
      { type: 'staff', clef: 'treble', timeSig: '3/4', notes: [{ name: 'E5', dur: 'minim', dots: 1 }] }],
    ['Triplet: 3 quavers in the time of 2 — look for the bracket and 3',
      { type: 'staff', clef: 'treble', timeSig: '2/4', notes: ['E5','E5','E5'].map((name) => ({ name, dur: 'quaver' })), brackets: [{ from: 0, to: 2, label: '3' }] }],
    ['6/8 groups in two dotted beats: 3 + 3 quavers beamed',
      { type: 'staff', clef: 'treble', timeSig: '6/8', notes: Array.from({length:6},() => ({ name: 'E5', dur: 'quaver' })), beams: [3, 3] }],
  ],
  2: [
    ['Treble clef lines E G B D F — spiral wraps the G line',
      { type: 'staff', clef: 'treble', notes: ['E4','G4','B4','D5','F5'].map((name) => ({ name, dur: 'minim' })) }],
    ['Bass clef lines G B D F A — two dots straddle the F line',
      { type: 'staff', clef: 'bass', notes: ['G2','B2','D3','F3','A3'].map((name) => ({ name, dur: 'minim' })) }],
    ['Alto clef: middle line is middle C (C4)',
      { type: 'staff', clef: 'alto', notes: ['C4','D4','E4','F4','G4'].map((name) => ({ name, dur: 'minim' })) }],
    ['Tenor clef: 4th line up is middle C',
      { type: 'staff', clef: 'tenor', notes: ['C4','D4','E4','F4','G4'].map((name) => ({ name, dur: 'minim' })) }],
  ],
  3: [
    ['B♭ clarinet part written in D major sounds in C major (down a major 2nd)',
      { type: 'staff', clef: 'treble', keySig: 2, notes: ['D5','E5','F♯5','G5'].map((name) => ({ name, dur: 'crotchet' })) }],
    ['Concert pitch of the same phrase: C major, no sharps',
      { type: 'staff', clef: 'treble', notes: ['C5','D5','E5','F5'].map((name) => ({ name, dur: 'crotchet' })) }],
  ],
  4: [
    ['G major scale — one sharp (F♯) in the key signature',
      { type: 'staff', clef: 'treble', keySig: 1, notes: ['G4','A4','B4','C5','D5','E5','F♯5','G5'].map((name) => ({ name, dur: 'crotchet' })) }],
    ['A harmonic minor — raised 7th (G♯) as an accidental, no key signature',
      { type: 'staff', clef: 'treble', notes: ['A4','B4','C5','D5','E5','F5','G♯5','A5'].map((name) => ({ name, dur: 'crotchet' })) }],
    ['E♭ major key signature — B♭, E♭, A♭ in that order',
      { type: 'staff', clef: 'treble', keySig: -3, notes: [{ name: 'E♭5', dur: 'semibreve' }] }],
  ],
  5: [
    ['Perfect 5th C–G (7 semitones) and minor 6th E–C (8 semitones)',
      { type: 'staff', clef: 'treble', notes: ['C4','G4','E4','C5'].map((name) => ({ name, dur: 'minim' })) }],
    ['Compound interval: major 10th = octave + major 3rd (C4–E5)',
      { type: 'staff', clef: 'treble', notes: ['C4','E5'].map((name) => ({ name, dur: 'minim' })) }],
  ],
  6: [
    ['Chords I–IV–V–I in C major on the grand staff',
      { type: 'grandStaff', keySig: 0,
        treble: [['E4','G4','C5'],['F4','A4','C5'],['G4','B4','D5'],['E4','G4','C5']].flatMap((ch, ci) => ch.map((name, i) => ({ name, dur: 'minim', at: ci, chordTone: i > 0 }))),
        bass: ['C3','F3','G3','C3'].map((name, ci) => ({ name, dur: 'minim', at: ci })) }],
    ['Perfect cadence V–I: dominant chord falls home to tonic',
      { type: 'grandStaff', keySig: 0,
        treble: [['G4','B4','D5'],['E4','G4','C5']].flatMap((ch, ci) => ch.map((name, i) => ({ name, dur: 'minim', at: ci, chordTone: i > 0 }))),
        bass: ['G3','C3'].map((name, ci) => ({ name, dur: 'minim', at: ci })) }],
  ],
  7: [
    ['Written-out trill on E: rapid E–F–E–F… ending on E',
      { type: 'staff', clef: 'treble', notes: ['E5','F5','E5','F5','E5'].map((name) => ({ name, dur: 'semiquaver' })), brackets: [{ from: 0, to: 4, label: 'trill' }] }],
    ['Upper mordent E–F–E; lower mordent E–D–E; turn F–E–D–E',
      { type: 'staff', clef: 'treble', notes: ['E5','F5','E5','E5','D5','E5','F5','E5','D5','E5'].map((name) => ({ name, dur: 'semiquaver' })) }],
  ],
  8: [
    ['Grand staff extract: read bar numbers, key signature, and both hands together',
      { type: 'grandStaff', keySig: 1,
        treble: ['G4','B4','D5','B4'].map((name) => ({ name, dur: 'crotchet' })),
        bass: [{ name: 'G2', dur: 'semibreve' }] }],
  ],
};

function figuresHtml(i) {
  const figs = FIGURES[i];
  if (!figs) return '';
  return figs.map(([caption, spec]) =>
    `<figure class="cheat-figure">${renderDiagram(spec)}<figcaption>${caption}</figcaption></figure>`).join('');
}

export const CHEAT_SHEET = [
  {
    id: 'intervals-cheatsheet',
    title: '★ Chromatic Scale & Intervals Cheat Sheet',
    body: `
      <h3>1. Chromatic Scale — 12 Semitones (C to C Octave)</h3>
      <table class="cheat-table">
        <thead><tr><th>No.</th><th>Note</th><th>Enharmonic / Note</th></tr></thead>
        <tbody>
          <tr><td>1</td><td>C</td><td></td></tr>
          <tr><td>2</td><td>C♯</td><td>D♭</td></tr>
          <tr><td>3</td><td>D</td><td></td></tr>
          <tr><td>4</td><td>D♯</td><td>E♭</td></tr>
          <tr><td>5</td><td>E</td><td></td></tr>
          <tr><td>6</td><td>F</td><td></td></tr>
          <tr class="cheat-highlight"><td>7</td><td>F♯ / G♭</td><td>TRITONE MIDPOINT</td></tr>
          <tr><td>8</td><td>G</td><td></td></tr>
          <tr><td>9</td><td>G♯</td><td>A♭</td></tr>
          <tr><td>10</td><td>A</td><td></td></tr>
          <tr><td>11</td><td>A♯</td><td>B♭</td></tr>
          <tr><td>12</td><td>B</td><td></td></tr>
          <tr><td>13</td><td>C</td><td>Octave (12 half-steps)</td></tr>
        </tbody>
      </table>
      <h3>2. Intervals — Qualities</h3>
      <p>P = Perfect, m = minor, M = Major, A = Augmented, D = Diminished.<br>
      <strong>Rule: 1-4-5-8 are Perfect intervals. 2-3-6-7 are Major/minor.</strong></p>
      <table class="cheat-table">
        <thead><tr><th>Interval</th><th>Half-steps</th><th>Quality</th><th>Full Name</th></tr></thead>
        <tbody>
          <tr><td>1 — Unison</td><td>0</td><td>P</td><td>Perfect Unison</td></tr>
          <tr><td>♭2 — minor 2nd</td><td>1</td><td>m</td><td>minor 2nd</td></tr>
          <tr><td>2 — Major 2nd</td><td>2</td><td>M</td><td>Major 2nd</td></tr>
          <tr><td>♭3 — minor 3rd</td><td>3</td><td>m</td><td>minor 3rd</td></tr>
          <tr><td>3 — Major 3rd</td><td>4</td><td>M</td><td>Major 3rd</td></tr>
          <tr><td>4 — Perfect 4th</td><td>5</td><td>P</td><td>Perfect 4th</td></tr>
          <tr class="cheat-highlight"><td>♯4 / ♭5</td><td>6</td><td>A4 / D5</td><td>Tritone</td></tr>
          <tr><td>5 — Perfect 5th</td><td>7</td><td>P</td><td>Perfect 5th</td></tr>
          <tr><td>♭6 — minor 6th</td><td>8</td><td>m</td><td>minor 6th</td></tr>
          <tr><td>6 — Major 6th</td><td>9</td><td>M</td><td>Major 6th</td></tr>
          <tr><td>♭7 — minor 7th</td><td>10</td><td>m</td><td>minor 7th</td></tr>
          <tr><td>7 — Major 7th</td><td>11</td><td>M</td><td>Major 7th</td></tr>
          <tr><td>8 — Octave</td><td>12</td><td>P</td><td>Perfect Octave</td></tr>
        </tbody>
      </table>
      <p><strong>Tips:</strong> ♭ = flat (down 1 half-step), ♯ = sharp (up 1),
      natural cancels a sharp/flat from the key signature or earlier in the bar. The tritone at 6 half-steps splits the octave
      exactly in half.</p>`,
  },
  {
    id: 'rhythm',
    title: '1 · Rhythm & time signatures',
    body: `
<h3>Time signatures</h3>
<table class="cheat-table"><thead><tr><th>Type</th><th>Examples</th><th>Beat divides into</th><th>Beats</th></tr></thead><tbody>
<tr><td>Simple</td><td>2/4, 3/4, 4/4, 2/2</td><td>2</td><td>top number</td></tr>
<tr><td>Compound</td><td>6/8, 9/8, 12/8</td><td>3</td><td>top ÷ 3 (6/8 = 2 dotted beats)</td></tr>
<tr><td>Irregular</td><td>5/4, 7/4, 5/8, 7/8</td><td>follows beaming</td><td>5/8 = 2+3 or 3+2; 7/8 = 2+2+3 / 2+3+2 / 3+2+2</td></tr>
</tbody></table>
<h3>Rewrite & tuplets</h3>
<table class="cheat-table"><thead><tr><th>Change</th><th>Rule</th><th>Example</th></tr></thead><tbody>
<tr><td>Simple ↔ compound</td><td>Keep number of beats, change beat unit</td><td>2/4↔6/8 · 3/4↔9/8 · 4/4↔12/8</td></tr>
<tr><td>Triplet</td><td>3 in the time of 2</td><td>bracket 3</td></tr>
<tr><td>Duplet</td><td>2 in the time of 3 (compound)</td><td>bracket 2</td></tr>
<tr><td>Quintuplet</td><td>5 in the time of 4</td><td>bracket 5</td></tr>
<tr><td>Sextuplet</td><td>6 in the time of 4</td><td>bracket 6</td></tr>
</tbody></table>
<h3>Note values</h3>
<table class="cheat-table"><thead><tr><th>UK</th><th>US</th><th>Equals</th></tr></thead><tbody>
<tr><td>Semibreve</td><td>Whole note</td><td>2 minims</td></tr>
<tr><td>Minim</td><td>Half note</td><td>2 crotchets</td></tr>
<tr><td>Crotchet</td><td>Quarter note</td><td>2 quavers</td></tr>
<tr><td>Quaver</td><td>Eighth note</td><td>2 semiquavers</td></tr>
<tr><td>Dot</td><td>—</td><td>adds half the value again</td></tr>
</tbody></table>
<h3>Grouping</h3>
<table class="cheat-table"><thead><tr><th>Rule</th><th>Why</th></tr></thead><tbody>
<tr class="cheat-highlight"><td>Show each beat</td><td>group notes/rests by beat</td></tr>
<tr><td>4/4: show middle of bar</td><td>between beats 2 and 3, unless dotted note crosses symmetrically</td></tr>
</tbody></table>
      `,
  },
  {
    id: 'clefs',
    title: '2 · Clefs & pitch',
    body: `
<h3>Clefs</h3>
<table class="cheat-table"><thead><tr><th>Clef</th><th>Lines (bottom→top)</th><th>Spaces / Middle C</th></tr></thead><tbody>
<tr><td>Treble</td><td>E–G–B–D–F</td><td>F–A–C–E</td></tr>
<tr><td>Bass</td><td>G–B–D–F–A</td><td>A–C–E–G</td></tr>
<tr class="cheat-highlight"><td>Alto</td><td>C clef</td><td>middle C = middle line</td></tr>
<tr class="cheat-highlight"><td>Tenor</td><td>C clef</td><td>middle C = 4th line up (2nd from top)</td></tr>
</tbody></table>
<h3>Pitch signs</h3>
<table class="cheat-table"><thead><tr><th>Sign</th><th>Meaning</th><th>Example</th></tr></thead><tbody>
<tr><td>Enharmonic</td><td>same piano key, different name</td><td>F♯ = G♭ · B♯ = C</td></tr>
<tr><td>8va</td><td>play octave higher than written</td><td>—</td></tr>
<tr><td>8vb</td><td>play octave lower than written</td><td>—</td></tr>
<tr><td>Grand staff</td><td>treble = RH, bass = LH</td><td>middle C: 1 ledger line between</td></tr>
</tbody></table>
      `,
  },
  {
    id: 'transposition',
    title: '3 · Transposition',
    body: `
<h3>Transposing instruments</h3>
<table class="cheat-table"><thead><tr><th>Instrument</th><th>Written C sounds</th><th>Write up (from concert)</th></tr></thead><tbody>
<tr><td>B♭ clarinet / trumpet</td><td>B♭</td><td>major 2nd</td></tr>
<tr><td>A clarinet</td><td>A</td><td>minor 3rd</td></tr>
<tr><td>F horn / cor anglais</td><td>F (below)</td><td>perfect 5th</td></tr>
<tr><td>Piccolo</td><td>octave higher</td><td>write octave lower</td></tr>
<tr><td>Double bass</td><td>octave lower</td><td>write octave higher</td></tr>
<tr><td>Piano, flute, oboe, violin, bassoon, trombone</td><td>as written</td><td>concert pitch</td></tr>
</tbody></table>
<h3>Method</h3>
<table class="cheat-table"><thead><tr><th>Step</th><th>Do</th></tr></thead><tbody>
<tr><td>1</td><td>Move every note by the interval — letter names first</td></tr>
<tr><td>2</td><td>Fix key signature by same interval</td></tr>
<tr><td>3</td><td>Check accidentals note by note</td></tr>
<tr><td>Spot mistakes</td><td>compare letter, accidental, octave separately</td></tr>
</tbody></table>
      `,
  },
  {
    id: 'keys',
    title: '4 · Keys, scales & circle of fifths',
    body: `
<h3>Order of sharps & flats</h3>
<table class="cheat-table"><thead><tr><th>Order</th><th>Sequence</th><th>Trick</th></tr></thead><tbody>
<tr><td>Sharps</td><td>F♯ C♯ G♯ D♯ A♯ E♯ B♯</td><td>last sharp = leading note</td></tr>
<tr><td>Flats</td><td>B♭ E♭ A♭ D♭ G♭ C♭ F♭</td><td>last flat = 4th degree; tonic a 4th below</td></tr>
</tbody></table>
<h3>Worked example: name the key</h3>
<table class="cheat-table"><thead><tr><th>Step</th><th>Do this</th><th>Example: 3 sharps</th></tr></thead><tbody>
<tr><td>1</td><td>Count the sharps/flats</td><td>F♯ C♯ G♯ = 3 sharps</td></tr>
<tr><td>2</td><td>Sharps: tonic is a semitone above the last sharp</td><td>above G♯ is A → A major</td></tr>
<tr><td>2 (flats)</td><td>Flats: tonic is the second-to-last flat</td><td>B♭ E♭ A♭ → E♭ major</td></tr>
<tr><td>3</td><td>Relative minor: down a minor 3rd, same signature</td><td>A major → F♯ minor</td></tr>
</tbody></table>
<h3>Major keys (to 6 ♯/♭)</h3>
<table class="cheat-table"><thead><tr><th>Sharps</th><th>Key</th><th>Flats</th><th>Key</th></tr></thead><tbody>
<tr><td>0</td><td>C</td><td>1</td><td>F</td></tr>
<tr><td>1</td><td>G</td><td>2</td><td>B♭</td></tr>
<tr><td>2</td><td>D</td><td>3</td><td>E♭</td></tr>
<tr><td>3</td><td>A</td><td>4</td><td>A♭</td></tr>
<tr><td>4</td><td>E</td><td>5</td><td>D♭</td></tr>
<tr><td>5</td><td>B</td><td>6</td><td>G♭</td></tr>
<tr><td>6</td><td>F♯ (= G♭ major)</td><td></td><td></td></tr>
</tbody></table>
<h3>Scales</h3>
<table class="cheat-table"><thead><tr><th>Scale</th><th>Pattern / Rule</th></tr></thead><tbody>
<tr><td>Major</td><td>T–T–S–T–T–T–S</td></tr>
<tr><td>Natural minor</td><td>T–S–T–T–S–T–T</td></tr>
<tr><td>Harmonic minor</td><td>raise 7th both ways</td></tr>
<tr><td>Melodic minor</td><td>raise 6th+7th up, cancel down</td></tr>
<tr><td>Relative minor</td><td>down minor 3rd from major tonic, same key signature</td></tr>
<tr><td>Chromatic</td><td>12 semitones; sharps up, flats down</td></tr>
</tbody></table>
<h3>Scale degrees</h3>
<table class="cheat-table"><thead><tr><th>Degree</th><th>Name</th><th>Degree</th><th>Name</th></tr></thead><tbody>
<tr><td>1</td><td>Tonic</td><td>5</td><td>Dominant</td></tr>
<tr><td>2</td><td>Supertonic</td><td>6</td><td>Submediant</td></tr>
<tr><td>3</td><td>Mediant</td><td>7</td><td>Leading note</td></tr>
<tr><td>4</td><td>Subdominant</td><td></td><td></td></tr>
</tbody></table>
      `,
  },
  {
    id: 'intervals',
    title: '5 · Intervals',
    body: `
<h3>Worked example: D♭ up to A</h3>
<table class="cheat-table"><thead><tr><th>Step</th><th>Do this</th><th>D♭ → A</th></tr></thead><tbody>
<tr><td>1</td><td>Count letter names inclusive → number</td><td>D-E-F-G-A = 5th</td></tr>
<tr><td>2</td><td>Count semitones on the piano</td><td>D♭→A = 8 semitones</td></tr>
<tr><td>3</td><td>Compare: perfect 5th = 7, so 8 is one more</td><td>augmented 5th</td></tr>
</tbody></table>
<h3>Interval rules</h3>
<table class="cheat-table"><thead><tr><th>Step</th><th>Rule</th><th>Example</th></tr></thead><tbody>
<tr><td>Number</td><td>count letter names inclusive</td><td>C→G = 5th</td></tr>
<tr><td>Quality</td><td>count semitones</td><td>C→G = 7 = perfect</td></tr>
<tr class="cheat-highlight"><td>Diminished</td><td>perfect/minor − 1 semitone</td><td>C→G♭ = dim 5th</td></tr>
<tr class="cheat-highlight"><td>Augmented</td><td>perfect/major + 1 semitone</td><td>C→F♯ = aug 4th</td></tr>
<tr><td>Compound</td><td>octave + simple; number − 7</td><td>9th = 2nd, 11th = 4th</td></tr>
<tr><td>Key signature</td><td>apply before counting; accidentals override that bar</td><td>—</td></tr>
</tbody></table>
      `,
  },
  {
    id: 'chords',
    title: '6 · Chords, inversions & cadences',
    body: `
<h3>Grade 5 chords</h3>
<table class="cheat-table"><thead><tr><th>Chord</th><th>Scale degrees</th><th>In C major</th></tr></thead><tbody>
<tr><td>I</td><td>1-3-5</td><td>C–E–G</td></tr>
<tr><td>II</td><td>2-4-6</td><td>D–F–A</td></tr>
<tr><td>IV</td><td>4-6-1</td><td>F–A–C</td></tr>
<tr><td>V</td><td>5-7-2</td><td>G–B–D (minor: raised 7th)</td></tr>
</tbody></table>
<h3>Inversions</h3>
<table class="cheat-table"><thead><tr><th>Label</th><th>Name</th><th>Bass note</th></tr></thead><tbody>
<tr><td>a</td><td>root position</td><td>root</td></tr>
<tr><td>b</td><td>1st inversion</td><td>3rd</td></tr>
<tr><td>c</td><td>2nd inversion</td><td>5th</td></tr>
</tbody></table>
<h3>Cadences (Grade 5)</h3>
<table class="cheat-table"><thead><tr><th>Cadence</th><th>Chords</th><th>Sounds like</th></tr></thead><tbody>
<tr class="cheat-highlight"><td>Perfect</td><td>V–I</td><td>finished</td></tr>
<tr><td>Plagal</td><td>IV–I</td><td>“Amen”</td></tr>
<tr><td>Imperfect</td><td>I–V, II–V, IV–V</td><td>ends on V, unfinished</td></tr>
</tbody></table>
      `,
  },
  {
    id: 'terms',
    title: '7 · Terms, ornaments, instruments & voices',
    body: `
<h3>Ornaments</h3>
<table class="cheat-table"><thead><tr><th>Ornament</th><th>Written out</th></tr></thead><tbody>
<tr><td>Trill</td><td>rapid main ↔ note above, start on main</td></tr>
<tr><td>Mordent</td><td>main–upper–main</td></tr>
<tr><td>Inverted mordent</td><td>main–lower–main</td></tr>
<tr><td>Turn</td><td>upper–main–lower–main</td></tr>
<tr><td>Acciaccatura</td><td>crushed grace note, before beat</td></tr>
<tr><td>Appoggiatura</td><td>leaning note on beat, takes ½ (⅔ if dotted)</td></tr>
</tbody></table>
<h3>Tempo terms</h3>
<table class="cheat-table"><thead><tr><th>Term</th><th>Meaning</th><th>Term</th><th>Meaning</th></tr></thead><tbody>
<tr><td>Largo / Lento</td><td>slow</td><td>Allegretto</td><td>fairly fast</td></tr>
<tr><td>Adagio</td><td>at ease</td><td>Allegro</td><td>fast</td></tr>
<tr><td>Andante</td><td>walking pace</td><td>Vivace</td><td>lively</td></tr>
<tr><td>Moderato</td><td>moderate</td><td>Presto</td><td>very fast</td></tr>
<tr><td>rit.</td><td>slowing</td><td>accel. / a tempo</td><td>speeding / back to speed</td></tr>
</tbody></table>
<h3>Expression & German</h3>
<table class="cheat-table"><thead><tr><th>Term</th><th>Meaning</th><th>Term</th><th>Meaning</th></tr></thead><tbody>
<tr><td>dolce</td><td>sweetly</td><td>langsam</td><td>slow</td></tr>
<tr><td>espressivo</td><td>expressively</td><td>mäßig</td><td>moderate</td></tr>
<tr><td>cantabile</td><td>songlike</td><td>schnell</td><td>fast</td></tr>
<tr><td>leggiero</td><td>lightly</td><td>lebhaft</td><td>lively</td></tr>
<tr><td>marcato</td><td>marked</td><td>ausdrucksvoll</td><td>expressively</td></tr>
<tr><td>una corda</td><td>soft pedal</td><td>tre corde</td><td>release soft pedal</td></tr>
</tbody></table>
<h3>Voices & instruments</h3>
<table class="cheat-table"><thead><tr><th>Group</th><th>High → low / Examples</th></tr></thead><tbody>
<tr><td>Voices</td><td>soprano · mezzo · alto · tenor · baritone · bass</td></tr>
<tr><td>SATB open score</td><td>4 staves</td></tr>
<tr><td>Short score</td><td>2 staves (SA / TB)</td></tr>
<tr><td>Definite pitch</td><td>timpani, xylophone, glockenspiel, tubular bells</td></tr>
<tr><td>Indefinite pitch</td><td>snare/bass drum, cymbals, triangle, tambourine</td></tr>
<tr><td>Double reed</td><td>oboe, bassoon, cor anglais</td></tr>
<tr><td>Single reed</td><td>clarinet, saxophone</td></tr>
<tr><td>No reed</td><td>flute, piccolo</td></tr>
</tbody></table>
      `,
  },
  {
    id: 'context',
    title: '8 · Music in context & exam tips',
    body: `
<h3>Exam map (75 marks, 2 hours)</h3>
<table class="cheat-table"><thead><tr><th>Section</th><th>Marks</th><th>Question types</th></tr></thead><tbody>
<tr><td>1 Rhythm</td><td>10</td><td>circle time signature; rewrite compound↔simple; complete sentences with a number; tick correctly grouped bar; rests tick/cross</td></tr>
<tr><td>2 Pitch</td><td>10</td><td>name the note; enharmonic equivalent; transposition spot-the-mistakes (tick/cross key signature + each note); compare bars A/B/C octave true/false</td></tr>
<tr><td>3 Keys & scales</td><td>15</td><td>correct key signature; circle key of melodies; X/Y missing scale notes; circle clef to form minor scales; chromatic scale true/false; degree names true/false</td></tr>
<tr><td>4 Intervals</td><td>10</td><td>name intervals (incl. compound); circle type; write note higher to form named interval</td></tr>
<tr><td>5 Chords</td><td>10</td><td>suitable chords I/II/IV/V in cadence boxes; name cadences; marked chords with inversions</td></tr>
<tr><td>6 Terms & instruments</td><td>10</td><td>term meanings; written-out ornaments in brackets; instrument/voice true/false</td></tr>
<tr><td>7 Music in context</td><td>10</td><td>compare bars octave; five true/false statements; best instrument at same pitch; count scale-degree notes; complete sentences with bar numbers</td></tr>
</tbody></table>
<h3>Music in context</h3>
<table class="cheat-table"><thead><tr><th>Question</th><th>Method</th></tr></thead><tbody>
<tr><td>Read first</td><td>title, tempo, key, time, dynamics, Ped. … * , bar numbers</td></tr>
<tr><td>TRUE / FALSE</td><td>check every word — one wrong detail = false</td></tr>
<tr><td>Compare bars A/B/C</td><td>pitch, rhythm, articulation, dynamics, hands</td></tr>
<tr><td>Counting notes</td><td>fix key → degree pitch → scan both staves, watch ties/accidentals</td></tr>
<tr><td>Bar-number sentence</td><td>find feature (cadence/sequence/highest note), write only the number</td></tr>
</tbody></table>
<h3>Piano facts</h3>
<table class="cheat-table"><thead><tr><th>Fact</th><th>Detail</th></tr></thead><tbody>
<tr><td>Black keys</td><td>groups of 2 and 3; C left of 2-group, F left of 3-group</td></tr>
<tr><td>88 keys</td><td>A0 to C8</td></tr>
<tr><td>Fingering</td><td>1 = thumb … 5 = little finger</td></tr>
<tr><td>Scales</td><td>thumb-under / finger-over</td></tr>
</tbody></table>
      `,
  },
];

export function cheatSheetHtml(openChapter = null) {
  return `
    <p class="cheat-intro">Your Grade 5 cheat sheet, organised by district.
    Open a section to check the rule, then head back into the kingdom.</p>
    ${CHEAT_SHEET.map((s, i) => `
      <details class="cheat-section" id="cheat-section-${i}" ${(openChapter == null ? i === 0 : i === openChapter || (openChapter === 5 && i === 0)) ? 'open' : ''}>
        <summary>${s.title}</summary>
        <div class="cheat-body">${figuresHtml(i)}${s.body}</div>
      </details>`).join('')}`;
}
