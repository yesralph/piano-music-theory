/**
 * Grade 5 theory cheat sheet — in-game reference.
 * Original summary of standard music-theory facts (no workbook text).
 * Sections mirror the 8 districts so players can look up the rule
 * for the chapter they are exploring.
 */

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
      natural = white key. The tritone at 6 half-steps splits the octave
      exactly in half.</p>`,
  },
  {
    id: 'rhythm',
    title: '1 · Rhythm & time signatures',
    body: `
      <ul>
        <li><strong>Simple time</strong> (2/4, 3/4, 4/4, 2/2…): each beat divides into <strong>2</strong>.</li>
        <li><strong>Compound time</strong> (6/8, 9/8, 12/8): each beat divides into <strong>3</strong>; beats = top number ÷ 3 (6/8 = 2 dotted beats).</li>
        <li><strong>Irregular time</strong>: 5/4, 7/4, 5/8, 7/8 — grouping follows the beaming/accents, e.g. 5/8 = 2+3 or 3+2; 7/8 = 2+2+3, 2+3+2 or 3+2+2.</li>
        <li>Rewrite simple ↔ compound: keep the <strong>number of beats</strong>, change the beat unit (2/4 ↔ 6/8, 3/4 ↔ 9/8, 4/4 ↔ 12/8). Note values scale by 1½ or ⅔.</li>
        <li><strong>Tuplets</strong>: triplet 3 in the time of 2 · duplet 2 in the time of 3 (compound) · quintuplet 5 in the time of 4 · sextuplet 6 in the time of 4. The bracket number tells you how many.</li>
        <li>Group notes and rests to <strong>show each beat</strong>; in 4/4 show the middle of the bar (between beats 2 and 3) unless a dotted note crosses it symmetrically.</li>
        <li>Note values: semibreve (whole) = 2 minims (half) = 4 crotchets (quarter) = 8 quavers (eighth) = 16 semiquavers (sixteenth). A dot adds half the value again.</li>
      </ul>`,
  },
  {
    id: 'clefs',
    title: '2 · Clefs & pitch',
    body: `
      <ul>
        <li><strong>Treble</strong> lines E–G–B–D–F, spaces F–A–C–E. <strong>Bass</strong> lines G–B–D–F–A, spaces A–C–E–G.</li>
        <li><strong>Alto clef</strong>: middle C is the middle line. <strong>Tenor clef</strong>: middle C is the 4th line up (2nd from top).</li>
        <li>C clefs point at middle C — find that line first, then count from it.</li>
        <li><strong>Enharmonic equivalents</strong>: same piano key, different name (F♯ = G♭, D♯ = E♭, B♯ = C, F𝄪 = G).</li>
        <li>Octave signs: <strong>8va</strong> play an octave higher than written; <strong>8vb</strong> (or 8va below) an octave lower.</li>
        <li>Grand staff: treble = right hand, bass = left hand; middle C sits on one ledger line between them.</li>
      </ul>`,
  },
  {
    id: 'transposition',
    title: '3 · Transposition',
    body: `
      <ul>
        <li><strong>B♭ instruments</strong> (clarinet, trumpet): written C sounds B♭ — to write for them, transpose <strong>up a major 2nd</strong> from concert pitch.</li>
        <li><strong>A instruments</strong> (clarinet in A): written C sounds A — write <strong>up a minor 3rd</strong>.</li>
        <li><strong>F instruments</strong> (horn, cor anglais): written C sounds F below — write <strong>up a perfect 5th</strong>.</li>
        <li><strong>Piccolo</strong> sounds an octave higher than written; <strong>double bass</strong> an octave lower. Piano, violin, flute, oboe, bassoon, trombone, guitar* are at concert pitch (*guitar sounds an octave lower).</li>
        <li>Method: move every note by the interval (letter names first), then fix the key signature by the same interval, then check accidentals note by note.</li>
        <li>Spot-the-mistakes: compare letter, accidental and octave separately — most errors hide in one of the three.</li>
      </ul>`,
  },
  {
    id: 'keys',
    title: '4 · Keys, scales & circle of fifths',
    body: `
      <ul>
        <li>Order of sharps: <strong>F♯ C♯ G♯ D♯ A♯ E♯ B♯</strong> (Father Charles Goes Down And Ends Battle). Order of flats: <strong>B♭ E♭ A♭ D♭ G♭ C♭ F♭</strong> (reverse).</li>
        <li>Major keys to 6 sharps/flats: C G D A E B F♯ (= G♭) / F B♭ E♭ A♭ D♭ G♭. Last sharp = leading note (semitone below tonic); last flat = 4th degree (tonic is a 4th below it / next flat in the order).</li>
        <li>Relative minor: down a minor 3rd from the major tonic (same key signature). Harmonic minor: raise the 7th (♮/♯ accidental) both ways. Melodic minor: raise 6th and 7th going up, cancel them coming down.</li>
        <li>Scale degree names: 1 tonic · 2 supertonic · 3 mediant · 4 subdominant · 5 dominant · 6 submediant · 7 leading note (leading tone).</li>
        <li>Major scale pattern T–T–S–T–T–T–S. Natural minor T–S–T–T–S–T–T. Chromatic scale: all 12 semitones; ascending use sharps (and naturals), descending use flats, tonic/dominant/subdominant degrees keep their letter.</li>
        <li>Circle of fifths: each step clockwise adds a sharp (up a 5th); anticlockwise adds a flat (down a 5th). F♯ major = G♭ major; D♯ minor = E♭ minor.</li>
      </ul>`,
  },
  {
    id: 'intervals',
    title: '5 · Intervals',
    body: `
      <ul>
        <li>Number = count letter names inclusive (C→G = 5th). Quality = count semitones.</li>
        <li>Perfect intervals: unison, 4th (5 semitones), 5th (7), octave (12). Major: 2nd (2), 3rd (4), 6th (9), 7th (11). Minor = major minus 1 semitone.</li>
        <li>Diminished = perfect/minor minus 1; augmented = perfect/major plus 1. Watch spelling: C→F♯ is an augmented 4th, C→G♭ a diminished 5th — same piano keys, different interval.</li>
        <li>Compound interval = octave + simple interval (9th = octave + 2nd, 11th = octave + 4th). Reduce by subtracting 7 from the number.</li>
        <li>With a key signature, apply it before counting semitones; accidentals in the music override the signature for that bar.</li>
        <li>Quick check from the major scale of the lower note: if the upper note is in that scale it is major/perfect; one semitone lower is minor/diminished.</li>
      </ul>`,
  },
  {
    id: 'chords',
    title: '6 · Chords, inversions & cadences',
    body: `
      <ul>
        <li>Grade 5 chords: <strong>I, II, IV, V</strong> (capital numerals, even in minor keys). Build each from scale degrees: I = 1-3-5, II = 2-4-6, IV = 4-6-1, V = 5-7-2.</li>
        <li>Inversions: <strong>a</strong> = root position (root in bass) · <strong>b</strong> = first inversion (3rd in bass) · <strong>c</strong> = second inversion (5th in bass). Read the bass note first.</li>
        <li>Cadences (Grade 5 only these three): <strong>perfect</strong> V–I · <strong>plagal</strong> IV–I (“Amen”) · <strong>imperfect</strong> ends on V (I–V, II–V, IV–V). Interrupted cadence is Grade 6 — not here.</li>
        <li>In minor keys, V uses the raised 7th (leading note) — check for the accidental.</li>
        <li>Suitable-chord boxes: the melody note must be a chord note of I, II, IV or V in that key; strong beats and cadence points narrow it down.</li>
        <li>Marked chords A/B/C on the grand staff: collect every pitch in both staves, then match to I/II/IV/V and inversion by the lowest note.</li>
      </ul>`,
  },
  {
    id: 'terms',
    title: '7 · Terms, ornaments, instruments & voices',
    body: `
      <ul>
        <li><strong>Trill</strong>: rapid alternation with the note above, starting on the main note (Grade 5 written-out form). <strong>Mordent</strong>: main–upper–main. <strong>Inverted mordent</strong>: main–lower–main. <strong>Turn</strong>: upper–main–lower–main (or reverse after a note). <strong>Acciaccatura</strong>: crushed grace note before the beat; <strong>appoggiatura</strong>: leaning note on the beat taking half (or two-thirds dotted) of the main note's value.</li>
        <li>Tempo: Largo/Lento slow · Adagio at ease · Andante walking pace · Moderato moderate · Allegretto fairly fast · Allegro fast · Vivace lively · Presto very fast. <em>rit.</em> slowing, <em>accel.</em> speeding, <em>a tempo</em> back to speed.</li>
        <li>Expression: dolce sweetly · espressivo expressively · cantabile songlike · leggiero lightly · marcato marked · sostenuto sustained · simile similarly · sempre always · poco a poco little by little · <em>una corda</em> soft pedal, <em>tre corde</em> release it.</li>
        <li>German: langsam slow · mäßig moderate · schnell fast · lebhaft lively · ausdrucksvoll expressively · zart tenderly.</li>
        <li>Voices high→low: soprano, mezzo-soprano, alto (contralto), tenor, baritone, bass. SATB open score = four staves; short score = two staves (SA / TB).</li>
        <li>Definite pitch: timpani, xylophone, glockenspiel, tubular bells. Indefinite: snare/bass drum, cymbals, triangle, tambourine. Reeds: oboe/bassoon/cor anglais = double; clarinet/saxophone = single; flute/piccolo = none.</li>
      </ul>`,
  },
  {
    id: 'context',
    title: '8 · Music in context & exam tips',
    body: `
      <ul>
        <li>Read the extract first: title, tempo mark, key signature, time signature, dynamics, pedal marks (Ped. … *), then the numbered bars.</li>
        <li>TRUE/FALSE: check every word — one wrong detail (bar number, hand, octave) makes it false.</li>
        <li>Compare bars A/B/C: pitch, rhythm, articulation, dynamics, hand distribution — name exactly what changed.</li>
        <li>Counting questions (e.g. “how many tonic notes?”): fix the key, list the degree's pitch, scan both staves bar by bar, watch accidentals and ties (tied notes count once as a sound, but read the question).</li>
        <li>“Complete the sentence with a bar number”: find the feature (cadence, sequence, highest note) then write only the number asked for.</li>
        <li>Piano: black keys in groups of 2 and 3 — C is left of a 2-group, F left of a 3-group. 88 keys: A0 to C8. Thumb-under for scales; fingering 1=thumb … 5=little finger.</li>
      </ul>`,
  },
];

export function cheatSheetHtml() {
  return `
    <p class="cheat-intro">Your Grade 5 cheat sheet, organised by district.
    Open a section to check the rule, then head back into the kingdom.</p>
    ${CHEAT_SHEET.map((s, i) => `
      <details class="cheat-section" ${i === 0 ? 'open' : ''}>
        <summary>${s.title}</summary>
        <div class="cheat-body">${s.body}</div>
      </details>`).join('')}`;
}
