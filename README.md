# Piano Theory Crew — 88-Key Kingdom

A piano-specific music theory adventure for Grade 5 learners. Explore the
88-Key Kingdom, restore the Great Groove district by district, and answer
problems embedded in the world: listening (notes and piano beats),
tap-back rhythm, and exam-style text/notation questions.

> **Not affiliated with ABRSM.** All questions are original and generated
> from music-theory rules. Nothing is copied from any workbook. The topic
> coverage follows a typical Grade 5 syllabus: rhythm and irregular time,
> alto/tenor clefs, transposition, keys and scales, intervals, chords and
> cadences, terms/ornaments/instruments, and music in context.

![Screenshot placeholder](docs/screenshot-placeholder.svg)

<!-- TODO: replace the placeholder above with a real screenshot of the
     expedition map, e.g. docs/screenshot-map.png -->

## Play

**Online:** play at https://yesralph.github.io/piano-music-theory/
(GitHub Pages, deployed from the `main` branch of this public repo).

**Locally:** no build step and no dependencies. Either open `index.html`
in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Sound on! Listening questions use synthesized piano/drums (WebAudio).
Progress saves in your browser's `localStorage`.

## How it plays

- **Expedition map** — 8 districts (one per chapter). Locked districts are
  fogged; restoring half a district opens the next gate.
- **Explore** — tap hotspots (NPCs, gates, stalls). Your pianist walks
  there and the problem happens in the scene.
- **Listening · notes** — relative pitch, never absolute: a reference
  quarter note is named, highlighted and played first; the target stays
  hidden. Show-notes (learning) vs exam mode toggle on the home screen.
- **Listening · piano beat** — rhythm lives in the hands: left-hand bass
  accents (gold keys), right-hand chord stabs/repeated notes (teal keys),
  tap-back rhythm on a big TAP HERE pad with a 3-2-1 monotone count-in.
- **Text / notation** — exam-style writing ("Tick (✓) one box…",
  "Circle TRUE or FALSE…") with staff diagrams, numbered brackets over
  ornaments/intervals, grand-staff chords and cadences.
- **Piano Studio** (practice by chapter/type) and **Recital Duel**
  (90-second battle) are on the home screen.
- **Try again** after a wrong answer (fresh question, half points);
  **Try again slower** after tap-back. There is deliberately no Replay
  button for listening questions — demos and reference-only are the
  teaching tools.

## Project layout

```
index.html                  entry point
css/styles.css              exploring-theme styling, phone-first
js/theory.js                question generators (start here to add questions)
js/notation.js              SVG staff-notation renderer
js/audio.js                 WebAudio piano / drums / count-in clicks
js/world.js                 districts, NPCs, hotspots, collectibles
js/game.js                  UI, exploration, scoring, localStorage progress
scripts/check-generators.mjs  sanity-checks every generator
.github/ISSUE_TEMPLATE/     bug report + question suggestion forms
```

## Contributing

Parents and teachers very welcome — you do not need to be a programmer to
suggest a question or report a confusing screen. See
[CONTRIBUTING.md](CONTRIBUTING.md).

## Feedback & feature requests

The official channel is
[GitHub Issues](https://github.com/yesralph/piano-music-theory/issues/new/choose):
pick **Feature request / feedback**, **Bug report**, or
**Question suggestion**. Code changes are welcome as pull requests.

## Licence

PolyForm Noncommercial License 1.0.0 — free for personal, educational and
other noncommercial use; commercial use requires separate permission from
the copyright holder. See [LICENSE](LICENSE).
