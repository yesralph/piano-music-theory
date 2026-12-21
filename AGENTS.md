# Agent instructions — Piano Theory Crew

Any AI agent working in this repo MUST first read and follow
`skills/piano-theory-qc/SKILL.md` (the QC standard), then
`CONTRIBUTING.md`. In short:

- Run `node scripts/check-generators.mjs` and `node scripts/qc-audit.mjs`
  before and after your change; both must pass.
- Exactly one correct answer per question; Grade 5 syllabus only;
  notation pictures must match stems and standard engraving
  (open minim/semibreve noteheads, standard key-signature placement,
  single stems on beamed notes, nothing clipped).
- Hints never reveal answers. Count-in is exactly 3-2-1. No Replay buttons.
- Original content only; not affiliated with ABRSM.
- Complete the PR template checklist; include phone-width screenshots
  for notation/UI changes; add new bug classes to `scripts/qc-audit.mjs`.
