## What changed

<!-- One or two sentences. Link the issue if there is one. -->

## QC checklist (required — same standard for every PR)

- [ ] `node scripts/check-generators.mjs` passes
- [ ] `node scripts/qc-audit.mjs` passes (independent-QC invariants)
- [ ] I played the affected district/mode on a phone-sized screen; sound works
- [ ] Notation checked visually: notes visible (not clipped), minim/semibreve
      noteheads open, key-signature placement standard, beamed notes one stem
- [ ] Exactly one correct answer per question; distractors are not synonyms,
      enharmonic equivalents (in listening), or out-of-syllabus (no interrupted
      cadence, chord II capital)
- [ ] Hint does not reveal the answer
- [ ] New content is original (nothing copied from a workbook/exam paper)
- [ ] If I fixed a bug class, I added a check for it to `scripts/qc-audit.mjs`

## Screenshots

<!-- Required for any notation/UI change: before/after on a phone width. -->
