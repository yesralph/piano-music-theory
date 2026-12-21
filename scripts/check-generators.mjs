#!/usr/bin/env node
/**
 * check-generators.mjs — sanity-check every question generator.
 *
 * Run: node scripts/check-generators.mjs
 * Generates thousands of questions across chapters/kinds/difficulties and
 * verifies: answer key present, no duplicate choices, listening-note
 * questions carry a reference, tap-back targets are sane, and no
 * out-of-syllabus content (interrupted cadence as a correct answer,
 * lowercase "ii").
 */
import { generateQuestion, makeRng } from '../js/theory.js';
import { renderDiagram } from '../js/notation.js';

let checked = 0;
const errors = [];

for (let chapter = 1; chapter <= 8; chapter++) {
  for (const kind of ['note', 'beat', 'text', 'mixed']) {
    for (let difficulty = 1; difficulty <= 3; difficulty++) {
      const rng = makeRng(chapter * 1000 + difficulty * 17 + kind.length);
      for (let i = 0; i < 150; i++) {
        const q = generateQuestion({ chapter, kind, difficulty, rng });
        checked += 1;
        const where = `ch${chapter} ${kind} d${difficulty} #${i} (${q.topic})`;

        if (!q.stem || !q.explanation) errors.push(`${where}: missing stem/explanation`);
        if (q.choices) {
          const labels = q.choices.map((c) => c.label);
          if (new Set(labels).size !== labels.length) {
            errors.push(`${where}: duplicate choices ${JSON.stringify(labels)}`);
          }
          if (q.answerIndex < 0 || q.answerIndex >= q.choices.length) {
            errors.push(`${where}: answerIndex out of range`);
          }
          const answer = q.choices[q.answerIndex]?.label ?? '';
          if (/^interrupted$/i.test(answer)) errors.push(`${where}: interrupted cadence as answer`);
          if (/\bii\b/.test(answer)) errors.push(`${where}: lowercase ii in answer "${answer}"`);
        }
        if (q.kind === 'note' && !q.reference) {
          errors.push(`${where}: listening-note question without reference note`);
        }
        if (q.tapback) {
          const { targets, pattern } = q.tapback;
          if (!targets.length) errors.push(`${where}: tap-back with no targets`);
          if (targets.some((t) => t < 0 || t >= pattern.barBeats)) {
            errors.push(`${where}: tap-back target outside the bar`);
          }
        }
        if (q.diagram) {
          try {
            const svg = renderDiagram(q.diagram);
            if (!svg.includes('<svg')) errors.push(`${where}: diagram did not render`);
          } catch (err) {
            errors.push(`${where}: diagram render threw ${err.message}`);
          }
        }
      }
    }
  }
}

console.log(`Checked ${checked} generated questions.`);
if (errors.length) {
  console.error(`\n${errors.length} error(s):`);
  errors.slice(0, 30).forEach((e) => console.error(' -', e));
  process.exit(1);
}
console.log('All generators passed: answer keys valid, no duplicate choices.');
