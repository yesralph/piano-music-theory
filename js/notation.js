/**
 * notation.js — tiny SVG staff-notation renderer (no dependencies).
 *
 * Renders the diagram specs produced by theory.js:
 *   { type:'staff', clef, keySig, timeSig, notes, beams, brackets, mark }
 *   { type:'grandStaff', treble, bass, keySig, tempo, dynamics, mark }
 *   { type:'circleOfFifths' }
 *
 * Notes: { name:'E5', dur:'crotchet' } | { rest:'quaver' } | { missing:true, label:'X' }
 * Durations use British names (semibreve/minim/crotchet/quaver/semiquaver),
 * matching the exam writing used in the question stems.
 *
 * This is deliberately a teaching diagram, not a full engraver: correct
 * staff positions, clefs, key-signature order/placement, beams, numbered
 * brackets and note values are what matter here.
 */
import { parseNote, diatonicIndex, keySignatureAccidentals } from './theory.js';

const LINE_GAP = 11;               // px between staff lines
const CLEF_BOTTOM = {              // diatonic index of the bottom staff line
  treble: diatonicIndex('E4'),
  bass: diatonicIndex('G2'),
  alto: diatonicIndex('F3'),
  tenor: diatonicIndex('D3'),
};
const CLEF_GLYPH = { treble: '𝄞', bass: '𝄢', alto: '𝄡', tenor: '𝄡' };
const FILLED = { semibreve: false, minim: false, crotchet: true, quaver: true, semiquaver: true };
const FLAGS = { quaver: 1, semiquaver: 2 };
const REST_GLYPH = { semibreve: '𝄻', minim: '𝄼', crotchet: '𝄽', quaver: '𝄾', semiquaver: '𝄿' };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Y coordinate of a note on a staff whose bottom line is at `bottomY`. */
function noteY(name, clef, bottomY) {
  const stepsAboveBottom = diatonicIndex(name) - CLEF_BOTTOM[clef];
  return bottomY - stepsAboveBottom * (LINE_GAP / 2);
}

function ledgerLines(name, clef, bottomY, x) {
  const steps = diatonicIndex(name) - CLEF_BOTTOM[clef];
  let out = '';
  for (let s = -2; s >= steps; s -= 2) {
    const y = bottomY - s * (LINE_GAP / 2);
    out += `<line x1="${x - 11}" y1="${y}" x2="${x + 11}" y2="${y}" class="ledger"/>`;
  }
  for (let s = 10; s <= steps; s += 2) {
    const y = bottomY - s * (LINE_GAP / 2);
    out += `<line x1="${x - 11}" y1="${y}" x2="${x + 11}" y2="${y}" class="ledger"/>`;
  }
  return out;
}

// Standard key-signature placement: staff step (0 = bottom line) for each
// sharp/flat in order, per clef — the pattern players learn to recognise.
const KEY_SIG_STEPS = {
  treble: { sharp: [8, 5, 9, 6, 3, 7, 4], flat: [4, 7, 3, 6, 2, 5, 1] },
  bass: { sharp: [6, 3, 7, 4, 8, 5, 2], flat: [2, 5, 1, 4, 0, 3, 6] },
  alto: { sharp: [7, 4, 8, 5, 2, 6, 3], flat: [3, 6, 2, 5, 1, 4, 0] },
  tenor: { sharp: [2, 6, 3, 7, 4, 8, 5], flat: [5, 8, 4, 7, 3, 6, 2] },
};
function keySignatureSvg(count, clef, bottomY, x) {
  if (!count) return { svg: '', width: 0 };
  const accidentals = keySignatureAccidentals(count);
  const steps = KEY_SIG_STEPS[clef][count > 0 ? 'sharp' : 'flat'];
  let svg = '';
  accidentals.forEach((acc, i) => {
    const y = bottomY - steps[i] * (LINE_GAP / 2);
    const symbol = acc.includes('♯') ? '♯' : '♭';
    svg += `<text x="${x + i * 13}" y="${y + 9}" class="accidental">${symbol}</text>`;
  });
  return { svg, width: accidentals.length * 13 + 6 };
}

function noteSvg(note, clef, bottomY, x, { beamed = false, keyAccidentals = {}, barAccidentals = {} } = {}) {
  if (note.rest) {
    return `<text x="${x}" y="${bottomY - LINE_GAP}" class="rest">${REST_GLYPH[note.rest] ?? '𝄽'}</text>`;
  }
  if (note.missing) {
    const y = note.name ? noteY(note.name, clef, bottomY) : bottomY - LINE_GAP;
    const ledger = note.name ? ledgerLines(note.name, clef, bottomY, x) : '';
    return `${ledger}<text x="${x}" y="${y - 16}" class="missing-arrow">↓</text>
            <text x="${x}" y="${y + 7}" class="missing-x">${esc(note.label ?? 'X')}</text>`;
  }
  const { letter, accidental } = parseNote(note.name);
  const y = noteY(note.name, clef, bottomY);
  const filled = FILLED[note.dur] ?? true;
  const stemUp = y > bottomY - 2 * LINE_GAP;
  const stemX = stemUp ? x + 7 : x - 7;
  const stemEndY = stemUp ? y - 38 : y + 38;
  let svg = ledgerLines(note.name, clef, bottomY, x);
  // Print an accidental only when the key signature doesn't already supply
  // it; print a natural when the signature alters this letter.
  const inKey = barAccidentals[letter] ?? keyAccidentals[letter] ?? '';
  const toPrint = accidental !== inKey ? (accidental || '♮') : '';
  barAccidentals[letter] = accidental;
  if (toPrint) {
    svg += `<text x="${x - 20}" y="${y + 9}" class="accidental">${toPrint}</text>`;
  }
  const rx = note.small ? 5 : 7.5; const ry = note.small ? 3.6 : 5.2;
  svg += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(-18 ${x} ${y})"
            class="notehead ${filled ? 'filled' : 'open'}"/>`;
  if (note.small) svg += `<line x1="${x - 4}" y1="${y + 10}" x2="${x + 10}" y2="${y - 16}" class="stem"/>`;
  if (note.dur !== 'semibreve' && !note.chordTone && !beamed) {
    svg += `<line x1="${stemX}" y1="${y}" x2="${stemX}" y2="${stemEndY}" class="stem"/>`;
    {
      for (let f = 0; f < (FLAGS[note.dur] ?? 0); f++) {
        const fy = stemUp ? stemEndY + f * 9 : stemEndY - f * 9;
        const dir = stemUp ? 1 : -1;
        svg += `<path d="M ${stemX} ${fy} q 10 ${4 * dir} 8 ${13 * dir}" class="flag"/>`;
      }
    }
  }
  const dotCount = note.dots ?? (note.dotted ? 1 : 0);
  for (let d = 0; d < dotCount; d++) {
    const step = Math.round((bottomY - y) / (LINE_GAP / 2));
    const dotY = step % 2 === 0 ? y - LINE_GAP / 2 : y; // dot sits in a space
    svg += `<circle cx="${x + 15 + d * 8}" cy="${dotY}" r="2.2" class="dot"/>`;
  }
  return svg;
}

/**
 * Render one staff. Returns { svg, width, height, noteXs } so callers can
 * align brackets/beams. `originY` is the top of the drawing area.
 */
export function staffSvg(spec, { width = 560, originY = 46 } = {}) {
  const clef = spec.clef ?? 'treble';
  const notes = spec.notes ?? [];
  // Expand the viewport so EVERY note is visible: ledger lines, noteheads,
  // stems, flags and accidentals above and below the staff must never clip.
  {
    const baseBottom = originY + 4 * LINE_GAP;
    let minY = originY - 12;
    let maxY = baseBottom + 14;
    if (spec.brackets?.length) {
      const bracketNotes = spec.brackets.flatMap((b) => notes.slice(b.from, b.to + 1)).filter((n) => n.name);
      const topY = bracketNotes.length
        ? Math.min(...bracketNotes.map((n) => noteY(n.name, clef, baseBottom))) : originY;
      minY = Math.min(minY, Math.min(originY - 30, topY - 52) - 16);
    }
    if (spec.mark) minY = Math.min(minY, originY - 36);
    if (spec.beams?.length) minY = Math.min(minY, originY - 24);
    for (const note of notes) {
      if (note.missing) { minY = Math.min(minY, originY - 34); continue; }
      if (note.rest || !note.name) continue;
      const y = noteY(note.name, clef, baseBottom);
      const stemUp = y >= baseBottom - 2 * LINE_GAP;
      const stemEnd = note.dur === 'semibreve' ? y : (stemUp ? y - 34 : y + 34);
      minY = Math.min(minY, y - 12, stemEnd - 16);
      maxY = Math.max(maxY, y + 12, stemEnd + 16);
    }
    if (minY < 4) originY += 4 - minY;
    var requiredHeight = (maxY - (baseBottom - 4 * LINE_GAP)) + originY + 8;
  }
  const bottomY = originY + 4 * LINE_GAP;
  let x = 16;
  let svg = '';

  for (let i = 0; i < 5; i++) {
    const y = originY + i * LINE_GAP;
    svg += `<line x1="8" y1="${y}" x2="${width - 8}" y2="${y}" class="staff-line"/>`;
  }
  // C clefs: shift the glyph so its notch points at middle C —
  // middle line in alto, 4th line in tenor — and label it for learners.
  const clefDy = clef === 'alto' ? -18 : clef === 'tenor' ? -36 : clef === 'treble' ? -5 : -4;
  svg += `<text x="${x}" y="${bottomY + 6 + clefDy}" class="clef clef-${clef}">${CLEF_GLYPH[clef]}</text>`;
  if (clef === 'alto' || clef === 'tenor') {
    svg += `<text x="${x + 2}" y="${originY - 8}" class="clef-label">${clef} clef</text>`;
  }
  x += clef === 'treble' ? 34 : 30;

  const ks = keySignatureSvg(spec.keySig ?? 0, clef, bottomY, x);
  svg += ks.svg; x += ks.width;

  if (spec.timeSig) {
    const [top, bottom] = spec.timeSig.split('/');
    svg += `<text x="${x + 2}" y="${originY + LINE_GAP + 5}" class="time-sig">${top}</text>
            <text x="${x + 2}" y="${originY + 3 * LINE_GAP + 5}" class="time-sig">${bottom}</text>`;
    x += 30;
  }

  const available = width - x - 24;
  const slots = notes.length ? Math.max(...notes.map((n, i) => (n.at ?? i))) + 1 : 1;
  const spacing = Math.min(64, available / Math.max(slots, 1));
  const noteXs = notes.map((n, i) => x + spacing * ((n.at ?? i) + 0.5));

  // Beams: groups of note indices joined by a beam at stem ends.
  const beamedIdx = new Set();
  if (spec.beams) {
    let start = 0;
    for (const groupSize of spec.beams) {
      const group = noteXs.slice(start, start + groupSize);
      group.forEach((_, i) => beamedIdx.add(start + i));
      if (group.length > 1) {
        const groupNotes = notes.slice(start, start + groupSize);
        const avgY = groupNotes.reduce((s, n) => s + noteY(n.name ?? 'E5', clef, bottomY), 0) / groupNotes.length;
        const stemUp = avgY > bottomY - 2 * LINE_GAP;
        const stemXs = group.map((gx) => stemUp ? gx + 7 : gx - 7);
        const beamY = stemUp
          ? Math.min(...groupNotes.map((n) => noteY(n.name ?? 'E5', clef, bottomY))) - 38
          : Math.max(...groupNotes.map((n) => noteY(n.name ?? 'E5', clef, bottomY))) + 38;
        svg += `<rect x="${Math.min(...stemXs)}" y="${stemUp ? beamY : beamY - 5}" width="${Math.max(...stemXs) - Math.min(...stemXs) + 2}" height="5" class="beam"/>`;
        group.forEach((gx, gi) => {
          svg += `<line x1="${stemXs[gi]}" y1="${beamY}" x2="${stemXs[gi]}" y2="${noteY(groupNotes[gi].name ?? 'E5', clef, bottomY)}" class="stem"/>`;
        });
      }
      start += groupSize;
    }
  }

  const keyAccidentals = Object.fromEntries(
    keySignatureAccidentals(spec.keySig ?? 0).map((a) => [a[0], a.slice(1)]));
  const barAccidentals = {};
  notes.forEach((note, i) => {
    svg += noteSvg(note, clef, bottomY, noteXs[i], { beamed: beamedIdx.has(i), keyAccidentals, barAccidentals });
  });

  // Numbered brackets over note groups (tuplets, ornaments, intervals).
  for (const bracket of spec.brackets ?? []) {
    const x1 = noteXs[bracket.from] - 14;
    const x2 = noteXs[bracket.to] + 14;
    const bracketNotes = notes.slice(bracket.from, bracket.to + 1).filter((n) => n.name);
    const topNoteY = bracketNotes.length
      ? Math.min(...bracketNotes.map((n) => noteY(n.name, clef, bottomY))) : originY;
    const y = Math.max(20, Math.min(originY - 30, topNoteY - 52));
    svg += `<path d="M ${x1} ${y + 8} L ${x1} ${y} L ${x2} ${y} L ${x2} ${y + 8}" class="bracket"/>
            <text x="${(x1 + x2) / 2}" y="${y - 5}" class="bracket-label">${esc(bracket.label)}</text>`;
  }
  if (spec.mark) {
    svg += `<text x="${noteXs[0] ?? x}" y="${originY - 22}" class="mark-label">${esc(spec.mark)}</text>`;
  }
  return { svg, width, height: Math.max(bottomY + 30, requiredHeight), noteXs };
}

function grandStaffSvg(spec) {
  const width = 560;
  const treble = staffSvg(
    { clef: 'treble', keySig: spec.keySig, timeSig: spec.timeSig, notes: spec.treble ?? [], mark: spec.mark },
    { width, originY: 52 });
  const bassOriginY = Math.max(150, treble.height + 34);
  const bass = staffSvg(
    { clef: 'bass', keySig: spec.keySig, timeSig: spec.timeSig, notes: spec.bass ?? [] },
    { width, originY: bassOriginY });
  const totalHeight = bass.height + 10;
  let svg = treble.svg + bass.svg;
  svg += `<path d="M 14 52 q -12 49 0 98 q -12 49 0 42" class="brace" transform="translate(0,-6)"/>
          <line x1="14" y1="52" x2="14" y2="${bassOriginY + 44}" class="barline"/>`;
  if (spec.tempo) svg += `<text x="20" y="30" class="tempo">${esc(spec.tempo)}</text>`;
  if (spec.dynamics) svg += `<text x="60" y="${bassOriginY - 18}" class="dynamics">${esc(spec.dynamics)}</text>`;
  if (spec.bars && spec.barEvery) {
    const xs = treble.noteXs;
    for (let b = 0; b < spec.bars; b++) {
      const firstIdx = (spec.treble ?? []).findIndex((n, i) => (n.at ?? i) >= b * spec.barEvery);
      if (firstIdx >= 0) svg += `<text x="${xs[firstIdx] - 26}" y="44" class="bar-number">${b + 1}</text>`;
      if (b > 0 && firstIdx > 0) {
        const bx = (xs[firstIdx - 1] + xs[firstIdx]) / 2;
        svg += `<line x1="${bx}" y1="52" x2="${bx}" y2="${bassOriginY + 44}" class="barline"/>`;
      }
    }
    svg += `<line x1="${width - 14}" y1="52" x2="${width - 14}" y2="${bassOriginY + 44}" class="barline"/>
            <line x1="${width - 8}" y1="52" x2="${width - 8}" y2="${bassOriginY + 44}" class="barline"/>`;
  }
  return `<svg viewBox="0 0 ${width} ${totalHeight}" class="notation" role="img" aria-label="Piano grand staff">${svg}</svg>`;
}

function circleOfFifthsSvg() {
  const keys = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯/G♭', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];
  const cx = 150; const cy = 150; const r = 108;
  let svg = `<circle cx="${cx}" cy="${cy}" r="${r}" class="cof-ring"/>
             <circle cx="${cx}" cy="${cy}" r="${r - 34}" class="cof-ring"/>`;
  keys.forEach((key, i) => {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * (r - 17);
    const y = cy + Math.sin(angle) * (r - 17);
    svg += `<text x="${x}" y="${y + 5}" class="cof-key">${key}</text>`;
  });
  svg += `<text x="${cx}" y="${cy - 4}" class="cof-centre">sharps →</text>
          <text x="${cx}" y="${cy + 16}" class="cof-centre">← flats</text>`;
  return `<svg viewBox="0 0 300 300" class="notation cof" role="img" aria-label="Circle of fifths">${svg}</svg>`;
}

/** Render any diagram spec from theory.js to an SVG string (or ''). */
export function renderDiagram(spec) {
  if (!spec) return '';
  if (spec.type === 'grandStaff') return grandStaffSvg(spec);
  if (spec.type === 'circleOfFifths') return circleOfFifthsSvg();
  const { svg, width, height } = staffSvg(spec);
  return `<svg viewBox="0 0 ${width} ${height}" class="notation" role="img" aria-label="Music notation">${svg}</svg>`;
}
