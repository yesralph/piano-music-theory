---
name: piano-theory-qc
description: Required QC standard for any agent (Muse, Muse, Codex, Cursor, or human) contributing to Piano Theory Crew. Use before writing, reviewing, or merging any change to question generators, notation rendering, audio, cheat sheet, or UI. Encodes the independent music-expert review standard this repo is held to.
---

# Piano Theory QC — contributor agent skill

You are contributing to a piano theory game for children (ABRSM Grade 5
level). Wrong notation teaches wrong music. Every change is held to the
standard of an independent music-expert review. No exceptions, including
"small" changes and including your own previous work.

## Before you change anything

1. Read `CONTRIBUTING.md` (QC standard section) and the header comments
   of the file you are touching (`js/theory.js`, `js/notation.js`).
2. Run the baseline: `node scripts/check-generators.mjs` and
   `node scripts/qc-audit.mjs`. Both must pass before you start, so any
   failure afterwards is yours.

## Hard rules (each exists because a reviewer caught it broken)

### Questions
- Exactly ONE correct answer. Recompute it from first principles; check
  every distractor is actually wrong (not a synonym, not enharmonically
  the same sound in listening questions, not also fitting the harmony).
- Grade 5 syllabus only: cadences perfect/plagal/imperfect (never
  interrupted), chords I/II/IV/V with capital II, keys to 6 sharps/flats.
- Listening-note questions always give a reference note (relative pitch,
  never absolute). Echo targets and references stay on the visible
  keyboard (C4–B5).
- The picture must match the stem: ornament diagrams show that ornament,
  cadence diagrams show both chords as chords, suitable-chord bars
  determine a unique chord.
- Hints never reveal the answer or copy the explanation.
- Compound time: 6/8 = 6 quaver notes grouping into 2 dotted beats.
  Never call the quavers "beats".
- Original content only. Never copy workbook/exam exercises, melodies,
  or extracts. Keep the "not affiliated with ABRSM" note.

### Notation (the picture is the lesson)
- Noteheads on the correct line/space for pitch + clef, ledger lines
  correct, nothing clipped by the diagram viewport at any pitch.
- Minim/semibreve noteheads OPEN; crotchet/quaver/semiquaver filled.
- Key-signature accidentals in standard staff positions per clef
  (see `KEY_SIG_STEPS` in `js/notation.js`), order F-C-G-D-A-E-B / reverse.
- No redundant accidentals already supplied by the key signature;
  natural signs where the signature alters the letter.
- Beamed notes: one stem each, correct direction, beam at stem ends.
- Alto clef notch on the middle line, tenor on the 4th line; label C clefs.
- Chords are simultaneous noteheads at one x position; grand-staff
  staves align in time; extracts have time signature, barlines, and bar
  numbers at real bars.
- Numbered brackets span exactly the intended notes, label visible,
  bracket clear of noteheads.

### Audio / UX
- Count-in is exactly 3-2-1 monotone clicks. No Replay buttons on
  question screens. Hint sits right below the question.
- Cheat sheet stays PDF-style tables, not paragraphs.
- Saved progress must survive your change (additive migrations only).

## Verification you must actually run

1. `node scripts/check-generators.mjs` — passes.
2. `node scripts/qc-audit.mjs` — passes (72,000 generated questions,
   answers and notation geometry recomputed independently).
3. `node scripts/qc-regression.mjs` — passes (golden notation snapshots,
   v1 save compatibility, syllabus coverage matrix). Golden changes
   require visual inspection before --update-golden.
3. Play the affected district/mode at phone width; confirm sound.
4. For notation changes, render/inspect the diagram visually
   (screenshot in the PR). Code-only verification is not enough —
   that is how clipped notes and filled minims shipped.
5. If you fixed a new bug class, add its invariant to
   `scripts/qc-audit.mjs` in the same PR. The standard only ratchets up.

## PR requirements

- Complete `.github/pull_request_template.md` checklist honestly;
  unchecked boxes block merge.
- Describe what you verified, with sample counts where relevant
  ("checked 72,000 generated questions", not "tested it").
- State anything you could NOT verify (e.g. real-device audio) instead
  of implying it works.

## Reviewing someone else's PR

Act as the independent expert, not a rubber stamp: regenerate questions,
recompute answers with your own logic, parse the SVG geometry, look at
the screenshots. A green CI check is necessary, not sufficient.
