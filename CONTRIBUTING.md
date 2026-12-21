# Contributing to Piano Theory Crew

Thank you for helping! This game is built by parents, for kids learning
piano theory. There are three ways to contribute, from easiest to most
technical.

## 1. Suggest a question (no code needed)

Open an issue with the **Question suggestion** template. Tell us:

- the chapter/topic (rhythm, clefs, transposition, keys, intervals,
  chords/cadences, terms/ornaments, music in context),
- the question exactly as a child would see/hear it,
- the correct answer and why the wrong answers are tempting,
- anything your child found confusing about similar questions.

**Important:** questions must be your own original wording. Please do not
copy exercises, melodies or extracts from any workbook or exam paper.

## 2. Report a bug or a confusing screen

Open an issue with the **Bug report** template: what you tapped, what you
expected, what happened, and your device/browser. Screenshots help a lot —
especially for notation that looks wrong.

## 3. Send code (fork + pull request)

1. Fork this repo and clone your fork.
2. Run it locally: `python3 -m http.server 8000`, open
   `http://localhost:8000`. There is no build step.
3. Make your change on a branch.
4. Run both QC checks (required): `node scripts/check-generators.mjs` and `node scripts/qc-audit.mjs`
5. Open a pull request describing what changed and how you tested it
   (device/browser, and whether sound worked).

### Code map

| File | What lives there |
| --- | --- |
| `js/theory.js` | Question generators. Each returns one question object; see the header comment for the shape. |
| `js/notation.js` | SVG staff diagrams (clefs, key signatures, beams, numbered brackets, grand staff). |
| `js/audio.js` | Synthesized piano/drums/clicks. Count-in is exactly 3-2-1 monotone clicks — please keep it that way. |
| `js/world.js` | Districts, NPCs, hotspot dialogue. Safe place for story tweaks. |
| `js/game.js` | Screens, exploration, scoring, saved progress. |
| `css/styles.css` | Exploring expedition theme. Phone-first; check small widths. |

### Adding a question generator

1. Write a function in `js/theory.js` that takes `(rng, difficulty)` and
   returns a question object (copy an existing generator as a template).
2. Use `mcq(rng, base, correct, distractors)` for multiple choice — it
   shuffles and de-duplicates choices for you.
3. Keep the writing exam-clear: "Tick (✓) one box…", "Circle TRUE or
   FALSE…", "Complete the sentence…". Fun lives in the world framing,
   not in ambiguous stems.
4. Syllabus guardrails: cadences are perfect/plagal/imperfect only;
   chord II is written with capital numerals; listening-note questions
   always give a reference note (relative pitch, never absolute).
5. Run `node scripts/check-generators.mjs` and `node scripts/qc-audit.mjs`
   — both must pass with zero errors before you open the PR.

### The QC standard (every PR, no exceptions)

In Dec 2026 two independent music-expert reviewers audited this game and
failed it: ambiguous suitable-chord questions, an ornament picture that
never matched its name, filled minim noteheads, non-standard key-signature
placement, double-stemmed beamed notes, hints that revealed the answer.
Those bug classes are now encoded as automated invariants in
`scripts/qc-audit.mjs`, which generates 72,000 questions and recomputes
answers/notation geometry from first principles.

Every PR is held to that standard:
- both QC scripts pass (CI runs them on every PR once the owner enables
  `docs/qc-workflow.yml` as `.github/workflows/qc.yml`),
- the PR template checklist is completed, with phone-width screenshots
  for notation/UI changes,
- exactly one correct answer per question, Grade 5 syllabus only,
- fixing a new bug class means adding its check to `qc-audit.mjs` in the
  same PR, so the standard only ratchets up.

### Ground rules

- Original content only; nothing copied from workbooks or exam papers.
- Not affiliated with ABRSM — keep that note in the README.
- No personal data (names of children, schools, photos) in issues or code.
- Keep it dependency-free: plain HTML/CSS/JS, ES modules, no build step.
- By contributing, you agree your contribution is licensed under the
  PolyForm Noncommercial License 1.0.0 (see LICENSE).
