/**
 * Fails on new visitor-facing text that uses wording we avoid, or states a figure missing
 * from src/lib/facts/facts.json. Warns about guide pages not reviewed for twelve months.
 * Rules and matching: src/lib/facts/copy-check.ts.
 *
 *   pnpm run check:copy                     check
 *   pnpm run check:copy --update-baseline   record the current violations as accepted
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { globSync } from 'glob';
import {
	compareWithBaseline,
	findStaleReviews,
	findUnregistered,
	findWording,
	postText,
	svelteText,
	tsText,
	type Segment,
	type Violation
} from '../src/lib/facts/copy-check.ts';

const BASELINE = 'scripts/copy-baseline.json';
const FACTS = 'src/lib/facts/facts.json';

const read = (file: string) => readFileSync(file, 'utf8');
const readJson = (file: string) => JSON.parse(read(file));

// Posts are dated documents, and the registry is the reference: wording only.
const sources: { pattern: string; extract: (source: string) => Segment[]; figures: boolean }[] = [
	{ pattern: 'src/lib/i18n/translations/*.ts', extract: tsText, figures: true },
	{ pattern: 'src/**/copy.ts', extract: tsText, figures: true },
	{ pattern: 'src/{lib/components,routes}/**/*.svelte', extract: svelteText, figures: true },
	{ pattern: 'src/content/**/*.{md,mdx}', extract: postText, figures: false },
	{ pattern: FACTS, extract: postText, figures: false }
];

const { wording } = readJson('scripts/copy-rules.json');
const facts = readJson(FACTS);
const violations: Violation[] = [];

for (const { pattern, extract, figures } of sources) {
	const files = globSync(pattern, { posix: true }).sort();
	// A moved folder must not turn the check off silently.
	if (files.length === 0) throw new Error(`No file matches ${pattern}`);
	for (const file of files) {
		const segments = extract(read(file));
		for (const match of findWording(segments, wording)) {
			violations.push({ file, rule: 'wording', ...match, hint: 'reword it' });
		}
		if (!figures) continue;
		for (const match of findUnregistered(file, segments, facts)) {
			violations.push({ file, rule: 'figure', ...match });
		}
	}
}

// A warning only: a date that passes must not block unrelated work.
const today = new Date().toISOString().slice(0, 10);
for (const file of globSync('src/**/copy.ts', { posix: true }).sort()) {
	for (const date of findStaleReviews(read(file), today)) {
		console.warn(`${file}  warning: last reviewed on ${date}, more than twelve months ago`);
	}
}

if (process.argv.includes('--update-baseline')) {
	const entries = violations.map(
		({ file, rule, text }) =>
			`\t{ "file": "${file}", "rule": "${rule}", "text": ${JSON.stringify(text)} }`
	);
	writeFileSync(BASELINE, `[\n${entries.join(',\n')}\n]\n`);
}

const { added, remaining, fixed } = compareWithBaseline(violations, readJson(BASELINE));
for (const { file, line, rule, text, hint } of added) {
	console.error(`${file}:${line}  ${rule}  "${text}": ${hint}`);
}
console.log(`Copy check: ${added.length} new, ${remaining} accepted in ${BASELINE}.`);
if (fixed > 0) {
	console.log(`${fixed} accepted entries are gone: run "pnpm run check:copy --update-baseline".`);
}
if (added.length > 0) process.exitCode = 1;
